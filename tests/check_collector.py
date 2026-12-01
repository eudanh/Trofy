"""Run the actual C++ reader against synthetic fixtures on Linux/WSL."""
import argparse
from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import struct
import subprocess
import tempfile
from synthetic_fixtures import state_fixture


def package(entries):
    offset = 96 + len(entries) * 64
    data = bytearray(offset + sum(map(len, entries.values())))
    struct.pack_into(">IIQII", data, 0, 0xB228C60A, 1, len(data), len(entries), 64)
    for i, (name, body) in enumerate(entries.items()):
        at = 96 + i * 64
        data[at:at + len(name)] = name.encode()
        struct.pack_into(">QQ", data, at + 32, offset, len(body))
        data[offset:offset + len(body)] = body
        offset += len(body)
    data[28:48] = hashlib.sha1(data).digest()
    return data


def main(binary):
    with tempfile.TemporaryDirectory(prefix="trofy-reader-test-") as temporary:
        root = Path(temporary)
        meta = root / "appmeta/PPSA00001"
        (meta / "trophy2").mkdir(parents=True)
        (root / "NPWR00001_00").mkdir()
        confdir = root / "conf/NPWR00001_00"
        confdir.mkdir(parents=True)
        (meta / "param.json").write_text(json.dumps({"titleId": "PPSA00001", "localizedParameters": {
            "en-US": {"titleName": "Synthetic Game"}}}))
        binding = bytearray(532)
        struct.pack_into(">IIQQQ", binding, 0, 0xD294A018, 1, 532, 384, 1)
        binding[132:144] = b"NPWR00001_00"
        (meta / "trophy2/npbind.dat").write_bytes(binding)
        shared = {"schemaVersion": "0.90", "trophyNpCommId": "NPWR00001_00", "trophySetVersion": "1",
                  "trophyDefinitionRevision": "1"}
        conf = {**shared, "platform": ["PS5"], "defaultLanguage": "en-US",
                "trophies": [{"id": "0000", "grade": "P", "hidden": False}]}
        localized = {**shared, "metadata": {"trophyMetadata": [{"id": "0000", "name": "Synthetic Trophy", "detail": "Test"}]}}
        (confdir / "TROPHY.UCP").write_bytes(package({"tropconf.json": json.dumps(conf).encode(),
                                                    "tropmeta_en-US.json": json.dumps(localized).encode()}))
        state = root / "NPWR00001_00/TRPTITLE.DAT"
        state.write_bytes(state_fixture())
        with closing(sqlite3.connect(root / "sl2_log.db")) as db, db:
            db.execute("CREATE TABLE tbl_log(event_id,created_date,log,log_header)")
            for profile, seconds in (("00000001", 60), ("00000001", 60), ("00000002", 1800)):
                db.execute("INSERT INTO tbl_log VALUES(?,?,?,?)", ("ApplicationSessionEnd", "2026-10-12T12:00:00Z",
                           json.dumps({"appTitleId": "PPSA00001", "appSessionId": "same", "fgTime": seconds,
                                       "appCategoryType": "ps5_native_game"}), json.dumps({"localUserIds": [profile]})))

        def run(budget=1600):
            before = {str(p): hashlib.sha256(p.read_bytes()).digest() for p in root.rglob("*") if p.is_file()}
            data = json.loads(subprocess.check_output([str(binary), str(root), "00000001", str(budget)], timeout=10))
            after = {str(p): hashlib.sha256(p.read_bytes()).digest() for p in root.rglob("*") if p.is_file()}
            assert before == after, "Reader changed source bytes or created a sidecar"
            return data

        data = run()
        assert data["mode"] == "live" and len(data["games"]) == 1
        assert data["games"][0]["minutes"] == 1, "Duplicate/other-profile session included"
        assert data["trophies"][0]["earned"] is True and data["trophies"][0]["stateKnown"] is True
        # The same immutable reader selects local translations, with English
        # when a language is unsupported. No automatic text translation.
        original_param=(meta/'param.json').read_bytes()
        original_ucp=(confdir/'TROPHY.UCP').read_bytes()
        names={'en-US':'English Game','pt-BR':'Jogo local','es-ES':'Juego local','fr-FR':'Jeu local'}
        (meta/'param.json').write_text(json.dumps({'titleId':'PPSA00001','localizedParameters':{lang:{'titleName':title} for lang,title in names.items()}}))
        entries={'tropconf.json':json.dumps(conf).encode()}
        for lang,title in names.items():
            translated={**shared,'metadata':{'trophyMetadata':[{'id':'0000','name':title+' trophy','detail':'Test'}]}}
            entries['tropmeta_'+lang+'.json']=json.dumps(translated).encode()
        (confdir/'TROPHY.UCP').write_bytes(package(entries))
        for identifier,lang in ((17,'pt-BR'),(7,'pt-BR'),(3,'es-ES'),(20,'es-ES'),(2,'fr-FR'),(22,'fr-FR'),(21,'en-US')):
            result=subprocess.run([binary,str(root),'1','1600'],capture_output=True,text=True,check=True,env={**os.environ,'TROFY_TEST_LANGUAGE':str(identifier)})
            translated=json.loads(result.stdout)
            assert translated['games'][0]['title']==names[lang]
            assert translated['trophies'][0]['title']==names[lang]+' trophy'
        (meta/'param.json').write_bytes(original_param)
        (confdir/'TROPHY.UCP').write_bytes(original_ucp)
        state.write_bytes(state_fixture(16))
        data = run()
        assert data["partial"] and data["trophies"][0]["stateKnown"] is False
        assert data["trophies"][0]["earned"] is False and data["games"][0]["trophiesKnown"] is False
        corrupted = bytearray(state_fixture()); corrupted[500] ^= 1
        state.write_bytes(corrupted)
        data = run()
        assert data["trophies"] == [] and data["games"][0]["minutes"] == 1 and data["partial"]
        data = run(0)
        assert data["mode"] == "unavailable" and data["games"] == [] and data["partial"]
        state.write_bytes(state_fixture())
        with closing(sqlite3.connect(root / "sl2_log.db")) as db, db:
            db.execute("UPDATE tbl_log SET created_date=CAST(X'ff' AS TEXT)")
        data = run()
        assert data["games"][0]["lastPlayed"] == "Indisponível" and data["games"][0]["minutes"] == 1
        assert "META:OK" in data["diagnostics"] and "STATE:OK" in data["diagnostics"]
        # Metadata alone is enough to list an installed, never-started game.
        untouched=root/'appmeta/PPSA00003';untouched.mkdir()
        (untouched/'param.json').write_text(json.dumps({'titleId':'PPSA00003','localizedParameters':{'en-US':{'titleName':'Never started'}}}))
        data=run();new=next(g for g in data['games'] if g['id']=='PPSA00003')
        assert new['title']=='Never started' and not new['timeKnown']
        # A complete accounting cache avoids re-querying an unchanged database.
        with closing(sqlite3.connect(root/'sl2_log.db')) as db,db:
            db.execute("UPDATE tbl_log SET created_date='2026-10-18T09:00:00Z'")
        data=run();(root/'cache').mkdir();cache={**data,'cacheProfile':1}
        (root/'cache/index.json').write_text(json.dumps(cache))
        unchanged=run();assert 'DB:UNCHANGED' in unchanged['diagnostics']
        # New sessions add once; a second launch cannot double count them.
        with closing(sqlite3.connect(root/'sl2_log.db')) as db,db:
            db.execute('INSERT INTO tbl_log VALUES(?,?,?,?)',('ApplicationSessionEnd','2026-10-18T10:00:00Z',json.dumps({'appTitleId':'PPSA00001','appSessionId':'new-session','fgTime':120,'appCategoryType':'ps5_native_game'}),json.dumps({'localUserIds':['00000001']})))
        updated=run();played=next(g for g in updated['games'] if g['id']=='PPSA00001');assert played['minutes']==3
        (root/'cache/index.json').write_text(json.dumps({**updated,'cacheProfile':1}))
        again=run();assert next(g for g in again['games'] if g['id']=='PPSA00001')['minutes']==3
        # Failed TROPHY.UCP validation on the first game must clear detailLoaded so retries are not blocked.
        (root/'cache/index.json').unlink()
        (confdir/'TROPHY.UCP').write_bytes(b'bad')
        failed_ucp=run()
        g1=next(g for g in failed_ucp['games'] if g['id']=='PPSA00001')
        assert g1['detailLoaded'] is False and g1['total']==0 and failed_ucp['partial'] is True
        (confdir/'TROPHY.UCP').write_bytes(original_ucp)
        # Summary-only cache (detailLoaded=False) still reuses counters when sourceRevision matches.
        fresh=run()
        summary_cache={**fresh,'cacheProfile':1,'games':[{**g,'detailLoaded':False,'earned':2,'total':5,'trophiesKnown':True} if g['id']=='PPSA00003' else g for g in fresh['games']]}
        (root/'cache/index.json').write_text(json.dumps(summary_cache))
        reused=run()
        g3=next(g for g in reused['games'] if g['id']=='PPSA00003')
        assert g3['detailLoaded'] is False and g3['earned']==2 and g3['total']==5
        (root/'cache/index.json').unlink()
        with tempfile.TemporaryDirectory() as absent:
            empty = json.loads(subprocess.check_output([str(binary), absent, "00000001"], timeout=10))
            assert empty["mode"] == "unavailable" and empty["games"] == []
            assert any(code.startswith("DB:OPEN:") for code in empty["diagnostics"])
            assert any(code.startswith("META:OPEN:") for code in empty["diagnostics"])
            assert list(Path(absent).iterdir()) == [], "Diagnostic created files"
        print("PASS: native profile isolation, session deltas/deduplication, unplayed games, unchanged-source reuse, corruption, deadline and read-only sources")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("binary", type=Path)
    main(parser.parse_args().binary.resolve(strict=True))

"""Populate a private web fixture from the Trofy snapshot saved on the console."""

import argparse
import json
from pathlib import Path
from zipfile import ZipFile


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path)
parser.add_argument("destination", type=Path)
args = parser.parse_args()

archives = sorted(args.source.glob("*-trofy.zip"))
if not archives:
    parser.error("A pasta de origem precisa conter o ZIP do cache do Trofy.")

with ZipFile(archives[-1]) as archive:
    indexes = [name for name in archive.namelist() if name.endswith("/index.json")]
    if len(indexes) != 1:
        parser.error("O ZIP precisa conter o índice de um único perfil.")
    index = indexes[0]
    snapshot = json.loads(archive.read(index))
    preferences = index.removesuffix("index.json") + "preferences.json"
    hidden = set(json.loads(archive.read(preferences)).get("hiddenGames", [])) if preferences in archive.namelist() else set()

catalog_path = args.destination / "catalog.json"
catalog = json.loads(catalog_path.read_text(encoding="utf-8-sig"))
sample_games = {game["id"]: game for game in catalog["games"]}
earned_platinums = {
    trophy["gameId"] for trophy in snapshot["trophies"]
    if trophy.get("earned") and trophy.get("stateKnown") is not False and trophy["tier"] == "platinum"
}
covers = {path.name for path in args.destination.glob("*.png")}
games = {}
for game in snapshot["games"]:
    game_id = game["id"]
    if game_id in hidden:
        continue
    cover = game_id + ".png"
    games[game_id] = {
        "id": game_id, "title": game["title"], "platform": game.get("platform"),
        "art": f"/{cover}" if cover in covers else "",
        "genre": game.get("genre", ""), "description": game.get("description", ""),
        "hours": game["minutes"] / 60, "timeKnown": game.get("timeKnown") is True,
        "lastPlayed": game.get("lastPlayed"),
        "earned": game.get("earned", 0), "total": game.get("total", 0),
        "trophiesKnown": game.get("trophiesKnown"),
        "platinum": game_id in earned_platinums,
    }
for game_id, game in sample_games.items():
    if game_id not in hidden:
        games.setdefault(game_id, game)

catalog["games"] = sorted(games.values(), key=lambda game: game.get("lastPlayed") or "", reverse=True)
catalog["captures"] = [capture for capture in catalog["captures"] if capture["gameId"] in games]
memories = {
    (memory["gameId"], Path(memory["id"]).stem, memory["kind"]): memory
    for memory in snapshot.get("memories", [])
}
for capture in catalog["captures"]:
    kind = "image" if capture["kind"] == "photo" else "video"
    stem = Path(capture["fileName"]).stem.removeprefix(capture["gameId"] + "-")
    memory = memories.get((capture["gameId"], stem, kind))
    if memory:
        capture["date"] = memory.get("date") or capture["date"]
        if kind == "video" and memory.get("durationMs", 0) > 0:
            minutes, seconds = divmod(memory["durationMs"] // 1000, 60)
            capture["duration"] = f"{minutes}:{seconds:02d}"
        if memory.get("trophyIds"):
            capture["trophyIds"] = memory["trophyIds"]
fields = ("id", "gameId", "title", "description", "tier", "earned", "stateKnown", "earnedAt")
catalog["trophies"] = [
    {field: trophy[field] for field in fields if field in trophy}
    for trophy in snapshot["trophies"] if trophy["gameId"] in games
]
temporary = catalog_path.with_suffix(".tmp")
temporary.write_text(json.dumps(catalog, ensure_ascii=False), encoding="utf-8")
temporary.replace(catalog_path)
print(f"Snapshot integrado: {len(games)} jogos, {len(catalog['trophies'])} registros de trofeus.")

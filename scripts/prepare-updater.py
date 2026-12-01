"""Verify pinned public TLS and CA bundle inputs for trofy-updater."""
import hashlib
import io
import json
from pathlib import Path
import tarfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
lock = json.loads((ROOT / "scripts/updater-dependencies.json").read_text(encoding="utf-8"))

mbed_dir = ROOT / "vendor/trofy-mbedtls"
if not mbed_dir.exists():
    raw = urllib.request.urlopen(lock["mbedtls"]["url"], timeout=60).read()
    if hashlib.sha256(raw).hexdigest() != lock["mbedtls"]["archive_sha256"]:
        raise RuntimeError("Mbed TLS archive checksum mismatch")
    with tarfile.open(fileobj=io.BytesIO(raw), mode="r:bz2") as archive:
        for member in archive.getmembers():
            relative = Path(*Path(member.name).parts[1:])
            if not relative.parts or relative.parts[0] not in ("include", "library", "LICENSE"):
                continue
            if relative.is_absolute() or ".." in relative.parts or not (member.isfile() or member.isdir()):
                raise RuntimeError("Unexpected Mbed TLS archive entry")
            destination = mbed_dir / relative
            if member.isdir():
                destination.mkdir(parents=True, exist_ok=True)
            else:
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes(archive.extractfile(member).read())

for relative, expected in lock["mbedtls"]["files"].items():
    path = mbed_dir / relative
    if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        raise RuntimeError("Mbed TLS source checksum mismatch: " + relative)

cacert_path = ROOT / "vendor/trofy-updater/cacert.pem"
cacert_path.parent.mkdir(parents=True, exist_ok=True)
if not cacert_path.exists():
    raw = urllib.request.urlopen(lock["cacert"]["url"], timeout=30).read()
    if hashlib.sha256(raw).hexdigest() != lock["cacert"]["sha256"]:
        raise RuntimeError("Mozilla CA bundle checksum mismatch")
    cacert_path.write_bytes(raw)
if hashlib.sha256(cacert_path.read_bytes()).hexdigest() != lock["cacert"]["sha256"]:
    raise RuntimeError("Mozilla CA bundle source checksum mismatch")

print("Updater TLS dependencies verified", flush=True)

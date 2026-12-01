"""Verify pinned public decoder inputs; never access console data."""
import hashlib
import io
import json
from pathlib import Path
import tarfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
lock = json.loads((ROOT / "scripts/image-dependencies.json").read_text(encoding="utf-8"))
target = ROOT / "vendor/trofy-jxrlib"
if not target.exists():
    url = "https://codeload.github.com/4creators/jxrlib/tar.gz/" + lock["jxrlib"]["revision"]
    raw = urllib.request.urlopen(url, timeout=30).read()
    if hashlib.sha256(raw).hexdigest() != lock["jxrlib"]["archive_sha256"]:
        raise RuntimeError("JPEG XR archive checksum mismatch")
    with tarfile.open(fileobj=io.BytesIO(raw)) as archive:
        for member in archive.getmembers():
            relative = Path(*Path(member.name).parts[1:])
            if relative.is_absolute() or ".." in relative.parts or not (member.isfile() or member.isdir()):
                raise RuntimeError("Unexpected decoder archive entry")
            destination = target / relative
            if member.isdir():
                destination.mkdir(parents=True, exist_ok=True)
            else:
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_bytes(archive.extractfile(member).read())
for relative, expected in lock["jxrlib"]["files"].items():
    if hashlib.sha256((target / relative).read_bytes()).hexdigest() != expected:
        raise RuntimeError("JPEG XR source checksum mismatch: " + relative)
bcdec = ROOT / "vendor/trofy-reader/bcdec.h"
if not bcdec.exists():
    url = "https://raw.githubusercontent.com/iOrange/bcdec/" + lock["bcdec"]["revision"] + "/bcdec.h"
    raw = urllib.request.urlopen(url, timeout=30).read()
    if hashlib.sha256(raw).hexdigest() != lock["bcdec"]["sha256"]:
        raise RuntimeError("DDS decoder checksum mismatch")
    bcdec.write_bytes(raw)
if hashlib.sha256(bcdec.read_bytes()).hexdigest() != lock["bcdec"]["sha256"]:
    raise RuntimeError("DDS decoder source checksum mismatch")
print("Original image decoder dependencies verified", flush=True)

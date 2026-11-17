"""Prepare synthetic PC test inputs and objects; no device connections."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
for script in ('prepare-reader.py','prepare-image-codecs.py'):
    subprocess.run([sys.executable,root/'scripts'/script],check=True)
out=root/'output';out.mkdir(exist_ok=True)
for name,source,flags in (
    ('reader-sqlite-host.o','sqlite3.c',['-DSQLITE_THREADSAFE=0','-DSQLITE_OMIT_LOAD_EXTENSION']),
    ('reader-sha-host.o','sha256.c',[])):
    subprocess.run(['/usr/lib/llvm-18/bin/clang','-O2',*flags,'-c',root/'vendor/trofy-reader'/source,'-o',out/name],check=True)

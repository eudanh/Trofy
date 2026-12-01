from pathlib import Path
import subprocess
r=Path(__file__).resolve().parents[1];out=r/'output/reader-tests';out.mkdir(exist_ok=True)
subprocess.run(['/usr/lib/llvm-18/bin/clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror','-DTROFY_READER_TEST=1','-DJSON_NOEXCEPTION=1','-I',str(r/'vendor/trofy-reader'),str(r/'native/collector.cpp'),str(r/'tests/collector_cli.cpp'),str(r/'output/reader-sqlite-host.o'),str(r/'output/reader-sha-host.o'),'-pthread','-o',str(out/'collector-host')],check=True)
subprocess.run(['python3',str(r/'tests/check_collector.py'),str(out/'collector-host')],check=True)

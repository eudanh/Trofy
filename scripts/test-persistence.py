from pathlib import Path
import subprocess,tempfile
r=Path(__file__).resolve().parents[1];out=r/'output/reader-tests';out.mkdir(exist_ok=True)
subprocess.run(['/usr/lib/llvm-18/bin/clang','-O2','-Wall','-Wextra','-Werror',str(r/'native/store_syscalls.c'),str(r/'tests/store_syscalls.c'),'-o',str(out/'store-syscalls-host')],check=True)
subprocess.run([str(out/'store-syscalls-host')],check=True)
subprocess.run(['/usr/lib/llvm-18/bin/clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror','-DTROFY_STORE_TEST=1','-DTROFY_WEB_HELPER=1','-I',str(r/'vendor/trofy-reader'),str(r/'native/persistent_store.cpp'),str(r/'tests/persistent_store.cpp'),'-pthread','-o',str(out/'store-host')],check=True)
with tempfile.TemporaryDirectory(prefix='trofy-own-store-') as folder:subprocess.run([str(out/'store-host'),folder],check=True)
native=out/'store-session.o'
subprocess.run(['/usr/lib/llvm-18/bin/clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror','-DPROSPERO=1','-DTROFY_STORE_SESSION_ONLY=1','-I',str(r/'vendor/trofy-reader'),'-c',str(r/'native/persistent_store.cpp'),'-o',str(native)],check=True)
symbols=subprocess.check_output(['/usr/lib/llvm-18/bin/llvm-nm','--undefined-only',str(native)],text=True)
for name in ('open','__real_open','write','__real_write','openat','mkdirat','fstatat','unlinkat','renameat','mkdir','chmod','fchmod','unlink','rename','fsync','read','fstat'):
    assert not any(line.split()[-1]==name for line in symbols.splitlines()),'Native store retains file call: '+name
subprocess.run(['/usr/lib/llvm-18/bin/clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror',str(native),str(r/'tests/store_session.cpp'),'-I',str(r/'vendor/trofy-reader'),'-pthread','-o',str(out/'store-session-host')],check=True)
subprocess.run([str(out/'store-session-host')],check=True)
print('PASS: native backend object has no filesystem or folder-permission imports')
remote=out/'store-remote.o'
subprocess.run(['/usr/lib/llvm-18/bin/clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror','-DPROSPERO=1','-DTROFY_STORE_SESSION_ONLY=1','-DTROFY_REMOTE_STORE=1','-I',str(r/'vendor/trofy-reader'),'-c',str(r/'native/persistent_store.cpp'),'-o',str(remote)],check=True)
symbols=subprocess.check_output(['/usr/lib/llvm-18/bin/llvm-nm','--undefined-only',str(remote)],text=True)
for name in ('open','write','openat','mkdirat','fstatat','unlinkat','renameat','mkdir','chmod','fchmod','unlink','rename','fsync','read','fstat'):
    assert not any(line.split()[-1]==name for line in symbols.splitlines()),'Remote native store retains file call: '+name
subprocess.run(['/usr/lib/llvm-18/bin/clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror',str(remote),str(r/'tests/store_remote.cpp'),'-I',str(r/'vendor/trofy-reader'),'-pthread','-o',str(out/'store-remote-host')],check=True)
subprocess.run([str(out/'store-remote-host')],check=True)
boundary=out/'catalog-boundary-host'
subprocess.run(['/usr/lib/llvm-18/bin/clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror','-DJSON_NOEXCEPTION=1','-DTROFY_STORE_SESSION_ONLY=1','-I',str(r/'vendor/trofy-reader'),str(r/'native/persistent_store.cpp'),str(r/'tests/catalog_boundary.cpp'),'-pthread','-o',str(boundary)],check=True)
subprocess.run([str(boundary)],check=True)
# This exact input previously terminated with SIGABRT from JSON const operator[].
subprocess.run([str(boundary),'reproduce'],check=True)

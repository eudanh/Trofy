"""Reproduce the photographed failure with a bad libc mock; test the native fix."""
from pathlib import Path
import subprocess,resource,sys,json
from json_native import prepare_native_json
r=Path(__file__).resolve().parents[1]
out=r/'output/number-tests';out.mkdir(exist_ok=True)
framework=r/'vendor/ps5-react';quickjs=framework/'.deps/quickjsSource'
generated=out/'native-json';evidence=prepare_native_json(r,generated)
cc='/usr/lib/llvm-18/bin/clang';cxx=cc+'++'
for source in ('dtoa.c',):
    subprocess.run([cc,'-std=c11','-O2','-D_GNU_SOURCE','-DNDEBUG','-I',str(quickjs),'-c',str(quickjs/source),'-o',str(out/(source+'.o'))],check=True)
subprocess.run([cc,'-std=c11','-O2','-Wall','-Wextra','-Werror','-I',str(quickjs),'-c',str(r/'native/json_number.c'),'-o',str(out/'json_number.o')],check=True)
for fixed in (False,True):
    binary=out/('fixed' if fixed else 'before')
    command=[cxx,'-std=c++20','-O2','-Wall','-Wextra','-Werror','-DJSON_NOEXCEPTION=1','-DTROFY_STORE_SESSION_ONLY=1',
        *(['-I',str(generated)] if fixed else []),'-I',str(r/'vendor/trofy-reader'),str(r/'tests/json_numbers.cpp'),str(r/'native/persistent_store.cpp'),
        *([str(out/'json_number.o'),str(out/'dtoa.c.o')] if fixed else []),
        '-Wl,--wrap=strtod','-Wl,--wrap=localeconv','-pthread','-lm','-o',str(binary)]
    subprocess.run(command,check=True)
    def no_core():resource.setrlimit(resource.RLIMIT_CORE,(0,0))
    result=subprocess.run([str(binary),*(['reproduce'] if not fixed else [])],capture_output=True,text=True,timeout=30,preexec_fn=no_core)
    (out/('fixed.log' if fixed else 'before.log')).write_text(result.stdout+result.stderr)
    if fixed:
        print(result.stdout,result.stderr,flush=True);assert result.returncode==0
    else:
        assert result.returncode==-6 and 'endptr == token_buffer.data() + token_buffer.size()' in result.stderr,result.stderr
        print('REPRODUCED: unmodified scanner + bad libc mock aborts on scan_number/endptr',flush=True)
(out/'results.json').write_text(json.dumps({'reproduced_original_assertion':True,'fixed_passed':True,'decimal_roundtrips':10000,'concurrent_parses':4000,'header':evidence},indent=2)+'\n')

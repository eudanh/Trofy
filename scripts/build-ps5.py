"""Build Trofy with a minimal read-only host. Run under Linux/WSL.

The PS5 React checkout supplies pinned render/input/build dependencies only.
The checkout belongs to Trofy under vendor/. All outputs live in this project.
Only fixed loopback IPC to an existing reader loader; no external network,
installer, archive, elevation or browser-capture code is linked.
"""
import argparse, hashlib, io, json, os, re, shlex, shutil, subprocess, sys, tarfile, zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--framework',type=Path,default=ROOT/'vendor/ps5-react')
parser.add_argument('--llvm',type=Path,default=Path('/usr/lib/llvm-18/bin'))
parser.add_argument('--incremental',action='store_true',help='Reuse pinned framework objects/tools; always rebuild Trofy and generated objects')
parser.add_argument('--local-reader',action='store_true',help='Include reviewed one-shot local reader; hardware validation pending')
args=parser.parse_args()
framework=args.framework.resolve()
if not framework.is_relative_to(ROOT/'vendor'):
    raise RuntimeError('Use the independent framework checkout under Trofy/vendor')
sys.dont_write_bytecode=True
from framework_source import prepare_framework
prepare_framework(ROOT,framework)
from build_inputs import prepare_build_inputs
prepare_build_inputs(ROOT,framework)
sys.path.insert(0,str(framework/'tools'))
import common
from exfat_image import build_image
from payload_audit import verify_sdk, audit_reader
from json_native import prepare_native_json
from presentation_assets import presentation_files
subprocess.run([sys.executable,ROOT/'scripts/prepare-reader.py'],check=True)
subprocess.run([sys.executable,ROOT/'scripts/prepare-image-codecs.py'],check=True)
reader=ROOT/'vendor/trofy-reader'
reader_lock=json.loads((ROOT/'scripts/reader-dependencies.json').read_text())
version=json.loads((ROOT/'package.json').read_text())['version']
def source_inventory():
    inputs=[p for base in ('trofy','native','scripts') for p in sorted((ROOT/base).rglob('*'))
            if p.is_file() and p.suffix!='.pyc' and '__pycache__' not in p.parts]
    inputs += [ROOT/name for name in ('package.json','package-lock.json','web/controller.ts', 'docs/images/trofy-logo.png','THIRD_PARTY_NOTICES.md')]
    return {str(p.relative_to(ROOT)):common.digest(p) for p in inputs}
source_inputs=source_inventory()

build=ROOT/'output/native-build';build.mkdir(parents=True,exist_ok=True)
deps=framework/'.deps';er=deps/'embeddedReact';hui=deps/'platform';sdk=deps/'sdk/ps5-payload-sdk'
gl=deps/'ps5-opengl-sdk-1.0.0/sdk';llvm=args.llvm
config=json.loads((ROOT/'trofy/app.json').read_text(encoding='utf-8-sig'))
assert config['filesystemAccess']=='sandbox' and not config['networking']
env={**os.environ,'LLVM_CONFIG':str(llvm/'llvm-config'),'PS5_CLANG':str(llvm/'clang'),'PS5_PAYLOAD_SDK':str(sdk),'USE_CCACHE':'0'}

def run(command,name,cwd=None):
    # All app-owned/generated objects are rebuilt even in incremental mode.
    # Unmodified, pinned dependencies may be reused after source/lock checks.
    reusable={'native-tool','libc-tool','libc','libc-self','renderer-config','renderer',
              *('compile-'+str(i) for i in (2,3,4,5,8,9,10,11,14,15,17,18))}
    if args.incremental and name in reusable:
        output=Path(command[-1]) if name not in ('renderer-config','renderer') else cross/'liber-software.a'
        if output.exists() and (build/(name+'.log')).exists():return
    print('Building:',name,flush=True)
    with (build/(name+'.log')).open('w') as out:
        result=subprocess.run([str(x) for x in command],env=env,cwd=cwd,stdout=out,stderr=subprocess.STDOUT)
    if result.returncode:
        print((build/(name+'.log')).read_text()[-8000:])
        raise RuntimeError(name+' failed')

generated=build/'generated';generated.mkdir(exist_ok=True)
native_json=build/'native-json'
native_json_receipt=prepare_native_json(ROOT,native_json)
common.generated_config(config,generated)
# All dependencies belong to the Trofy checkout, downloaded from pinned public sources.
if args.incremental and (framework/'.git').exists():
    subprocess.run(['git','-C',str(framework),'diff','--quiet','HEAD'],check=True)
    # The framework deliberately patches its pinned dependencies. Its
    # dependency() verifier below checks the exact approved patch stack;
    # comparing those patched trees directly to HEAD would reject them.
for name in ('embeddedReact','platform','quickjsSource'):
    common.dependency(name,deps/name)
    revision=subprocess.check_output(['git','-C',str(deps/name),'rev-parse','HEAD'],text=True).strip()
    if revision!=common.LOCK[name]['revision']:raise RuntimeError('Unexpected dependency revision: '+name)
if not (sdk/'bin/prospero-lld').exists():
    archive=common.fetch(common.LOCK['sdk']['url'],deps/'sdk.zip',common.LOCK['sdk']['sha256'])
    with zipfile.ZipFile(archive) as z:z.extractall(deps/'sdk')
    for executable in (sdk/'bin').iterdir():executable.chmod(executable.stat().st_mode|0o111)
if not gl.exists():
    archive=common.fetch('https://github.com/blackbearreloaded/ps5-opengl/releases/download/v1.0.0/ps5-opengl-sdk-1.0.0.tar.gz',deps/'opengl.tar.gz',common.LOCK['ps5OpenGL']['sha256'])
    with tarfile.open(archive) as z:z.extractall(deps,filter='data')
common.verify(gl/'manifest.sha256',common.LOCK['ps5OpenGL']['manifestSha256'])
for line in (gl/'manifest.sha256').read_text().splitlines():
    digest,name=line.split(maxsplit=1);common.verify(gl/name.lstrip('*'),digest)
if not (deps/'libclang_rt.builtins-x86_64.a').exists():
    name=common.LOCK['compilerRt']['package']
    archive=common.fetch('https://apt.llvm.org/jammy/pool/main/l/llvm-toolchain-18/'+name,deps/'compiler-rt.deb',common.LOCK['compilerRt']['sha256'])
    names=subprocess.check_output(['ar','t',str(archive)],text=True).splitlines()
    entry=next(n for n in names if n.startswith('data.tar'))
    raw=subprocess.check_output(['ar','p',str(archive),entry])
    if entry.endswith('.zst'):raw=subprocess.check_output(['zstd','-d','-q','-c'],input=raw)
    with tarfile.open(fileobj=io.BytesIO(raw)) as z:
        member=next(m for m in z.getmembers() if m.name.endswith('/libclang_rt.builtins-x86_64.a'))
        (deps/'libclang_rt.builtins-x86_64.a').write_bytes(z.extractfile(member).read())

# Isolated Node toolchain: never install packages into another app's checkout.
windows_node=bool(shutil.which('node.exe') and shutil.which('wslpath') and shutil.which('cmd.exe')) and not os.environ.get('TROFY_LINUX_NODE')
node_tools=build/('windows-tools' if windows_node else 'linux-tools');node_tools.mkdir(exist_ok=True)
js=er/'bridges/quickjs/js'
for name in ('package.json','package-lock.json'):shutil.copy2(js/name,node_tools/name)
node_path=lambda p:subprocess.check_output(['wslpath','-w',str(p)],text=True).strip() if windows_node else str(p)
if not (node_tools/'node_modules/esbuild').exists():
    run([*(['cmd.exe','/c','npm.cmd'] if windows_node else ['npm']),'ci','--prefix',node_path(node_tools),'--omit=dev','--no-audit','--no-fund'],'node-dependencies',ROOT)
shutil.copytree(js/'assets',node_tools/'assets',dirs_exist_ok=True)
shutil.copytree(js/'src',node_tools/'src',dirs_exist_ok=True)
shutil.copytree(framework/'tools/tailwind',node_tools/'tailwind',dirs_exist_ok=True)
shutil.copy2(framework/'tools/wav.mjs',node_tools/'wav.mjs')
bundler=(framework/'tools/bundle.mjs').read_text()
bundler=bundler.replace("createRequire(resolve(here, 'package.json'))","createRequire(resolve(process.env.TROFY_NODE_TOOLS, 'package.json'))")
bundler=bundler.replace("resolve(here, 'assets/","resolve(process.env.TROFY_NODE_TOOLS, 'assets/")
bundler=bundler.replace("const nodeModules = resolve(here, 'node_modules');","const nodeModules = resolve(process.env.TROFY_NODE_TOOLS, 'node_modules');")
bundler=bundler.replace("resolve(dirname(fileURLToPath(import.meta.url)), '../runtime/js/index.js')","resolve(process.env.TROFY_FRAMEWORK, 'runtime/js/index.js')")
(node_tools/'bundle.mjs').write_text(bundler)
env.update(TROFY_NODE_TOOLS=node_path(node_tools),TROFY_FRAMEWORK=node_path(framework))
if windows_node:env['WSLENV']=env.get('WSLENV','')+':TROFY_NODE_TOOLS:TROFY_FRAMEWORK'
run(['node.exe' if windows_node else 'node',node_path(node_tools/'bundle.mjs'),node_path(er),node_path(ROOT/'trofy'),node_path(generated)],'bundle')

native=hui/'tooling/native'
tool=build/'native-tool'
run([llvm/'clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror',*[native/(n+'.cpp') for n in ('native_app_builder','self_container','elf_object','sce_module_writer')],'-lz','-o',tool],'native-tool')
libc_tool=build/'libc-builder'
run([llvm/'clang++','-std=c++20','-O2','-Wall','-Wextra','-Werror',native/'libc_builder.cpp','-o',libc_tool],'libc-tool')
raw=build/'libc.raw.elf';runtime=build/'libc.prx'
run([libc_tool,native/'runtime/api-surface.txt',native/'runtime/imports.txt',raw],'libc')
common.verify(raw,'8ee6e124993e1af26420cb455890fd002f5d6c7e78883c860ce45734e7d002bb')
run([tool,'self','--sign','--in',raw,'--out',runtime],'libc-self')
common.verify(runtime,common.LOCK['runtimeShim']['sha256'])
cross=build/'renderer'
run([sdk/'bin/prospero-cmake','-S',framework/'native/ps5','-B',cross,f'-DER_ROOT={er}',f'-DFETCHCONTENT_SOURCE_DIR_QUICKJS={deps/"quickjsSource"}','-DCMAKE_BUILD_TYPE=Release'],'renderer-config')
run(['cmake','--build',cross,'--target','er-bridge-quickjs','er-software','-j','4'],'renderer')

# Prefer 512 MiB, with bounded fallback arenas. Image cache adapts to the
# successful arena: 192/128/96 MiB, never consuming the UI's reserved margin.
heap=(hui/'src/runtime/app_heap.c').read_text()
heap,n=re.subn(r'static const size_t hui_heap_sizes\[\] = \{.*?\};','static const size_t hui_heap_sizes[] = {512 * HUI_MIB, 320 * HUI_MIB, 256 * HUI_MIB, 192 * HUI_MIB};',heap,flags=re.S)
if n!=1:raise RuntimeError('Heap source changed; review the budget before building')
(build/'app_heap.c').write_text(heap)
bundle=(generated/'app.bundle.js').read_bytes()
(build/'bundle.c').write_text('const char proof_bundle[] = {'+','.join(map(str,bundle))+',0};\nconst unsigned long proof_bundle_length = '+str(len(bundle))+';\n')
shared=framework/'native/shared'
sources=[ROOT/'native/trofy_host.cpp',ROOT/'native/read_only_api.cpp',framework/'native/ps5/time_compat.c',shared/'gl_presenter.cpp',shared/'js_heap.cpp',shared/'damage_tracker.cpp',generated/'assets.generated.c',build/'bundle.c',hui/'src/platform/ps5/display_egl.cpp',hui/'src/platform/ps5/pad.cpp',hui/'src/platform/ps5/system.cpp',hui/'src/core/input.cpp',build/'app_heap.c',ROOT/'native/runtime_shims.c',native/'app_crt.cpp',native/'app_cpp_runtime.cpp',ROOT/'native/collector.cpp',reader/'sqlite3.c',reader/'sha256.c']
includes=[reader,hui/'src',shared,framework/'native/ps5',generated,gl/'include',er/'engine/include',er/'bridges/quickjs',er/'backends/software',er/'engine/text',deps/'quickjsSource']
sources.extend([ROOT/'native/artwork.cpp',ROOT/'native/startup_artwork.cpp',ROOT/'native/demand_artwork.cpp'])
sources.extend([ROOT/'native/persistent_store.cpp',ROOT/'native/feedback.cpp',hui/'src/audio/mixer.cpp',hui/'src/platform/ps5/audio_out.cpp'])
sources.append(ROOT/'native/json_number.c')
definitions=next(line.split('=',1)[1] for line in (cross/'bridge/engine/CMakeFiles/embedded-react.dir/flags.make').read_text().splitlines() if line.startswith('C_DEFINES ='))
objects=[]
for i,source in enumerate(sources):
    obj=build/f'{i}-{source.name}.o';cpp=source.suffix in ('.cpp','.cc')
    command=['sh',hui/'tooling/prospero-clang18',*(['-std=c++20','-fno-exceptions','-fno-rtti'] if cpp else ['-std=c11']),'-O2','-Wall','-Wextra','-Werror','-DPROSPERO=1','-DGL_GLEXT_PROTOTYPES=1',*shlex.split(definitions),'-I',native_json,*[flag for p in includes for flag in ('-I',p)],'-c',source,'-o',obj]
    if source.name in ('collector.cpp','demand_artwork.cpp','persistent_store.cpp'):
        command.insert(3,'-DJSON_NOEXCEPTION=1')
        if args.local_reader:command.insert(3,'-DTROFY_LOCAL_READER=1')
    if source.name=='persistent_store.cpp':
        command.insert(3,'-DTROFY_STORE_SESSION_ONLY=1')
        if args.local_reader:command.insert(3,'-DTROFY_REMOTE_STORE=1')
    if source.name=='sqlite3.c':
        command.remove('-Werror')
        command[3:3]=['-DSQLITE_THREADSAFE=1','-DSQLITE_TEMP_STORE=3','-DSQLITE_OMIT_WAL','-DSQLITE_OMIT_LOAD_EXTENSION','-DSQLITE_DEFAULT_MEMSTATUS=0']
    run(command,f'compile-{i}');objects.append(obj)
    if source.name in ('collector.cpp','persistent_store.cpp'):
        numeric_symbols=subprocess.check_output([llvm/'llvm-nm','--undefined-only',obj],text=True)
        if re.search(r'\bstrtod\s*$',numeric_symbols,re.M) or 'trofy_json_strtod' not in numeric_symbols:
            raise RuntimeError('Native JSON still depends on libc decimal conversion: '+source.name)

if args.local_reader:
    # Keep the SDK startup exception tied to the reviewed official bytes.
    sdk_evidence=verify_sdk(sdk,deps/'sdk.zip')
    payload_objects=[]
    for source in (ROOT/'native/collector.cpp',ROOT/'native/reader_payload.cpp',ROOT/'native/payload_barriers.c',ROOT/'native/artwork.cpp',ROOT/'native/persistent_store.cpp',ROOT/'native/store_syscalls.c'):
        obj=build/('payload-'+source.name+'.o');cpp=source.suffix=='.cpp'
        run(['sh',hui/'tooling/prospero-clang18',*(['-std=c++20','-fno-exceptions','-fno-rtti'] if cpp else ['-std=c11']),
             '-O2','-Wall','-Wextra','-Werror','-DTROFY_READER_PAYLOAD=1','-DTROFY_DISK_HELPER=1','-DJSON_NOEXCEPTION=1',
             '-I',reader,'-I',ROOT/'native','-c',source,'-o',obj],'payload-'+source.name)
        payload_objects.append(obj)
    image_lock=json.loads((ROOT/'scripts/image-dependencies.json').read_text())
    jxr=ROOT/'vendor/trofy-jxrlib'
    for relative,digest in image_lock['jxrlib']['files'].items():common.verify(jxr/relative,digest)
    common.verify(reader/'bcdec.h',image_lock['bcdec']['sha256'])
    jxr_sources=[*('image/sys/'+n+'.c' for n in ('adapthuff','image','strcodec','strPredQuant','strTransform','perfTimerANSI')),
      *('image/decode/'+n+'.c' for n in ('decode','postprocess','segdec','strdec','strInvTransform','strPredQuantDec','JXRTranscode')),
      *('jxrgluelib/'+n+'.c' for n in ('JXRGlue','JXRGlueJxr','JXRGluePFC','JXRMeta'))]
    jxr_includes=[jxr/'common/include',jxr/'image/sys',jxr/'jxrgluelib']
    for relative in jxr_sources:
        source=jxr/relative;obj=build/('jxr-'+source.stem+'.o')
        run(['sh',hui/'tooling/prospero-clang18','-std=c11','-O2','-w','-D__ANSI__','-DNDEBUG','-DDISABLE_PERF_MEASUREMENT',
          '-ffunction-sections','-fdata-sections','-Dmalloc=trofy_codec_malloc','-Dcalloc=trofy_codec_calloc','-Drealloc=trofy_codec_realloc','-Dfree=trofy_codec_free',
          '-include',ROOT/'native/jxr_compat.h',*[flag for p in jxr_includes for flag in ('-I',p)],'-c',source,'-o',obj],'jxr-'+source.stem)
        payload_objects.append(obj)
    for name in ('codec_memory','jxr_image','dds_image'):
        source=ROOT/'native'/(name+'.cpp');obj=build/('payload-'+name+'.o')
        run(['sh',hui/'tooling/prospero-clang18','-std=c++20','-fno-exceptions','-fno-rtti','-O2','-Wall','-Wextra','-Werror',
          '-Wno-ignored-qualifiers','-D__ANSI__','-DNDEBUG','-I',reader,*[flag for p in jxr_includes for flag in ('-I',p)],'-c',source,'-o',obj],'payload-'+name)
        payload_objects.append(obj)
    payload=build/'trofy-reader.elf' 
    payload_wraps=['openat','mkdirat','fstatat','unlinkat','renameat','open','fopen','freopen','fdopen','unlink','remove','rename','mkdir','rmdir','chmod',
                  'fchmod','chown','fchown','truncate','ftruncate','pwrite','write','system','getenv','fork','execve']
    run([sdk/'bin/prospero-clang++','-fno-exceptions','-fno-rtti','-Wl,--gc-sections',
         '-Wl,--undefined=__wrap_fork,--undefined=__wrap_execve','-o',payload,*payload_objects,
         objects[sources.index(reader/'sqlite3.c')],objects[sources.index(reader/'sha256.c')],
         '-lkernel_sys','-lSceUserService',deps/'libclang_rt.builtins-x86_64.a',
         *('-Wl,--wrap='+w for w in payload_wraps)],'payload-link')
    payload_review,payload_symbols=audit_reader(llvm/'llvm-nm',payload,payload_objects,sdk_evidence)
    payload_dynamic=subprocess.check_output([llvm/'llvm-readelf','--dynamic',payload],text=True)
    if 'sceSystemServiceParamGetInt' in payload_symbols or 'libSceSystemService' in payload_dynamic:
        raise RuntimeError('Language dependency escaped into the reader helper')
    (build/'payload-audit.log').write_text(payload_symbols)
    (build/'payload-review.json').write_text(json.dumps(payload_review,indent=2))
    raw_payload=payload.read_bytes()
    if len(raw_payload)>6*1024*1024:raise RuntimeError('Reader payload exceeds upload budget')
    embedded=build/'reader-embedded.c'
    embedded.write_text('const unsigned char trofy_reader_elf[]={'+','.join(map(str,raw_payload))+'};\nconst unsigned long trofy_reader_elf_size='+str(len(raw_payload))+';\n')
    for source in (ROOT/'native/reader_broker.cpp',embedded):
        obj=build/(source.name+'.o');cpp=source.suffix=='.cpp'
        run(['sh',hui/'tooling/prospero-clang18',*(['-std=c++20','-fno-exceptions','-fno-rtti'] if cpp else ['-std=c11']),
             '-O2','-Wall','-Wextra','-Werror','-c',source,'-o',obj],'compile-'+source.name)
        objects.append(obj)
libs=sdk/'target/lib';agc=[gl/'lib/libSceAgc.so',gl/'lib/libSceAgcDriver.so']
pie=build/'trofy-pie.elf';elf=build/'eboot.elf'
wraps=['malloc','calloc','realloc','free','posix_memalign','malloc_usable_size','sceSystemServiceHideSplashScreen','sceKernelDebugOutText','open','fopen','freopen','unlink','remove','rename','mkdir','rmdir','chmod','truncate','ftruncate','getenv','system','fdopen','write','pwrite','fchmod','fchown','chown']
run([sdk/'bin/prospero-lld','-L',libs,'-T',native/'ps5-pie.ld','--eh-frame-hdr','--version-script',native/'app-symbols.map','-e','_start','-o',pie,*[f'--wrap={w}' for w in wraps],'--undefined=ps5_agc_gate2_run',*objects,'--start-group',cross/'liber-software.a',cross/'bridge/liber-bridge-quickjs.a',cross/'bridge/engine/libembedded-react.a',cross/'_deps/quickjs-build/libqjs.a',gl/'lib/libPS5OpenGL.a',libs/'libunwind.a',libs/'libc++abi.a',libs/'libc++.a',deps/'libclang_rt.builtins-x86_64.a','--end-group','--as-needed',*agc,*sorted(libs.glob('*.so'))],'link')
run([tool,'link','--in',pie,'--out',elf,'--stub-dir',libs,*[flag for p in agc for flag in ('--stub',p)],'--module-sdk','0x02000009','--companion-sdk','0x08050001','--file-name','eboot.elf'],'sce-link')
package=ROOT/'dist/ps5'/config['titleId'];(package/'sce_sys').mkdir(parents=True,exist_ok=True);(package/'sce_module').mkdir(exist_ok=True)
run([tool,'self','--sign','--in',elf,'--out',package/'eboot.bin','--magic','0x1D3D154F'],'eboot-self')
shutil.copy2(runtime,package/'sce_module/libc.prx')
param=json.loads((hui/'sce_sys/param.json').read_text())
param.update(titleId=config['titleId'],conceptId=config['titleId'][4:],contentId=config['contentId'],contentVersion=config['version'])
param['localizedParameters']['en-US']['titleName']='Trofy'
(package/'sce_sys/param.json').write_text(json.dumps(param,indent=2))
art_files=presentation_files(ROOT/'trofy/sce_sys')
# Remove obsolete presentation PNGs from local staging only.
for obsolete in ('pic0.png','pic1.png'):
    staged=package/'sce_sys'/obsolete
    if staged.is_file():staged.unlink()
for art in art_files:shutil.copy2(art,package/'sce_sys'/art.name)
notices=package/'notices';notices.mkdir(exist_ok=True)
for name,source in {'Trofy-LICENSE':ROOT/'LICENSE','Trofy-AUTHORS':ROOT/'NOTICE','Trofy-NOTICES':ROOT/'THIRD_PARTY_NOTICES.md','PS5-React-LICENSE':framework/'LICENSE','PS5-React-ATTRIBUTION':framework/'LICENSE-ATTRIBUTION','Embedded-React-LICENSE':er/'LICENSE','Embedded-React-Engine-LICENSE':er/'engine/LICENSE','PS5-UI-LICENSE':hui/'LICENSE','QuickJS-LICENSE':deps/'quickjsSource/LICENSE','PS5-OpenGL-LICENSE':gl.parent/'LICENSE','PS5-OpenGL-NOTICES':gl.parent/'THIRD_PARTY_NOTICES.md','Inter-LICENSE':hui/'assets/fonts/Inter-LICENSE.txt','art-sources.json':ROOT/'trofy/assets/sources.json'}.items():shutil.copy2(source,notices/name)
if (gl.parent/'LICENSES').exists():shutil.copytree(gl.parent/'LICENSES',notices/'OpenGL',dirs_exist_ok=True)
shutil.copy2(reader/'JSON-LICENSE',notices/'JSON-LICENSE')
shutil.copy2(ROOT/'vendor/trofy-jxrlib/LICENSE',notices/'JXR-LICENSE')
shutil.copy2(reader/'bcdec.h',notices/'BCDEC-LICENSE-SOURCE')
shutil.copy2(reader/'README.md',notices/'SHA256-PUBLIC-DOMAIN')
for dependency in ('react','react-dom','scheduler'):
    shutil.copy2(ROOT/'node_modules'/dependency/'LICENSE',notices/(dependency.upper()+'-LICENSE'))
(notices/'SQLITE-PUBLIC-DOMAIN').write_text('SQLite 3.54.0 is public domain: https://sqlite.org/copyright.html\n')
(notices/'STB-IMAGE-LICENSE').write_text((reader/'stb_image.h').read_text().split('ALTERNATIVE A - MIT License',1)[1].split('ALTERNATIVE B',1)[0])
run([tool,'self','--inspect','--file',package/'eboot.bin'],'inspect-self')
# Audit named imports before SCE conversion replaces them with opaque NIDs.
run([llvm/'llvm-readelf','--dyn-syms',pie],'import-audit')
audit=(build/'import-audit.log').read_text()
language_imports=[line for line in audit.splitlines() if ' UND ' in line and line.endswith('sceSystemServiceParamGetInt')]
if len(language_imports)!=1 or ' WEAK ' in language_imports[0]:
    raise RuntimeError('System language must use a resolved native app import, not an unresolved weak symbol')
for forbidden in ('sceKernelOpen','sceKernelUnlink','sceKernelRename','sceAppInstUtil','sceNetBind','sceNetListen','sceKernelMprotect','ptrace','arc4random_buf'):
    if forbidden in audit:raise RuntimeError('Unexpected native capability: '+forbidden)
for line in audit.splitlines():
    if ' UND ' in line and re.search(r'\b(fopen|freopen|unlink|remove|rename|mkdir|rmdir|chmod|fchmod|fchown|chown|truncate|ftruncate|system|fdopen|pwrite|write|openat|mkdirat|fstatat|renameat|unlinkat)\s*$',line):
        raise RuntimeError('Unexpected unguarded file import: '+line)
# __real_write exists only in the reviewed, descriptor-confined owned store.
for source in sources:
    if source.is_relative_to(ROOT/'native') and source.is_file() and source.suffix in ('.cpp','.c') and source.name!='persistent_store.cpp' and '__real_write' in source.read_text():
        raise RuntimeError('Owned-store write bypass escaped its reviewed module: '+str(source))
if source_inventory()!=source_inputs:
    raise RuntimeError('Trofy sources changed during compilation; rebuild from a stable source snapshot')
receipt={'app':'Trofy','version':version,'hardware_tested':False,'initial_test_reference_firmware':'13.60','hardware_validated_firmwares':[],'firmware_policy':'capability-and-format-based; no exact-version gate','loader_target':'ShadowMountPlus + kstuff Lite','native_capabilities':['current-user-name','graphics','controller','app-exit','bounded-read-only-local-data'],'managed_heap_limit_MiB':320,'managed_heap_fallbacks_MiB':[256,192],'quickjs_limit_MiB':24,'statistics_collector':'bounded startup index + on-demand foreground metadata; hardware untested','network':False,'files':{str(p.relative_to(package)):common.digest(p) for p in sorted(package.rglob('*')) if p.is_file()},'app_sources':source_inputs,'dependencies':common.LOCK,'reader_dependencies':reader_lock}
receipt['original_images']={'strategy':'native-resolution on demand; one retained home hero','pixel_cache_MiB':192,'pixel_cache_fallbacks_MiB':[128,96],'transport_budget_MiB':96,'asset_slots':192,'peek_cached_sources':True,'bounded_cover_prefetch':True,'small_image_batch':4,'metadata_cache_MiB_estimate':2,'decoder_quota_MiB':80,'video_playback':False,'input_limits':{'source_MiB':16,'pixels':8388608},'dependencies':json.loads((ROOT/'scripts/image-dependencies.json').read_text())}
receipt['local_reader']={'enabled':True,'destination':'127.0.0.1:9021','uses_existing_loader':True,'one_shot':True,'sdk_process_permissions_changed':True,'trofy_app_permissions_changed':False,'payload_sha256':common.digest(payload),'payload_bytes':len(raw_payload),'main_expiry_seconds':5,'sdk_review':payload_review} if args.local_reader else {'enabled':False,'reason':'Not requested for this build'}
receipt['loader_loopback_ipc']=args.local_reader
receipt['owned_store']={'enabled':args.local_reader,'mode':'descriptor-confined-one-shot-helper' if args.local_reader else 'session-only','root':'/data/trofy','profile_quota_MiB':256,'cover_quota_MiB':248,'index_limit_MiB':4,'preferences_limit_bytes':4096,'preference_debounce_ms':350,'bounded_transport_retries':2,'sdk_error_adapter':'carry-to-errno; payload owned-store only','native_title_filesystem':False,'fallback':'session RAM','sources_read_only':True,'permission_changes':False}
receipt['hidden_games']={'button':'square','restore':'settings','preferences_only':True,'limit':200,'source_deletion':False}
receipt['ui_feedback']={'sounds':5,'haptics':5,'max_weak_motor':0.10,'strong_motor':0,'optional_cover_light':True,'hardware_tested':False}
receipt['fatal_diagnostics']={'assertion_details':True,'fields':['file','line','function','condition','caller'],'notification':'optional weak export; checked before call','writes_files':False,'assertions_disabled':False}
receipt['native_json']=native_json_receipt
(package.parent/f'Trofy-{version}.receipt.json').write_text(json.dumps(receipt,indent=2))
with zipfile.ZipFile(package.parent/f'Trofy-{version}-folder.zip','w',zipfile.ZIP_DEFLATED) as archive:
    for p in package.rglob('*'):
        if p.is_file():archive.write(p,p.relative_to(package.parent))
build_image(package,package.parent/f"Trofy-{config['titleId']}-{version}.exfat")
print('Trofy native package ready:',package.parent,flush=True)

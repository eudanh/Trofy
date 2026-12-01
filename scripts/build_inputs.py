"""Restore licensed, pinned build inputs whose original host is unavailable."""
from pathlib import Path
import hashlib,json,os,shutil,subprocess,urllib.request

def prepare_build_inputs(root,framework):
    root,framework=Path(root),Path(framework)
    lock=json.loads((root/'scripts/build-inputs-lock.json').read_text(encoding='utf-8'))
    cache=root/'output/build-inputs';cache.mkdir(parents=True,exist_ok=True)
    deps=framework/'.deps';deps.mkdir(parents=True,exist_ok=True)
    def digest(path):
        with path.open('rb') as stream:return hashlib.file_digest(stream,'sha256').hexdigest()
    def asset(item):
        filename=item['filename']
        if Path(filename).name!=filename:raise RuntimeError('Invalid build input filename')
        target=cache/filename
        if not target.exists():
            if os.environ.get('GH_TOKEN'):
                subprocess.run(['gh','release','download',lock['release_tag'],'--repo',lock['repository'],
                    '--pattern',filename,'--dir',str(cache)],check=True)
            else:
                url=f'https://github.com/{lock["repository"]}/releases/download/{lock["release_tag"]}/{filename}'
                with urllib.request.urlopen(url,timeout=120) as source,target.open('wb') as out:
                    shutil.copyfileobj(source,out)
        if digest(target)!=item['sha256']:
            raise RuntimeError('Build input checksum mismatch: '+filename)
        return target
    platform=deps/'platform'
    if not platform.exists():
        bundle=asset(lock['assets']['platform'])
        subprocess.run(['git','clone',str(bundle),str(platform)],check=True)
        subprocess.run(['git','-C',str(platform),'remote','set-url','origin',lock['assets']['platform']['upstream']],check=True)
    actual=subprocess.check_output(['git','-C',str(platform),'rev-parse','HEAD'],text=True).strip()
    if actual!=lock['assets']['platform']['revision']:raise RuntimeError('Unexpected platform revision')
    gl=deps/'opengl.tar.gz'
    if not (deps/'ps5-opengl-sdk-1.0.0/sdk').exists():
        if not gl.exists():shutil.copyfile(asset(lock['assets']['opengl']),gl)
        if digest(gl)!=lock['assets']['opengl']['sha256']:
            raise RuntimeError('OpenGL archive checksum mismatch')

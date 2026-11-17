"""Verify the original licensed framework snapshot, without changing its code."""
from pathlib import Path
import hashlib,json,subprocess,tarfile
def prepare_framework(root,framework):
    root=Path(root);framework=Path(framework)
    lock=json.loads((root/'scripts/framework-lock.json').read_text())
    archive=root/lock['source_archive']
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=lock['archive_sha256']:
        raise RuntimeError('Framework source archive differs from reviewed source')
    with tarfile.open(archive) as source:
        members=source.getmembers()
        if any(Path(m.name).is_absolute() or '..' in Path(m.name).parts or not (m.isfile() or m.isdir()) for m in members):
            raise RuntimeError('Unexpected framework archive entry')
        if not framework.exists():
            framework.mkdir(parents=True)
            source.extractall(framework,filter='data')
        for member in members:
            if member.isfile():
                path=framework/member.name
                if not path.is_file() or path.is_symlink() or hashlib.sha256(path.read_bytes()).digest()!=hashlib.sha256(source.extractfile(member).read()).digest():
                    raise RuntimeError('Framework source changed: '+member.name)
    if (framework/'.git').exists():
        git=['git','-c','safe.directory='+framework.resolve().as_posix(),'-C',str(framework)]
        revision=subprocess.check_output([*git,'rev-parse','HEAD'],text=True).strip()
        if revision!=lock['revision']:raise RuntimeError('Framework revision differs')
        subprocess.run([*git,'diff','--quiet','HEAD'],check=True)

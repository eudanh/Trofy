"""Reject private artifacts and recognizable credentials in the public source tree."""
from pathlib import Path
import re,subprocess

PRIVATE_PARTS={'arquivosps5','av_contents','fixtures','concepts','output','dist','node_modules','vendor','codex-remote-attachments','.codex','.agents','.ssh','.aws','.playwright-cli'}
SECRET=re.compile(r'gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{30,}|sk-(?:proj-)?[A-Za-z0-9_-]{25,}|-----BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY-----')
LOCAL_USER=re.compile(r'(?i)(?:[a-z]:[\\/]+Users[\\/]+|/mnt/[a-z]/Users/|/Users/)(?!ExampleUser(?:[\\/]|\b)|TestUser(?:[\\/]|\b)|Public(?:[\\/]|\b)|Default(?:[\\/]|\b))[A-Za-z0-9_.-]+(?:[\\/][^\s\"\'<>]*)?')
BINARY={'.png','.jpg','.jpeg','.webp','.dds','.ttf','.wav','.gz','.bundle'}

def violations_for(name,raw=b''):
    path=Path(name);parts={p.lower() for p in path.parts};issues=[]
    if parts & PRIVATE_PARTS or path.name.startswith('.env') or path.name in {'.git-credentials','.npmrc','hosts.yml'} or path.suffix.lower() in {'.pem','.pfx','.p12','.key'}:
        issues.append('private artifact')
    if name.startswith('trofy/assets/') and name.endswith('.jpg'):issues.append('unapproved demo artwork')
    if path.suffix.lower() not in BINARY:
        content=raw.decode('utf-8',errors='replace')
        if SECRET.search(content):issues.append('credential-like content')
        if LOCAL_USER.search(content):issues.append('personal local path')
    return issues

def audit(root):
    if (root/'.git').exists():
        names=subprocess.check_output(['git','ls-files','-z'],cwd=root).decode().split('\0')
    else:
        names=[p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file()]
    bad=[]
    for name in filter(None,names):
        for reason in violations_for(name,(root/name).read_bytes()):bad.append(name+': '+reason)
    if bad:raise SystemExit('Private or sensitive files in public tree:\n'+'\n'.join(sorted(set(bad))))
    print('Public source boundaries and credential patterns passed; manual license/content review still required')

if __name__=='__main__':audit(Path(__file__).resolve().parents[1])

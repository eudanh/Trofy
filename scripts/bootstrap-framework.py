"""Fetch pinned public sources on the PC/CI; never contact a console."""
from pathlib import Path
import hashlib,json,subprocess,sys,urllib.request
from framework_source import prepare_framework
from build_inputs import prepare_build_inputs
root=Path(__file__).resolve().parents[1]
lock=json.loads((root/'scripts/framework-lock.json').read_text())
framework=root/'vendor/ps5-react'
prepare_framework(root,framework)
prepare_build_inputs(root,framework)
sys.path.insert(0,str(framework/'tools'))
import common
for name in ('embeddedReact','platform','quickjsSource'):common.dependency(name,framework/'.deps'/name)
review_lock=json.loads((root/'scripts/sdk-review-lock.json').read_text())
target=root/'vendor/trofy-sdk-review';target.mkdir(parents=True,exist_ok=True)
for name,sha in review_lock['files'].items():
    path=target/name
    if not path.exists():
        raw=urllib.request.urlopen('https://raw.githubusercontent.com/ps5-payload-dev/sdk/v0.42/crt/'+name,timeout=30).read()
        if hashlib.sha256(raw).hexdigest()!=sha:raise RuntimeError('SDK review hash mismatch: '+name)
        path.write_bytes(raw)
    if hashlib.sha256(path.read_bytes()).hexdigest()!=sha:raise RuntimeError('SDK review changed: '+name)
print('Pinned framework and SDK review sources verified')

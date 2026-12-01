"""Create an audited native-only JSON header without modifying the vendor copy."""
from pathlib import Path
import hashlib

UPSTREAM_SHA256='aaf127c04cb31c406e5b04a63f1ae89369fccde6d8fa7cdda1ed4f32dfc5de63'

def prepare_native_json(root: Path, destination: Path):
    original=(root/'vendor/trofy-reader/json.hpp').read_bytes()
    if hashlib.sha256(original).hexdigest()!=UPSTREAM_SHA256:
        raise RuntimeError('JSON upstream source differs from the reviewed input')
    source=original.decode()
    replacements={
        'f = std::strtod(str, endptr);':'f = ::trofy_json_strtod(str, endptr);',
        '''        const auto* loc = localeconv();
        JSON_ASSERT(loc != nullptr);
        return (loc->decimal_point == nullptr) ? '.' : *(loc->decimal_point);''':
        "        return '.'; // JSON tokens always use the RFC 8259 decimal separator."
    }
    for before,after in replacements.items():
        if source.count(before)!=1:
            raise RuntimeError('Native JSON patch no longer matches the reviewed source')
        source=source.replace(before,after)
    source='extern "C" double trofy_json_strtod(const char*,char**);\n'+source
    destination.mkdir(parents=True,exist_ok=True)
    path=destination/'json.hpp'
    path.write_text(source)
    return {'upstream_sha256':UPSTREAM_SHA256,'native_sha256':hashlib.sha256(path.read_bytes()).hexdigest(),
            'scope':'native JSON double conversion and JSON scanner decimal separator only',
            'converter':'pinned QuickJS js_atod; fixed caller-owned scratch; no libc strtod',
            'payload_header_changed':False,'process_locale_changed':False}

"""Copy the approved 512px Trofy icon without regenerating the old design."""
from pathlib import Path
import shutil
import struct
root=Path(__file__).resolve().parents[1]
source=root/'trofy/assets/trofy-icon.png'
data=source.read_bytes()
if data[:8]!=b'\x89PNG\r\n\x1a\n' or struct.unpack('>II',data[16:24])!=(512,512):
    raise RuntimeError('Approved icon must be a 512 x 512 PNG')
target=root/'trofy/sce_sys/icon0.png'
shutil.copyfile(source,target)
print(target)

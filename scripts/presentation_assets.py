"""Validate package-local PS5 artwork before packaging. No console access."""
from pathlib import Path
import struct

BACKGROUND_SIZE=(3840,2160)

def validate_dds(path):
    data=Path(path).read_bytes()
    if len(data)<148 or data[:4]!=b'DDS ':
        raise ValueError('Missing DDS header: '+str(path))
    header=struct.unpack_from('<31I',data,4)
    dx10=struct.unpack_from('<5I',data,128)
    width,height=header[3],header[2]
    expected=((width+3)//4)*((height+3)//4)*16
    if (header[0]!=124 or (width,height)!=BACKGROUND_SIZE or header[4]!=expected
        or header[5]!=0 or header[6]!=1 or header[18]!=32 or header[19]!=4
        or data[84:88]!=b'DX10' or header[26]!=0x1000 or header[27]!=0
        or dx10!=(98,3,0,1,3) or len(data)!=148+expected):
        raise ValueError('Expected single-surface 3840x2160 BC7_UNORM DX10 DDS: '+str(path))
    return path

def presentation_files(directory):
    directory=Path(directory)
    icon=directory/'icon0.png'
    data=icon.read_bytes()
    if data[:8]!=b'\x89PNG\r\n\x1a\n' or len(data)<24 or struct.unpack_from('>II',data,16)!=(512,512):
        raise ValueError('Expected 512x512 PNG icon')
    menu=directory/'pic0.dds'
    launch=directory/'pic1.dds'
    return [icon,validate_dds(menu),validate_dds(launch)]

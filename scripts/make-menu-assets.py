"""Convert approved source art to package DDS textures on the PC only.

Requires ffmpeg and ispc_texcomp==1.0.1 (optional local --encoder-path).
The build consumes validated pre-generated DDS files; no encoder on the PS5.
"""
from pathlib import Path
import argparse,hashlib,importlib,json,shutil,struct,subprocess,sys
from presentation_assets import validate_dds

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--ffmpeg',default=shutil.which('ffmpeg'))
parser.add_argument('--encoder-path',type=Path)
args=parser.parse_args()
if args.encoder_path:sys.path.insert(0,str(args.encoder_path.resolve()))
encoder=importlib.import_module('ispc_texcomp')
if encoder.__version__!='1.0.1':raise RuntimeError('Use pinned ispc_texcomp 1.0.1')
if not args.ffmpeg:raise RuntimeError('ffmpeg is required')
out=root/'output/branding';out.mkdir(parents=True,exist_ok=True)
width,height=3840,2160
records=[]
for source,name in [(root/'trofy/sce_sys/pic0.png','pic0.dds'),(root/'trofy/assets/trofy-launch.png','pic1.dds')]:
    # Resolution/format conversion only; approved composition is preserved.
    raw=out/(name+'.rgba')
    subprocess.run([args.ffmpeg,'-hide_banner','-loglevel','error','-y','-i',str(source),
        '-vf',f'scale={width}:{height}:flags=lanczos,format=rgba','-frames:v','1','-f','rawvideo',str(raw)],check=True)
    pixels=raw.read_bytes()
    if len(pixels)!=width*height*4:raise RuntimeError('Unexpected pixel buffer size')
    surface=encoder.RGBASurface(pixels,width,height,width*4)
    blocks=encoder.compress_blocks_bc7(surface,encoder.BC7EncSettings.from_profile('slow'))
    if len(blocks)!=width*height:raise RuntimeError('Unexpected BC7 block size')
    header=struct.pack('<31I',124,0x81007,height,width,len(blocks),0,1,
        *([0]*11),32,4,int.from_bytes(b'DX10','little'),0,0,0,0,0,0x1000,0,0,0,0)
    data=b'DDS '+header+struct.pack('<5I',98,3,0,1,3)+blocks
    target=root/'trofy/sce_sys'/name
    temporary=target.with_suffix('.dds.part');temporary.write_bytes(data)
    validate_dds(temporary);temporary.replace(target)
    records.append({'file':str(target.relative_to(root)),'source':str(source.relative_to(root)),
        'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data),'format':'BC7_UNORM','size':[width,height]})
    raw.unlink()
    print('Converted and validated:',target)
(out/'dds-conversion.json').write_text(json.dumps({'encoder':'ispc_texcomp 1.0.1','files':records},indent=2)+'\n')

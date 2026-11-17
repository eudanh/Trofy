// GPL-3.0-or-later. JPEG XR calls Microsoft jxrlib (BSD-2-Clause).
// HDR color conversion follows ST.2084 and the BT.2020 -> BT.709 matrix.
// No resize, re-encoding, file/cache APIs or access to console services.
#include "jxr_image.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstring>
extern "C" {
#include "JXRGlue.h"
}
#undef min
#undef max
#ifdef TROFY_CODEC_DIAGNOSTIC
#include <cstdio>
#define JXR_CHECK(call) do {auto rc=(call);if(rc!=WMP_errSuccess){fprintf(stderr,"JXR phase %d error %d\n",__LINE__,int(rc));return false;}} while(0)
#else
#define JXR_CHECK(call) do {if((call)!=WMP_errSuccess)return false;} while(0)
#endif
namespace trofy {
namespace {
struct ReadStream {WMPStream stream{};bool lookahead=false;};
ERR stream_close(WMPStream**){return WMP_errSuccess;}
Bool stream_end(WMPStream* stream){return stream->state.buf.cbCur>=stream->state.buf.cbBuf;}
ERR stream_read(WMPStream* stream,void* out,size_t bytes){
    auto& b=stream->state.buf;bool peek=reinterpret_cast<ReadStream*>(stream)->lookahead;
    if(b.cbCur>b.cbBuf||bytes>b.cbBuf-b.cbCur){
        // jxrlib entropy readers fetch fixed 4/8 KiB blocks past a validated
        // end of stream. Supply zero guard bytes, never access past the file.
        if(!peek||bytes>8192||b.cbCur>b.cbBuf+8192||bytes>b.cbBuf+8192-b.cbCur)return WMP_errFileIO;
        size_t available=b.cbCur<b.cbBuf?std::min(bytes,b.cbBuf-b.cbCur):0;
        if(available)std::memcpy(out,b.pbBuf+b.cbCur,available);
        std::memset(static_cast<unsigned char*>(out)+available,0,bytes-available);
    }else std::memcpy(out,b.pbBuf+b.cbCur,bytes);
    b.cbCur+=bytes;return WMP_errSuccess;
}
ERR stream_write(WMPStream*,const void*,size_t){return WMP_errFileIO;}
ERR stream_seek(WMPStream* stream,size_t offset){
    auto& b=stream->state.buf;
    if(offset>b.cbBuf+(reinterpret_cast<ReadStream*>(stream)->lookahead?8192:0))return WMP_errFileIO;
    b.cbCur=offset;return WMP_errSuccess;
}
ERR stream_position(WMPStream* stream,size_t* out){*out=stream->state.buf.cbCur;return WMP_errSuccess;}
bool container_complete(const std::vector<unsigned char>& b){
    auto u16=[&](size_t at){return unsigned(b[at])|unsigned(b[at+1])<<8;};
    auto u32=[&](size_t at){return unsigned(b[at])|unsigned(b[at+1])<<8|unsigned(b[at+2])<<16|unsigned(b[at+3])<<24;};
    size_t at=u32(4);if(at>b.size()-2)return false;
    unsigned n=u16(at);if(!n||n>256||2+size_t(n)*12+4>b.size()-at)return false;
    unsigned offset=0,length=0,alpha=0,alpha_size=0;
    for(unsigned i=0;i<n;i++){
        size_t p=at+2+i*12;unsigned tag=u16(p);
        if(tag<0xbcc0||tag>0xbcc3)continue;
        if(u16(p+2)!=4||u32(p+4)!=1)return false;
        auto value=u32(p+8);
        if(tag==0xbcc0)offset=value;if(tag==0xbcc1)length=value;
        if(tag==0xbcc2)alpha=value;if(tag==0xbcc3)alpha_size=value;
    }
    // PS5 BGRA samples store the absolute end offset in bcc3.
    if(alpha&&alpha_size==b.size()&&alpha<alpha_size)alpha_size-=alpha;
    return offset&&length&&offset<=b.size()&&length<=b.size()-offset
        &&((!alpha&&!alpha_size)||(alpha&&alpha_size&&alpha<=b.size()&&alpha_size<=b.size()-alpha));
}
float pq(unsigned code){
    float p=std::pow(code/1023.0f,1.0f/78.84375f);
    return 125.0f*std::pow(std::max(p-0.8359375f,0.0f)/(18.8515625f-18.6875f*p),1.0f/0.1593017578125f);
}
unsigned srgb(float x){
    if(!(x>0))return 0;if(x>=1)return 255;
    return static_cast<unsigned>((x<=0.0031308f?12.92f*x:1.055f*std::pow(x,1.0f/2.4f)-0.055f)*255+0.5f);
}
struct Decoder {PKImageDecode* value=nullptr;~Decoder(){if(value)value->Release(&value);}};
}
bool original_jxr(const std::vector<unsigned char>& bytes,OriginalImage& result,std::size_t max_pixels,std::size_t* required_pixels){
    result={};
    if(required_pixels)*required_pixels=0;
    if(bytes.size()<40||bytes.size()>original_source_limit||std::memcmp(bytes.data(),"II\xbc\x01",4))return false;
    if(!container_complete(bytes))return false;
    ReadStream bounded;auto& stream=bounded.stream;stream.fMem=TRUE;
    stream.state.buf.pbBuf=const_cast<U8*>(bytes.data());stream.state.buf.cbBuf=bytes.size();
    stream.Close=stream_close;stream.EOS=stream_end;stream.Read=stream_read;stream.Write=stream_write;
    stream.SetPos=stream_seek;stream.GetPos=stream_position;
    Decoder decoder;
    if(PKImageDecode_Create_WMP(&decoder.value)!=WMP_errSuccess||!decoder.value)return false;
    auto d=decoder.value;
    JXR_CHECK(d->Initialize(d,&stream));
    d->fStreamOwner=FALSE;
    // Size, ROI and stride must describe the same native orientation.
    d->WMP.wmiI.oOrientation=O_NONE;
    I32 width=0,height=0;
    if(d->GetSize(d,&width,&height)!=WMP_errSuccess||width<=0||height<=0||width>8192||height>8192
       ||std::size_t(width)*height>original_image_pixels)return false;
    if(required_pixels)*required_pixels=std::size_t(width)*height;
    if(std::size_t(width)*height>max_pixels)return false;
    // Only formats established by local samples or unambiguous SDR formats.
    bool hdr=std::memcmp(&d->guidPixFormat,&GUID_PKPixelFormat32bppRGB101010,sizeof(GUID))==0;
    bool bgr=std::memcmp(&d->guidPixFormat,&GUID_PKPixelFormat24bppBGR,sizeof(GUID))==0;
    bool rgb=std::memcmp(&d->guidPixFormat,&GUID_PKPixelFormat24bppRGB,sizeof(GUID))==0;
    #ifdef TROFY_CODEC_DIAGNOSTIC
    fprintf(stderr,"size %d %d GUID %08x %04x %04x tail %02x hdr=%d\n",width,height,d->guidPixFormat.Data1,d->guidPixFormat.Data2,d->guidPixFormat.Data3,d->guidPixFormat.Data4[7],hdr);
#endif
    bool bgra=std::memcmp(&d->guidPixFormat,&GUID_PKPixelFormat32bppBGRA,sizeof(GUID))==0;
    if(!hdr&&!bgr&&!rgb&&!bgra)return false;
    PKPixelInfo info{};info.pGUIDPixFmt=&d->guidPixFormat;
    if(PixelFormatLookup(&info,LOOKUP_FORWARD)!=WMP_errSuccess)return false;
    d->WMP.wmiSCP.uAlphaMode=bgra?2:0;d->WMP.wmiI.cfColorFormat=info.cfColorFormat;
    d->WMP.wmiI.bdBitDepth=info.bdBitDepth;d->WMP.wmiI.cBitsPerUnit=info.cbitUnit;
    d->WMP.wmiI.cThumbnailWidth=d->WMP.wmiI.cWidth;
    d->WMP.wmiI.cThumbnailHeight=d->WMP.wmiI.cHeight;d->WMP.wmiI.bSkipFlexbits=FALSE;
    d->WMP.wmiI.cROILeftX=0;d->WMP.wmiI.cROITopY=0;
    d->WMP.wmiI.cROIWidth=d->WMP.wmiI.cWidth;d->WMP.wmiI.cROIHeight=d->WMP.wmiI.cHeight;
    d->WMP.wmiI.cPostProcStrength=0;
    result.argb.resize(std::size_t(width)*height);
    PKRect rect{0,0,width,height};
    bounded.lookahead=true;
    auto copy_status=d->Copy(d,&rect,reinterpret_cast<U8*>(result.argb.data()),width*4);
    if(copy_status!=WMP_errSuccess){result={};JXR_CHECK(copy_status);return false;}
    if(hdr){
        std::array<float,1024> lut{};for(unsigned i=0;i<1024;i++)lut[i]=pq(i);
        for(auto& pixel:result.argb){
            float r=lut[(pixel>>20)&1023],g=lut[(pixel>>10)&1023],b=lut[pixel&1023];
            float rr=std::max(0.0f,1.6605f*r-0.5876f*g-0.0728f*b);
            float gg=std::max(0.0f,-0.1246f*r+1.1329f*g-0.0083f*b);
            float bb=std::max(0.0f,-0.0182f*r-0.1006f*g+1.1187f*b);
            float luminance=0.2126f*rr+0.7152f*gg+0.0722f*bb;
            // SDR rendering of HDR, without changing spatial detail. 1000-nit
            // white rolls highlights off; this is a display transform only.
            float scale=(1+luminance/(12.5f*12.5f))/(1+luminance);
            pixel=0xff000000|(srgb(rr*scale)<<16)|(srgb(gg*scale)<<8)|srgb(bb*scale);
        }
    }else if(bgra){
        for(auto& pixel:result.argb){unsigned a=pixel>>24,r=(pixel>>16)&255,g=(pixel>>8)&255,b=pixel&255;
            pixel=(a<<24)|(((r*a+127)/255)<<16)|(((g*a+127)/255)<<8)|((b*a+127)/255);}
    }else{
        for(int y=0;y<height;y++)for(int x=width-1;x>=0;x--){
            auto p=reinterpret_cast<unsigned char*>(result.argb.data()+std::size_t(y)*width)+x*3;
            unsigned r=p[bgr?2:0],g=p[1],b=p[bgr?0:2];
            result.argb[std::size_t(y)*width+x]=0xff000000|(r<<16)|(g<<8)|b;
        }
    }
    result.width=width;result.height=height;return true;
}
}

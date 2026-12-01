// GPL-3.0-or-later. Block decoder: bcdec by Sergii Kudlai (MIT/public domain).
#include "dds_image.hpp"
#include <cstring>
#include <algorithm>
#define BCDEC_IMPLEMENTATION
#define BCDEC_STATIC
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wunused-function"
#include "bcdec.h"
#pragma clang diagnostic pop
namespace trofy {
namespace {unsigned u32(const unsigned char* p){return unsigned(p[0])|unsigned(p[1])<<8|unsigned(p[2])<<16|unsigned(p[3])<<24;}}
bool original_dds(const std::vector<unsigned char>& bytes,OriginalImage& result,std::size_t max_pixels,std::size_t* required_pixels){
    result={};
    if(required_pixels)*required_pixels=0;
    if(bytes.size()<128||bytes.size()>original_source_limit||std::memcmp(bytes.data(),"DDS ",4)
       ||u32(bytes.data()+4)!=124||u32(bytes.data()+76)!=32)return false;
    auto p=bytes.data();unsigned height=u32(p+12),width=u32(p+16),depth=u32(p+24),mips=u32(p+28);
    if(!width||!height||width>8192||height>8192||std::size_t(width)*height>original_image_pixels
       ||depth>1||mips>14||u32(p+112))return false; // No arrays, cubes, volume textures.
    if(required_pixels)*required_pixels=std::size_t(width)*height;
    if(std::size_t(width)*height>max_pixels)return false;
    unsigned format=0;std::size_t offset=128,block_bytes=16;
    auto flags=u32(p+80),fourcc=u32(p+84);
    if(flags&4){
        if(fourcc==0x31545844){format=1;block_bytes=8;} // DXT1
        else if(fourcc==0x33545844)format=2;
        else if(fourcc==0x35545844)format=3;
        else if(fourcc==0x30315844){
            if(bytes.size()<148||u32(p+132)!=3||u32(p+140)!=1||u32(p+136)&4)return false;
            offset=148;auto dxgi=u32(p+128);
            if(dxgi==71||dxgi==72){format=1;block_bytes=8;}
            else if(dxgi==74||dxgi==75)format=2;
            else if(dxgi==77||dxgi==78)format=3;
            else if(dxgi==98||dxgi==99)format=7;
            else return false;
        }else return false;
    }else{
        if(!(flags&64)||u32(p+88)!=32||u32(p+96)!=0x0000ff00
           ||!((u32(p+92)==0x00ff0000&&u32(p+100)==0x000000ff)
                ||(u32(p+92)==0x000000ff&&u32(p+100)==0x00ff0000))
           ||(u32(p+104)!=0&&u32(p+104)!=0xff000000))return false;
        auto count=std::size_t(width)*height;
        auto pitch=(u32(p+8)&8)?u32(p+20):width*4;
        if(pitch<width*4||height>(bytes.size()-offset)/pitch)return false;
        result.argb.resize(count);bool swapped=u32(p+92)==0x000000ff;
        for(std::size_t i=0;i<count;i++){
            auto q=p+offset+(i/width)*pitch+(i%width)*4;unsigned a=u32(p+104)?q[3]:255;
            unsigned r=q[swapped?0:2],g=q[1],b=q[swapped?2:0];
            result.argb[i]=(a<<24)|(((r*a+127)/255)<<16)|(((g*a+127)/255)<<8)|((b*a+127)/255);
        }
        result.width=width;result.height=height;return true;
    }
    auto columns=(width+3)/4,rows=(height+3)/4;
    if(std::size_t(columns)*rows>(bytes.size()-offset)/block_bytes)return false;
    result.argb.resize(std::size_t(width)*height);
    for(unsigned by=0;by<rows;by++)for(unsigned bx=0;bx<columns;bx++){
        alignas(16) unsigned char block[16]{},rgba[64]{};
        std::memcpy(block,p+offset+(std::size_t(by)*columns+bx)*block_bytes,block_bytes);
        if(format==1)bcdec_bc1(block,rgba,16);
        else if(format==2)bcdec_bc2(block,rgba,16);
        else if(format==3)bcdec_bc3(block,rgba,16);
        else bcdec_bc7(block,rgba,16);
        for(unsigned y=0;y<4&&by*4+y<height;y++)for(unsigned x=0;x<4&&bx*4+x<width;x++){
            auto q=rgba+(y*4+x)*4;unsigned a=q[3];
            result.argb[std::size_t(by*4+y)*width+bx*4+x]=(a<<24)|(((q[0]*a+127)/255)<<16)
                |(((q[1]*a+127)/255)<<8)|((q[2]*a+127)/255);
        }
    }
    result.width=width;result.height=height;return true;
}
}

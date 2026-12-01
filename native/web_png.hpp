// GPL-3.0-or-later. Lossless RGB PNG encoder with a single scanline of scratch space.
#pragma once
#include "artwork.hpp"
#include <array>
#include <vector>

namespace trofy {
inline void png_u32(std::vector<unsigned char>& bytes,std::uint32_t value){
    for(int shift=24;shift>=0;shift-=8)bytes.push_back(static_cast<unsigned char>(value>>shift));
}
inline void png_finish_chunk(std::vector<unsigned char>& bytes) {
    static constexpr auto table=[]{
        std::array<std::uint32_t,256> values{};
        for(unsigned i=0;i<values.size();i++){
            auto value=i;
            for(int bit=0;bit<8;bit++)value=(value>>1)^((value&1)?0xedb88320u:0);
            values[i]=value;
        }
        return values;
    }();
    std::uint32_t crc=0xffffffffu;
    for(std::size_t i=4;i<bytes.size();i++)crc=(crc>>8)^table[(crc^bytes[i])&255];
    png_u32(bytes,~crc);
}
inline std::uint64_t web_png_size(const OriginalImage& image) {
    // Signature, IHDR, IEND, zlib framing, and one stored DEFLATE block per row.
    return 51+std::uint64_t(image.height)*(18+3*image.width);
}
template<class Sink> bool write_web_png(const OriginalImage& image,Sink sink) {
    if(!image.width||image.width>8192||!image.height||image.height>8192
       ||image.argb.size()!=std::size_t(image.width)*image.height)return false;
    constexpr unsigned char signature[]={137,80,78,71,13,10,26,10};
    if(!sink(signature,sizeof signature))return false;
    std::vector<unsigned char> bytes;
    bytes.reserve(24+3*image.width);
    const auto begin=[&](unsigned length,const char* type){
        bytes.clear();png_u32(bytes,length);bytes.insert(bytes.end(),type,type+4);
    };
    const auto send=[&]{png_finish_chunk(bytes);return sink(bytes.data(),bytes.size());};
    begin(13,"IHDR");png_u32(bytes,image.width);png_u32(bytes,image.height);
    bytes.insert(bytes.end(),{8,2,0,0,0});
    if(!send())return false;
    unsigned a=1,b=0;
    const unsigned row_size=1+3*image.width;
    const auto add=[&](unsigned char value){bytes.push_back(value);a=(a+value)%65521;b=(b+a)%65521;};
    for(unsigned y=0;y<image.height;y++){
        const bool first=y==0,last=y+1==image.height;
        begin(5+row_size+(first?2:0)+(last?4:0),"IDAT");
        if(first)bytes.insert(bytes.end(),{0x78,0x01});
        const auto inv=static_cast<unsigned short>(~row_size);
        bytes.insert(bytes.end(),{static_cast<unsigned char>(last),static_cast<unsigned char>(row_size),
            static_cast<unsigned char>(row_size>>8),static_cast<unsigned char>(inv),static_cast<unsigned char>(inv>>8)});
        add(0);
        for(unsigned x=0;x<image.width;x++){
            const auto pixel=image.argb[std::size_t(y)*image.width+x];
            add(pixel>>16);add(pixel>>8);add(pixel);
        }
        if(last)png_u32(bytes,(b<<16)|a);
        if(!send())return false;
    }
    begin(0,"IEND");
    return send();
}
}

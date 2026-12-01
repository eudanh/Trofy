#pragma once
#include <cstdint>
#include <vector>
// Small, one-shot UI backdrop. No files, codec, device or network calls.
inline std::vector<std::uint32_t> trofy_card_blur(const std::uint32_t* pixels,unsigned width,unsigned height){
 constexpr unsigned w=200,h=112;
 if(!pixels||!width||!height||width>4096||height>4096)return {};
 std::vector<std::uint32_t> a(w*h),b(w*h);
 for(unsigned y=0;y<h;y++)for(unsigned x=0;x<w;x++)a[y*w+x]=pixels[(std::uint64_t(y)*height/h)*width+std::uint64_t(x)*width/w]|0xff000000u;
 for(unsigned pass=0;pass<2;pass++){
  for(unsigned y=0;y<h;y++)for(unsigned x=0;x<w;x++){
   unsigned r=0,g=0,blue=0,n=0;
   for(int d=-4;d<=4;d++){
    int xx=int(x)+(pass==0?d:0),yy=int(y)+(pass==1?d:0);
    if(xx<0||yy<0||xx>=int(w)||yy>=int(h))continue;
    auto p=a[yy*w+xx];r+=(p>>16)&255;g+=(p>>8)&255;blue+=p&255;n++;
   }
   b[y*w+x]=0xff000000u|((r/n)<<16)|((g/n)<<8)|(blue/n);
  }
  a.swap(b);
 }
 return a;
}

// PC-only synthetic originals: DDS row pitch, premultiplied alpha and BC1.
#include "../native/dds_image.hpp"
#include <cassert>
#include <cstdio>
#include <cstring>
namespace {void put(std::vector<unsigned char>& b,unsigned at,unsigned value){for(unsigned i=0;i<4;i++)b[at+i]=(value>>(8*i))&255;}}
int main(){
    std::vector<unsigned char> b(160);memcpy(b.data(),"DDS ",4);
    put(b,4,124);put(b,8,8);put(b,12,2);put(b,16,3);put(b,20,16);put(b,76,32);
    put(b,80,65);put(b,88,32);put(b,92,0x00ff0000);put(b,96,0x0000ff00);put(b,100,0x000000ff);put(b,104,0xff000000);
    for(unsigned y=0;y<2;y++)for(unsigned x=0;x<3;x++)put(b,128+y*16+x*4,0x80ff0000);
    trofy::OriginalImage image;assert(trofy::original_dds(b,image));
    assert(image.width==3&&image.height==2&&image.argb==std::vector<unsigned>(6,0x80800000));
    assert(!trofy::original_dds(b,image,5)&&image.argb.empty());
    put(b,20,8);assert(!trofy::original_dds(b,image));put(b,20,16);
    b.resize(140);assert(!trofy::original_dds(b,image));
    b.assign(136,0);memcpy(b.data(),"DDS ",4);put(b,4,124);put(b,12,4);put(b,16,4);put(b,76,32);put(b,80,4);put(b,84,0x31545844);
    b[128]=0x00;b[129]=0xf8;b[130]=0xe0;b[131]=0x07;
    assert(trofy::original_dds(b,image)&&image.width==4&&image.height==4);
    assert(image.argb==std::vector<unsigned>(16,0xffff0000));
    put(b,112,0x200);assert(!trofy::original_dds(b,image));
    puts("PASS: original DDS dimensions, padded rows, alpha, BC1, truncation, budget and cube rejection");
}

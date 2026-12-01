// Host-only PNG/base64 boundary check. No console calls.
#include "../native/artwork.hpp"
#include <cassert>
#include <fstream>
#include <iterator>
#include <algorithm>
int main(int argc,char** argv){
    assert(argc>=4);
    std::string encoded;std::vector<std::uint16_t> pixels;
    auto read=[](const char* path){std::ifstream f(path,std::ios::binary);return std::vector<unsigned char>(std::istreambuf_iterator<char>(f),{});};
    auto red=read(argv[1]);
    trofy::OriginalImage original;
    assert(trofy::original_raster(red,original)&&original.width==1&&original.height==1);
    assert(original.argb==std::vector<unsigned>{0xffff0000});
    assert(!trofy::original_raster(red,original,0)&&original.argb.empty());
    auto lines=read(argv[2]);
    assert(trofy::original_raster(lines,original)&&original.width==512&&original.height==512);
    for(unsigned x=0;x<512;x++)assert(original.argb[x]==(x%2?0xffffffff:0xff000000));
    assert(trofy::png_thumbnail(red,encoded));
    assert(encoded.size()==trofy::thumbnail_text_bytes&&trofy::unpack_thumbnail(encoded,pixels));
    assert(pixels.size()==256*256&&std::all_of(pixels.begin(),pixels.end(),[](auto p){return p==0xf800;}));
    auto bad=encoded;bad.back()='A';assert(!trofy::unpack_thumbnail(bad,pixels));
    bad=encoded;bad[0]='!';assert(!trofy::unpack_thumbnail(bad,pixels));
    bad=encoded;bad[bad.size()-2]='B';assert(!trofy::unpack_thumbnail(bad,pixels));
    assert(!trofy::unpack_thumbnail(encoded+"AAAA",pixels));
    assert(!trofy::png_thumbnail({},encoded));
    assert(!trofy::png_thumbnail(std::vector<unsigned char>(1024*1024+1),encoded));
    for(int i=3;i<argc;i++)assert(!trofy::png_thumbnail(read(argv[i]),encoded));
    // Failed/malformed decodes must release their quota before the next icon.
    assert(trofy::png_thumbnail(red,encoded)&&trofy::unpack_thumbnail(encoded,pixels));
    assert(trofy::png_thumbnail(red,encoded,128)&&trofy::unpack_thumbnail(encoded,pixels,128));
    assert(pixels.size()==128*128&&std::all_of(pixels.begin(),pixels.end(),[](auto p){return p==0xf800;}));
    assert(!trofy::unpack_thumbnail(encoded,pixels,256));
    assert(trofy::png_thumbnail(red,encoded,512)&&trofy::unpack_thumbnail(encoded,pixels,512));
    assert(pixels.size()==512*512&&std::all_of(pixels.begin(),pixels.end(),[](auto p){return p==0xf800;}));
    // Fine black/white 1px lines must average to grey, not disappear into
    // black as they did with nearest-neighbour decimation in 0.2.5.
    auto detail=read(argv[2]);
    for(unsigned side:{128u,256u}){
        assert(trofy::png_thumbnail(detail,encoded,side)&&trofy::unpack_thumbnail(encoded,pixels,side));
        assert(std::all_of(pixels.begin(),pixels.end(),[](auto p){return p==0x8410;}));
    }
    assert(trofy::png_thumbnail(detail,encoded,512)&&trofy::unpack_thumbnail(encoded,pixels,512));
    assert(pixels[0]==0&&pixels[1]==0xffff&&pixels[512]==0);
    assert(!trofy::png_thumbnail(red,encoded,64));
    assert(!trofy::png_thumbnail(red,encoded,4096));
}

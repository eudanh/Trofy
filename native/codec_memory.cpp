// GPL-3.0-or-later. Decoder-owned allocations, never filesystem access.
#include <atomic>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <limits>
namespace {
struct alignas(64) Header {void* base;std::size_t size;};
std::atomic<std::size_t> used{0};
constexpr std::size_t limit=80*1024*1024;
}
extern "C" void* trofy_codec_malloc(std::size_t size){
    if(!size)size=1;
    if(size>limit||used.load()>limit-size)return nullptr;
    void* base=std::malloc(size+sizeof(Header)+63);if(!base)return nullptr;
    auto aligned=(reinterpret_cast<std::uintptr_t>(base)+sizeof(Header)+63)&~std::uintptr_t(63);
    auto header=reinterpret_cast<Header*>(aligned)-1;header->base=base;header->size=size;used+=size;
    return reinterpret_cast<void*>(aligned);
}
extern "C" void trofy_codec_free(void* data){
    if(!data)return;auto header=static_cast<Header*>(data)-1;used-=header->size;std::free(header->base);
}
extern "C" void* trofy_codec_calloc(std::size_t count,std::size_t size){
    if(size&&count>std::numeric_limits<std::size_t>::max()/size)return nullptr;
    auto bytes=count*size;auto p=trofy_codec_malloc(bytes);if(p)std::memset(p,0,bytes);return p;
}
extern "C" void* trofy_codec_realloc(void* data,std::size_t size){
    if(!data)return trofy_codec_malloc(size);
    if(!size){trofy_codec_free(data);return nullptr;}
    auto old=static_cast<Header*>(data)-1;
    auto replacement=trofy_codec_malloc(size);if(!replacement)return nullptr;
    std::memcpy(replacement,data,old->size<size?old->size:size);trofy_codec_free(data);return replacement;
}
extern "C" std::size_t trofy_codec_bytes(){return used.load();}

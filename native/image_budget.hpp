#pragma once
#include <algorithm>
#include <cstddef>
// Leave a separate heap margin for JS, fonts, layout and renderer allocations.
// The largest configured arena is 512 MiB; smaller successful arenas reduce
// the pixel budget rather than starting with an oversized cache.
constexpr std::size_t trofy_image_budget_for_heap(std::size_t capacity){
    constexpr std::size_t mib=1024*1024;
    if(capacity>=512*mib)return 256*mib;
    if(!capacity||capacity>=320*mib)return 192*mib;
    return capacity>=256*mib?128*mib:96*mib;
}

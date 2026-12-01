// Trofy local update helper protocol. GPL-3.0-or-later.
#pragma once
#include "reader_protocol.hpp"
#include <cstdint>
#include <cstring>
namespace trofy {
constexpr char updater_ready[]="TFU0";
constexpr std::uint32_t updater_max_bytes=65536;
constexpr unsigned updater_max_arg=128;
inline bool updater_request_frame(const ReaderFrame& f,const char* magic,unsigned max) {
    if(f.reserved&&(f.reserved<0x544c0001u||f.reserved>0x544c000au))return false;
    return !std::memcmp(f.magic,magic,4)&&f.nonce!=0&&f.amount<=max;
}
}

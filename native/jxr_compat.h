// Declaration missing from the upstream ANSI decoder headers on Clang.
// The implementation is provided unchanged by jxrlib's strcodec.c.
#pragma once
#include <wchar.h>
unsigned int _byteswap_ulong(unsigned int);

// JSON decimals only, already lexically validated by nlohmann's scanner.
// Use the pinned QuickJS converter, with caller-owned 216-byte scratch storage.
// No process locale changes, allocations, files, system services or permissions.
#include <stddef.h>
#include <stdint.h>
#include "dtoa.h"

double trofy_json_strtod(const char* text,char** endptr) {
    JSATODTempMem scratch;
    const char* end=text;
    double value=js_atod(text,&end,10,0,&scratch);
    if(endptr)*endptr=(char*)end;
    return value;
}

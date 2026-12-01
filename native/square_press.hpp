#pragma once
#include <cstdint>
// Optional library gesture. A tap fires on release, a hold once at 1.2 seconds.
// Cancel on focus loss/other input; never replay a tap after opening the photo.
struct TrofySquarePress {
    enum Event { none, tap, hold };
    static constexpr std::int64_t hold_us=1200000, progress_delay_us=250000;
    bool active=false,fired=false;
    std::int64_t since=0;
    Event step(bool held,bool pressed,bool usable,std::int64_t now){
        if(!usable){active=false;fired=false;return none;}
        if(pressed){active=true;fired=false;since=now;}
        if(!active)return none;
        if(!held){auto event=fired?none:tap;active=false;fired=false;return event;}
        if(!fired&&now-since>=hold_us){fired=true;return hold;}
        return none;
    }
};

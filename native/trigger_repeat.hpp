#pragma once
#include <cstdint>
// Navigation only: one event per frame, with no catch-up burst after a stall.
struct TrofyTriggerRepeat {
    bool previous=false;
    std::int64_t next=0;
    bool step(bool held,bool pressed,bool usable,std::int64_t now){
        if(!usable){previous=false;next=0;return false;}
        bool fire=pressed;
        if(held&&!previous){fire=true;next=now+360000;}
        else if(held&&now>=next){fire=true;next=now+130000;}
        if(!held)next=0;
        previous=held;return fire;
    }
};

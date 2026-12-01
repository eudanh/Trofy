#pragma once
#include <cstdint>

// App-owned timing: pulse lifetime uses the instant it starts, not the previous
// render frame's duration. A new navigation tick restarts rather than drops it.
struct TrofyPulse {
    struct Shape { float strength; std::int64_t on_us, gap_us; unsigned count; };
    static constexpr Shape shapes[]={{.06f,35000,0,1},{.09f,40000,0,1},
        {.12f,45000,0,1},{.10f,24000,18000,2},{.14f,20000,16000,3}};
    std::int64_t end=0,next=0;
    unsigned remaining=0;
    Shape shape{};
    template<class Start> bool begin(int index,std::int64_t now,Start start){
        if(index<0||index>4)return false;
        shape=shapes[index];remaining=shape.count-1;end=now+shape.on_us;
        next=end+shape.gap_us;start(shape.strength,float(shape.on_us)/1000000.f);return true;
    }
    template<class Start,class Stop> void tick(std::int64_t now,Start start,Stop stop){
        if(end&&now>=end){end=0;stop();}
        if(remaining&&now>=next){--remaining;end=now+shape.on_us;next=end+shape.gap_us;start(shape.strength,float(shape.on_us)/1000000.f);}
    }
    template<class Stop> void cancel(Stop stop){if(end||remaining)stop();end=next=0;remaining=0;}
};

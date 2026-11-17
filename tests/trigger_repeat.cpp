#include "../native/trigger_repeat.hpp"
#include <cassert>
#include <cstdio>
int main(){
 TrofyTriggerRepeat t;
 assert(t.step(true,true,true,0));
 assert(!t.step(true,false,true,100000));
 assert(t.step(true,false,true,360000));
 assert(!t.step(true,false,true,400000));
 assert(t.step(true,false,true,490000));
 assert(t.step(true,false,true,9000000));
 assert(!t.step(true,false,true,9000001));
 assert(!t.step(true,false,false,9100000));
 assert(t.step(true,false,true,9200000));
 assert(!t.step(false,false,true,9300000));
 assert(t.step(false,true,true,9400000)); // Fast tap within one input frame.
 puts("PASS: held triggers repeat; focus loss resets; no stalled-frame burst");
}

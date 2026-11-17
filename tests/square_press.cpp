#include "../native/square_press.hpp"
#include <cassert>
#include <cstdio>
int main(){
 TrofySquarePress p;
 assert(p.step(true,true,true,100)==TrofySquarePress::none);
 assert(p.step(true,false,true,900000)==TrofySquarePress::none);
 assert(p.step(false,false,true,900001)==TrofySquarePress::tap);
 assert(p.step(false,false,true,900002)==TrofySquarePress::none);
 assert(p.step(true,true,true,1000000)==TrofySquarePress::none);
 assert(p.step(true,false,true,2199999)==TrofySquarePress::none);
 assert(p.step(true,false,true,2200000)==TrofySquarePress::hold);
 assert(p.step(true,false,true,9000000)==TrofySquarePress::none);
 assert(p.step(false,false,true,9000001)==TrofySquarePress::none);
 p.step(true,true,true,10000000);p.step(true,false,false,10100000);
 assert(p.step(false,false,true,10200000)==TrofySquarePress::none);
 // A press-and-release folded into one native frame is still a short tap.
 assert(p.step(false,true,true,11000000)==TrofySquarePress::tap);
 assert(p.step(true,false,true,12000000)==TrofySquarePress::none);
 puts("PASS: native square tap, 1.2-second hold, no trailing tap, focus/other-input cancellation and folded edge");
}

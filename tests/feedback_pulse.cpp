#include "../native/feedback_pulse.hpp"
#include <cassert>
#include <cstdio>
int main(){
 for(int index=0;index<5;index++){
  TrofyPulse pulse;unsigned starts=0,stops=0;
  auto start=[&](float strength,float seconds){assert(strength>0&&strength<=.14f&&seconds>=.02f);starts++;};
  auto stop=[&]{stops++;};
  assert(pulse.begin(index,1000000,start));
  pulse.tick(1016000,start,stop);assert(starts==1&&stops==0);
  for(std::int64_t now=1017000;now<1300000;now+=1000)pulse.tick(now,start,stop);
  assert(starts==TrofyPulse::shapes[index].count&&stops==starts);
  assert(!pulse.end&&!pulse.remaining);
  assert(pulse.begin(index,2000000,start));
  assert(pulse.begin(index,2010000,start)); // Fast real navigation isn't throttled away.
  const auto before=stops;pulse.tick(2020000,start,stop);assert(stops==before);
  pulse.cancel(stop);assert(stops==before+1);
  pulse.tick(3000000,start,stop);assert(stops==before+1);
 }
 puts("PASS: five bounded haptic patterns, monotonic duration, fast selection restart and disconnect cancellation");
}

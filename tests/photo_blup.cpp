#include "../native/photo_blup.hpp"
#include <cassert>
#include <cstdio>
#include <cstdint>
int main(int argc,char** argv){
 auto pcm=trofy_photo_blup();float peak=0;double energy=0;
 for(unsigned i=0;i<trofy_blup_frames;i++){
  float sample=pcm[i*2];assert(std::isfinite(sample)&&sample==pcm[i*2+1]);
  peak=std::max(peak,std::abs(sample));energy+=sample*sample;
 }
 assert(pcm.front()==0&&pcm.back()==0&&peak>.2f&&peak<1&&energy>1);
 if(argc==2){
  FILE* file=std::fopen(argv[1],"wb");assert(file);
  auto word=[&](unsigned value,unsigned count){for(unsigned i=0;i<count;i++)std::fputc((value>>(i*8))&255,file);};
  std::fwrite("RIFF",1,4,file);word(36+pcm.size()*2,4);std::fwrite("WAVEfmt ",1,8,file);
  word(16,4);word(1,2);word(2,2);word(trofy_blup_rate,4);word(trofy_blup_rate*4,4);word(4,2);word(16,2);
  std::fwrite("data",1,4,file);word(pcm.size()*2,4);
  for(float sample:pcm)word(static_cast<std::uint16_t>(static_cast<std::int16_t>(sample*.085f*32767)),2);
  assert(!std::fclose(file));
 }
 puts("PASS: 180 ms blup, finite stereo PCM, bounded peak, nonzero energy and click-free endpoints");
}

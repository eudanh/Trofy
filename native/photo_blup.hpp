#pragma once
#include <array>
#include <algorithm>
#include <cmath>
// A rounded bubble: soft onset, rising resonant pitch and a low decaying body.
// Fixed 180 ms / stereo PCM, generated once; no file reads or audio threads here.
constexpr unsigned trofy_blup_rate=48000,trofy_blup_frames=8640;
inline auto trofy_photo_blup(){
    std::array<float,trofy_blup_frames*2> samples{};double phase=0;
    constexpr double pi=3.14159265358979323846;
    for(unsigned i=0;i<trofy_blup_frames;i++){
        double t=double(i)/trofy_blup_rate;
        double hz=170+370*(1-std::exp(-t/.016))*std::exp(-t/.13);
        phase+=2*pi*hz/trofy_blup_rate;
        double envelope=(1-std::exp(-t/.006))*std::exp(-t/.052);
        double tail=std::min(1.0,double(trofy_blup_frames-1-i)/240.0);
        float value=float(envelope*tail*(.72*std::sin(phase)+.22*std::sin(2*pi*125*t)));
        samples[i*2]=samples[i*2+1]=value;
    }
    return samples;
}

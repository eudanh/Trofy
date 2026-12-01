#pragma once
bool trofy_take_text_repaint();
#include "quickjs.h"
namespace hui::ps5 { class Pad; }
void trofy_feedback_start(hui::ps5::Pad*);
void trofy_feedback_profile(unsigned);
void trofy_feedback_tick(bool connected,double seconds);
void trofy_feedback_stop();
void trofy_install_feedback(JSContext*,JSValueConst);
bool trofy_cover_color(const char* title,unsigned& rgb);
bool trofy_square_hold_enabled();
unsigned trofy_square_focus_generation();
void trofy_square_hold_feedback(float progress);

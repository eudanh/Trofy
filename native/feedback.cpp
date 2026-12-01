// App-scoped audio and optional controller feedback. No external file access.
#include "feedback.hpp"
#include "feedback_pulse.hpp"
#include "photo_blup.hpp"
#include "persistent_store.hpp"
#include "platform/ps5/pad.hpp"
#include "platform/ps5/audio_out.hpp"
#include "platform/ps5/system.hpp"
#include "audio/mixer.hpp"
#include <algorithm>
#include <cmath>
#include <string>
extern "C" int sceUserServiceGetForegroundUser(int*);
namespace {
hui::ps5::Pad* pad=nullptr;hui::audio::Mixer mixer;hui::ps5::AudioOut audio;
bool audio_tried=false,audio_ready=false,connected=false,lighting=false;unsigned profile=0;
unsigned square_focus_generation=0;
bool square_hold_enabled=false,square_hold_haptics=false,hold_rumbling=false;
bool vibration_enabled=true;
bool text_repaint_pending=false;
JSValue refresh_text(JSContext*,JSValueConst,int,JSValueConst*){
    // Apply after the JS/layout commits, immediately before the presented frame.
    text_repaint_pending=true;
    return JS_UNDEFINED;
}
std::int64_t hold_rumble_due=0;
JSValue square_hold(JSContext* ctx,JSValueConst,int argc,JSValueConst* argv){++square_focus_generation;square_hold_enabled=argc>=1&&JS_ToBool(ctx,argv[0]);square_hold_haptics=argc>=2&&JS_ToBool(ctx,argv[1]);return JS_UNDEFINED;}
std::string light_title;std::int64_t last_tone=0,light_due=0;int light_attempts=0;
TrofyPulse navigation_pulse;
void start_pulse(float strength,float seconds){pad->rumble(strength,seconds);}
void stop_pulse(){pad->rumble(.001f,.001f);pad->tick(.01f);}
JSValue vibration(JSContext* ctx,JSValueConst,int argc,JSValueConst* argv){
    vibration_enabled=argc==1&&JS_ToBool(ctx,argv[0])>0;
    if(!vibration_enabled&&pad){
        navigation_pulse.cancel(stop_pulse);
        if(hold_rumbling){stop_pulse();hold_rumbling=false;}
    }
    return JS_UNDEFINED;
}
JSValue tone(JSContext* ctx,JSValueConst,int argc,JSValueConst* argv){
    struct Preset {float start,end,seconds,gain;bool triangle;};
    constexpr Preset presets[]={
        {1050,730,.060f,.035f,false},{510,250,.045f,.045f,false},{1700,800,.025f,.018f,true},
        {260,140,.032f,.045f,true},{1480,1980,.075f,.025f,false},
        {1380,950,.028f,.026f,true},{640,295,.051f,.033f,true},
        {400,710,.086f,.033f,false},{740,370,.077f,.028f,false},{385,650,.104f,.042f,false},
    };
    int id=-1;if(argc!=1||JS_ToInt32(ctx,&id,argv[0])||id<0||static_cast<unsigned>(id)>=sizeof(presets)/sizeof(*presets))return JS_FALSE;
    auto now=hui::sys::monotonic_us();if(now-last_tone<30000)return JS_FALSE;last_tone=now;
    if(!audio_tried){audio_tried=true;audio_ready=audio.start(mixer);}if(!audio_ready)return JS_FALSE;
    const auto& preset=presets[id];
    hui::audio::Tone t;t.start_hz=preset.start;t.end_hz=preset.end;t.seconds=preset.seconds;t.attack=.004f;t.release=preset.seconds-.004f;t.wave=preset.triangle?hui::audio::Wave::triangle:hui::audio::Wave::sine;
    hui::audio::PlayParams p;p.gain=preset.gain*(id<5?1.4962f:1.2589f);p.bus=hui::audio::Bus::ui;return JS_NewBool(ctx,mixer.play_tone(t,p));
}
JSValue photo_open(JSContext* ctx,JSValueConst,int,JSValueConst*){
    if(!audio_tried){audio_tried=true;audio_ready=audio.start(mixer);}if(!audio_ready)return JS_FALSE;
    static const auto samples=trofy_photo_blup();
    static const hui::audio::Clip clip{samples.data(),trofy_blup_frames};
    hui::audio::PlayParams p;p.gain=.107f;p.bus=hui::audio::Bus::ui;
    return JS_NewBool(ctx,mixer.play_clip(&clip,p));
}
JSValue pulse(JSContext* ctx,JSValueConst,int argc,JSValueConst* argv){
    int id=-1;if(argc!=1||JS_ToInt32(ctx,&id,argv[0])||id<0||id>4||!vibration_enabled||!pad||!connected)return JS_FALSE;
    return JS_NewBool(ctx,navigation_pulse.begin(id,hui::sys::monotonic_us(),start_pulse));
}
JSValue light(JSContext* ctx,JSValueConst,int argc,JSValueConst* argv){
    if(argc!=2||!pad)return JS_FALSE;
    bool enabled=JS_ToBool(ctx,argv[1]);auto title=JS_ToCString(ctx,argv[0]);if(!title)return JS_FALSE;
    std::string value(title);JS_FreeCString(ctx,title);
    if(!enabled){lighting=false;light_title.clear();pad->set_light_bar(0,0,64);return JS_TRUE;}
    if(value.size()!=9||value.find_first_not_of("0123456789",4)!=std::string::npos||(value.substr(0,4)!="PPSA"&&value.substr(0,4)!="CUSA"))return JS_FALSE;
    // Cover pixels may still be loading on entry. Establish blue immediately
    // instead of leaving the system's neutral/white light in that interval.
    if(!lighting)pad->set_light_bar(0,32,128);
    lighting=true;light_title=value;light_attempts=15;light_due=hui::sys::monotonic_us();return JS_TRUE;
}
JSValue read_preferences(JSContext* ctx,JSValueConst,int,JSValueConst*){int user=-1;if(sceUserServiceGetForegroundUser(&user)||user<0)return JS_NewString(ctx,"");profile=static_cast<unsigned>(user);auto value=trofy::cached_preferences(profile);return JS_NewStringLen(ctx,value.data(),value.size());}
JSValue preferences(JSContext* ctx,JSValueConst,int argc,JSValueConst* argv){int user=-1;if(argc!=1||sceUserServiceGetForegroundUser(&user)||static_cast<unsigned>(user)!=profile)return JS_FALSE;size_t length=0;auto p=JS_ToCStringLen(ctx,&length,argv[0]);if(!p)return JS_FALSE;bool ok=length<=4096&&trofy::save_preferences(profile,std::string(p,length));JS_FreeCString(ctx,p);return JS_NewBool(ctx,ok);}
JSValue storage_ready(JSContext* ctx,JSValueConst,int,JSValueConst*){return JS_NewBool(ctx,trofy::store_ready());}
JSValue preference_state(JSContext* ctx,JSValueConst,int,JSValueConst*){return JS_NewInt32(ctx,trofy::preferences_state());}
}
void trofy_feedback_start(hui::ps5::Pad* value){pad=value;}
unsigned trofy_square_focus_generation(){return square_focus_generation;}
bool trofy_square_hold_enabled(){return square_hold_enabled;}
void trofy_square_hold_feedback(float progress){
    if(!pad||!connected)return;
    if(progress<=0||!vibration_enabled||!square_hold_haptics){if(hold_rumbling){stop_pulse();hold_rumbling=false;}return;}
    auto now=hui::sys::monotonic_us();
    if(!hold_rumbling){navigation_pulse.cancel(stop_pulse);hold_rumbling=true;hold_rumble_due=0;}
    if(now>=hold_rumble_due){pad->rumble(.015f+.075f*std::clamp(progress,0.0f,1.0f),.075f);hold_rumble_due=now+30000;}
}
void trofy_feedback_profile(unsigned value){profile=value;}
bool trofy_take_text_repaint(){const bool pending=text_repaint_pending;text_repaint_pending=false;return pending;}
void trofy_feedback_tick(bool value,double){connected=value;if(!pad)return;
    if(!connected){navigation_pulse.cancel(stop_pulse);return;}
    auto now=hui::sys::monotonic_us();navigation_pulse.tick(now,start_pulse,stop_pulse);
    if(lighting&&!light_title.empty()&&now>=light_due){unsigned rgb=0;if(trofy_cover_color(light_title.c_str(),rgb)){pad->set_light_bar((rgb>>16)&255,(rgb>>8)&255,rgb&255);light_title.clear();}else if(--light_attempts<=0)light_title.clear();else light_due=now+200000;}
}
void trofy_feedback_stop(){if(pad)navigation_pulse.cancel(stop_pulse);lighting=false;if(pad){pad->rumble(.001f,.001f);pad->tick(.01f);pad->set_light_bar(0,0,64);}audio.stop();pad=nullptr;}
void trofy_install_feedback(JSContext* ctx,JSValueConst global){auto api=JS_NewObject(ctx);JS_SetPropertyStr(ctx,api,"refreshText",JS_NewCFunction(ctx,refresh_text,"refreshText",0));JS_SetPropertyStr(ctx,api,"photoOpen",JS_NewCFunction(ctx,photo_open,"photoOpen",0));JS_SetPropertyStr(ctx,api,"squareHold",JS_NewCFunction(ctx,square_hold,"squareHold",1));JS_SetPropertyStr(ctx,api,"tone",JS_NewCFunction(ctx,tone,"tone",1));JS_SetPropertyStr(ctx,api,"pulse",JS_NewCFunction(ctx,pulse,"pulse",1));JS_SetPropertyStr(ctx,api,"vibration",JS_NewCFunction(ctx,vibration,"vibration",1));JS_SetPropertyStr(ctx,api,"light",JS_NewCFunction(ctx,light,"light",2));JS_SetPropertyStr(ctx,api,"readPreferences",JS_NewCFunction(ctx,read_preferences,"readPreferences",0));JS_SetPropertyStr(ctx,api,"savePreferences",JS_NewCFunction(ctx,preferences,"savePreferences",1));JS_SetPropertyStr(ctx,api,"storageReady",JS_NewCFunction(ctx,storage_ready,"storageReady",0));JS_SetPropertyStr(ctx,api,"preferencesState",JS_NewCFunction(ctx,preference_state,"preferencesState",0));JS_SetPropertyStr(ctx,global,"__trofyFeedback",api);}

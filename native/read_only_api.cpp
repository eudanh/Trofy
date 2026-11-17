// Trofy read-only native boundary. GPL-3.0-or-later.
// Rendering/input ABI adapted from PS5 React; see THIRD_PARTY_NOTICES.md.
#include "host_api.hpp"
#include "collector.hpp"
#include "startup_artwork.hpp"
#include "demand_artwork.hpp"
#include "persistent_store.hpp"
#include "feedback.hpp"
#include "system_language.hpp"
#include <ctime>
extern "C" {
#include "er_runtime.h"
int sceUserServiceGetForegroundUser(int* user);
int sceUserServiceGetUserName(int user, char* name, std::size_t size);
int sceSystemServiceParamGetInt(int parameter,int* value);
}
namespace {
bool exit_requested = false;
int startup_user = -1;
GamepadState state;
JSValue exit_app(JSContext*, JSValueConst, int, JSValueConst*) {
    exit_requested = true;
    trofy::cancel_collection();
    return JS_UNDEFINED;
}
JSValue pad_state(JSContext* ctx, JSValueConst, int, JSValueConst*) {
    JSValue result = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, result, "connected", JS_NewBool(ctx, state.connected));
    JS_SetPropertyStr(ctx, result, "buttons", JS_NewInt64(ctx, state.buttons));
    return result;
}
JSValue startup(JSContext* ctx, JSValueConst, int, JSValueConst*) {
    JSValue result = JS_NewObject(ctx);
    int user = -1;
    char name[128] = {};
    int status = sceUserServiceGetForegroundUser(&user);
    if (status == 0 && user != -1) {
        if (sceUserServiceGetUserName(user, name, sizeof name) == 0) {
            name[sizeof name - 1] = '\0';
            JS_SetPropertyStr(ctx, result, "name", JS_NewString(ctx, name));
        }
        startup_user = user;
        trofy_feedback_profile(static_cast<unsigned>(user));
        JS_SetPropertyStr(ctx,result,"diagnostic",JS_NewString(ctx,trofy::store_mode()));
        auto cached=trofy::public_catalog(trofy::cached_catalog(static_cast<unsigned>(user)));
        if(!cached.empty()){
            auto value=JS_ParseJSON(ctx,cached.data(),cached.size(),"trofy.owned-cache");
            if(!JS_IsException(value))JS_SetPropertyStr(ctx,result,"cached",value);
            else JS_FreeValue(ctx,JS_GetException(ctx));
        }
        trofy_set_artwork_profile(static_cast<unsigned>(user));
        trofy::start_collection(static_cast<unsigned>(user));
        JS_SetPropertyStr(ctx, result, "pending", JS_NewBool(ctx, true));
    } else {trofy::store_startup_failed();JS_SetPropertyStr(ctx, result, "diagnostic", JS_NewString(ctx, ("PROFILE:"+std::to_string(status)).c_str()));}
    return result;
}
JSValue poll_startup(JSContext* ctx,JSValueConst,int,JSValueConst*) {
    if(!trofy::collection_ready())return JS_NULL;
    int current=-1;
    if(sceUserServiceGetForegroundUser(&current)!=0||current!=startup_user){
        trofy::cancel_collection();
        trofy::store_startup_failed();
        constexpr char message[]="{\"mode\":\"unavailable\",\"games\":[],\"trophies\":[],\"memories\":[],\"diagnostics\":[\"PROFILE:CHANGED\"]}";
        return JS_ParseJSON(ctx,message,sizeof(message)-1,"trofy.diagnostic");
    }
    auto result=trofy::public_catalog(trofy::take_collection());
    if(!trofy::store_ready())trofy::store_startup_failed();
    if(result.empty())return JS_NewObject(ctx);
    auto snapshot=JS_ParseJSON(ctx,result.data(),result.size(),"trofy.snapshot");
    if(!JS_IsException(snapshot))trofy_register_startup_artwork(ctx,snapshot);
    return snapshot;
}
JSValue cancel_startup(JSContext*,JSValueConst,int,JSValueConst*) {
    trofy::cancel_collection();trofy::store_startup_failed();return JS_UNDEFINED;
}
}
void ps5_react_install_host_api(JSContext* ctx) {
    timespec now{};
    if (clock_gettime(CLOCK_REALTIME, &now) == 0)
        er_runtime_set_wall_clock(static_cast<std::int64_t>(now.tv_sec) * 1000 + now.tv_nsec / 1000000);
    JSValue global = JS_GetGlobalObject(ctx);
    trofy_install_feedback(ctx,global);
    trofy_install_artwork_api(ctx,global);
    JSValue api = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, api, "platform", JS_NewString(ctx, "ps5"));
    int language=-1;
    const int language_result=sceSystemServiceParamGetInt(1,&language);
    trofy::reader_language_id.store(language_result==0?language:-1);
    JS_SetPropertyStr(ctx,api,"language",JS_NewString(ctx,trofy::system_language(language_result,language)));
    JS_SetPropertyStr(ctx,api,"systemLanguage",JS_NewInt32(ctx,language));
    JS_SetPropertyStr(ctx,api,"languageReadStatus",JS_NewInt32(ctx,language_result));
    JS_SetPropertyStr(ctx, api, "exit", JS_NewCFunction(ctx, exit_app, "exit", 0));
    JSValue pad = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, pad, "state", JS_NewCFunction(ctx, pad_state, "state", 0));
    JS_SetPropertyStr(ctx, api, "pad", pad);
    JS_SetPropertyStr(ctx, global, "__ps5ReactNative", api);
    JSValue read_only = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, read_only, "readStartup", JS_NewCFunction(ctx, startup, "readStartup", 0));
    JS_SetPropertyStr(ctx, read_only, "pollStartup", JS_NewCFunction(ctx, poll_startup, "pollStartup", 0));
    JS_SetPropertyStr(ctx, read_only, "cancelStartup", JS_NewCFunction(ctx, cancel_startup, "cancelStartup", 0));
    JS_SetPropertyStr(ctx, global, "__trofyReadOnly", read_only);
    JS_FreeValue(ctx, global);
    // Deliberately no fs, network, archives, packages, browser, power, relaunch,
    // elevation, memory inspection, device probes or mutable native service.
}
bool ps5_react_exit_requested() { return exit_requested; }
void ps5_react_set_gamepad(const GamepadState& value) { state = value; }
bool ps5_react_frame(JSContext* ctx, double elapsed_ms) {
    static double profile_elapsed=0;profile_elapsed+=elapsed_ms;
    if(startup_user!=-1&&profile_elapsed>=500){
        profile_elapsed=0;int current=-1;
        if(sceUserServiceGetForegroundUser(&current)||current!=startup_user){
            exit_requested=true;trofy::cancel_collection();return true;
        }
    }
    JSValue global = JS_GetGlobalObject(ctx);
    JSValue fn = JS_GetPropertyStr(ctx, global, "__ps5ReactFrame");
    bool ok = true;
    if (JS_IsFunction(ctx, fn)) {
        JSValue arg = JS_NewFloat64(ctx, elapsed_ms);
        JSValue result = JS_Call(ctx, fn, global, 1, &arg);
        ok = !JS_IsException(result);
        if (!ok) JS_FreeValue(ctx, JS_GetException(ctx));
        JS_FreeValue(ctx, result); JS_FreeValue(ctx, arg);
    }
    JS_FreeValue(ctx, fn); JS_FreeValue(ctx, global);
    return ok;
}

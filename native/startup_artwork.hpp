// GPL-3.0-or-later. Startup-only renderer assets, owned until app shutdown.
#pragma once
extern "C" {
#include "quickjs.h"
}
void trofy_register_startup_artwork(JSContext*,JSValueConst);
void trofy_release_startup_artwork();

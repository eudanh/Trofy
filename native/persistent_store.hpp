// Trofy-owned persistence only. Never accepts a filesystem path from JavaScript.
#pragma once
#include <string>
#include "artwork.hpp"
namespace trofy {
const char* store_mode();
bool initialize_store(unsigned profile);
bool store_ready();
int preferences_state(); // 0 memory/unavailable, 1 pending, 2 saved
void store_startup_failed();
void store_tick();
void store_stop();
std::string cached_catalog(unsigned profile);
std::string public_catalog(const std::string&);
std::string update_catalog(unsigned profile,const std::string& fresh);
std::string cached_preferences(unsigned profile);
bool save_preferences(unsigned profile,const std::string& value);
#ifdef TROFY_WEB_HELPER
int web_profile_lease(unsigned profile);
std::string cached_catalog_revision(unsigned profile);
int rename_game_title(unsigned profile,const std::string& id,const std::string& title,std::string& out_title);
#endif
bool cached_artwork(unsigned profile,const std::string& kind,const std::string& title,OriginalImage& image,std::size_t budget);
bool save_artwork(unsigned profile,const std::string& kind,const std::string& title,const OriginalImage& image);
}

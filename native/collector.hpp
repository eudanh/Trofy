// Trofy foreground read-only collector. GPL-3.0-or-later.
#pragma once
#include <atomic>
#include <cstdint>
#include <string>
#include <vector>
namespace trofy {
struct Roots { std::string metadata, states, definitions, activity; std::string artwork{},media{},cache{}; };
struct ArtRequest {std::string kind,key;};
struct ArtSource {std::string format;std::vector<unsigned char> bytes;};
ArtSource read_original_source(const Roots&,unsigned,const ArtRequest&,std::atomic<bool>&,int);
struct PageRequest {std::string game,kind,cursor;};
std::string collect(const Roots&, unsigned profile, std::atomic<bool>& cancel, int budget_ms, const PageRequest& = {});
void start_collection(unsigned profile);
bool collection_ready();
std::string take_collection();
void stop_collection();
void cancel_collection();
}

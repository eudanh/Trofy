// Uses only an already-running local ELF loader. No service installation.
#pragma once
#include <atomic>
#include <string>
#include "collector.hpp"
#include "artwork.hpp"
namespace trofy {
std::string read_through_loader(unsigned,std::atomic<bool>&,int,const PageRequest& = {});
struct ArtReply {ArtRequest request;OriginalImage image;std::string error;};
std::vector<ArtReply> read_original_batch(unsigned,std::atomic<bool>&,int,const std::vector<ArtRequest>&,std::size_t);
}

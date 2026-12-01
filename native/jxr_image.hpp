// GPL-3.0-or-later. Isolated one-shot decoder only, never run in the UI host.
#pragma once
#include "artwork.hpp"
namespace trofy {bool original_jxr(const std::vector<unsigned char>&,OriginalImage&,std::size_t max_pixels=original_image_pixels,std::size_t* required_pixels=nullptr);}

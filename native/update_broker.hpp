// Loopback client for the isolated updater ELF payload.
#pragma once
#include <atomic>
#include <string>
namespace trofy {
std::string read_through_updater(unsigned profile,std::atomic<bool>& cancel,int budget_ms,
                                 const char* magic,const std::string& arg="");
}

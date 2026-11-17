#pragma once
#include <array>
#include <atomic>
#include <string_view>
namespace trofy {
// Process-local language selected by the render host, or by the bounded IPC
// request in the reader. No system-service dependency in the helper process.
inline std::atomic<int> reader_language_id{-1};
// SCE_SYSTEM_PARAM_LANG IDs, also documented by the pinned PS5 React host.
constexpr const char* system_language(int result,int value) {
    if(result!=0)return "en";
    switch(value){
        case 7:case 17:return "pt-BR";
        case 3:case 20:return "es";
        case 2:case 22:return "fr";
        default:return "en";
    }
}
constexpr std::array<const char*,4> language_candidates(int result,int value){
    const std::string_view language=system_language(result,value);
    if(language=="pt-BR")return {"pt-BR","pt-PT","en-US","en-GB"};
    if(language=="es")return {"es-ES","es-419","es","en-US"};
    if(language=="fr")return {"fr-FR","fr-CA","fr","en-US"};
    return {"en-US","en-GB","en",""};
}
}

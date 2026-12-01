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
        case 4:return "de";
        case 5:return "it";
        case 8:return "ru";
        case 0:return "ja";
        case 9:return "ko";
        case 11:return "zh-CN";
        default:return "en";
    }
}
constexpr std::array<const char*,4> language_candidates(int result,int value){
    const std::string_view language=system_language(result,value);
    if(language=="pt-BR")return {"pt-BR","pt-PT","en-US","en-GB"};
    if(language=="es")return {"es-ES","es-419","es","en-US"};
    if(language=="fr")return {"fr-FR","fr-CA","fr","en-US"};
    if(language=="de")return {"de-DE","de","en-US","en-GB"};
    if(language=="it")return {"it-IT","it","en-US","en-GB"};
    if(language=="ru")return {"ru-RU","ru","en-US","en-GB"};
    if(language=="ja")return {"ja-JP","ja","en-US","en-GB"};
    if(language=="ko")return {"ko-KR","ko","en-US","en-GB"};
    if(language=="zh-CN")return {"zh-CN","zh-Hans","en-US","en-GB"};
    return {"en-US","en-GB","en",""};
}
}

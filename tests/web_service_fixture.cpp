// GPL-3.0-or-later. Network test adapter. No console paths are used.
#include "../native/web_service.hpp"
#include "../native/artwork.hpp"
#include <arpa/inet.h>
#include <fcntl.h>
#include <fstream>
#include <ifaddrs.h>
#include <iostream>
#include <net/if.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <unistd.h>

namespace {
std::string directory;
unsigned test_port;
std::string contents(const std::string& name) {
    std::ifstream file(directory+"/"+name,std::ios::binary);
    return {std::istreambuf_iterator<char>(file),std::istreambuf_iterator<char>()};
}
}
extern "C" int sceUserServiceGetForegroundUser(int* user){if(contents("profile")=="unavailable")return -1;*user=contents("profile")=="other"?8:7;return 0;}
extern "C" int __real_bind(int,const sockaddr*,socklen_t);
extern "C" int __real_connect(int,const sockaddr*,socklen_t);
extern "C" int __wrap_connect(int fd,const sockaddr*,socklen_t){
    sockaddr_in addr{};addr.sin_family=AF_INET;addr.sin_port=htons(test_port);addr.sin_addr.s_addr=htonl(INADDR_LOOPBACK);
    return __real_connect(fd,reinterpret_cast<sockaddr*>(&addr),sizeof addr);
}
extern "C" int __wrap_bind(int fd,const sockaddr*,socklen_t){
    sockaddr_in addr{};addr.sin_family=AF_INET;addr.sin_port=htons(test_port);addr.sin_addr.s_addr=htonl(INADDR_LOOPBACK);
    return __real_bind(fd,reinterpret_cast<sockaddr*>(&addr),sizeof addr);
}
extern "C" int __wrap_getifaddrs(ifaddrs** list){
    const auto network=contents("network");
    if(network=="offline"){*list=nullptr;return 0;}
    static sockaddr_in addr{};addr.sin_family=AF_INET;
    inet_pton(AF_INET,network=="changed"?"192.168.43.9":"192.168.42.7",&addr.sin_addr);
    static ifaddrs iface{};iface.ifa_flags=IFF_UP;iface.ifa_addr=reinterpret_cast<sockaddr*>(&addr);*list=&iface;return 0;
}
extern "C" void __wrap_freeifaddrs(ifaddrs*){}
namespace trofy {
const WebAsset web_assets[]={{"/","text/html",reinterpret_cast<const unsigned char*>("fixture"),7}};
const std::size_t web_asset_count=1;
std::string cached_preferences(unsigned profile){return profile==7?contents("prefs.json"):"";}
int web_profile_lease(unsigned){return open((directory+"/prefs.json").c_str(),O_RDONLY);}
std::string cached_catalog(unsigned profile){return profile==7?contents("index.json"):"";}
std::string cached_catalog_revision(unsigned profile){return profile==7?contents("index.json"):"";}
ArtSource read_original_source(const Roots&,unsigned,const ArtRequest& art,std::atomic<bool>&,int){
    if(art.kind!="cover")return {};
    if(contents("slow-images")=="yes"){
        std::ofstream(directory+"/cover-started")<<"yes";
        for(int i=0;i<500&&contents("release-images")!="yes";i++)usleep(10000);
    }
    auto data=contents("cover");return {"png",{data.begin(),data.end()}};
}
std::string web_capture_page(const Roots&,unsigned profile,const std::string& game,const std::string& cursor,
                             const std::string&,const std::string&){
    if(profile!=7||game!="PPSA12345")return {};
    if(!cursor.empty())return R"({"memories":[],"mediaMore":false})";
    return R"({"memories":[{"id":"video/NPXS40087/PPSA12345/123/from-page.mp4","gameId":"PPSA12345","title":"On demand"}],"mediaMore":true,"mediaCursor":"20261023_000000_00000000/video/123"})";
}
std::string web_recent_captures(const Roots&,unsigned,const std::vector<std::string>&,
                                const std::map<std::string,std::string>&,
                                const std::string&,std::size_t){
    return R"({"memories":[],"mediaMore":false,"mediaCursor":""})";
}
std::string web_unlinked_captures(const Roots&,unsigned,const std::set<std::string>&,
                                  const std::string&,std::size_t){
    return R"({"memories":[],"mediaMore":false,"mediaCursor":""})";
}
bool cached_artwork(unsigned,const std::string&,const std::string&,OriginalImage&,std::size_t){return false;}
bool original_jxr(const std::vector<unsigned char>& bytes,OriginalImage& image,std::size_t,std::size_t*){
    if(bytes!=std::vector<unsigned char>{'J','X','R'})return false;
    image={2,2,{0xffff0000u,0xff00ff00u,0xff0000ffu,0xffffffffu},true};
    return true;
}
bool original_raster(const std::vector<unsigned char>&,OriginalImage&,std::size_t,std::size_t*){return false;}
int open_web_capture(const Roots&,unsigned profile,const std::string& key,std::uint64_t& size){
    if(profile!=7||(!key.starts_with("video/")&&!key.ends_with(".jxr")))return -1;
    int fd=open((directory+(key.ends_with(".jxr")?"/photo":"/clip")).c_str(),O_RDONLY);struct stat file{};
    if(fd<0||fstat(fd,&file)){if(fd>=0)close(fd);return -1;}
    size=file.st_size;return fd;
}
}
int main(int argc,char** argv){
    if(argc!=3)return 1;
    directory=argv[1];test_port=static_cast<unsigned>(std::stoi(argv[2]));
    trofy::serve_web(7,{},[](const std::string& value){std::cout<<value<<std::endl;return true;});
}

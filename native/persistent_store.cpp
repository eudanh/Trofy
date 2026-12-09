#include "persistent_store.hpp"
#ifdef TROFY_WEB_HELPER
#include <sys/file.h>
#endif
#include "catalog_merge.hpp"
#if defined(PROSPERO) && !defined(TROFY_STORE_SESSION_ONLY) && !defined(TROFY_DISK_HELPER)
#error Native title storage must use the reviewed session-only backend until a compatible descriptor-relative disk API is validated.
#endif
#ifdef TROFY_STORE_SESSION_ONLY
#ifdef TROFY_REMOTE_STORE
#include "store_remote.hpp"
#else
#include "store_session.hpp"
#endif
#else
#include <cerrno>
#include <cstring>
#include <cstdio>
#include <fcntl.h>
#include <mutex>
#include <sys/stat.h>
#include <unistd.h>
#include <dirent.h>
#include <vector>
// The only bypass of write barriers: fixed basenames under a verified directory
// descriptor rooted at /data/trofy. No API exposes paths or descriptors to JS.
#ifdef TROFY_STORE_TEST
#define real_open open
#ifdef TROFY_STORE_TEST_WRAPPED
extern "C" int __real_open(const char*,int,...);
#undef real_open
#define real_open __real_open
extern "C" ssize_t __real_write(int,const void*,size_t);
extern "C" int __real_openat(int,const char*,int,...);
extern "C" int __real_mkdirat(int,const char*,mode_t);
extern "C" int __real_fstatat(int,const char*,struct stat*,int);
extern "C" int __real_unlinkat(int,const char*,int);
extern "C" int __real_renameat(int,const char*,int,const char*);
#define real_write __real_write
#define openat __real_openat
#define mkdirat __real_mkdirat
#define fstatat __real_fstatat
#define unlinkat __real_unlinkat
#define renameat __real_renameat
#else
#define real_write write
#endif
extern const char* trofy_store_test_root;
#else
extern "C" int __real_open(const char*,int,...);
extern "C" ssize_t __real_write(int,const void*,size_t);
extern "C" int __real_openat(int,const char*,int,...);
extern "C" int __real_mkdirat(int,const char*,mode_t);
extern "C" int __real_fstatat(int,const char*,struct stat*,int);
extern "C" int __real_unlinkat(int,const char*,int);
extern "C" int __real_renameat(int,const char*,int,const char*);
#define real_open __real_open
#define real_write __real_write
extern "C" int trofy_store_openat(int,const char*,int,...);
extern "C" int trofy_store_mkdirat(int,const char*,mode_t);
extern "C" int trofy_store_fstatat(int,const char*,struct stat*,int);
extern "C" int trofy_store_unlinkat(int,const char*,int);
extern "C" int trofy_store_renameat(int,const char*,int,const char*);
extern "C" int trofy_store_dup(int);
#define openat trofy_store_openat
#define mkdirat trofy_store_mkdirat
#define fstatat trofy_store_fstatat
#define unlinkat trofy_store_unlinkat
#define renameat trofy_store_renameat
#define dup trofy_store_dup
#endif
namespace trofy { namespace {
std::mutex store_mutex;
std::map<unsigned,std::map<std::string,std::uint64_t>> artwork_revisions;
void remember_revisions(unsigned profile,const CatalogJson& j){
 auto& values=artwork_revisions[profile];values.clear();
 if(!j.is_object()||!j.contains("games"))return;
 for(const auto& g:j["games"]){auto revision=g.value("sourceRevision","");revision=revision.substr(0,revision.find('/'));std::uint64_t hash=1469598103934665603ULL;
  if(g.value("historical",false)||revision.empty()||revision=="absent")hash=0;else for(unsigned char byte:revision){hash^=byte;hash*=1099511628211ULL;}values[g.value("id","")]=hash;}
}
constexpr std::size_t index_limit=4*1024*1024,disk_limit=256*1024*1024;
std::string disk_diagnostic="CACHE:UNINITIALIZED";
struct FD {int value=-1;explicit FD(int v=-1):value(v){}~FD(){if(value>=0)close(value);}FD(const FD&)=delete;FD& operator=(const FD&)=delete;};
int directory(unsigned profile,bool create){
#ifdef TROFY_STORE_TEST
    FD data(real_open(::trofy_store_test_root,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC));
#else
    FD data(real_open("/data",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC));
#endif
    if(data.value<0)return -1;
    bool made=false;if(create){if(!mkdirat(data.value,"trofy",0700))made=true;else if(errno!=EEXIST)return -1;}
    FD root(openat(data.value,"trofy",O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC));if(root.value<0)return -1;
    constexpr char magic[]="TROFY-OWNED-STORE-1\n";
    if(made){FD marker(openat(root.value,"owner",O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600));if(marker.value<0||real_write(marker.value,magic,sizeof magic-1)!=sizeof magic-1||fsync(marker.value))return -1;}
    FD marker(openat(root.value,"owner",O_RDONLY|O_NOFOLLOW|O_CLOEXEC));char check[sizeof magic]{};
    struct stat marker_stat{};
    if(marker.value<0||fstat(marker.value,&marker_stat)||!S_ISREG(marker_stat.st_mode)||marker_stat.st_nlink!=1||read(marker.value,check,sizeof check)!=sizeof magic-1||memcmp(check,magic,sizeof magic-1)){errno=EPERM;return -1;}
    char user[9];snprintf(user,sizeof user,"%08x",profile);
    if(create&&mkdirat(root.value,user,0700)&&errno!=EEXIST)return -1;
    return openat(root.value,user,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);
}
std::vector<unsigned char> read_slot(unsigned profile,const std::string& name,std::size_t limit){
    FD dir(directory(profile,false));if(dir.value<0)return {};
    FD file(openat(dir.value,name.c_str(),O_RDONLY|O_NOFOLLOW|O_CLOEXEC));struct stat before{},after{};
    if(file.value<0||fstat(file.value,&before)||!S_ISREG(before.st_mode)||before.st_nlink!=1||before.st_size<=0||static_cast<std::uint64_t>(before.st_size)>limit)return {};
    std::vector<unsigned char> bytes(before.st_size);std::size_t at=0;
    while(at<bytes.size()){auto n=read(file.value,bytes.data()+at,std::min<std::size_t>(65536,bytes.size()-at));if(n<=0)return {};at+=n;}
    if(fstat(file.value,&after)||before.st_ino!=after.st_ino||before.st_mtime!=after.st_mtime||before.st_size!=after.st_size)return {};
    return bytes;
}
bool write_slot(unsigned profile,const std::string& name,const void* data,std::size_t size,const void* tail=nullptr,std::size_t tail_size=0){
    auto fail=[](const char* stage){disk_diagnostic="CACHE:WRITE:"+std::string(stage)+":"+std::to_string(errno);return false;};
    FD dir(directory(profile,true));if(dir.value<0||!size)return fail("DIRECTORY");
    FD scan_fd(dup(dir.value));DIR* scan=fdopendir(scan_fd.value);if(!scan)return fail("SCAN");scan_fd.value=-1;
    std::uint64_t total=0;unsigned count=0;while(auto entry=readdir(scan)){struct stat s{};if(++count>4096){total=disk_limit;break;}if(!fstatat(dir.value,entry->d_name,&s,AT_SYMLINK_NOFOLLOW)&&S_ISREG(s.st_mode))total+=s.st_size;}closedir(scan);
    const bool artwork=name.starts_with("cover-")||name.starts_with("background-");
    const auto limit=artwork?disk_limit-8*1024*1024:disk_limit;
    if(total+size+tail_size>limit){errno=ENOSPC;return fail("QUOTA");}
    struct stat destination{};
    int status=fstatat(dir.value,name.c_str(),&destination,AT_SYMLINK_NOFOLLOW);
    if(status&&errno!=ENOENT)return fail("DESTINATION_STAT");
    if(!status&&(!S_ISREG(destination.st_mode)||destination.st_nlink!=1)){errno=EPERM;return fail("DESTINATION_TYPE");}
    const auto temporary=name+".tmp";
    FD file(openat(dir.value,temporary.c_str(),O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600));
    if(file.value<0){if(errno!=EEXIST)return fail("TEMP_CREATE");struct stat s{};if(fstatat(dir.value,temporary.c_str(),&s,AT_SYMLINK_NOFOLLOW)||!S_ISREG(s.st_mode)||s.st_nlink!=1)return fail("TEMP_TYPE");if(unlinkat(dir.value,temporary.c_str(),0))return fail("TEMP_REMOVE");file.value=openat(dir.value,temporary.c_str(),O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);}
    if(file.value<0)return fail("TEMP_RECREATE");
    auto bytes=static_cast<const unsigned char*>(data);std::size_t at=0;bool good=true;
    while(at<size){auto n=real_write(file.value,bytes+at,std::min<std::size_t>(65536,size-at));if(n<=0){good=false;break;}at+=n;}
    bytes=static_cast<const unsigned char*>(tail);at=0;
    while(good&&at<tail_size){auto n=real_write(file.value,bytes+at,std::min<std::size_t>(65536,tail_size-at));if(n<=0){good=false;break;}at+=n;}
    if(good)good=!fsync(file.value);
    if(good)good=!renameat(dir.value,temporary.c_str(),dir.value,name.c_str());
    if(good)(void)fsync(dir.value);else(void)unlinkat(dir.value,temporary.c_str(),0);
    if(!good)return fail("COMMIT");
    return true;
}
CatalogJson catalog(unsigned profile){auto b=read_slot(profile,"index.json",index_limit);if(b.empty())return {};auto j=parse_catalog(std::string(b.begin(),b.end()));if(!valid_catalog(j)||j.value("cacheProfile",0u)!=profile)return {};remember_revisions(profile,j);return j;}
std::uint64_t artwork_revision(unsigned profile,const std::string& title){if(!artwork_revisions.contains(profile))(void)catalog(profile);return artwork_revisions[profile][title];}
}
bool initialize_store(unsigned profile){std::lock_guard<std::mutex> lock(store_mutex);FD dir(directory(profile,true));disk_diagnostic=dir.value>=0?"CACHE:DISK":"CACHE:UNAVAILABLE:"+std::to_string(errno);return dir.value>=0;}
const char* store_mode(){return disk_diagnostic.c_str();}
bool store_ready(){return true;}
int preferences_state(){return 0;}
void store_startup_failed(){}
void store_tick(){}
void store_stop(){}
std::string cached_catalog(unsigned profile){std::lock_guard<std::mutex> lock(store_mutex);auto j=catalog(profile);if(!j.is_object())return {};j["partial"]=true;j["fromCache"]=true;j["diagnostics"]=CatalogJson::array({"CACHE:AWAITING_REFRESH"});return j.dump();}
std::string public_catalog(const std::string& bytes){auto j=parse_catalog(bytes);if(!valid_catalog(j))return bytes;for(auto key:{"_activity","_activityRevision","_sessions","_store"})j.erase(key);for(auto& g:j["games"]){g.erase("sourceRevision");g.erase("trophyBinding");g.erase("customTitle");}return j.dump();}
std::string update_catalog(unsigned profile,const std::string& fresh){std::lock_guard<std::mutex> lock(store_mutex);auto value=parse_catalog(fresh);auto old=catalog(profile);if(!valid_catalog(value)){if(valid_catalog(old)){old["partial"]=true;old["diagnostics"]=CatalogJson::array({"CACHE:REFRESH_INVALID"});return old.dump();}return fresh;}auto merged=merge_catalog(old,value,profile);remember_revisions(profile,merged);auto bytes=merged.dump();if(bytes.size()>index_limit||!write_slot(profile,"index.json",bytes.data(),bytes.size())){merged["diagnostics"].push_back("CACHE:WRITE_UNAVAILABLE");return merged.dump();}return bytes;}
std::string cached_preferences(unsigned profile){std::lock_guard<std::mutex> lock(store_mutex);auto b=read_slot(profile,"preferences.json",4096);return {b.begin(),b.end()};}
#ifdef TROFY_WEB_HELPER
std::string cached_catalog_revision(unsigned profile){
    std::lock_guard<std::mutex> lock(store_mutex);
    FD dir(directory(profile,false));if(dir.value<0)return {};
    FD file(openat(dir.value,"index.json",O_RDONLY|O_NOFOLLOW|O_CLOEXEC));struct stat value{};
    if(file.value<0||fstat(file.value,&value)||!S_ISREG(value.st_mode)||value.st_nlink!=1||value.st_size<=0||static_cast<std::uint64_t>(value.st_size)>index_limit)return {};
    return std::to_string(value.st_ino)+":"+std::to_string(value.st_size)+":"+std::to_string(value.st_mtim.tv_sec)+":"+std::to_string(value.st_mtim.tv_nsec);
}
int web_profile_lease(unsigned profile){
    const int fd=directory(profile,false);
    if(fd<0)return -1;
    if(flock(fd,LOCK_EX|LOCK_NB)!=0){close(fd);return -1;}
    return fd;
}
int rename_game_title(unsigned profile,const std::string& id,const std::string& title,std::string& out_title){
    if(!catalog_title(id))return 400;
    std::string clean;
    for(unsigned char c:title){
        if(c<0x20||c==0x7f)continue;
        clean.push_back(static_cast<char>(c));
        if(clean.size()>=120)break;
    }
    const auto first=clean.find_first_not_of(" \t");
    if(first==std::string::npos)clean.clear();
    else clean=clean.substr(first,clean.find_last_not_of(" \t")-first+1);
    std::lock_guard<std::mutex> lock(store_mutex);
    auto j=catalog(profile);
    if(!valid_catalog(j))return 503;
    for(auto& g:j["games"]){
        if(!g.is_object()||g.value("id","")!=id)continue;
        const std::string cur=g.value("title","");
        const bool editable=cur.empty()||cur==id||g.value("customTitle",false);
        if(!editable)return 403;
        if(clean.empty()||clean==id){
            g["title"]=id;
            g.erase("customTitle");
            out_title=id;
        }else{
            g["title"]=clean;
            g["customTitle"]=true;
            out_title=clean;
        }
        auto bytes=j.dump();
        if(bytes.size()>index_limit||!write_slot(profile,"index.json",bytes.data(),bytes.size()))return 500;
        return 200;
    }
    return 404;
}
#endif
bool save_preferences(unsigned profile,const std::string& value){if(value.empty()||value.size()>4096)return false;auto j=CatalogJson::parse(value,nullptr,false);if(!j.is_object()||j.size()>24)return false;std::lock_guard<std::mutex> lock(store_mutex);return write_slot(profile,"preferences.json",value.data(),value.size());}
bool cached_artwork(unsigned profile,const std::string& kind,const std::string& title,OriginalImage& image,std::size_t budget){
 if((kind!="cover"&&kind!="background")||!catalog_title(title))return false;std::lock_guard<std::mutex> lock(store_mutex);FD dir(directory(profile,false));if(dir.value<0)return false;
 FD file(openat(dir.value,(kind+"-"+title+".argb").c_str(),O_RDONLY|O_NOFOLLOW|O_CLOEXEC));struct stat before{},after{};unsigned header[6]{};
 if(file.value<0||fstat(file.value,&before)||!S_ISREG(before.st_mode)||before.st_nlink!=1||read(file.value,header,sizeof header)!=sizeof header||memcmp(header,"TFA2",4))return false;
 auto expected=artwork_revision(profile,title);std::uint64_t saved=std::uint64_t(header[4])|(std::uint64_t(header[5])<<32);if(expected&&expected!=saved)return false;
 unsigned w=header[1],h=header[2];auto pixels=static_cast<std::size_t>(w)*h;
 if(!w||!h||w>8192||h>8192||pixels>original_image_pixels||pixels>budget/4||before.st_size!=static_cast<off_t>(sizeof header+pixels*4))return false;
 image.width=w;image.height=h;image.opaque=header[3]==1;image.argb.resize(pixels);auto bytes=reinterpret_cast<unsigned char*>(image.argb.data());std::size_t at=0;
 while(at<pixels*4){auto n=read(file.value,bytes+at,std::min<std::size_t>(65536,pixels*4-at));if(n<=0){image={};return false;}at+=n;}
 if(fstat(file.value,&after)||before.st_size!=after.st_size||before.st_mtime!=after.st_mtime){image={};return false;}return true;
}
bool save_artwork(unsigned profile,const std::string& kind,const std::string& title,const OriginalImage& image){if((kind!="cover"&&kind!="background")||!catalog_title(title)||!image.width||!image.height||image.argb.size()!=static_cast<std::size_t>(image.width)*image.height||image.argb.size()>original_image_pixels)return false;std::lock_guard<std::mutex> lock(store_mutex);unsigned header[6]{};memcpy(header,"TFA2",4);header[1]=image.width;header[2]=image.height;header[3]=image.opaque?1:0;auto revision=artwork_revision(profile,title);header[4]=revision;header[5]=revision>>32;return write_slot(profile,kind+"-"+title+".argb",header,sizeof header,image.argb.data(),image.argb.size()*4);}
}
#endif

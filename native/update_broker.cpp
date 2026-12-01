// GPL-3.0-or-later. Fixed-loopback client for the updater payload; no external network in app.
#include "update_broker.hpp"
#include "update_protocol.hpp"
#include "system_language.hpp"
#include <algorithm>
#include <chrono>
#include <cerrno>
#include <cstring>
#include <mutex>
#include <thread>
extern "C" {
int sceNetInit(void);int sceNetTerm(void);
int sceNetPoolCreate(const char*,int,int);int sceNetPoolDestroy(int);
int sceNetSocket(const char*,int,int,int);int sceNetSocketClose(int);
int sceNetConnect(int,const void*,std::uint32_t);
int sceNetSend(int,const void*,std::size_t,int);int sceNetRecv(int,void*,std::size_t,int);
int sceNetSetsockopt(int,int,int,const void*,std::uint32_t);
int* sceNetErrnoLoc(void);
extern const unsigned char trofy_updater_elf[];
extern const unsigned long trofy_updater_elf_size;
}
namespace trofy {
namespace {
using Clock=std::chrono::steady_clock;
std::mutex updater_broker_mutex;
struct UpdaterNet {
    int initialized=sceNetInit(),pool=sceNetPoolCreate("trofy-updater-ipc",65536,0),socket=-1;
    ~UpdaterNet(){if(socket>=0)sceNetSocketClose(socket);if(pool>=0)sceNetPoolDestroy(pool);(void)initialized;}
};
struct Address {std::uint8_t length,family;std::uint16_t port;std::uint32_t ip;std::uint16_t vport;std::uint8_t zero[6];};
std::string err_json(const char* code){return std::string("{\"error\":\"")+code+"\"}";}
}
std::string read_through_updater(unsigned profile,std::atomic<bool>& cancel,int budget_ms,
                                 const char* magic,const std::string& arg) {
    if(!magic||std::strlen(magic)!=4||arg.size()>updater_max_arg)return err_json("UPDATER:INVALID_ARG");
    auto deadline=Clock::now()+std::chrono::milliseconds(std::min(std::max(budget_ms,500),12000));
    auto alive=[&]{return !cancel.load()&&Clock::now()<deadline;};
    if(trofy_updater_elf_size<64||trofy_updater_elf_size>6*1024*1024)return err_json("UPDATER:PAYLOAD_SIZE");
    std::unique_lock<std::mutex> gate(updater_broker_mutex,std::defer_lock);
    while(!gate.try_lock()){if(!alive())return err_json("UPDATER:BUSY");std::this_thread::sleep_for(std::chrono::milliseconds(5));}
    if(!alive())return err_json("UPDATER:DEADLINE");
    UpdaterNet net;if(net.pool<0)return err_json("UPDATER:NET_INIT");
    net.socket=sceNetSocket("trofy-updater-loopback",2,1,6);if(net.socket<0)return err_json("UPDATER:SOCKET");
    int timeout=100000,connect_to=300000;
    for(int option:{0x1105,0x1106,0x1109}){
        int value=option==0x1109?connect_to:timeout;
        if(sceNetSetsockopt(net.socket,0xffff,option,&value,sizeof value)<0)return err_json("UPDATER:TIMEOUT_OPT");
    }
    Address address{16,2,0x3d23,0x0100007f,0,{}};
    if(sceNetConnect(net.socket,&address,sizeof address)<0)return err_json("UPDATER:CONNECT");
    auto send_all=[&](const void* data,std::size_t size){
        auto* p=static_cast<const unsigned char*>(data);
        while(size&&alive()){
            int n=sceNetSend(net.socket,p,std::min<std::size_t>(size,32768),0);
            if(n<=0||static_cast<std::size_t>(n)>size)return false;
            p+=n;size-=static_cast<std::size_t>(n);
        }
        return !size;
    };
    auto recv_all=[&](void* bytes,std::size_t count,bool* eof=nullptr){
        if(eof)*eof=false;
        auto* p=static_cast<unsigned char*>(bytes);
        while(count&&alive()){
            int n=sceNetRecv(net.socket,p,std::min<std::size_t>(count,32768),0);
            if(n==0){if(eof)*eof=true;return false;}
            if(n<0){
                auto e=static_cast<std::uint32_t>(*sceNetErrnoLoc());
                if(e==EAGAIN||e==ETIMEDOUT||e==0x80410123u||e==0x8041013cu)continue;
                return false;
            }
            if(static_cast<std::size_t>(n)>count)return false;
            p+=n;count-=static_cast<std::size_t>(n);
        }
        return !count;
    };
    if(!send_all(trofy_updater_elf,trofy_updater_elf_size))return err_json("UPDATER:SEND_ELF");
    char ready[4];
    bool early_eof=false;
    if(!recv_all(ready,sizeof ready,&early_eof))return err_json(early_eof?"UPDATER:PAYLOAD_EOF":"UPDATER:NOT_READY");
    if(std::memcmp(ready,updater_ready,4)!=0)return err_json("UPDATER:BAD_MAGIC");
    auto nonce=static_cast<std::uint64_t>(Clock::now().time_since_epoch().count());if(!nonce)nonce=1;
    ReaderFrame request{{magic[0],magic[1],magic[2],magic[3]},profile,nonce,static_cast<unsigned>(arg.size()),0};
    request.reserved=language_tag(reader_language_id.load());
    if(!send_all(&request,sizeof request)||(!arg.empty()&&!send_all(arg.data(),arg.size())))return err_json("UPDATER:SEND_REQ");
    ReaderFrame response{};
    if(!recv_all(&response,sizeof response))return err_json("UPDATER:REPLY");
    if(!reader_frame(response,"TFR2",profile,nonce,updater_max_bytes))return err_json("UPDATER:INVALID_FRAME");
    std::string result(response.amount,'\0');
    if(!recv_all(result.data(),result.size()))return err_json("UPDATER:SHORT_RESULT");
    return result;
}
}

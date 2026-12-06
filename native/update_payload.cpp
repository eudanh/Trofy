// GPL-3.0-or-later. Dedicated updater payload entry point over 127.0.0.1:9021.
#include "update_protocol.hpp"
#include "update_service.hpp"
#include "system_language.hpp"
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstring>
#include <netinet/in.h>
#include <poll.h>
#include <signal.h>
#include <sys/socket.h>
#include <unistd.h>
extern "C" int sceUserServiceInitialize(void*);
extern "C" int sceUserServiceGetForegroundUser(int*);

#ifdef TROFY_UPDATER_TEST
extern const char* trofy_update_test_root;
#endif

int main(int argc,char** argv) {
    (void)argc;(void)argv;
    signal(SIGPIPE,SIG_IGN);
    if(signal(SIGALRM,SIG_DFL)==SIG_ERR)return 1;
    alarm(15);
    sockaddr_in peer{};socklen_t peer_size=sizeof peer;
    if(getpeername(STDOUT_FILENO,reinterpret_cast<sockaddr*>(&peer),&peer_size)
       ||peer.sin_family!=AF_INET||peer.sin_addr.s_addr!=0x0100007f)return 1;
    sceUserServiceInitialize(nullptr);
    if(write(STDOUT_FILENO,trofy::updater_ready,4)!=4)return 1;

    using Clock=std::chrono::steady_clock;
    trofy::ReaderFrame request{};
    auto* p=reinterpret_cast<unsigned char*>(&request);
    std::size_t left=sizeof request;
    auto deadline=Clock::now()+std::chrono::milliseconds(800);
    while(left&&Clock::now()<deadline){
        pollfd fd{STDIN_FILENO,POLLIN,0};
        if(poll(&fd,1,100)<=0)continue;
        auto n=read(STDIN_FILENO,p,left);
        if(n<=0)return 1;
        p+=n;left-=static_cast<std::size_t>(n);
    }
    if(left)return 1;

    const bool is_status=trofy::updater_request_frame(request,"TFU1",trofy::updater_max_arg);
    const bool is_check=trofy::updater_request_frame(request,"TFU2",trofy::updater_max_arg);
    const bool is_download=trofy::updater_request_frame(request,"TFU3",trofy::updater_max_arg);
    const bool is_cancel=trofy::updater_request_frame(request,"TFU4",trofy::updater_max_arg);
    const bool is_apply=trofy::updater_request_frame(request,"TFU5",trofy::updater_max_arg);
    if(!is_status&&!is_check&&!is_download&&!is_cancel&&!is_apply)return 1;

    std::string arg(request.amount,'\0');
    left=arg.size();
    auto* q=arg.data();
    while(left&&Clock::now()<deadline){
        pollfd fd{STDIN_FILENO,POLLIN,0};
        if(poll(&fd,1,100)<=0)continue;
        auto n=read(STDIN_FILENO,q,left);
        if(n<=0)return 1;
        q+=n;left-=static_cast<std::size_t>(n);
    }
    if(left)return 1;

    int current=-1;
    if(sceUserServiceGetForegroundUser(&current)||current==-1||static_cast<unsigned>(current)!=request.profile)return 1;

    const std::string lang=trofy::system_language(0,trofy::request_language_id(request));
    const std::string current_ver=TROFY_APP_VERSION;
    auto send=[&](const void* bytes,std::size_t size){
        auto* out=static_cast<const unsigned char*>(bytes);
        while(size){
            pollfd fd{STDOUT_FILENO,POLLOUT,0};
            if(poll(&fd,1,200)<=0)return false;
            auto n=write(STDOUT_FILENO,out,std::min<std::size_t>(size,32768));
            if(n<=0)return false;
            out+=n;size-=static_cast<std::size_t>(n);
        }
        return true;
    };
    auto reply_json=[&](const std::string& json){
        if(json.size()>trofy::updater_max_bytes)return false;
        trofy::ReaderFrame frame{{'T','F','R','2'},request.profile,request.nonce,static_cast<unsigned>(json.size()),0};
        return send(&frame,sizeof frame)&&send(json.data(),json.size());
    };

    if(is_download){
        bool start_worker=false;
        auto ack=trofy::update_begin_download(current_ver,lang,trofy::default_update_manifest_url,&start_worker);
        if(!reply_json(ack))return 1;
        shutdown(STDOUT_FILENO,SHUT_RDWR);
        if(!start_worker)return 0;
        alarm(600);
        trofy::update_run_download_job(current_ver,lang,trofy::default_update_manifest_url);
        return 0;
    }
    if(is_apply){
        std::string ready,target,final_name,sha,ver;
        auto ack=trofy::update_begin_apply(current_ver,&ready,&target,&final_name,&sha,&ver);
        if(!reply_json(ack))return 1;
        shutdown(STDOUT_FILENO,SHUT_RDWR);
        if(target.empty()||sha.empty())return 0;
        alarm(150);
        trofy::update_finish_apply(current_ver,target,final_name,sha,ver,2500,lang);
        return 0;
    }

    std::string out;
    if(is_status)out=trofy::update_status_json(current_ver);
    else if(is_check)out=trofy::update_check_json(current_ver,lang,trofy::default_update_manifest_url);
    else out=trofy::update_request_cancel(current_ver);
    return reply_json(out)?0:1;
}

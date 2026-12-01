// PC-only mocks: never sends a notification or accesses a console.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
struct TrofyNotifyRequest { char reserved[45]; char message[3075]; };
void __assert(const char*,const char*,int,const char*);
static int reported=0;
int __real_sceKernelDebugOutText(int channel,const char* text) {
    if(channel!=0||!strstr(text,"catalog.cpp:123")||!strstr(text,"validate_catalog")||
       !strstr(text,"missing minutes")||!strstr(text,"caller="))_exit(2);
    reported=1;return 0;
}
#ifdef TEST_NOTIFICATION
int sceKernelSendNotificationRequest(int device,struct TrofyNotifyRequest* request,size_t size,int blocking) {
    if(device||blocking||size!=3120||!reported||!strstr(request->message,"catalog.cpp:123"))_exit(3);
    for(unsigned i=0;i<sizeof request->reserved;i++)if(request->reserved[i])_exit(4);
    reported=2;return 0;
}
#endif
__attribute__((noreturn)) void abort(void) {
#ifdef TEST_NOTIFICATION
    _exit(reported==2?73:5);
#else
    _exit(reported==1?73:6);
#endif
}
int main(void) { __assert("validate_catalog","/local/fixture/catalog.cpp",123,"missing minutes"); return 1; }

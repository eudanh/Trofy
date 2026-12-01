// Execute the unmodified upstream patch.c against simulated process memory.
// This tests target/range discipline; it cannot validate PS5 ABI or kernel IO.
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include "kernel.h"
#include "patch.h"
#include "syscall.h"
static int fail_at,step,writes;
static unsigned char saved_caps[16],saved_attrs[32];
long __crt_syscall(long number,...){assert(number==SYS_getpid);return 1234;}
int kernel_get_ucred_caps(int pid,unsigned char out[16]){assert(pid==1234);if(++step==fail_at)return -1;memset(out,0x21,16);return 0;}
int kernel_get_ucred_attrs(int pid,unsigned char out[32]){assert(pid==1234);if(++step==fail_at)return -1;memset(out,0x11,32);return 0;}
int kernel_set_ucred_caps(int pid,const unsigned char in[16]){assert(pid==1234);if(++step==fail_at)return -1;memcpy(saved_caps,in,16);return 0;}
int kernel_set_ucred_attrs(int pid,const unsigned char in[32]){assert(pid==1234);if(++step==fail_at)return -1;memcpy(saved_attrs,in,32);return 0;}
unsigned long kernel_get_proc(int pid){assert(pid==1234);return ++step==fail_at?0:0x10000;}
int kernel_copyout(unsigned long address,void* out,unsigned long length){
    assert(address==0x103e8&&length==sizeof(unsigned long));
    if(++step==fail_at)return -1;*(unsigned long*)out=0x20000;return 0;
}
int kernel_copyin(const void* in,unsigned long address,unsigned long length){
    assert(length==sizeof(unsigned long));
    assert((address==0x200f0&&*(const unsigned long*)in==0)||(address==0x200f8&&*(const unsigned long*)in==~0UL));
    if(++step==fail_at)return -1;writes++;return 0;
}
int main(void){
    fail_at=0;step=0;writes=0;assert(__patch_init()==0&&step==8&&writes==2);
    for(unsigned i=0;i<16;i++)assert(saved_caps[i]==(i==5?0x1c:i==7?0x40:i==15?0x61:0x21));
    for(unsigned i=0;i<32;i++)assert(saved_attrs[i]==(i==3?0x91:0x11));
    for(fail_at=1;fail_at<=8;fail_at++){step=0;writes=0;assert(__patch_init()!=0);assert(step==fail_at);}
    puts("PASS: pinned SDK setup targets only its own simulated process and propagates every setup failure");
}

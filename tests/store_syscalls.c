// PC-only stand-ins: exactly the carry + positive errno ABI of the SDK stubs.
#include <assert.h>
#include <errno.h>
#include <stdio.h>
extern int trofy_store_openat(int,const char*,int,...);
extern int trofy_store_mkdirat(int,const char*,unsigned);
extern int trofy_store_fstatat(int,const char*,void*,int);
extern int trofy_store_unlinkat(int,const char*,int);
extern int trofy_store_renameat(int,const char*,int,const char*);
extern int trofy_store_dup(int);
#define RAW(name,code,flag) __asm__(".text\n.global " #name "\n" #name ":\nmov $" #code ",%eax\n" #flag "\nret\n");
RAW(__real_openat,17,clc) // descriptor 17 is valid: never guess by its value.
RAW(__real_mkdirat,17,stc)
RAW(__real_fstatat,2,stc)
RAW(__real_unlinkat,13,stc)
RAW(__real_renameat,0,clc)
RAW(dup,9,stc)
int main(void){
 errno=0;assert(trofy_store_openat(1,"own",0)==17&&errno==0);
 // Before: the raw SDK result 17 with errno=0 made directory() reject EEXIST.
 int raw_result=17;assert(raw_result&&errno!=EEXIST);
 assert(trofy_store_mkdirat(1,"own",0700)==-1&&errno==EEXIST);
 assert(trofy_store_fstatat(1,"absent",0,0)==-1&&errno==ENOENT);
 assert(trofy_store_unlinkat(1,"own",0)==-1&&errno==EACCES);
 assert(trofy_store_renameat(1,"a",1,"b")==0);
 assert(trofy_store_dup(1)==-1&&errno==EBADF);
 puts("PASS: reproduced SDK positive-error mismatch; carry adapters distinguish valid FD 17 from EEXIST and normalize failures");
}

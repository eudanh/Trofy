// Payload-only adapters for the pinned SDK's raw FreeBSD syscall stubs.
// Preserve their carry flag immediately; an error code is NOT a descriptor.
// No new syscalls, credentials, paths or permission operations are introduced.
#include <errno.h>
int* trofy_store_errno(void){return &errno;}
#define ADAPT(name,target) \
 __asm__(".text\n.global trofy_store_" #name "\n.type trofy_store_" #name ",@function\n" \
 "trofy_store_" #name ":\nsub $8,%rsp\ncall " #target "\njnc 1f\n" \
 "mov %eax,(%rsp)\ncall trofy_store_errno\nmov (%rsp),%edx\nmov %edx,(%rax)\nmov $-1,%rax\n" \
 "1:\nlea 8(%rsp),%rsp\nret\n.size trofy_store_" #name ",.-trofy_store_" #name "\n");
ADAPT(openat,__real_openat)
ADAPT(mkdirat,__real_mkdirat)
ADAPT(fstatat,__real_fstatat)
ADAPT(unlinkat,__real_unlinkat)
ADAPT(renameat,__real_renameat)
ADAPT(dup,dup)

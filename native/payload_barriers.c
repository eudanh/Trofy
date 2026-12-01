// GPL-3.0-or-later. Generic writes allow only bounded inherited stdout.
// Only the separate descriptor-confined owned store may bypass these barriers.
#include <errno.h>
#include <stdio.h>
#include <stddef.h>
#include <sys/types.h>
#include <unistd.h>
#include <sys/stat.h>
extern ssize_t __real_write(int,const void*,size_t);
ssize_t __wrap_write(int fd,const void* data,size_t size){if(fd!=STDOUT_FILENO||size>32768){errno=EPERM;return -1;}return __real_write(fd,data,size);}
int __wrap_open(const char* path,int flags,...){(void)path;(void)flags;errno=EPERM;return -1;}
FILE* __wrap_fopen(const char* p,const char* m){(void)p;(void)m;errno=EPERM;return NULL;}
FILE* __wrap_freopen(const char* p,const char* m,FILE* f){(void)p;(void)m;(void)f;errno=EPERM;return NULL;}
FILE* __wrap_fdopen(int fd,const char* m){(void)fd;(void)m;errno=EPERM;return NULL;}
int __wrap_unlink(const char* p){(void)p;errno=EPERM;return -1;}
int __wrap_remove(const char* p){(void)p;errno=EPERM;return -1;}
int __wrap_rename(const char* p,const char* q){(void)p;(void)q;errno=EPERM;return -1;}
int __wrap_mkdir(const char* p,mode_t m){(void)p;(void)m;errno=EPERM;return -1;}
int __wrap_openat(int fd,const char* p,int flags,...){(void)fd;(void)p;(void)flags;errno=EPERM;return -1;}
int __wrap_mkdirat(int fd,const char* p,mode_t m){(void)fd;(void)p;(void)m;errno=EPERM;return -1;}
int __wrap_fstatat(int fd,const char* p,struct stat* s,int flags){(void)fd;(void)p;(void)s;(void)flags;errno=EPERM;return -1;}
int __wrap_unlinkat(int fd,const char* p,int flags){(void)fd;(void)p;(void)flags;errno=EPERM;return -1;}
int __wrap_renameat(int fd,const char* p,int to,const char* q){(void)fd;(void)p;(void)to;(void)q;errno=EPERM;return -1;}
int __wrap_rmdir(const char* p){(void)p;errno=EPERM;return -1;}
int __wrap_chmod(const char* p,mode_t m){(void)p;(void)m;errno=EPERM;return -1;}
int __wrap_fchmod(int fd,mode_t m){(void)fd;(void)m;errno=EPERM;return -1;}
int __wrap_chown(const char* p,uid_t u,gid_t g){(void)p;(void)u;(void)g;errno=EPERM;return -1;}
int __wrap_fchown(int fd,uid_t u,gid_t g){(void)fd;(void)u;(void)g;errno=EPERM;return -1;}
int __wrap_truncate(const char* p,off_t n){(void)p;(void)n;errno=EPERM;return -1;}
int __wrap_ftruncate(int fd,off_t n){(void)fd;(void)n;errno=EPERM;return -1;}
ssize_t __wrap_pwrite(int fd,const void* p,size_t n,off_t off){(void)fd;(void)p;(void)n;(void)off;errno=EPERM;return -1;}
int __wrap_system(const char* p){(void)p;errno=EPERM;return -1;}
pid_t __wrap_fork(void){errno=EPERM;return -1;}
int __wrap_execve(const char* p,char* const a[],char* const e[]){(void)p;(void)a;(void)e;errno=EPERM;return -1;}
char* __wrap_getenv(const char* p){(void)p;return NULL;}
FILE* popen(const char* p,const char* m){(void)p;(void)m;errno=EPERM;return NULL;}
int mkstemp(char* p){(void)p;errno=EPERM;return -1;}
int mkstemps(char* p,int n){(void)p;(void)n;errno=EPERM;return -1;}

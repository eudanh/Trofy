#include <assert.h>
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/types.h>
int __wrap_open(const char*,int,...);
FILE* __wrap_fopen(const char*,const char*);
FILE* __wrap_freopen(const char*,const char*,FILE*);
int __wrap_unlink(const char*);
int __wrap_remove(const char*);
int __wrap_rename(const char*,const char*);
int __wrap_mkdir(const char*,mode_t);
int __wrap_rmdir(const char*);
int __wrap_chmod(const char*,mode_t);
int __wrap_fchmod(int,mode_t);
int __wrap_fchown(int,uid_t,gid_t);
int __wrap_chown(const char*,uid_t,gid_t);
ssize_t __wrap_pwrite(int,const void*,size_t,off_t);
int __wrap_truncate(const char*,off_t);
int __wrap_ftruncate(int,off_t);
char* __wrap_getenv(const char*);
int __wrap_system(const char*);
FILE* __wrap_fdopen(int,const char*);
ssize_t __wrap_write(int,const void*,size_t);
int sceKernelUsleep(unsigned int us) { (void)us; return 0; }
int __real_sceKernelDebugOutText(int channel,const char* line) { (void)channel; (void)line; return 0; }
int __real_sceSystemServiceHideSplashScreen(void) { return 0; }
int main(void) {
    const char* path="/user/home/not-a-real-user/trophy.db";
    assert(__wrap_open(path,O_RDONLY)==-1 && errno==EPERM);
    assert(__wrap_open(path,O_WRONLY|O_CREAT|O_TRUNC,0600)==-1 && errno==EPERM);
    assert(__wrap_fopen(path,"r")==NULL && errno==EPERM);
    assert(__wrap_fopen(path,"w")==NULL && errno==EPERM);
    assert(__wrap_freopen(path,"w",stdout)==NULL && errno==EPERM);
    assert(__wrap_unlink(path)==-1 && errno==EPERM);
    assert(__wrap_remove(path)==-1 && errno==EPERM);
    assert(__wrap_rename(path,"/data/test")==-1 && errno==EPERM);
    assert(__wrap_mkdir(path,0700)==-1 && errno==EPERM);
    assert(__wrap_rmdir(path)==-1 && errno==EPERM);
    assert(__wrap_chmod(path,0777)==-1 && errno==EPERM);
    assert(__wrap_fchmod(10,0777)==-1 && errno==EPERM);
    assert(__wrap_fchown(10,0,0)==-1 && errno==EPERM);
    assert(__wrap_chown(path,0,0)==-1 && errno==EPERM);
    assert(__wrap_pwrite(10,"test",4,0)==-1 && errno==EPERM);
    assert(__wrap_truncate(path,0)==-1 && errno==EPERM);
    assert(__wrap_ftruncate(0,0)==-1 && errno==EPERM);
    assert(mkstemp((char*)"/data/XXXXXX")==-1 && errno==EPERM);
    assert(setenv("PS5_SHADER_CACHE_DIR","/data/should-not-be-used",1)==0);
    assert(__wrap_getenv("PS5_SHADER_CACHE_DIR")==NULL);
    assert(__wrap_system("unused-command")==-1 && errno==EPERM);
    assert(__wrap_fdopen(10,"w")==NULL && errno==EPERM);
    assert(__wrap_write(10,"test",4)==-1 && errno==EPERM);
    puts("PASS: all persistent-file barriers refuse access; shader-cache environment is hidden");
    return 0;
}

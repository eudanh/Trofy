// Verify denied operations without allowing a real spawn or executable target.
#define _POSIX_C_SOURCE 200809L
#include <assert.h>
#include <errno.h>
#include <fcntl.h>
#include <stdio.h>
#include <sys/stat.h>
#include <unistd.h>
int main(int argc,char** argv){
    assert(argc==2);const char* path=argv[1];
    errno=0;assert(open(path,O_WRONLY|O_TRUNC)==-1&&errno==EPERM);
    errno=0;assert(open(path,O_RDONLY)==-1&&errno==EPERM);
    errno=0;assert(unlink(path)==-1&&errno==EPERM);
    errno=0;assert(rename(path,"/tmp/trofy-must-not-exist")==-1&&errno==EPERM);
    errno=0;assert(chmod(path,0777)==-1&&errno==EPERM);
    errno=0;assert(ftruncate(99,0)==-1&&errno==EPERM);
    errno=0;assert(pwrite(99,"x",1,0)==-1&&errno==EPERM);
    errno=0;assert(write(99,"x",1)==-1&&errno==EPERM);
    errno=0;assert(fork()==-1&&errno==EPERM);
    char* const args[]={"never-execute",NULL};char* const env[]={NULL};
    errno=0;assert(execve(path,args,env)==-1&&errno==EPERM);
    puts("PASS: reader file writes, removal, permissions, subprocess creation and exec denied");
}

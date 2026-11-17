#include "../native/collector.hpp"
#include <cstdio>
#include <cstdlib>
#include <string>
// Host-only mock of the read-only language parameter; never in the package.
extern "C" int sceSystemServiceParamGetInt(int parameter,int* value){
    const auto* language=std::getenv("TROFY_TEST_LANGUAGE");
    if(parameter!=1||!language)return -1;
    *value=std::atoi(language);return 0;
}
int main(int argc,char** argv){
    if(argc<3||argc>4)return 2;
    std::string root=argv[1];std::atomic<bool> cancel{false};
    trofy::Roots roots{root+"/appmeta",root,root+"/conf",root+"/sl2_log.db","","",root+"/cache"};
    auto result=trofy::collect(roots,static_cast<unsigned>(strtoul(argv[2],nullptr,16)),cancel,argc==4?atoi(argv[3]):5000);
    puts(result.c_str());return 0;
}

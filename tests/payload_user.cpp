// Only for Linux tests; never linked into the PS5 package.
extern "C" int sceUserServiceInitialize(void*){return 0;}
extern "C" int sceUserServiceGetForegroundUser(int* value){*value=1;return 0;}
extern "C" int sceSystemServiceParamGetInt(int parameter,int* value){if(parameter!=1)return -1;*value=17;return 0;}

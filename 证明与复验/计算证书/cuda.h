#include <vector>
#include <chrono>
#include <fstream>
#include <string>
#include <stdexcept>
#include <cstdio>
#include <cstdlib>
#include <cstring>
using namespace std;
extern "C" __declspec(dllimport) void* __stdcall LoadLibraryA(const char* name);
extern "C" __declspec(dllimport) void* __stdcall GetProcAddress(void*,const char*);
extern "C" __declspec(dllimport) int __stdcall SetDllDirectoryA(const char* name);
extern "C" __declspec(dllimport) unsigned __stdcall GetLastError();
namespace gpu{
using GP=unsigned long long;
using F=void*;using V=int;
double now(){using namespace std::chrono;return duration<double>(steady_clock::now().time_since_epoch()).count();}
F get(F h,const char*n){auto p=GetProcAddress(h,n);if(!p){fprintf(stderr,"missing %s\n",n);exit(3);}return p;}
F drv,nv,ctx,mod,fun;
#define API(f,...) int (__stdcall *f)(__VA_ARGS__)
#define LOAD(h,f) f=(decltype(f))get(h,#f)
API(cuInit,unsigned);API(cuDeviceGetName,char*,int,int);API(cuDevicePrimaryCtxRetain,F*,int);API(cuCtxSetCurrent,F);API(cuDeviceGetAttribute,int*,int,int);API(cuModuleLoadData,F*,const void*);API(cuModuleGetFunction,F*,F,const char*);
API(cuMemAlloc_v2,GP*,size_t);API(cuMemFree_v2,GP);API(cuMemcpyHtoD_v2,GP,const void*,size_t);API(cuMemcpyDtoH_v2,void*,GP,size_t);API(cuCtxSynchronize);API(cuGetErrorString,int,const char**);
API(cuLaunchKernel,F,unsigned,unsigned,unsigned,unsigned,unsigned,unsigned,unsigned,F,F*,F*);
API(nvrtcCreateProgram,F*,const char*,const char*,int,const char*const*,const char*const*);API(nvrtcCompileProgram,F,int,const char*const*);API(nvrtcGetProgramLogSize,F,size_t*);API(nvrtcGetProgramLog,F,char*);API(nvrtcGetCUBINSize,F,size_t*);API(nvrtcGetCUBIN,F,char*);API(nvrtcDestroyProgram,F*);
void check(int e,int line){if(e){const char*err=nullptr;cuGetErrorString(e,&err);fprintf(stderr,"cuda err %d %s at %d\n",e,err?err:"",line);exit(5);}}
#define CUDA(x) gpu::check((x),__LINE__)
void setup(const char*fname,const char*name){
    drv=LoadLibraryA("nvcuda.dll");
    const char*dir="nvrtc";
    SetDllDirectoryA(dir);
    nv=LoadLibraryA("nvrtc\\nvrtc64_120_0.dll");
    if(!nv||!drv){fprintf(stderr,"load failed %u\n",GetLastError());exit(2);}
    LOAD(drv,cuInit);LOAD(drv,cuGetErrorString);LOAD(drv,cuDeviceGetName);LOAD(drv,cuDevicePrimaryCtxRetain);LOAD(drv,cuCtxSetCurrent);LOAD(drv,cuDeviceGetAttribute);LOAD(drv,cuModuleLoadData);LOAD(drv,cuModuleGetFunction);LOAD(drv,cuMemAlloc_v2);LOAD(drv,cuMemFree_v2);LOAD(drv,cuMemcpyHtoD_v2);LOAD(drv,cuMemcpyDtoH_v2);LOAD(drv,cuCtxSynchronize);LOAD(drv,cuLaunchKernel);
    LOAD(nv,nvrtcCreateProgram);LOAD(nv,nvrtcCompileProgram);LOAD(nv,nvrtcGetProgramLogSize);LOAD(nv,nvrtcGetProgramLog);LOAD(nv,nvrtcGetCUBINSize);LOAD(nv,nvrtcGetCUBIN);LOAD(nv,nvrtcDestroyProgram);
    CUDA(cuInit(0));int a,b;char label[100]={};
    CUDA(cuDeviceGetName(label,sizeof label,0));CUDA(cuDeviceGetAttribute(&a,75,0));CUDA(cuDeviceGetAttribute(&b,76,0));fprintf(stderr,"GPU %s sm_%d%d\n",label,a,b);
    CUDA(cuDevicePrimaryCtxRetain(&ctx,0));CUDA(cuCtxSetCurrent(ctx));
    ifstream stream(fname);string src((istreambuf_iterator<char>(stream)),{});
    F pr;int e=nvrtcCreateProgram(&pr,src.c_str(),fname,0,nullptr,nullptr);
    if(e){fprintf(stderr,"nvrtc create %d\n",e);exit(8);}
    string ar="--gpu-architecture=sm_"+to_string(a)+to_string(b);
    const char*opts[]={ar.c_str(),"--std=c++17"};
    e=nvrtcCompileProgram(pr,2,opts);
    size_t z;nvrtcGetProgramLogSize(pr,&z);if(z>1){vector<char> vec(z);nvrtcGetProgramLog(pr,vec.data());fprintf(stderr,"%s\n",vec.data());}
    if(e){fprintf(stderr,"nvrtc compile %d\n",e);exit(8);}
    nvrtcGetCUBINSize(pr,&z);vector<char> bin(z);nvrtcGetCUBIN(pr,bin.data());nvrtcDestroyProgram(&pr);
    CUDA(cuModuleLoadData(&mod,bin.data()));CUDA(cuModuleGetFunction(&fun,mod,name));
}
GP alloc(size_t n){GP a;CUDA(cuMemAlloc_v2(&a,n));return a;}
void put(GP a,const void*p,size_t n){CUDA(cuMemcpyHtoD_v2(a,p,n));}
void fetch(void*p,GP a,size_t n){CUDA(cuMemcpyDtoH_v2(p,a,n));}
template<class... Args>void run(int grid,int block,Args...params){void*args[]={((void*)&params)...}; CUDA(cuLaunchKernel(fun,grid,1,1,block,1,1,0,nullptr,args,nullptr));}
void sync(){CUDA(cuCtxSynchronize());}
}



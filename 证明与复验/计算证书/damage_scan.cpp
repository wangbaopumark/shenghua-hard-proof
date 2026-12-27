#include "model2.h"
#ifdef _WIN32
#include <io.h>
#include <fcntl.h>
#endif
int main(){
#ifdef _WIN32
 if (_setmode(_fileno(stdout),_O_BINARY)==-1) return 2;
#endif
 static_assert(sizeof(uint16_t)==2);
 int kinds[]={G,R,B,X,Z,W,H,C,T,D,331,332};
 uint16_t raw[100*4*12];
 for(int a=1;a<=71;++a)for(int d=0;d<=68;++d){
   int n=0;
   for(int m=-200;m<=790;m+=10)for(int q=0;q<4;++q)for(int kind:kinds){
       int z=fight(kind,a,d,m,q);
       if(z<0||z>50000)return 3;
       raw[n++]=uint16_t(z);
   }
   if(fwrite(raw,sizeof(uint16_t),n,stdout)!=(size_t)n)return 4;
 }
 return 0;
}

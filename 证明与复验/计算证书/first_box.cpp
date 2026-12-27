#include "model2.h"
#include <map>
#include <set>
int main(int argc,char**argv){
  init();
  map<array<int,4>,map<int,set<int>>> groups;
  int total=0,candidates=0,maxap=0;
  for(int q:{1,3})for(int a=38;a<=71;a++){
   for(int r=0;r<=17;r++)for(int k=0;k<=3;k++)for(int plus=0;plus<=2;plus++)for(int minus=0;minus<=2-plus;minus++){
      ++total;
      int base=40000,peak=20*r+10*k+50*plus;
      for(int d=0;d<=68;d++){
         int pts=a-4+max(0,(d-1)/2)+r;
         if(pts<=67)base=min(base,100*pts+terminal(a,d,peak-100*minus,q)-7440);
      }
      if(base>1708)continue;
      int extra=12; // hatred with all three C; a single omission also costs 200
      for(int t=G;t<=D;t++)if(t!=C){
         int z=100*reward[t];
         int m=t==G||t==W||t==T?-200:peak;
         for(int u=1;u<=a;u++)for(int v=0;v<=u+4;v++)z=min(z,best(t,u,v,m,q));
         extra+=z*typ[t].count();
      }
      if(base+extra>1708)continue;
      ++candidates;
      if(argc>1)printf("%d %d %d %d %d %d %d\n",q,a,r,k,plus,minus,base+extra);
      groups[{q,plus,minus,a}][r].insert(k);
   }
  }
  printf("GROUPS total %d retained %d\n",total,candidates);
  for(auto &[key,h]:groups){
     auto [q,x,y,a]=key;
     printf("%c %d%d %d",q==1?'n':'Q',x,y,a);
     for(auto &[r,v]:h){printf(" %d=",r);for(int k:v)putchar(k+'0');}puts("");
  }
}

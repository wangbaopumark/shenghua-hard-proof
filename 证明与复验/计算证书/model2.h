#pragma once
#include "board.h"
#include <cstdio>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <cassert>
#include <cmath>
#include <algorithm>
#include <array>
#include <vector>
#include <string>
#include <chrono>
#include <unordered_map>
using namespace std;
using U=uint64_t;
using Byte=uint8_t;
constexpr int INF=50000;
constexpr int loc(int x,int y){return x+13*y;}
struct Mask {
 U a=0,b=0,c=0;
 bool operator==(const Mask &o)const{return a==o.a&&b==o.b&&c==o.c;}
 Mask operator|(Mask o)const{return {a|o.a,b|o.b,c|o.c};}
 Mask operator&(Mask o)const{return {a&o.a,b&o.b,c&o.c};}
 Mask operator-(Mask o)const{return {a&~o.a,b&~o.b,c&~o.c};}
 Mask operator^(Mask o)const{return {a^o.a,b^o.b,c^o.c};}
 bool has(int p)const{return ((p<64?a:p<128?b:c)>>(p&63))&1;}
 bool any()const{return (a|b|c)!=0;}
 int count()const{return __builtin_popcountll(a)+__builtin_popcountll(b)+__builtin_popcountll(c);}
 int first()const{return a?__builtin_ctzll(a):b?64+__builtin_ctzll(b):128+__builtin_ctzll(c);}
 int pop(){int p=first();if(a)a&=a-1;else if(b)b&=b-1;else c&=c-1;return p;}
 template<int n> Mask lshift()const{return {a<<n,(b<<n)|(a>>(64-n)),(c<<n)|(b>>(64-n))};}
 template<int n> Mask rshift()const{return {(a>>n)|(b<<(64-n)),(b>>n)|(c<<(64-n)),c>>n};}
};
Mask typ[Count],bit[169],adj[169],leftEdge,rightEdge,freeThings,potions,monsters,all,zone[8],zone2[8],maskX;
struct Pair {int a,b,i;};
vector<Pair> pinches;
Mask neighbors(Mask x){return ((x-leftEdge).rshift<1>()|(x-rightEdge).lshift<1>()|x.rshift<13>()|x.lshift<13>())&all;}
Mask flood(Mask f,Mask open){
 for(;;){Mask y=f|(neighbors(f)&open);if(y==f)return f;f=y;}
}
int power(int h,int w){return w>0?(h-1)/w:INF;}
int fight(int t,int a,int d,int m,int q){
 a+=(q&1?3:0)-(q&2?1:0);
 d=max(0,d+(q&2?6:0)-(q&1?1:0));
 m=max(0,m+(q&2?20:0));
 int g=a-d;
 if(t==G||t==R||t==B||t==X||t==D){
  if(g<=0)return INF;
  if(t==G)return 79/g*g+2*m;
  if(t==R)return max(0,99/g*g-m);
  if(t==B)return max(0,59/g*a-m);
  if(t==X)return max(0,199/g*g-m);
  return max(0,119*g-m);
 }
 if(t==Z)return a<=2?INF:max(0,(79/(a-2))*2*max(0,20-d)-m);
 if(t==C)return a<=1?INF:max(0,(119/(a-1))*max(0,25-d)-m);
 if(t==T)return a<=5?INF:(99/(a-5))*10+2*m;
 if(t==W)return a<=8?INF:(179/(a-8))*max(0,28-d)+2*m;
 if(t==H)return a<=6?INF:max(0,354-m);
 if(t==332)return a<=34?INF:max(0,339*max(0,34-d)-m);
 if(t==331)return a<=40?INF:max(0,2536-m);
 abort();
}
int best(int t,int a,int d,int m,int e){
 int c=fight(t,a,d,m,0);
 if(e&1)c=min(c,fight(t,a,d,m,1));
 if(e&2)c=min(c,fight(t,a,d,m,2));
 if(e==3)c=min(c,fight(t,a,d,m,3));
 return c;
}
int terminal(int a,int d,int m,int e){
 int z=0;
 for(int t:{332,int(B),int(T),int(W),int(T),331})z+=best(t,a,d,m,e);
 return z;
}
// end attack (with no equipment) classes
constexpr int lo[]={38,39,40,41,42,43,47,52}, hi[]={38,39,40,41,42,46,51,71};
constexpr int NA=sizeof(lo)/sizeof(int);
int fee[2][NA][36][36];
struct MS {int plus,mn,extra;};
vector<MS> envelopes[3][4][70];
void init_bound(){
 for(int q=0;q<2;q++)for(int j=0;j<NA;j++){
  int (&ar)[36][36]=fee[q][j];
  for(auto &r:ar)fill(r,r+36,INF);
  for(int a=lo[j];a<=hi[j];a++)for(int d=0;d<=70;d++){
   int ap=a-4,dp=max(0,(d-1)/2);
   if(ap+dp>67)continue;
   for(int m=0;m<=130+20*(67-ap-dp);m+=10){
    int cost=terminal(a,d,m,q?3:1)+100*(ap+dp)-7440-4*m;
    if(cost<0){printf("bad terminal %d %d %d %d\n",a,d,m,cost);abort();}
    for(int extra=0;extra<=2;extra++){
     int u=min(35,ap+extra);
     ar[u][dp]=min(ar[u][dp],cost+100*extra);
    }
   }
  }
  // ap already spent above 35 treated as 35 (optimistic)
  for(int u=35;u>=0;--u)for(int v=35;v>=0;--v){
   if(u<35)ar[u][v]=min(ar[u][v],ar[u+1][v]);
   if(v<35)ar[u][v]=min(ar[u][v],ar[u][v+1]);
  }
 }
 for(int n=0;n<=2;n++)for(int k=0;k<=3;k++)for(int cur=-20;cur<=49;cur++){
  auto &out=envelopes[n][k][cur+20];
  for(int sub=0;sub<=n;sub++)for(int add=0;add<=n-sub;add++)for(int gems=0;gems<=k;gems++)for(int mp=0;mp<=17;mp++){
   int peak=(cur+2*mp+gems+add*5)*10,base=max(0,peak-sub*100),mn=max(0,cur*10-sub*100);
   int extra=mp*100+4*base;if(extra>1708)break;
   bool skip=false;
   for(auto r:out)if(r.extra<=extra&&r.plus>=peak&&r.mn<=mn){skip=true;break;}
   if(skip)continue;
   out.erase(remove_if(out.begin(),out.end(),[&](MS r){return extra<=r.extra&&peak>=r.plus&&mn<=r.mn;}),out.end());
   out.push_back({peak,mn,extra});
  }
  sort(out.begin(),out.end(),[](MS x,MS y){return x.extra<y.extra;});
 }
}
int cpos[]={14,16,122};
void init(){
 for(int i=0;i<169;i++){
  U x=U(1)<<(i%64);bit[i]={i<64?x:0,(i>=64&&i<128)?x:0,i>=128?x:0};
  typ[cells[i]]=typ[cells[i]]|bit[i];all=all|bit[i];
  if(i%13==0)leftEdge=leftEdge|bit[i];if(i%13==12)rightEdge=rightEdge|bit[i];
  for(int j=0;j<3;j++)if(i!=cpos[j]&&abs(i%13-cpos[j]%13)<=1&&abs(i/13-cpos[j]/13)<=1)
   for(int k=0;k<8;k++)if(k>>j&1){zone2[k]=zone2[k]|(zone[k]&bit[i]);zone[k]=zone[k]|bit[i];}
 }
 for(int i=0;i<169;i++){
  adj[i]=neighbors(bit[i]);
  for(int v:{1,13})if(i-v>=0&&i+v<169&&(v==13||(i%13!=0&&i%13!=12))&&cells[i-v]==cells[i+v]&&(cells[i-v]==R||cells[i-v]==Z||cells[i-v]==W))
   pinches.push_back({i-v,i+v,i});
 }
 for(int t:{Key,Sword,Shield,Pick,Fly})freeThings=freeThings|typ[t];
 potions=typ[Rpot]|typ[Bpot]|typ[Gpot];
 for(int t=G;t<=D;t++)monsters=monsters|typ[t];
 init_bound();
}


#include "model2.h"
#include <tuple>
#include <map>
using namespace chrono;
auto baseT=steady_clock::now();
double timer(){return duration<double>(steady_clock::now()-baseT).count();}
using I=long long;
int bmin=0,bmax=5,greenMax=3,imin=0,imax=1,preK=3;

int LIM=1708;
constexpr int DA=17, CA=44, NM=3;
int rlow=0,rhigh=5,klow=0,khigh=3,alo=38,ahi=44,groupN=1;
int direction=1,locks=0,flavor=0,first=-1;
int obMod(int j){return j==0?0:j==2?-50:direction<0?-100:50;}
int unit[4][16][CA][DA+1][NM+1][3][Count];
int ceilx(int h){
 if(!h)return 0;
 if(h<=50)return 50;
 if(h<=100)return 100;
 return ((h+24)/25)*25;
}
bool shieldLayer=false;
void planWages(){
 for(int a=0;a<CA;a++)for(int d=0;d<=DA;d++)for(int i=0;i<=rhigh;i++)for(int j=0;j<=2;j++)for(int k=khigh;k<=khigh;k++)for(int locked=0;locked<=15;locked++){
    int *q=unit[k][locked][a][d][i][j];fill(q,q+Count,INF);
    for(int t=G;t<=D;t++){
      int m=i*20+obMod(j)+((t==G||t==W||t==T)?0:min(10*k,(locked&2?20:30)));
      if(t==G||t==T||t==W){if(j==2)m=max(m,10*bmin-50);}
      else if(j<2)m=min({m,10*bmax+50*j,20*i+10*preK+50*j});
      for(int x=(locked&4)?max(37,a+1):a+1;x<=min(a+4-((locked&1)&&t!=C?1:0)-((locked&8)?1:0),ahi);x++)for(int y=2*d;y<=(d==DA?max(x+4,38):2*d+2);y++)
         q[t]=min(q[t],best(t,x,y,m,3-(((locked&1)||(shieldLayer&&(locked&8)))?2:0)-((locked&2)/2)));
    }
 }
}
#include "cuda.h"
struct FeesGPU {int pay[10],blue[10],terminal,valid;};
struct alignas(8) Price4{short b,r,u,v;};
bool verifyLedger=false;
static constexpr int NR=15360, BR=1280;
struct Ledger {
 int nl=8,period=0,thin=1;
 vector<Price4> data;
 vector<FeesGPU> fees;
 int hi=0,mag=0;
 int key(int a,int d,int i,int j,int l)const{return (((a*18+d)*mag+i)*3+j)*nl+l;}

#include "shoal_verify.h"
 gpu::GP setup(int locksN=8,int slim=1,int tight=0,int restrictBlue=0,int ruby=0){
   if(groupN!=1||rhigh>4||(locksN!=8&&locksN!=4&&locksN!=1&&locksN!=2))abort();
   nl=locksN;thin=slim;period=thin?BR:NR;hi=ahi;mag=ruby?3:rhigh+1;
   int total=hi*18*mag*3*nl;
   if(1ll*total*NR>=2100000000)abort();
   fees.clear();
   fees.resize(total);
   if(!ruby){
   for(int a=0;a<hi;a++)for(int d=0;d<=DA;d++)for(int i=0;i<mag;i++)for(int j=0;j<3;j++)for(int l=0;l<nl;l++){
      auto &k=fees[key(a,d,i,j,l)];
      int *q=unit[khigh][(l&3)+((l&4)*2)][a][d][i][j];
      copy(q+G,q+D+1,k.pay);
      if(tight&&(l&1)){
         for(int t=G;t<=D;t++)if(t!=C){
            int m=i*20+obMod(j)+((t==G||t==T||t==W)?0:min(khigh,(l&2)?1:2)*10);
            if(t==G||t==T||t==W){if(j==2)m=max(m,10*bmin-50);}
            else if(j<2)m=min({m,10*bmax+50*j,20*i+10*preK+50*j});
            int cut=INF;for(int x=a+1;x<=min(ahi,a+3-((l&4)?1:0));x++)for(int y=2*d;y<=(d==DA?max(x+4,38):2*d+2);y++)cut=min(cut,best(t,x,y,m,(l&2)?0:1));
            k.pay[t-G]=cut;
         }
      }
      copy(k.pay,k.pay+10,k.blue);
      if(restrictBlue&&d<DA)for(int t=G;t<=D;t++){
         int none=(l&1)&&t!=C;
         int may=3-int((l&2)!=0)-(tight&&none);
         int m=20*i+obMod(j)+((t==G||t==T||t==W)?0:10*min(khigh,may));
         if(t==G||t==T||t==W){if(j==2)m=max(m,10*bmin-50);}
         else if(j<2)m=min({m,10*bmax+50*j,20*i+10*preK+50*j});
         int z=INF;
         for(int x=a+1;x<=min(ahi,a+4-none-int((l&4)!=0));x++)for(int y=2*d;y<=2*d+1;y++)
            z=min(z,best(t,x,y,m,3-2*int((l&1)||(shieldLayer&&(l&4)))-int((l&2)!=0)));
         k.blue[t-G]=z;
      }
      k.valid=j<2?i<=imax&&2*i<=bmax:i>=imin&&2*i+khigh>=bmin;
      k.terminal=10000;
   }
   for(int A=alo;A<=hi;A++)for(int D=0;D<=68;D++)for(int i=max(imin,rlow);i<mag;i++)for(int k=klow;k<=khigh;k++)if(2*i+k>=bmin){
      int price=terminal(A,D,20*i+10*k-50,3)-7440;
      for(int a=A-4;a<A;a++)for(int d=max(0,(D-1)/2);d<=D/2;d++)if(a+d+i<=67)for(int l=0;l<nl;l++){
         auto &z=fees[key(a,min(d,DA),i,2,l)].terminal;
         z=min(z,4*(price+100*(a+d+i)));
      }
   }


      }else{
     for(int a=0;a<hi;a++)for(int d=0;d<=DA;d++)for(int ri=0;ri<mag;ri++)for(int j=0;j<3;j++)for(int l=0;l<nl;l++){
      const int i=rhigh,red=ri+1;
      auto &k=fees[key(a,d,ri,j,l)];
      for(int t=G;t<=D;t++){
         int none=(l&1)&&t!=C;
         int may=3-int((l&2)!=0)-int(tight&&none);
         int m=20*i+obMod(j)+((t==G||t==T||t==W)?0:10*min(khigh,may));
         if(t==G||t==T||t==W){if(j==2)m=max(m,10*bmin-50);}
         else if(j<2)m=min({m,10*bmax+50*j,20*i+10*preK+50*j});
         int x=a+1+red,v=INF,w=INF;
         if(x<=min(ahi,a+4-none-int((l&4)!=0))){
           for(int y=2*d+(d<DA);y<=(d==DA?max(x+4,38):2*d+2);y++){
              int fee=best(t,x,y,m,3-2*int((l&1)!=0)-int((l&2)!=0));
              v=min(v,fee);
              if(!restrictBlue||d==DA||y<=2*d+1)w=min(w,fee);
           }
         }
         k.pay[t-G]=v;k.blue[t-G]=w;
      }
      k.valid=j>=1;
      k.terminal=10000;
     }
     for(int A=alo;A<=hi;A++)for(int D=0;D<=68;D++)for(int i=rhigh;i<=rhigh;i++)for(int k=klow;k<=khigh;k++)if(2*i+k>=bmin){
       int price=terminal(A,D,20*i+10*k-50,3)-7440;
       for(int a=A-4;a<A;a++)for(int d=max(0,(D-1)/2);d<=D/2;d++)if(a+d+i<=67)for(int l=0;l<nl;l++)for(int ri=0;ri<mag;ri++){
         auto &z=fees[key(a,min(d,DA),ri,2,l)].terminal;
         z=min(z,4*(price+100*(a+d+i)));
       }
     }
   }
   auto tick=gpu::now();
   CUDA(gpu::cuModuleGetFunction(&gpu::fun,gpu::mod,"ledger"));
   auto packed=gpu::alloc(1ull*total*sizeof(FeesGPU));
   auto out=gpu::alloc(8ull*total*NR);
   gpu::put(packed,fees.data(),total*sizeof(FeesGPU));
   for(int z=0;z<=hi+43+mag;z++)gpu::run((total/hi*NR+255)/256,256,out,packed,z,hi,mag,LIM*4,nl,tight,int(bmin-2*imax==3),int(flavor==2),ruby);
   gpu::sync();if(verifyLedger)verify(out,tight,ruby);gpu::GP dest=out;
   if(ruby){
     if(!thin||mag!=3)abort();
     const int small=total/3*BR;
     dest=gpu::alloc(8ull*small);
     CUDA(gpu::cuModuleGetFunction(&gpu::fun,gpu::mod,"red_rows"));
     gpu::run((small+255)/256,256,dest,out,small,nl);
     gpu::sync();CUDA(gpu::cuMemFree_v2(out));
   }else if(shieldLayer){
     if(!thin||nl!=8||mag!=rhigh+1)abort();
     const int small=hi*18*4*BR;
     dest=gpu::alloc(8ull*small);
     CUDA(gpu::cuModuleGetFunction(&gpu::fun,gpu::mod,"shield_rows"));
     gpu::run((small+255)/256,256,dest,out,small,mag);
     gpu::sync();CUDA(gpu::cuMemFree_v2(out));
   }else if(thin){
     dest=gpu::alloc(8ull*total*period);
     CUDA(gpu::cuModuleGetFunction(&gpu::fun,gpu::mod,"select_rows"));
     gpu::run((total*period+255)/256,256,dest,out,total*period);
     gpu::sync();CUDA(gpu::cuMemFree_v2(out));
   }
   CUDA(gpu::cuMemFree_v2(packed));
   printf("table %.3f s nl %d tight %d price entries %lld compact %d MB\n",gpu::now()-tick,nl,tight,4ll*total*NR,int(shieldLayer?8ll*hi*18*4*BR/1000000:8ll*total*period/(ruby?3:1)/1000000));fflush(stdout);
   return dest;
 }
} ledger;


#include "shoal_core.h"
#include "shoal_board.h"
#include "shoal_host.h"

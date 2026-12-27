
#include <deque>
#include <memory>
#include <bit>
namespace Pilot{
using namespace gpu;
using N=Sea::Node;
using L=Sea::Live;
using RecordGPU=Sea::Record;
using V=Sea::V;
using Cnt=Sea::Counters;
using Map=Sea::Info;
using u32=Sea::u32;
Map map{};
vector<V> bottle(32768);
vector<Sea::u16> pay;
vector<Sea::Score> quoteHost[13];
V cvt(Mask a){return {a.a,a.b,a.c};}
// Every component has its own best attack and defense. These hypothetical
// choices do not have to be simultaneously attainable.
Sea::Prices cheap[45*35*4];
void setPrices(){
 for(int a=ahi-1;a>=0;a--)for(int d=34;d>=0;d--)for(int i=rhigh;i>=0;i--){
   int idx=(a*35+d)*4+i;
   auto &f=cheap[idx];
   f.last=i<rlow?3000:map.last[a][d][i];
   if(a+1<ahi)f.last=min(f.last,cheap[idx+140].last);
   if(d<34)f.last=min(f.last,cheap[idx+4].last);
   if(i<rhigh)f.last=min(f.last,cheap[idx+1].last);
   for(int t=G;t<=D;t++){
      auto &fee=f.pre[t-G],&later=f.post[t-G];
      bool pure=t==G||t==W||t==T;
      int peak=pure?20*i+50:50+min(bmax*10,20*imax+10*preK);
      int down=pure?max(20*i-50,10*bmin-50):20*rhigh+10*khigh-50;
      int x=50000,y=50000;
      for(int v=2*d;v<=2*d+1;v++){
         x=min(x,best(t,a+1,v,peak,3));y=min(y,best(t,a+1,v,down,3));
      }
      fee=x;later=y;
      if(a+1<ahi)fee=min(fee,cheap[idx+140].pre[t-G]),later=min(later,cheap[idx+140].post[t-G]);
      if(d<34)fee=min(fee,cheap[idx+4].pre[t-G]),later=min(later,cheap[idx+4].post[t-G]);
   }
 }
 map.cheapest=cheap;
}

void basic(){
 map.board=cvt(all);map.left=cvt(leftEdge);map.right=cvt(rightEdge);
 for(int j=0;j<Count;j++){map.type[j]=cvt(typ[j]);map.points[j]=reward[j];}
 map.hp[0]=cvt(typ[Rpot]);map.hp[1]=cvt(typ[Bpot]);map.hp[2]=cvt(typ[Gpot]);
 map.potion=cvt(potions);map.monsters=cvt(monsters);
 map.equip=cvt(typ[Green]|typ[Blue]|typ[Red]|typ[Sword]|typ[Shield]);map.free=cvt(freeThings);
 int j=0,x=0;int pp[15]={};
 for(int i=0;i<169;i++){
   map.around[i]=cvt(adj[i]);map.tile[i]=cells[i];
   if(potions.has(i)){pp[j]=i;map.pid[i]=1u<<j++;}
   if(monsters.has(i)){
     map.serial[i]=x++;
     auto &b=reward[cells[i]]==1?map.weight1:reward[cells[i]]==2?map.weight2:map.weight3;
     b=b|cvt(bit[i]);
   }
 }
 if(x!=44||j!=15||pinches.size()>32)abort();
 for(int k=1;k<32768;k++)bottle[k]=bottle[k&(k-1)]|cvt(bit[pp[__builtin_ctz(k)]]);
 for(int i=0;i<8;i++)map.hazard[i]=cvt(zone[i]),map.twice[i]=cvt(zone2[i]);
 for(int i=0;i<3;i++)map.zoneCell[i]=cpos[i];
 for(auto r:pinches){
    auto &p=map.pin[map.pins++];p[0]=r.a;p[1]=r.b;p[2]=r.i;
 }
 for(int r=0;r<=2;r++)for(int b=0;b<=10;b++)for(int g=0;g<=3;g++){
    auto &a=map.vault[r][b][g];
    fill(begin(a),end(a),255);
    for(int i=0;i<=r;i++)for(int j=0;j<=b;j++)for(int k=0;k<=g;k++)a[2*i+5*j+12*k]=2*i+5*j+12*k;
    for(int i=90;i;i--)a[i-1]=min(a[i-1],a[i]);
 }
 for(int a=0;a<=44;a++)for(int d=0;d<=34;d++)for(int i=0;i<=3;i++){
   int z=3000;
   for(int A=max(alo,a+1);A<=min(ahi,a+4);A++)for(int D=2*d;D<=2*d+2;D++)for(int k=klow;k<=khigh;k++){
     if(2*i+k<bmin||i<imin)continue;
     z=min(z,100*(a+d+i)+terminal(A,D,20*i+10*k-50,3)-7440);
   }
   map.last[a][d][i]=z;
 }
 map.limitA=alo;map.upperA=ahi;map.lowR=rlow;map.highR=rhigh;map.lowK=klow;map.highK=khigh;
 map.lowB=bmin;map.highB=bmax;map.lowI=imin;map.highI=imax;map.preK=preK;map.magicN=rhigh+1;
 map.location=flavor;map.cost=LIM;
 for(int i=0;i<=44;i++)map.filterCell[i]=map.filterAct[i]=map.tagStone[i]=map.tagFlight[i]=-1;
 map.gateSet=map.board;setPrices();
}
void fillCosts(){
 int size=Sea::rewardPriceIndex(ahi,0,0,0,0,0,0,0);
 pay.resize(size);
 // Lower prices for independently selectable touched gems. Prefix maxima
 // of availability are minima of prices along the red and blue directions.
 for(int a=0;a<ahi;a++)for(int d=0;d<=min(34,67-a);d++)for(int i=0;i<=rhigh;i++)for(int j=0;j<=2;j++){
   if(j<2&&i>imax)continue;
   for(int e=0;e<4;e++)for(int red=0;red<=3;red++)for(int blue=0;blue<=2;blue++)for(int green=0;green<=3;green++){
     int l=Sea::rewardPriceIndex(a,d,i,j,e,red,blue,green);
     for(int t=G;t<=D;t++){
       bool pure=(t==G||t==W||t==T);
       int mg=i*20+obMod(j)+10*green;
       int z=best(t,a+1+red,2*d+blue,mg,e);
       pay[l+t-G]=z;
     }
   }
 }
}
void gpuSelect(const char*sym){CUDA(gpu::cuModuleGetFunction(&gpu::fun,gpu::mod,sym));}
template<class T> GP publish(const T*data,size_t n){
    auto out=gpu::alloc(sizeof(T)*n);gpu::put(out,data,sizeof(T)*n);return out;
}
vector<Sea::Score> shieldHost[6];
Map hostCopy(){
 Map host=map;
 host.cheapest=cheap;host.bottles=bottle.data();host.hit=pay.data();
 int rows=ahi*18*(rhigh+1)*3;
 for(int j=0;j<=6;j++){
    const Sea::Score* p=j==6?map.whole:map.tables[j];
    auto &bag=quoteHost[j];
    bag.resize(1ull*rows*(j==6?NR:BR*map.NL));gpu::fetch(bag.data(),GP(p),bag.size()*sizeof(Sea::Score));
    if(j==6)host.whole=bag.data();else host.tables[j]=bag.data();
 }
 for(int row=0;row<6;row++){
    auto &bag=quoteHost[7+row];
    bag.resize(1ull*ahi*18*3*map.NL*BR);
    gpu::fetch(bag.data(),GP(map.redTable[row]),bag.size()*sizeof(Sea::Score));
    host.redTable[row]=bag.data();
 }
 for(int row=0;row<6;row++){
    auto &bag=shieldHost[row];
    bag.resize(1ull*ahi*18*4*BR);
    gpu::fetch(bag.data(),GP(map.shields[row]),bag.size()*sizeof(Sea::Score));
    host.shields[row]=bag.data();
 }
 return host;
}
void prepareGpu(){
 gpu::setup("shoal.cu","ledger");
 auto dev=gpu::alloc(24);gpuSelect("sizecheck");gpu::run(1,1,dev);
 u32 layout[5]={sizeof(N),sizeof(Map),sizeof(Cnt),sizeof(L),sizeof(Sea::Memo)},gpuSize[5];
 gpu::fetch(gpuSize,dev,sizeof gpuSize);CUDA(gpu::cuMemFree_v2(dev));
 for(int i=0;i<5;i++)if(layout[i]!=gpuSize[i]){printf("Layout mismatch %d %u %u\n",i,layout[i],gpuSize[i]);exit(9);}
 for(int row=0;row<6;row++)map.tables[row]=(const Sea::Score*)ledger.setup(map.NL,1,row%3,row/3);
 map.whole=(const Sea::Score*)ledger.setup(1,0);
 for(int row=0;row<6;row++)map.redTable[row]=(const Sea::Score*)ledger.setup(map.NL,1,row%3,row/3,1);
 if(map.NL!=8)abort();
 shieldLayer=true;planWages();
 for(int row=0;row<6;row++)map.shields[row]=(const Sea::Score*)ledger.setup(map.NL,1,row%3,row/3);
 shieldLayer=false;planWages();
 map.cheapest=(const Sea::Prices*)publish(cheap,45*35*4);
 map.bottles=(const V*)publish(bottle.data(),bottle.size());
 fillCosts();
 map.hit=(const Sea::u16*)publish(pay.data(),pay.size());
 printf("initialized %.3f s prices %llu pinches %d\n",timer(),(unsigned long long)pay.size(),int(map.pins));fflush(stdout);
}
N start(){N s{};s.open=cvt(typ[Open]);s.pos=162;s.fly=1;return s;}
void setLine(bool restrictWalls=true){
 FILE*f=fopen("video.in","r");if(!f)abort();
 map.shortWall=restrictWalls;map.gateSet={};
 int x,y,o,t,w,n=0,m=0,p=0;
 while(fscanf(f,"%d%d%d%d%d",&x,&y,&o,&t,&w)==5){
    if(y<0){p++;continue;}
    map.gateSet=map.gateSet|cvt(bit[y]);
    if(cells[y]==Ob)m++;
    if(!reward[cells[y]])continue;
    map.filterCell[n]=y;map.filterAct[n]=o;map.tagStone[n]=m;map.tagFlight[n]=p;n++;
 }
 if(n!=44||m!=2||p!=2)abort();fclose(f);
}
void show(const N&n){
 printf("o %llx %llx %llx index %u cover %u loss %u ap %u dp %u mp %u hate %u fly %u phase %u\n",n.open.a,n.open.b,n.open.c,n.pos,n.cover,n.loss,n.ap,n.dp,n.mp,n.hate,n.fly,n.phase);
 printf("doses %u %u\n",n.mark&32767,n.mark>>15);
}
}

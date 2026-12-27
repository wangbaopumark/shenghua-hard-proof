// Geometry/history stress: a small independent physical game with adjacent
// in-place drinking and gate opening, compared to opal arithmetic and the
// delayed movement rules. State storage and search order are independent of GPU.
#define OPAL_LIBRARY
#include "opal_check.cpp"
#include <vector>
#include <unordered_map>
namespace Probe{
constexpr int N=12,SIZE=1<<N,U=SIZE-1;
int adj[SIZE],pc[SIZE],mirror[SIZE];
void geometry(){
 for(int a=1;a<SIZE;a++){
    int p=std::countr_zero(unsigned(a)),b=1<<p;
    adj[a]=adj[a^b]|(p%4?b>>1:0)|(p%4==3?0:b<<1)|(b>>4)|(b<<4&U);
    pc[a]=1+pc[a^b];mirror[a]=mirror[a^b]|1<<(N-1-p);
 }
}
int fillSmall(int a,int o){for(;;){int z=a|(adj[a]&o);if(z==a)return a;a=z;}}
struct Tiny{
 int air=0,walls=0,doors=0,f=0,normal=0,x=0,pots=0,feesA,feesX,ha,hx,pins,freepins,h0,fly,wcap,kcap,gift,giftX,lateWall,lateKey;
 int mask[SIZE]{},pids[4]={2,3,9,12},spots[4]{};
 char text[13]="..##|fAXrbgb";
 Tiny(){
   for(int i=1;i<N;i++)std::swap(text[i],text[i+roll(N-i)]);
   int j=1;
   for(int i=0;i<N;i++){
      int z=1<<i;
      switch(text[i]){
      case '.':air|=z;break;case '#':walls|=z;break;case '|':doors|=z;break;
      case 'f':f=z;break;case 'A':normal=z;break;case 'X':x=z;break;
      case 'r':spots[0]=z;pots|=z;break;
      case 'b':spots[j]=z;pots|=z;j=3;break;
      case 'g':spots[2]=z;pots|=z;break;
      }
   }
   for(int z=1;z<SIZE;z++)for(int i=0;i<4;i++)if(z&spots[i])mask[z]|=1u<<pids[i];
   feesA=roll(450);feesX=roll(350);ha=sub(U-1);hx=sub(U-1);
   pins=sub(U-1);freepins=sub(pins);
   h0=80+roll(250);fly=1;wcap=1+roll(2);kcap=roll(3)>0;gift=100*roll(3);giftX=100*roll(3);lateWall=roll(3)?0:(roll(2)?normal:f);lateKey=kcap?0:(roll(2)?x:f);
 }
 int tiles(u32 pid)const{int z=0;for(int j=0;j<4;j++)if(pid>>pids[j]&1)z|=spots[j];return z;}
 int base(int o)const{return h0+int(bool(o&normal))*gift+int(bool(o&x))*giftX;}
};
struct Mini{
 int o,p,f,L;
 u32 cover,mark;
 int prev,entered,hist,area;
};
struct Totals{
 long long expanded=0,duplicates=0,eqHist=0,lessHist=0,ban=0,back=0,land=0,landK=0,landD=0,combat=0,prep=0,retag=0,attacks=0,sk_old=0,sk_hist=0,sk_adj=0,sk_dead=0;
} stats;
std::array<int,4> tinyRun(const Tiny&t,int mode){
 bool fast=mode>=0,virt=mode>=3;if(virt)mode-=3;
 std::vector<Mini> queue;
 std::unordered_map<u64,std::pair<int,int>> memo;
 auto offer=[&](Mini s){
   int flames=(s.o&t.x?0:t.hx)|(s.o&t.normal?0:t.ha);
   int pinmask=s.o&t.normal?t.freepins:t.pins;
   int hot=flames|pinmask;
   int area=s.p;
   for(;;){
     if(!(s.p&hot))area=fillSmall(area,s.o&~hot);
     int bonus=adj[area]&t.f&~s.o;
     if(!bonus)break;
     s.o|=bonus;s.prev=s.entered=s.hist=0;
   }
   if(fast){
     u32 bits=t.mask[adj[area]&t.pots&~s.o];
     u32 k=s.mark&32767,d=s.mark>>15&32767;
     if(bits&~(s.cover&~(k|d))){
       if(bits&(k|d))stats.retag++;
       s.prev=s.entered=s.hist=0;
       s.cover|=bits;s.mark=deferred(k&~bits,d&~bits,s.mark>>30);
     }
     check(!(t.mask[s.o]&s.cover),"small graph paid overlaps uncommitted");
   }
   s.area=area;s.p=area&-area;
   check(s.L<t.base(s.o)+val[t.mask[s.o]],"small graph hp");
   queue.push_back(s);
 };
 auto event=[&](Mini s,int price,bool pinch,int foe){
   int M=t.base(s.o)+val[t.mask[s.o]];
   if(foe){s.o|=foe;s.hist=s.prev=s.entered=0;stats.attacks++;}
   if(!fast){
     if(s.L+price>=M)return;
     s.L+=price;
     if(foe==t.x)s.L=M-1;
     if(pinch)s.L+=(M-s.L)/2;
     offer(s);return;
   }
   Node a{};a.loss=s.L+price;a.open=masks[t.mask[s.o]];a.cover=s.cover;a.mark=s.mark;
   if(s.hist)a.tag=2,a.hist=one(0);
   Sink sink{sinkbuf};
   if(foe==t.x)opalPay<1>(m,a,3,M,2,false,sink);
   else if(foe)opalPay<0>(m,a,3,M,1,false,sink);
   else opalPay<2>(m,a,0,M,0,pinch,sink);
   for(int i=0;i<sink.n;i++){
      const auto&u=sink.data[i];Mini z=s;
      int paid=t.tiles(z.cover^u.cover);
      if(paid)stats.combat++;
      z.o|=paid;z.L=u.loss;z.cover=u.cover;z.mark=u.mark;
      if(u.tag==3)z.hist=z.prev=z.entered=0;
      offer(z);
   }
 };
 std::array<int,4> answer={20000,20000,20000,20000};
 offer({t.air,1,0,0});
 for(size_t i=0;i<queue.size();){
   size_t j=(mode<=0?i:mode==1?queue.size()-1:i+roll(queue.size()-i));
   Mini s=queue[j];
   if(mode<=0)i++;else {queue[j]=queue.back();queue.pop_back();}
   if(!s.prev){
     u64 key=u64(s.o)|(u64(std::countr_zero(unsigned(s.p)))<<12)|(u64(s.f)<<16)|(u64(s.cover)<<18)|(u64(s.mark)<<33);
     auto it=memo.find(key);
     if(it!=memo.end()&&it->second.first<=s.L){
        stats.duplicates++;
        if(it->second.second&~s.hist)(it->second.first==s.L?stats.eqHist:stats.lessHist)++;
        continue;
     }
     memo[key]={s.L,s.hist};
   }
   stats.expanded++;
   if(stats.expanded%100000==0)check(queue.size()<5000000,"small queue");
   int kills=int(bool(s.o&t.normal))+2*int(bool(s.o&t.x));
   answer[kills]=std::min(answer[kills],s.L);
   if(kills==3)continue;
   int touch=adj[s.area],ban=adj[s.prev],front=touch&~ban&~s.o;
   int w=t.wcap-pc[s.o&t.walls]+!!(t.lateWall&s.o),k=t.kcap-pc[s.o&t.doors]+!!(t.lateKey&s.o),wing=t.fly+!!(s.o&t.f)-s.f;
   check(w>=0&&k>=0&&wing>=0,"small tools");
   int gates=(w?t.walls:0)|(k?t.doors:0);
   int nowA=s.o&t.normal?0:t.ha,nowX=s.o&t.x?0:t.hx;
   int pin=s.o&t.normal?t.freepins:t.pins,hot=nowA|nowX|pin;
   auto step=[&](Mini u,int z){
      u.p=z;event(u,50*(int(!!(z&nowA))+int(!!(z&nowX))),bool(pin&z),0);
   };
   if(front&t.x)event(s,t.feesX,false,t.x);
   if(front&t.normal)event(s,t.feesA,false,t.normal);
   int walk=touch&s.o&~s.area;
   if(walk&ban)stats.ban++;
   if(walk&s.hist)stats.back++;
   walk&=~ban&~s.hist;
   while(walk){
      int z=walk&-walk;walk^=z;Mini u=s;
      u.prev=u.entered=0;if(fast)u.hist|=s.area;
      step(u,z);
   }
   int options=front&(gates|t.pots);
   while(options){
      int z=options&-options;options^=z;Mini u=s;u.o|=z;u.hist=u.prev=u.entered=0;
      if(!fast){offer(u);continue;}
      if(!((s.area|z)&hot)){
          u.prev=s.area;u.entered=z;
          {
             int beyond=adj[z]&~touch&~s.area;
             bool dk=k>!!(z&t.doors),dw=w>!!(z&t.walls);
             if(!dk)beyond&=~(t.doors&~s.o);
             if(!dw)beyond&=~(t.walls&~s.o);
             int dst=mirror[z];
             if(!beyond&&(!wing||(dst&s.area)||dst==z||!(dst&(s.o|t.tiles(s.cover)|(dk?t.doors:0)|(dw?t.walls:0))))){stats.sk_dead++;continue;}
          }
      }
      u.cover&=~t.mask[z];step(u,z);
   }
   if(fast&&!virt&&s.prev&&(wing||!(s.o&t.f))){
      int old=fillSmall(1|s.prev,s.o&~s.entered),cur=fillSmall(1|s.area,s.o);
      int prep=adj[cur]&~adj[old]&gates&~s.o;
      while(prep){
         int z=prep&-prep;prep^=z;Mini u=s;u.o|=z;
         u.hist=u.prev=u.entered=0;offer(u);stats.prep++;
      }
   }
   if(wing){
      int dest=mirror[s.area]&~s.area;
      dest&=s.o|(fast?(t.tiles(s.cover)|(adj[fillSmall(1|s.area,virt?s.o|t.tiles(s.cover)|gates:s.o)]&gates)):0);
      if(fast){
         stats.sk_old+=pc[dest&mirror[s.prev]];dest&=~mirror[s.prev];
         stats.sk_hist+=pc[dest&s.hist];dest&=~s.hist;
         if(!(s.area&hot)){stats.sk_adj+=pc[dest&touch&~hot];dest&=~(touch&~hot);}
      }
      while(dest){
         int z=dest&-dest;dest^=z;Mini u=s;u.o|=z;u.p=z;u.f++;
         u.hist=u.prev=u.entered=0;
         if(fast&&t.mask[z]&s.cover){
           Node a{};a.cover=s.cover;a.mark=s.mark;a.loss=s.L;
           if(t.mask[z]&oldX(a))stats.landK++;
           if(t.mask[z]&oldPin(a))stats.landD++;
           payLanding(a,t.mask[z]);u.L=a.loss;u.cover=a.cover;u.mark=a.mark;
           stats.land++;
         }
         offer(u);
      }
   }
 }
 return answer;
}
void tinyTest(int n){
 for(seq=0;seq<n;seq++){
    Tiny t;auto base=tinyRun(t,-1);
    for(int k=0;k<6;k++){
       auto a=tinyRun(t,k);
       for(int j=0;j<4;j++)if(base[j]<a[j]){
          std::printf("false prune i=%d mode=%d kills=%d true=%d opal=%d map=%s fee=%d,%d ha=%d hx=%d pins=%d freepins=%d h0=%d wcap=%d kcap=%d bonus=%d,%d\n",seq,k,j,base[j],a[j],t.text,t.feesA,t.feesX,t.ha,t.hx,t.pins,t.freepins,t.h0,t.wcap,t.kcap,t.gift,t.giftX);
          std::exit(1);
       }
    }
 }
 auto z=stats;
 std::printf("ok maps=%d expanded=%lld duplicates=%lld eqHist=%lld lessHist=%lld ban=%lld back=%lld land=%lld K=%lld D=%lld purchases=%lld prep=%lld renewed=%lld sk_old=%lld sk_hist=%lld sk_adj=%lld sk_dead=%lld\n",n,z.expanded,z.duplicates,z.eqHist,z.lessHist,z.ban,z.back,z.land,z.landK,z.landD,z.combat,z.prep,z.retag,z.sk_old,z.sk_hist,z.sk_adj,z.sk_dead);
}
}
int main(int argc,char**argv){Probe::init();Probe::geometry();Probe::tinyTest(argc>1?std::atoi(argv[1]):1000);}

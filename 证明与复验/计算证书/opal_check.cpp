// Standalone CPU arithmetic checks. No GPU or game search.
#include <algorithm>
#include <array>
#include <bit>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include "board.h"
#include "fjord_core.h"
namespace Probe {
using namespace Sea;
unsigned seed=7103758;int seq=0;
u32 rnd(){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return seed;}
int roll(int n){if(n<=0)std::abort();return uint64_t(rnd())*n>>32;}
u32 sub(u32 mask){return mask&rnd();}
void check(bool b,const char*why){if(!b){std::printf("FAIL %s i=%d seed=%u\n",why,seq,seed);std::exit(1);}}
static Info m{};
static V masks[32768]{};
static int val[32768]{};
static int loc[15]{};
static int count[32768]{};
u32 pmask(V o){
 u32 z=0;for(int j=0;j<15;j++)if(o.has(loc[j]))z|=1u<<j;return z;
}
void init(){
 int c=0;
 for(int i=0;i<169;i++){
   int t=cells[i];V b=one(i);m.board=m.board|b;
   if(i%13==0)m.left=m.left|b;if(i%13==12)m.right=m.right|b;
   m.type[t]=m.type[t]|b;m.tile[i]=t;
   if(6<=t&&t<=8){
     m.potion=m.potion|b;m.hp[t-6]=m.hp[t-6]|b;m.pid[i]=1u<<c;loc[c++]=i;
   }
 }
 check(c==15,"map");

 for(int i=1;i<32768;i++){
   int j=std::countr_zero(unsigned(i)),p=loc[j];
   masks[i]=masks[i&(i-1)]|one(p);
   val[i]=val[i&(i-1)]+(cells[p]==6?50:cells[p]==7?125:300);
   check(val[i]==pillValue(i),"mapped values");
 }
 m.cost=10000;m.upperA=44;m.highR=3;m.highI=3;m.bottles=masks;
 m.free=m.type[Sea::Key]|m.type[Sea::Sword]|m.type[Sea::Shield]|m.type[Spade]|m.type[Wing];
 for(int i=0;i<169;i++){
   m.around[i]=neighbor(m,one(i));
   for(int k=0;k<3;k++){
      int q=k==0?14:k==1?16:122;
      if(i!=q&&std::abs(i%13-q%13)<=1&&std::abs(i/13-q/13)<=1)for(int mask=0;mask<8;mask++)if(mask>>k&1){
         if(m.hazard[mask].has(i))m.twice[mask]=m.twice[mask]|one(i);
         m.hazard[mask]=m.hazard[mask]|one(i);
      }
   }
   for(int d:{1,13})if(i>=d&&i+d<169&&(d==13||(i%13>0&&i%13<12))&&cells[i-d]==cells[i+d]&&(cells[i-d]==16||cells[i-d]==19||cells[i-d]==20)){
     m.pin[m.pins][0]=i-d;m.pin[m.pins][1]=i+d;m.pin[m.pins][2]=i;m.pins++;
   }
 }
}
struct Sink{
 Node *data;int n=0;
 void push(Node s){check(n<32768,"capacity");data[n++]=s;}
};
static Node sinkbuf[32768];
int charged(u32 t,u32 k,u32 d,int p){return val[t&k]+(p+val[t&d])/2;}
int gain(u32 paid,u32 d,int p){return val[paid]-(p+val[paid&d])/2;}
u32 signature(u32 k,u32 d,int p){return k|(d<<15)|((d&(1<<1|1<<3|1<<4|1<<5|1<<6|1<<7|1<<8|1<<12|1<<13|1<<14))?u32(p&1)<<30:0u);}
void keyCheck(Node s){
 V key=storedKey(s);
 u32 first=u32(code(s)&32767u),other=u32(key.c>>41),second=other&32767u;
 check((first|second)==s.cover,"stored coverage");
 check((second&~first)==oldX(s)&&(first&~second)==oldPin(s),"stored classes");
 check((other>>15)==unsigned(pinParity(s)),"stored parity");
 key.c&=(1ull<<41)-1;
 check(key==s.open,"open retained");
}
long long packs=0,arith=0,branches=0,optional=0,pinches=0,pinchoices=0,lands=0,unseen=0,prior=0;
void testPack(){
 for(u32 a=0;a<32768;a++){
   for(u32 d=a;;d=(d-1)&a){
     u32 z=packPills(a^d,d);
     check(unpackPills(z)==a,"pack domains");
     check(weightedPills(z)==2*val[a]-val[d],"pack weights");
     packs++;if(!d)break;
   }
 }
}
void test(){
 u32 known=(seq%5==0?32767:sub(32767)),o=sub(sub(known)),pending=known&~o;
 u32 k=seq%3==0?0:sub(sub(pending)),d=seq%4==0?0:sub(pending^k);
 u32 eligible=pending&~k,ext=sub(pending),T=o|ext;
 int parity=roll(2),kind=seq%4;
 int p=(signature(k,d,parity)>>30);
 int B=200+100*roll(4),M=B+val[o],H=B+val[T];
 int low=std::max(0,M-1-roll(100));
 int J=low+charged(ext,k,d,p)+roll(std::min(10,M-low));
 int margin=H-J-1;
 check(margin>=0,"true income");
 int price=roll(std::min(margin,500)+1);
 int truecost=price+roll(1+std::min(margin-price,10));
 Node s{};s.open=m.type[Air]|masks[o];s.mark=signature(k,d,p);s.cover=pending;s.loss=low;s.phase=1;
 keyCheck(s);
 check(canHeal(s)==gain(eligible,d,p),"available upper bound");
 if(d&&k)prior++;
 // A flight may land on any real previously consumed bottle.
 if(ext){
   u32 u=ext&-ext;Node a=s;payLanding(a,u);
   check(a.loss==low+charged(u,k,d,p),"landing cost");
   check(J-a.loss>=charged(ext^u,oldX(a),oldPin(a),pinParity(a)),"landing residual");
   check(a.cover==(pending^u),"landing cover");lands++;
 }
 // Reobserving uncommitted pills never increases the witness charge.
 u32 local=sub(pending);
 check(charged(ext,k&~local,d&~local,p)<=charged(ext,k,d,p),"renewal");
 if(kind>=2)s.tag=2,s.hist=one(13);
 Node a=s;a.loss+=price;
 Sink sink{sinkbuf};
 if(kind==0)opalPay<0>(m,a,3,M,1,false,sink);
 if(kind==1)opalPay<1>(m,a,3,M,2,false,sink);
 if(kind>=2)opalPay<2>(m,a,0,M,0,kind==3,sink);
 int reality=kind==1?H-1:kind==3?(H+J+truecost)/2:J+truecost;
 int num=0,supersets=0;
 for(u32 v=eligible;;v=(v-1)&eligible){
    arith++;
    if(M+gain(v,d,p)>low+price){
      supersets++;bool min=true;
      for(u32 t=v;t;t&=t-1)if(M+gain(v^(t&-t),d,p)>low+price){min=false;break;}
      if(min){check(!count[v],"oracle reuse");count[v]=1;num++;}
    }
    if(!v)break;
 }
 check(num==sink.n,"false prune or duplicate");
 bool witnessed=false;
 for(int i=0;i<sink.n;i++){
    Node u=sink.data[i];u32 v=pending^u.cover;check(count[v]==1,"subset mismatch");count[v]=0;
    check(u.open==(s.open|masks[v]),"paid cells");
    int income=M+val[v],direct=low+price+(p+val[v&d])/2;
    int L=kind==1?income-1:kind==3?(income+direct)/2:direct;
    u32 mark=kind==1?u.cover:kind==3?signature(k,u.cover&~k,income-direct):signature(k,d&~v,p+val[v&d]);
    check(u.mark==mark&&u.loss==L&&income>L,"payment");
    if(kind>=2&&(v||mark!=s.mark))check(u.tag==3&&!u.hist.any(),"history");
    if(v&~T)continue;
    witnessed=true;
    int residual=charged(ext&~v,oldX(u),oldPin(u),pinParity(u));
    check(reality-L>=residual,"witness");
    // Pass through a second pinch, retaining any uncommitted old doses.
    if(kind==3&&ext&~v){
      Node again=u;Sink out{sinkbuf+32000};
      opalPay<2>(m,again,0,income,0,true,out);
      check(out.n==1,"free pinch branching");
      auto b=out.data[0];
      check((reality+H)/2-b.loss>=charged(ext&~v,oldX(b),oldPin(b),pinParity(b)),"second pinch");
      unseen++;
    }
 }
 check(witnessed,"true path lost");
 branches+=num;
 if(kind==3){optional+=supersets;pinchoices+=num;pinches++;}
}
}
#ifndef OPAL_LIBRARY
int main(int argc,char**argv){
 using namespace Probe;
 init();testPack();
 int n=argc>1?std::atoi(argv[1]):50000;
 for(seq=0;seq<n;seq++)test();
 std::printf("ok pack=%lld n=%d arithmetic=%lld branches=%lld prior_mixed=%lld landings=%lld second_pinch=%lld pinches=%lld minimal_pinch=%lld all_optional=%lld\n",packs,n,arith,branches,prior,lands,unseen,pinches,pinchoices,optional);
}
#endif

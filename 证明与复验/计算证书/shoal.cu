// Exact recurrence over the remaining X, C, D, G, W, T, H. A wave decreases on every move.
struct FeesGPU{int pay[10],blue[10],terminal,valid;};
struct __align__(8) Tag4{short b,r,u,v;};
static __device__ __forceinline__ Tag4 merge(Tag4 u,Tag4 v){
  return {(short)min(int(u.b),int(v.b)),(short)min(int(u.r),int(v.r)),
          (short)min(int(u.u),int(v.u)),(short)min(int(u.v),int(v.v))};
}
static __device__ __forceinline__ int clipX(int v){
 return v==0?0:v<=50?50:v<=100?100:25*((v+24)/25);
}
extern "C" __global__ void ledger(Tag4* tab,const FeesGPU* fees,int level,int hi,int NM,int threshold,int NL,int tight,int fullGreen,int west,int ruby){
  const int k=blockIdx.x*blockDim.x+threadIdx.x;
  const int r=k%15360, key=k/15360;
  int mode=key%NL,j=key/NL%3,i=key/NL/3%NM,d=key/(3*NL*NM);
  if(d>=18)return;
  int n=r%4,u=r/4%192,c=r/768%4,x=r/3072;
  int g=u%8,w=u/8%4,t=u/32%3,h=u/96;
  int a=hi-1+(17-d)+(NM-1-i)+(2-j)+n+x+c+g+w+t+h+(mode&1)+((mode>>1)&1)-level;
  if(a<0||a>=hi)return;
  int aj=15360*NL,ai=aj*3,ad=NM*ai,aa=18*ad;
  int id=a*aa+k;
  const FeesGPU& f=fees[id/15360];
  const int bad=10000;
  Tag4 dead={bad,bad,bad,bad};
  if(!f.valid||((mode&4)&&!h)){tab[id]=dead;return;}
  int p=bad;
  if(!c&&j==2)p=min(bad,f.terminal+400*(n+2*x+g+3*w+2*t+2*h));
  if(mode&1)p=min(p,int(tab[id-15360].b)+(tight?400:200));
  int rr=p,hh=p,bb=p;
  if(j<2&&!(j==1&&tight&&fullGreen&&(mode&1))){Tag4 o=tab[id+aj];p=min(p,int(o.b));rr=min(rr,int(o.r));hh=min(hh,int(o.u));bb=min(bb,int(o.v));}
  if(ruby&&i+1<NM){Tag4 o=tab[id+ai];p=min(p,int(o.b));rr=min(rr,int(o.r));hh=min(hh,int(o.u));bb=min(bb,int(o.v));}
  int hate=c==3?35:c==2?30:c==1?20:0;
  auto jump=[&](int fee,int cnt,int lose,int pts,int clear,int kind){
    if(cnt==0||fee>=2500)return;
    int anger=kind==2?0:hate;
    int base=id-lose-15360*(mode&clear);
    Tag4 adv=dead;
    if(a+pts<hi)adv=merge(adv,tab[base+pts*aa]);
    if(d<17)adv=merge(adv,tab[base+min(17-d,pts)*ad]);
    if(!ruby&&i+pts<NM)adv=merge(adv,tab[base+pts*ai]);
    Tag4 stay=lose||clear?tab[base]:dead;
    // At the cap a defense reward has no further effect on the index.
    // It never forces HP. If it changes no index at all, one can erase it.
    if(d==17)adv=merge(adv,stay);
    int hp=pts==1?stay.u:stay.v;
    if(kind==1){
       int later=anger+min(hp,int(adv.r)); if(!c&&later<threshold)later=threshold+4-100*((threshold+4-later)/100);
       p=min(p,later+fee*4);
       rr=min(rr,later+clipX(fee)*4);
       hh=min(hh,later+max(100,fee)*4);
       bb=min(bb,later+max(200,fee)*4);
    }else{
       int up=fee*4+adv.b,life=fee*4+hp;
       int best=anger+min(up,life);
       p=min(p,best);
       if(kind==2){
          rr=min(rr,best);hh=min(hh,best);bb=min(bb,best);
       }else{
          rr=min(rr,anger+min(max(up,int(adv.r)),max(life,int(stay.r))));
          hh=min(hh,anger+min(max(up,int(adv.u)),max(life,int(stay.u))));
          bb=min(bb,anger+min(max(up,int(adv.v)),max(life,int(stay.v))));
       }
    }
  };
  const int* fee=t==2?f.blue:f.pay;int q=fee[7];
  if(mode&1)q=min(q,(tight==1?100:50)+(t==2?fees[id/15360-1].blue[7]:fees[id/15360-1].pay[7]));
  jump(q,c,768,2,1,2);
  jump(fee[3],x,3072,2,0,1);
  jump(fee[9],n,1,1,0,0);
  jump(fee[0],g,4,1,4,0);
  jump(fee[8],t,128,2,0,0);
  jump(fee[5],w,32,3,0,0);
  jump(fee[6],h,384,2,4,0);
  jump(min(fee[1],fee[2]),1,0,1,0,0);
  jump(fee[4],1,0,2,west&&j<2?0:mode&2,0);
  tab[id]={(short)(p>threshold?bad:p),(short)(rr>threshold?bad:rr),(short)(hh>threshold?bad:hh),(short)(bb>threshold?bad:bb)};
}
extern "C" __global__ void select_rows(Tag4* dst,const Tag4* src,int count){
 int i=blockIdx.x*blockDim.x+threadIdx.x;if(i>=count)return;
 int x=i%64;
 int raw=i/64*768+(x/32)*384+(x%32)+352;
 dst[i]=src[raw];
}



// Compact only j=1, W=3, T=2. Each group contains NL adjacent modes.
extern "C" __global__ void red_rows(Tag4* dst,const Tag4* src,int count,int nl){
 int i=blockIdx.x*blockDim.x+threadIdx.x;if(i>=count)return;
 int profile=i/1280, loc=i%1280;
 int all=(profile/nl*3+1)*nl+profile%nl;
 int raw=all*15360+(loc/64)*768+(loc%64/32)*384+(loc%32)+352;
 dst[i]=src[raw];
}
// Keep i=highR, j=1, mode=4..7, W=3 and T=2, with NL=8.
extern "C" __global__ void shield_rows(Tag4* dst,const Tag4* src,int count,int mag){
 int i=blockIdx.x*blockDim.x+threadIdx.x;if(i>=count)return;
 int profile=i/1280, loc=i%1280;
 int all=((profile/4*mag+(mag-1))*3+1)*8+4+profile%4;
 int raw=all*15360+(loc/64)*768+(loc%64/32)*384+(loc%32)+352;
 dst[i]=src[raw];
}
// Device and serial implementations share the state and transition definition.
namespace Sea {
#ifdef __CUDACC_RTC__
#define FN __device__ __forceinline__
#define KERN extern "C" __global__
#else
#define FN inline
#endif
using u64=unsigned long long;
using u32=unsigned int;
using u16=unsigned short;
using u8=unsigned char;
enum Material{Air,Rock,Key,Red,Blue,Green,RedHP,BlueHP,GreenHP,Sword,Shield,Spade,Wing,Door,Exit,G,R,B,X,Z,W,H,C,T,D,Stone,NMat};
FN int min2(int x,int y){return x<y?x:y;}
FN int max2(int x,int y){return x>y?x:y;}
FN int pop64(u64 x){
#ifdef __CUDACC_RTC__
 return __popcll(x);
#else
 return __builtin_popcountll(x);
#endif
}
FN int ctz64(u64 x){
#ifdef __CUDACC_RTC__
 return __ffsll(x)-1;
#else
 return __builtin_ctzll(x);
#endif
}
struct V {
 u64 a,b,c;
 FN V operator|(V x)const{return {a|x.a,b|x.b,c|x.c};}
 FN V operator&(V x)const{return {a&x.a,b&x.b,c&x.c};}
 FN V operator-(V x)const{return {a&~x.a,b&~x.b,c&~x.c};}
 FN bool operator==(V x)const{return a==x.a&&b==x.b&&c==x.c;}
 FN bool has(int p)const{return ((p<64?a:p<128?b:c)>>(p&63))&1;}
 FN int n()const{return pop64(a)+pop64(b)+pop64(c);}
 FN int first()const{return a?ctz64(a):b?64+ctz64(b):128+ctz64(c);}
 FN bool any()const{return (a|b|c)!=0;}
 FN int pop(){int v=first();if(a)a&=a-1;else if(b)b&=b-1;else c&=c-1;return v;}
 template<int k>FN V right()const{return {a>>k|b<<(64-k),b>>k|c<<(64-k),c>>k};}
 template<int k>FN V left()const{return {a<<k,b<<k|a>>(64-k),c<<k|b>>(64-k)};}
};
FN V one(int i){u64 x=1ull<<(i&63);return {i<64?x:0,i>=64&&i<128?x:0,i>=128?x:0};}
struct Score { short b,r,u,v; };
struct Node {
 V open,hist;

 u16 cover,loss;
 u8 ap,dp,mp,hate,pos,fly,phase,tag;
 u32 mark;
};
struct Live{Node s;V area;};
struct Record{V open;u64 key;};
struct Memo{Record slot[4];};
struct Counters {u32 alive,out,finish,overflow,clipped,repeat,active,reach,deep,collide,paid,wall;};
struct Prices{u16 pre[10],post[10],last;};
struct Info {
 const Prices *cheapest;
 V board,left,right,type[NMat],around[169],hazard[8],twice[8],monsters,hp[3],potion,free,equip,weight1,weight2,weight3;
 u8 tile[169],points[NMat],serial[169],zoneCell[3];
 u16 pin[32][3],pins,pid[169];
 u8 limitA,upperA,lowR,highR,lowK,highK,lowB,highB,lowI,highI,preK,magicN,NL,location,tight,detour;
 int cost,deepStop,filterCell[45],filterAct[45],tagFlight[45],tagStone[45];
 int shortWall,reserveA,reserveB,fastCheck,mode;
 V gateSet;
 u8 vault[3][11][4][91];
 short last[45][35][4];
 const Score *shields[6];
 const Score *tables[6],*whole,*redTable[6];
 const V *bottles;
 const u16 *hit;
 u32 buckets; Node* sample;u32* size;
 u64* histogram;
 int prefix;
};
FN V neighbor(const Info&m,V x){
 V p=(x-m.left).right<1>()|(x-m.right).left<1>()|x.left<13>()|x.right<13>();
 return p&m.board;
}
FN V fill(const Info&m,V a,V through){
 for(;;){V z=a|(neighbor(m,a)&through);if(z==a)return a;a=z;}
}
FN int carriers(V open){return int(!open.has(14))+2*int(!open.has(16))+4*int(!open.has(122));}
FN V heat(const Info&m,V open){
 V flame=m.hazard[carriers(open)];
 for(int k=0;k<m.pins;k++)if(!open.has(m.pin[k][0])&&!open.has(m.pin[k][1]))flame=flame|one(m.pin[k][2]);
 return flame;
}
FN int cnt(const Info&m,V open,int t){return (m.type[t]-open).n();}
FN int axes(const Info&m,V open){return 4-(open&m.type[Rock]).n();}
FN bool shieldNeed(const Info&m,V open){return !open.has(2)&&!(open&m.around[2]).any();}
FN bool swordGate(V o){return !o.has(12)&&!o.has(10)&&!o.has(11)&&!o.has(9)&&!o.has(24)&&!o.has(25);}
FN bool requireEast(const Info&m,const Node&s){
 return m.lowB-2*m.highI==3&&s.phase<2&&(s.phase==1||m.location==2)&&!s.open.has(23)&&swordGate(s.open);
}
FN u64 mix64(u64 z){z^=z>>30;z*=0xbf58476d1ce4e5b9ULL;z^=z>>27;z*=0x94d049bb133111ebULL;return z^(z>>31);}
FN u64 code(const Node&s){
 return (u32(s.cover)&~s.mark)+(u64(s.pos)<<15)+(u64(s.fly)<<23)+(u64(s.phase)<<25)+(u64(s.ap)<<27)+(u64(s.dp)<<33)+(u64(s.mp)<<39)+(u64(carriers(s.open)?s.hate:0)<<41);
}
FN u64 hash(V o,u64 z){return mix64(o.a*0xf7bc1123b5bf187dULL+o.b*0x9c378e333b122b13ULL+o.c*0x3bd39e10cb0ef593ULL+z*0x253ac2494e76904dULL);}
FN int strength(const Info&m,V o){return (o&m.weight1).n()+2*(o&m.weight2).n()+3*(o&m.weight3).n();}
FN int meals(const Info&m,V p){return (p&m.hp[0]).n()*50+(p&m.hp[1]).n()*125+(p&m.hp[2]).n()*300;}
FN int baseHP(const Info&m,const Node&s){return 200+100*(strength(m,s.open)-s.ap-s.dp-s.mp);}
// Paid bottles are identified by their positions in open.
struct Drugs {
 int red,blue,green;
 FN int value()const{return 50*red+125*blue+300*green;}
 FN int index()const{return (red*11+blue)*4+green;}
};
FN Drugs counts(const Info&m,V o){
 return {(o&m.hp[0]).n(),(o&m.hp[1]).n(),(o&m.hp[2]).n()};
}
FN Drugs credit(const Info&,const Node&){return {0,0,0};}
FN int clinic(const Info&m,const Node&s,int basic){return basic+meals(m,s.open);}
FN V storedKey(const Node&s){
 V a=s.open;
 // code stores cover minus K, here store cover minus D and one parity bit.
 u32 other=(u32(s.cover)&~(s.mark>>15))|((s.mark>>30)<<15);
 a.c|=u64(other)<<41;
 return a;
}
template<class Sink>FN void issue(const Info&m,const Node&a,int pick,int pts,Sink&sink){
 for(int opt=0;opt<4;opt++){
    if(pick>=0&&pick!=opt)continue;
    Node u=a;
    if(!opt)u.ap+=pts;
    if(opt==1)u.dp+=pts;
    if(opt==2)u.mp+=pts;
    if(u.mp>m.highR||(u.phase<2&&u.mp>m.highI)||u.ap>=m.upperA||u.dp>34)continue;
    sink.push(u);
 }
}

// cover: all ever encountered but still uncommitted pills, indexed by pid.
// mark low 15: K from before the last explosion, only usable for landings.
// mark next 15: D since X but not freshly encountered since the last pinch.
// mark bit 30: pinch parity. Other pills in cover are currently available.
FN u32 oldX(const Node&s){return s.mark&32767u;}
FN u32 oldPin(const Node&s){return (s.mark>>15)&32767u;}
FN int pinParity(const Node&s){return int(s.mark>>30);}
FN u32 deferred(u32 k,u32 d,int p){return k|(d<<15)|((d&29178u)?(u32(p&1)<<30):0u);}
FN int pillValue(u32 u){return 50*pop64(u&2052u)+125*pop64(u&29178u)+300*pop64(u&1537u);}
FN int canHeal(const Node&s){
  u32 d=oldPin(s);
  return pillValue(s.cover&~oldX(s))-((pinParity(s)+pillValue(d))>>1);
}
FN void payLanding(Node&a,u32 bit){
  if(!bit)return;
  u32 k=oldX(a),d=oldPin(a);
  int p=pinParity(a);
  if(k&bit)a.loss+=pillValue(bit);
  if(d&bit){p+=pillValue(bit);a.loss+=p>>1;}
  a.mark=deferred(k&~bit,d&~bit,p);
  a.cover^=u16(bit);
}
// The map gives the potion mask bits in ascending square order.
// Green bits 0,9,10. Blue bits 1,3..8,12..14. Red bits 2,11.
FN u32 byGreen(u32 u){return (u&1u)|((u>>8)&6u);}
FN u32 byBlue(u32 u){return ((u>>1)&1u)|((u>>2)&126u)|((u>>5)&896u);}
FN u32 byRed(u32 u){return ((u>>2)&1u)|((u>>10)&2u);}
FN u32 packPills(u32 fresh,u32 d){
  return byGreen(fresh)|(byGreen(d)<<3)|(byBlue(fresh)<<6)|(byBlue(d)<<16)|(byRed(fresh)<<26)|(byRed(d)<<28);
}
FN u32 unpackPills(u32 z){
  u32 g=(z|(z>>3))&7u,b=((z>>6)|(z>>16))&1023u,r=((z>>26)|(z>>28))&3u;
  return (g&1u)|((g&6u)<<8)|((b&1u)<<1)|((b&126u)<<2)|((b&896u)<<5)|((r&1u)<<2)|((r&2u)<<10);
}
// Twice the healing, before the single parity correction.
FN int weightedPills(u32 z){
  return 600*pop64(z&7u)+300*pop64((z>>3)&7u)+250*pop64((z>>6)&1023u)
      +125*pop64((z>>16)&1023u)+100*pop64((z>>26)&3u)+50*pop64(z>>28);
}
FN int unitPill(u32 b){
  return b<8?600:b<64?300:b<65536?250:b<(1u<<26)?125:b<(1u<<28)?100:50;
}
FN u32 highPill(u32 b){
#ifdef __CUDACC_RTC__
  return 1u<<(31-__clz(b));
#else
  return 1u<<(31-__builtin_clz(b));
#endif
}
template<int kind,class Sink>
FN void opalIssue(const Info&m,Node a,int pick,int must,int pts,bool pinch,u32 paid,int score,Sink&sink){
  const u32 k=oldX(a),d=oldPin(a);
  const int p=pinParity(a);
  int income=must;
  if(paid){
    int gross=pillValue(paid);
    income+=gross;
    a.loss+=gross-((score+1-p)>>1);
    a.cover^=u16(paid);
    a.open=a.open|m.bottles[paid];
  }
  u32 old=a.mark;
  if(kind==1){
    a.loss=income-1;
    a.mark=a.cover;
  }else if(kind==2&&pinch){
    int hp=income-int(a.loss);
    a.loss+=hp/2;
    a.mark=deferred(k,a.cover&~k,hp);
  }else if(paid)a.mark=deferred(k,d&~paid,p+score);
  if(int(a.loss)+100*a.mp>m.cost)return;
  if(kind==2){
    if(paid||old!=a.mark){a.hist={};a.tag=3;}
    sink.push(a);
  }else issue(m,a,pick,pts,sink);
}
template<int kind,class Sink>
FN void opalPay(const Info&m,Node a,int pick,int must,int pts,bool pinch,Sink&sink){
  int gap=int(a.loss)+1-must;
  if(gap<=0){opalIssue<kind>(m,a,pick,must,pts,pinch,0,0,sink);return;}
  int target=2*gap-1+pinParity(a);
  u32 d=oldPin(a),fresh=a.cover&~(d|oldX(a));
  u32 all=packPills(fresh,d),rest=all,chosen=0;
  if(weightedPills(all)<target)return;
  // Descending weights. The last selected bit at the first threshold
  // crossing is the cheapest one, so the set is inclusion-minimal.
  int score=0;
  for(;;){
    while(score<target){
      u32 bit=rest&(0u-rest);rest^=bit;chosen|=bit;score+=unitPill(bit);
    }
    opalIssue<kind>(m,a,pick,must,pts,pinch,unpackPills(chosen),score,sink);
    do{
      if(!chosen)return;
      u32 bit=highPill(chosen);chosen^=bit;score-=unitPill(bit);
      rest=all&~((bit<<1)-1u);
    }while(score+weightedPills(rest)<target);
  }
}
template<class Sink>FN void opalCross(const Info&m,Node a,int p,int must,Sink&sink){
 int c=carriers(a.open);
 int zone=m.hazard[c].has(p)?(m.twice[c].has(p)?100:50):0;
 bool pinch=false;
 for(int i=0;i<m.pins;i++)if(m.pin[i][2]==p&&!a.open.has(m.pin[i][0])&&!a.open.has(m.pin[i][1]))pinch=true;
 if(int(a.loss)+zone+100*a.mp>m.cost)return;
 a.loss+=zone;
 opalPay<2>(m,a,0,must,0,pinch,sink);
}

FN int rewardPriceIndex(int a,int d,int i,int j,int eq,int r,int b,int k){
 return (((((((a*35+d)*4+i)*3+j)*4+eq)*4+r)*3+b)*4+k)*10;
}
FN int readyIndex(const Info&m,const Node&s){
 int eq=int(s.open.has(12))+2*int(s.open.has(2));
 return rewardPriceIndex(s.ap,s.dp,s.mp,s.phase,eq,(s.open&m.type[Red]).n(),(s.open&m.type[Blue]).n(),(s.open&m.type[Green]).n());
}
struct Bill{
 int a,d,i,j,c,x,g,w,t,h,n,hat,free,reserve,air,blue,gem;
 int hold;
 FN int lookup(const Info&m,int mask,int extra,bool corner,bool tight,bool shade)const{
   bool mini=w==3&&t==2;
   int num=mini?m.NL:1;
   const Score* costs=mini?m.tables[(tight?(air?2:1):0)+3*shade]:m.whole;
   int block=mini?1280:15360;
   int base=(((a*18+min2(d,17))*m.magicN+i)*3+j)*num;
   // With all magic rewards already spent, gem is the current red count.
   // A nonzero gem selects the monotone red table, compacted at phase 1.
   if(gem){
      costs=m.redTable[(tight?(air?2:1):0)+3*shade];
      base=((a*18+min2(d,17))*3+gem-1)*num;
   }
   int best=10000;
   for(int k=c;k>=0;k--){
     int cost=800*(c-k)+200*max2(0,k-free+(c==k?extra:0));
     if(k>=1)cost+=4*hat;
     if(k>=2)cost+=2*hat+18;
     if(k>=3)cost+=hat+27;
     int mode=((k>=free?mask:(mask&2))+4*corner)&(num-1);
     int idx=mini?(x*4+k)*64+32*h+4*g+n:((x*4+k)*192+g+8*w+32*t+96*h)*4+n;
     Score p=costs[(base+mode)*block+idx];
     if(hold&&(mode&4)){
        const Score *aux=m.shields[(tight?(air?2:1):0)+3*shade];
        Score h0=aux[((a*18+min2(d,17))*4+(mode&3))*1280+idx];
        p.b=max2(p.b,h0.b);p.r=max2(p.r,h0.r);p.u=max2(p.u,h0.u);p.v=max2(p.v,h0.v);
     }
     int z=p.b;
     if(reserve==0)z=max2(z,p.r);
     if(reserve>=100)z=max2(z,p.u);
     if(reserve>=200)z=max2(z,p.v);
     best=min2(best,z+cost);
   }
   return (best+3)/4;
 }
 FN int options(const Info&m,bool sword,bool south,bool lock,bool dbl,int spare,bool tight,bool corner)const{
   if(!spare)return lookup(m,sword?2+lock:lock,south,corner,tight,blue);
   if(spare>=int(tight||blue||corner)+int(sword)+int(south))return lookup(m,lock,0,false,false,false);
   int best=10000;
   for(int u=0;u<=int(sword);u++)for(int v=0;v<=int(tight||blue||corner);v++){
      if(u+v>spare)continue;
      int flag=sword&&!u?2+lock:lock;
      best=min2(best,lookup(m,flag,south&&spare==u+v,corner&&!v,tight&&!v,blue&&!v));
   }
   return best;
 }
};
FN int bound(const Info&m,const Node&s,int must,bool move=false){
 if(s.ap>=m.upperA||s.dp>34||s.mp>m.highR)return 50000;
 if(s.phase<2?(s.mp>m.highI||2*s.mp>m.highB):(s.mp<m.lowI||2*s.mp+m.highK<m.lowB))return 50000;
 V o=s.open;
 int flights=s.fly+int(!o.has(64)),cn=carriers(o);
 int free=flights;
 if(!move)for(int k=0;k<3;k++)if((cn>>k&1)&&m.around[m.zoneCell[k]].has(s.pos))free++;

 int want=shieldNeed(m,o);
 int spare=axes(m,o)-want;
 if(spare<0)return 50000;
 // A flight can erase two entries at (2,1) from (10,11), a wall.
 bool twin=(cn&3)==3&&flights;
 if(twin&&o.has(153))free++;
 bool airlock=flights>0&&!o.has(1)&&!o.has(3)&&!o.has(4)&&!o.has(15)&&!o.has(28);
 bool south=!o.has(122)&&(!m.hazard[4].has(s.pos)||(flights==1&&cn==4&&s.pos!=123))&&!((m.around[122]-one(123))&o).any()&&!o.has(124)&&(!flights||!o.has(45));
 bool lock=!o.has(2)&&(cn&3)==3&&!m.hazard[3].has(s.pos)&&(!flights||airlock);
 bool sword=swordGate(o);
 bool corner=!o.has(155)&&!o.has(167)&&!o.has(141)&&!o.has(168)&&!o.has(154)&&!o.has(129)&&!o.has(26)&&s.pos!=142;
 if(o.has(0))lock=false;
 bool dbl=lock&&!o.has(4)&&!o.has(5)&&!o.has(18);
 bool west=(o&m.type[Door]).n()==3&&!o.has(53)&&!o.has(40)&&!o.has(26)&&!o.has(66)&&!o.has(78)&&!o.has(52)&&!o.has(39)&&!m.bottles[s.cover].has(39)&&!o.has(65);
 corner=corner&&!west;
 bool tight=m.tight&&dbl&&(!flights||(!west&&!o.has(26)&&!o.has(151)));
 bool blue=!west&&!o.has(65)&&!o.has(66)&&!o.has(78);
 if(requireEast(m,s)){if(!spare)return 50000;sword=false;spare--;}
 Bill b={s.ap,s.dp,s.mp,s.phase,pop64(cn),cnt(m,o,X),cnt(m,o,G),cnt(m,o,W),cnt(m,o,T),cnt(m,o,H),cnt(m,o,D),s.hate,free,must-s.loss-1,flights,blue,0};
 if(b.j==1&&b.i==m.highR&&b.w==3&&b.t==2&&(o&m.type[Blue]).any())b.gem=(o&m.type[Red]).n();
 // Of four picks, three are already charged and number 155 is out of reach.
 // Neither the shield nor red 168 is available until at least one G or H falls.
 b.hold=corner&&want&&axes(m,o)==1&&b.i==m.highR&&b.j==1&&b.w==3&&b.t==2&&m.NL==8;
 int left=b.options(m,sword,south,lock,dbl,spare,tight,corner);
 if(west){
    left+=125;
    if(spare)left=min2(left,b.options(m,sword,south,lock,dbl,spare-1,tight,corner));
 }
 if(twin&&!o.has(153)&&spare){
    b.free++;
    int paid=b.options(m,sword,south,lock,dbl,spare-1,tight,corner);
    if(west){
       paid+=125;
       if(spare>=2)paid=min2(paid,b.options(m,sword,south,lock,dbl,spare-2,tight,corner));
    }
    left=min2(left,paid);
 }
 return left;
}


// Work in half-open rounds: accept or reject a complete input, then generate all
// children of every accepted record. Capacity errors are reported, never pruned.
// Exact resource lower bounds. Everything in this file is applied on
// top of the independent continuation-price table.
FN int later(const Prices&f,const Info&m,int t){return min2(100*m.points[t],f.post[t-G]);}
FN int anyfee(const Prices&f,const Info&m,int t){return min2(later(f,m,t),f.pre[t-G]);}
// The possible increments are generated by 50, 100, 125 and 300.
// Only two red potions can supply 50. The other values may be reused here.
FN int lowerIncome(int basic,int need,int red){
 int gap=need-basic;
 if(gap<=0)return basic;
 if(gap<=50&&red>0)return basic+50;
 if(gap<=100)return basic+100;
 if(gap<=125)return basic+125;
 int base=100*(gap/100),mod=gap-base;
 if(red>0)return basic+25*((gap+24)/25);
 if(!mod)return basic+base;
 if(mod<=25)return basic+base+25;
 if(mod<=50&&base>=200)return basic+base+50;
 if(mod<=75&&base>=300)return basic+base+75;
 return basic+base+100;
}
FN V dueColour(const Info&m,const Node&s,V old,int credit,int kind){
 V set=m.hp[kind]-s.open;
 return credit?set-old:set;
}
FN V safeArea(const Info&m,const Node&s,V via,V seen){
 for(;;){
    V freed=s.open|m.type[C]|(neighbor(m,seen)&via&m.monsters);
    V now=fill(m,seen,via-heat(m,freed));
    if(seen==now)return seen;
    seen=now;
 }
}
FN bool seeBill(const Info&m,const Node&s,const Prices&f,V via,V touch,int left){
 if(!((m.type[Stone]-s.open)&touch).any())return false;
 V closed=m.monsters-s.open-touch;
 #pragma unroll
 for(int t=G;t<=D;t++)if(t!=C){
    int diff=later(f,m,t)-int(f.pre[t-G]);
    left-=(closed&m.type[t]).n()*max2(0,diff);
 }
 return left>=0;
}
// type: 0 no carrier left; 1 last southern carrier skipped;
// 2 before the last explosion; 3 afterwards (or at an unrestricted time
// where the reset constraint does not apply); 4 other carrier sets.
FN bool episode(const Info&m,const Node&s,const Prices&f,int must,int left,int type,int tax,bool single){
 if(left<tax)return false;
 V o=s.open;
 left-=tax;
 V via=o|m.type[Exit]|m.free|m.equip|m.potion;
 if(type!=1)via=via|m.type[C];
 int key=3-(o&m.type[Door]).n();
 bool west=left<125&&!o.has(53)&&!o.has(40)&&!o.has(26)&&!o.has(66)&&!o.has(78)&&!o.has(52)&&!o.has(39)&&!m.bottles[s.cover].has(39)&&!o.has(65);
 if(key<int(west))return false;
 if(key>int(west))via=via|m.type[Door];
 if(west)via=via|one(53);
 int full=left;
 #pragma unroll
 for(int t=G;t<=D;t++)if(t!=C){
    int price=anyfee(f,m,t);
    if(f.pre[t-G]<=left+price){via=via|m.type[t];full+=cnt(m,o,t)*price;}
 }
 int nx=cnt(m,o,X);
 bool force=nx&&int(f.pre[X-G])+left<later(f,m,X);
 V old=m.bottles[s.mark&32767];
 Drugs c=credit(m,s);
 V costsBlue=dueColour(m,s,old,c.blue,1);
 V drink{},avoid{};
 if(!nx&&(type==0||type==1)){
    int need=full*2+2-(must-s.loss);
    if(need<=0)drink=m.board;
    else{
      if(need<=300)drink=dueColour(m,s,old,c.green,2);
      if(need<=125)drink=drink|costsBlue;
      if(need<=50)drink=drink|dueColour(m,s,old,c.red,0);
    }
 }else if(force&&type!=4){
    // The last X occurs before the drop. Expenditure through it equals
    // all revenue until its reward, minus one. Monsters inaccessible at the
    // pre-drop price must be paid for separately afterwards.
    int first=type==2?tax:0;
    int last=type==3?tax:0;
    bool mid=type==2&&single&&costsBlue.has(123);
    int start=must-1+125*int(mid);
    int minPay=int(s.loss)+nx*f.pre[X-G]+first;
    int maxPay=int(s.loss)+full+first;
    int reds=cnt(m,o,RedHP)-c.red;
    int al=lowerIncome(start,minPay,reds);
    if(al>maxPay)return false;
    int after=maxPay+last-al;
    if(lowerIncome(start+300,minPay,reds)>maxPay){
       V extra=dueColour(m,s,old,c.green,2);
       avoid=avoid|extra;
       if(after<150)drink=drink|extra;
    }
    if(lowerIncome(start+125,minPay,reds)>maxPay){
       V extra=mid?costsBlue-one(123):costsBlue;
       avoid=avoid|extra;
       if(after<63)drink=drink|extra;
    }
    if(reds&&lowerIncome(start+50,minPay,reds-1)>maxPay){
       V extra=dueColour(m,s,old,c.red,0);
       avoid=avoid|extra;
       if(after<25)drink=drink|extra;
    }
    // Every X is attacked before or at the last X. Stand on an adjacent
    // tile, without walking over any potion impossible in this interval.
    if(avoid.any()){
      V near=neighbor(m,fill(m,one(s.pos),via-avoid));
      if((m.type[X]-o-near).any()||(type==2&&!near.has(122)))return false;
    }
 }
 V seen=fill(m,one(s.pos),via-drink);
 if(drink.any())seen=safeArea(m,s,via,seen);
 V touch=neighbor(m,seen);
 return seeBill(m,s,f,via,touch,left);
}

// Include inside namespace Sea after later(), anyfee(), lowerIncome(), dueColour().
FN int baySouth(V o,const Info&m,int pos,int f,int spare){
 if(m.around[122].has(pos))return 0;
 bool lock=!spare&&!o.has(109)&&!o.has(121)&&!o.has(135)&&!o.has(124);
 if(lock&&!m.hazard[4].has(pos)){
   if(!f)return 100;
   if(!o.has(45))return 50;
 }
 if(lock&&!o.has(45))return 50;
 return f?0:50;
}
FN int bayTax(const Info&m,const Node&s,int cn,int n,int f,int spare){
 if(!cn)return 0;
 V o=s.open;
 if(cn==4)return min2(200,s.hate+baySouth(o,m,s.pos,f,spare));
 int free=f,paid=0,h=s.hate,bill=200*n;
 for(int k=0;k<3;k++)if((cn>>k&1)&&m.around[m.zoneCell[k]].has(s.pos))free++;
 if((cn&3)==3&&f&&(spare||o.has(153)))free++;
 bool extra=(cn&4)&&!spare&&(!f||!o.has(45))&&!m.hazard[4].has(s.pos)&&!o.has(109)&&!o.has(121)&&!o.has(135)&&!o.has(124);
 for(int k=1;k<=n;k++){
    paid+=h;h=h/2+5;
    bill=min2(bill,paid+200*(n-k)+50*max2(0,k+int(extra&&k==n)-free));
 }
 return bill;
}
// Necessary additional price if no new wall except the reserved ones.
FN int bayDebt(const Info&m,const Node&s,const Prices&pf,int f){
 V o=s.open;
 bool west=!o.has(53)&&!o.has(40)&&!o.has(26)&&!o.has(66)&&!o.has(78)
          &&!o.has(52)&&!o.has(39)&&!m.bottles[s.cover].has(39)&&!o.has(65);
 int key=3-(o&m.type[Door]).n();
 int extra=key<int(west)?125:0;
 int p=s.pos;
 if(f>1||o.has(144)||o.has(132)||o.has(158)||o.has(146)||o.has(105)||o.has(119)||o.has(104)||
    p==117||p==118||p==130||p==131||p==143||p==144||p==145||p==156||p==157)
   return extra;
 if(key>int(west))return extra;
 int b=later(pf,m,B)-anyfee(pf,m,B);
 int g=pf.pre[0]-anyfee(pf,m,G);
 return extra+min2(125,min2(b,g));
}
FN int bayGrade(const Info&m,const Node&s,const Prices&pf,int must,int left){
 if(s.phase!=1)return 9;
 V o=s.open;
 int f=s.fly+int(!o.has(64));
 int spare=axes(m,o)-int(shieldNeed(m,o))-int(requireEast(m,s));
 if(spare<0)return 0;
 int cn=carriers(o),n=pop64(cn);
 int tax=bayTax(m,s,cn,n,f,spare);
 if(tax>left)return 0;
 int debt=pf.pre[0]-anyfee(pf,m,G)>left-tax?bayDebt(m,s,pf,f):0;
 int cost=tax;
 if(!spare)cost+=debt;
 else if(spare==1&&debt)cost=min2(tax+debt,bayTax(m,s,cn,n,f,0));
 if(cost>left)return 1;
 int nx=cnt(m,o,X),x=pf.pre[X-G];
 if(!nx||x+left-cost>=later(pf,m,X))return 9;
 int full=left;
 #pragma unroll
 for(int t=G;t<=D;t++)if(t!=C){
    int price=anyfee(pf,m,t);
    if(pf.pre[t-G]<=price+left-cost)full+=cnt(m,o,t)*price;
 }
 int reds=cnt(m,o,RedHP)-credit(m,s).red;
 int begin=must-1,L=int(s.loss);
 int first=lowerIncome(begin,L+x,reds);
 int step=lowerIncome(0,x,reds);
 int low=first+(nx-1)*step;
 int maxPay=L+full-(spare?0:debt);
 if(low>maxPay)return 2;
 if(n!=1)return 9;
 if(low+200<=maxPay)return 9;
 int walk=cn==4?baySouth(o,m,s.pos,f,spare):
    (f||m.around[cn==1?14:16].has(s.pos)?0:50);
 int walkAfter=cn==4?baySouth(o,m,98,f,spare):(f?0:50);
 if(low+s.hate+nx*5+walkAfter<=maxPay)return 9;
 bool single=cn==4&&!spare&&!o.has(109)&&!o.has(121)&&!o.has(135);
 int start=begin;
 if(single&&dueColour(m,s,m.bottles[s.mark&32767],credit(m,s).blue,1).has(123))start+=125;
 int p0=lowerIncome(start,L+x+s.hate+walk,reds)+(nx-1)*step;
 if(p0<=maxPay)return 9;
 if(nx>=2){
    int p1=first+lowerIncome(0,x+s.hate+5+walkAfter,reds)+(nx-2)*step;
    p1=max2(p1,lowerIncome(start,L+nx*x+s.hate+5+walkAfter,reds));
    if(p1<=maxPay)return 9;
 }
 return 3;
}



// Place after bayGrade() in Sea. The three-area graph is checked by bay_check.cjs.
// f is the number of future flights with a landing lacking an N label.
// As in surf(), all new pre-drop G kills were already ruled out.
FN int surfDebt(const Info&m,const Node&s,const Prices&pf,int f,int spare){
 V o=s.open;
 V roots{0x10008000000000ull,0xe01f007803c01eull,0x3003800cull};
 V gates{0xe0010004000000ull,0x380230080044024ull,0x40040010ull};
 int keys=3-(o&m.type[Door]).n();
 int q=keys+spare+f+int(roots.has(s.pos))+(o&gates).n();
 // Closed internal cuts AI and BI. Up to one flight and one yellow key.
 V inner{0x0ull,0x80030000004004ull,0x0ull};
 bool thin=!spare&&keys<=1&&int(s.fly)+int(!o.has(64))<=1&&!(o&inner).any();
 if(q>=3&&!thin)return 0;
 int a=(!o.has(39)&&!m.bottles[s.cover].has(39))?125:0;
 int db=later(pf,m,B)-anyfee(pf,m,B);
 int b=(!o.has(144))*db;
 int i=(!o.has(79))*db+(!o.has(106)+!o.has(108))*(later(pf,m,R)-anyfee(pf,m,R))+
       (!o.has(94))*(later(pf,m,D)-anyfee(pf,m,D));
 int rank=q>=3?0:!q?a+b+i:q==1?a+b+i-max2(a,max2(b,i)):min2(a,min2(b,i));
 if(!thin)return rank;
 V edgeI{0xc0000000000000ull,0x300200080040020ull,0x0ull};
 V roomI{0x0ull,0x1c0078038018ull,0x0ull};
 V roomB{0x0ull,0x60000000000000ull,0x3003800cull};
 bool lockedI=!f&&!(o&edgeI).any()&&!roomI.has(s.pos);
 bool lockedB=!o.has(132)&&!o.has(146)&&!o.has(158)&&!roomB.has(s.pos);
 int extra=(lockedI?i:0)+(lockedB?b:0);
 if(!keys||(lockedI&&!o.has(80)))return max2(rank,extra);
 V west{0x30018004000000ull,0x2ull,0x0ull};
 if(!(o&west).any())return max2(rank,min2(a,extra));
 return rank;
}
FN bool surfSchedule(const Info&m,const Node&s,int cn,int f,int spare,int nx,int x,int base,int budget){
 int n=pop64(cn),L=s.loss;
 V o=s.open;
 Drugs d=credit(m,s);
 int red=cnt(m,o,RedHP)-d.red;
 int low=lowerIncome(base,L+x,red)+(nx-1)*lowerIncome(0,x,red);
 V blue=dueColour(m,s,m.bottles[s.mark&32767],d.blue,1);
 bool bottle=nx==cnt(m,o,X)&&!o.has(41)&&!o.has(54)&&!o.has(40)&&!spare&&blue.has(28)&&blue.has(42);
 if(bottle)low=max2(low,lowerIncome(base+125,L+nx*x,red));
 if(low>budget)return false;
 if(!cn||cn==7||low+200*n<=budget)return true;
 bool single=(cn&4)&&!spare&&!o.has(109)&&!o.has(121)&&!o.has(135);
 bool mid=single&&blue.has(123);
 bool lock=single&&!o.has(124)&&(!f||!o.has(45));
 int free=f+int(cn==3&&f&&(spare||o.has(153)));
 int a=cn&1?14:cn&2?16:122,b=cn&4?122:16;
 for(int rev=0;rev<n;rev++){
   int p=rev?b:a,q=rev?a:b;
   int wa=1+int(p==122&&lock),wb=1+int(q==122&&lock);
   int fa=m.around[p].has(s.pos)?0:wa-int(wa==2&&(s.pos==110||s.pos==136));
   int fb=m.around[q].has(s.pos)?0:wb-int(wb==2&&(s.pos==110||s.pos==136));
   for(int u=0;u<=nx;u++){
     int h=s.hate+5*u;
     int w1=u?wa:fa;
     for(int v=n==2?u:nx;v<=nx+int(n==2);v++){
        bool both=n==2&&v<=nx;
        int h2=both?h/2+5+5*(v-u):0;
        int w2=both?(v?wb:fb):0;
        int cap=budget-(v>nx?200:0);
        if(L+nx*x+h+h2+50*max2(0,w1+w2-free)>cap)continue;
        int blueAt=!mid?nx:p==122?u:both&&q==122?v:nx;
        int minFree=min2(w1,max2(0,free-w2)),maxFree=min2(w1,free);
        for(int u1=minFree;u1<=maxFree;u1++){
           int z=h+50*(w1-u1),w=h2+50*max2(0,w2-(free-u1));
           int b0=int(u==0)*z+int(v==0)*w;
           int b1=int(u==1)*z+int(v==1)*w;
           int tail=int(u==nx)*z+int(v==nx)*w;
           int first=lowerIncome(base+125*int(blueAt==0),L+x+b0,red);
           int fee=first+(nx==2?lowerIncome(0,x+b1,red):0);
           if(fee+tail>cap)continue;
           int need=int(bottle)+int(blueAt<nx);
           if(!need||lowerIncome(base+125*need,L+nx*x+b0+int(nx==2)*b1,red)+tail<=cap)return true;
        }
     }
   }
 }
 return false;
}
// A flight into a non-N location cannot also waive a carrier entry.
// Return 0 when even this favourable accounting exceeds the budget.
FN bool surf(const Info&m,const Node&s,const Prices&pf,int must,int left){
 if(s.phase!=1)return true;
 V o=s.open;
 int f=s.fly+int(!o.has(64)),cn=carriers(o);
 int spare=axes(m,o)-int(shieldNeed(m,o))-int(requireEast(m,s));
 int n=pop64(cn),nx=cnt(m,o,X);
 int tax=bayTax(m,s,cn,n,f,spare);
 if(pf.pre[0]-anyfee(pf,m,G)<=left-tax)return true;
 int x=pf.pre[X-G],late=later(pf,m,X);
 for(int used=0;used<=f;used++){
    int debt=surfDebt(m,s,pf,used,spare);
    int bill=used?bayTax(m,s,cn,n,f-used,spare):tax;
    int available=left-debt-bill;
    if(available<0)continue;
    if(!nx||nx>2||n>2||nx*(late-x)<=available)return true;
    int budget=int(s.loss)+left-debt+nx*x;
    #pragma unroll
    for(int t=G;t<=D;t++)if(t!=C&&t!=X&&t!=G){
       int price=anyfee(pf,m,t);
       if(pf.pre[t-G]<=price+available)budget+=cnt(m,o,t)*price;
    }
    if(surfSchedule(m,s,cn,f-used,spare,nx,x,must-1,budget))return true;
    if(nx==2&&late-x<=available&&surfSchedule(m,s,cn,f-used,spare,1,x,must-1,budget-late))return true;
 }
 return false;
}

FN bool ahead(const Info&m,const Node&s,int must){
 if(s.phase==0)return true;
 V o=s.open;
 const Prices&f=m.cheapest[(s.ap*35+s.dp)*4+s.mp];
 int left=int(m.cost)-s.loss-int(f.last);
 if(left<0)return false;
 #pragma unroll
 for(int t=G;t<=D;t++)if(t!=C){
    int price=s.phase==1?anyfee(f,m,t):later(f,m,t);
    left-=cnt(m,o,t)*price;
 }
 if(left<0)return false;
 if(s.phase==1&&bayGrade(m,s,f,must,left)<9)return false;
 if(s.phase==1&&!surf(m,s,f,must,left))return false;
 if(s.phase==2||axes(m,o)||s.fly||!o.has(64))return true;
 int cn=carriers(o);
 if(!cn)return episode(m,s,f,must,left,0,0,false);
 bool single=!((m.around[122]-one(123))&o).any();
 bool lock=single&&!o.has(124);
 if(cn==4){
   int nx=cnt(m,o,X);
   int walk=m.around[122].has(s.pos)?0:lock&&!m.hazard[4].has(s.pos)?100:50;
   if(episode(m,s,f,must,left,1,200,single))return true;
   if(!nx||int(f.pre[X-G])+left-s.hate-walk>=later(f,m,X))
      return episode(m,s,f,must,left,4,s.hate+walk,single);
   if(episode(m,s,f,must,left,2,s.hate+walk,single))return true;
   return episode(m,s,f,must,left,3,s.hate+5*nx+(lock?100:50),single);
 }
 int n=pop64(cn),paid=0,hat=s.hate,bill=200*n,free=0;
 for(int k=0;k<3;k++)if((cn>>k&1)&&m.around[m.zoneCell[k]].has(s.pos))free++;
 for(int k=1;k<=n;k++){
   paid+=hat;hat=hat/2+5;
   int extra=lock&&(cn&4)&&k==n&&!m.hazard[4].has(s.pos);
   bill=min2(bill,paid+200*(n-k)+50*max2(0,k+extra-free));
 }
 return episode(m,s,f,must,left,4,bill,false);
}

FN int prepare(const Info&m,Node& s,V&area){
 int basic=baseHP(m,s);
 int must=clinic(m,s,basic);
 if(must<=s.loss||s.loss+100*s.mp>m.cost||s.mp>m.highR||s.ap>=m.upperA||s.dp>34)return 0;
 int green=(s.open&m.type[Green]).n();
 if(s.ap+(s.open&m.type[Red]).n()>=m.upperA||green>m.highK)return 0;
 if(s.phase<2&&(green>m.preK||2*max2(s.mp,m.lowI)+green>m.highB))return 0;
 if(s.loss+bound(m,s,must)>m.cost)return 0;
 if(!ahead(m,s,must))return 0;
 V old=s.open;
 V blocked=heat(m,s.open);
 bool fixed=blocked.has(s.pos);
 area=one(s.pos);
 V collect{};
 for(;;){
   if(!fixed)area=fill(m,area,(s.open|m.type[Exit])-blocked);
   V near=neighbor(m,area);
   V free=(near&m.free)-s.open;
   if(!free.any()){
      collect=(near&m.potion)-s.open-m.bottles[s.cover&~(oldX(s)|oldPin(s))];
      break;
   }
   if(free.has(64))s.fly++;
   s.open=s.open|free;
 }
 int origin=s.pos; s.pos=area.first();
 if(!(s.open==old)||collect.any()){
    if(s.tag!=0)s.tag=3;
    s.hist={};
    u32 bits=0;
    while(collect.any())bits|=m.pid[collect.pop()];
    s.cover|=u16(bits);
    s.mark=deferred(oldX(s)&~bits,oldPin(s)&~bits,pinParity(s));
 }else if(s.tag==1)s.pos=origin;
 return 1;
}
FN bool goal(const Info&m,const Node&s){
 if(s.ap<34||s.mp<m.lowR||s.mp>m.highR)return false;
 return int(m.last[s.ap][s.dp][s.mp])+int(s.loss)+100*(67-strength(m,s.open))<=m.cost;
}
template<class Sink>FN void expand(const Info&m,const Live&v,Sink& sink){
 Node s=v.s;
 V area=v.area;
 V touch=neighbor(m,area),front=touch-s.open-m.type[Exit];
 V older=s.tag==1?s.hist:V{};
 V ban=neighbor(m,older);
 V prior=s.tag==2?s.hist:V{};
 V cover=m.bottles[s.cover];
 int basic=baseHP(m,s);
 int must=clinic(m,s,basic);
 int hp=must+canHeal(s)-s.loss;
 int depth=(s.open&m.monsters).n();
 int ix=readyIndex(m,s);
 int face=m.filterCell[depth],pick=m.filterAct[depth];
 bool line=(m.tagStone[depth]<0||m.tagStone[depth]==s.phase)&&(m.tagFlight[depth]<0||m.tagFlight[depth]==2-int(s.fly)-!s.open.has(64));
 
 V attack=(front&m.monsters)-ban;
 while(attack.any()){
   int p=attack.pop(),t=m.tile[p];
   if(!line||(face>=0&&face!=p)||(face==-2&&(p==149||p==165)))continue;
   
   // An affordable fight is always offered.
   int pay=m.hit[ix+(t-G)]+(t==C?s.hate:0);
   if(pay>=hp)continue;

   if(pay>=hp||s.loss+pay+100*s.mp>m.cost)continue;
   
   int pts=m.points[t];
   Node a=s;
   a.pos=s.pos;a.open=a.open|one(p);
   a.loss+=pay;a.hate=(t==C?s.hate/2:s.hate)+5;
   a.hist={};a.tag=0;
   if(t==X)opalPay<1>(m,a,pick,must,2,false,sink);
   else opalPay<0>(m,a,pick,must,pts,false,sink);
 }
 // Explicit, adjacent pickup, no movement. Postpone it at will.
 V jewels=(front-ban)&(m.type[Red]|m.type[Blue]|m.type[Green]);
 while(jewels.any()){
    int p=jewels.pop();
    if(m.tile[p]==Green && (s.open&m.type[Green]).n()>=(s.phase==2?m.highK:m.preK))continue;
    Node u=s;u.open=u.open|one(p);u.hist={};u.tag=3;
    sink.push(u);
 }
 V obs=(front&m.type[Stone])-ban;
 while(obs.any()){
   int p=obs.pop();
   if(s.phase&&(s.mp<m.lowI||2*s.mp+min2(m.preK,3-cnt(m,s.open,Green))<m.lowB))continue;
   if(!s.phase&&((m.location==1&&p!=23)||(m.location==2&&p!=54)))continue;
   Node u=s;
   u.phase++;u.open=u.open|one(p);u.hist={};u.tag=0;
   sink.push(u);
 }
 // If we step or fly away, we lose the present carrier stand.
 if(((m.around[s.pos]&m.type[C])-s.open).any()&&s.loss+bound(m,s,must,true)>m.cost)return;
 int pAvail=axes(m,s.open)-cnt(m,s.open,Spade);
 int keys=(s.open&m.type[Key]).n()-(s.open&m.type[Door]).n();
 V walls=pAvail?m.type[Rock]:V{};
 if(pAvail){
   int want=shieldNeed(m,s.open),east=requireEast(m,s);
   int rem=axes(m,s.open)-want-east;
   if(rem<0)return;
   if(rem==0)walls=(want?m.around[2]:V{})|(east?(one(9)|one(24)|one(25)):V{});
 }
 // A newly reached cold cell might have been used only to prepare
 // a future landing. In this branch the landing obstacle is removed
 // now, before doing anything else, without charging movement damage.
 if(s.tag==1&&(s.fly||!s.open.has(64))&&(keys||pAvail)){
    V fringe=touch-ban-area,pass=s.open|m.type[Exit];
    V tools=walls|(keys?m.type[Door]:V{}),prep{};
    if((fringe&(pass|tools)).any()){
      V oldZone=fill(m,one(162)|older,(s.open|m.type[Exit])-one(int(s.pos)));
      V added=touch;
      if(((fringe&pass)-oldZone).any())added=neighbor(m,fill(m,area,pass-oldZone));
      prep=((added-neighbor(m,oldZone))&tools)-s.open;
    }
    if(m.shortWall)prep=prep&m.gateSet;
    while(prep.any()){
       int dest=prep.pop();
       Node u=s;u.open=u.open|one(dest);u.tag=3;u.hist={};
       sink.push(u);
    }
 }
 V blocked=heat(m,s.open);
 bool on=blocked.has(s.pos);
 if(s.fly){
   V from=area-older;
   V near{};
   bool ready=false;
   while(from.any()){
     int dest=168-from.pop();
     if(area.has(dest)||prior.has(dest)||(!on&&touch.has(dest)&&!blocked.has(dest)))continue;
     if(m.shortWall&&(2-int(s.fly)-!s.open.has(64)>=m.tagFlight[depth]||dest!=((2-int(s.fly)-!s.open.has(64))?29:32)))continue;
     if(!s.open.has(dest)&&!cover.has(dest)){
       if(!(walls.has(dest)||(keys&&m.tile[dest]==Door)))continue;
       if(!ready){near=neighbor(m,fill(m,one(162)|area,s.open|m.type[Exit]));ready=true;}
       if(!near.has(dest))continue;
     }
     Node u=s;
     u.pos=dest;u.fly--;u.tag=3;u.hist={};
     payLanding(u,u.cover&m.pid[dest]);
     u.open=u.open|one(dest);
     sink.push(u);
   }
 }
 V walk=(touch&(s.open|m.type[Exit]))-area-prior-ban;
 while(walk.any()){
   int p=walk.pop();
   bool enter=blocked.has(p);
   if(!enter&&walk.any())walk=walk-fill(m,one(p),(s.open|m.type[Exit])-blocked);
   Node u=s;u.pos=p;u.tag=2;u.hist=prior|area;
   if(enter)opalCross(m,u,p,must,sink);
   else sink.push(u);
 }
 V open=(front-ban)&(m.potion|walls|(keys?m.type[Door]:V{}));
 if(m.shortWall)open=open&m.gateSet;
 while(open.any()){
   int p=open.pop();bool enter=blocked.has(p);
   if(!on&&!enter){
     V beyond=m.around[p]-touch-area;
     bool dk=keys>int(m.tile[p]==Door), dw=pAvail>int(m.tile[p]==Rock);
     if(!dk)beyond=beyond-(m.type[Door]-s.open);
     if(!dw)beyond=beyond-(m.type[Rock]-s.open);
     if(!beyond.any()){
        int d=168-p;
        if(!s.fly||area.has(d)||d==p)continue;
        if(!s.open.has(d)&&!cover.has(d)&&!(dw&&m.tile[d]==Rock)&&!(dk&&m.tile[d]==Door))continue;
     }
   }
   Node u=s;
   u.open=u.open|one(p);u.pos=p;
   u.cover&=u16(~m.pid[p]);
   u.hist=(!on&&!enter)?area:V{};
   u.tag=(!on&&!enter)?1:3;
   if(enter)opalCross(m,u,p,clinic(m,u,basic),sink);
   else sink.push(u);

 }
}


#ifdef __CUDACC_RTC__
FN bool duplicate(Memo*db,u64*lock,u32 count,const Live*ready,u32 k,Counters*stats){
 const auto&s=ready[k].s;
 u64 z=code(s);
 V stored=storedKey(s);
 u64 h=hash(stored,z);
 u32 b=u32(h)&(count-1);
 u32 leader=(u32)lock[b]&((1u<<21)-1);
 if(leader!=k){
   const auto&other=ready[leader].s;
   if(storedKey(other)==stored&&code(other)==z&&other.loss<=s.loss)return true;
   atomicAdd(&stats->collide,1u);
   return false;
 }
 Record* row=db[b].slot;
 int replace=int((h>>36)&3),good=0;
 bool match=false;
 for(int j=0;j<4;j++){
    u64 value=row[j].key;
    if(!value){replace=j;break;}
    if((value&((1ull<<49)-1))==z&&row[j].open.a==s.open.a&&row[j].open.b==s.open.b&&row[j].open.c==stored.c){
      replace=j;match=true;good=(value>>49)<=s.loss;
      break;
    }
 }
 if(!match||!good){
    row[replace].open.a=s.open.a;row[replace].open.b=s.open.b;row[replace].open.c=stored.c;
    row[replace].key=z+(u64(s.loss)<<49);
 }

 return match&&good;
}
struct Output {
 Node*queue;
 Counters*stats;
 u32 max;
 FN void push(const Node&u){
    u32 j=atomicAdd(&stats->out,1u);
    if(j<max)queue[j]=u;else atomicExch(&stats->overflow,1u);
 }
};
KERN void filter_nodes(const Info*inf,Node*input,Live*ready,u32 count,Memo*db,u64*locks,Counters*stats,Node*victor,u32 epoch){
 const Info&m=*inf;
 u32 k=blockIdx.x*blockDim.x+threadIdx.x;
 if(k>=count)return;
 Node s=input[k]; V area;
 if(m.histogram&&(k&63)==0)atomicAdd(m.histogram+((s.open&m.monsters).n()*3+s.phase)*4+s.tag,1ull);
 if(!prepare(m,s,area))return;

 if(s.tag==0){
   int dep=(s.open&m.monsters).n();
   atomicMax(&stats->deep,u32(dep));
   atomicAdd(&stats->active,1u);
   if(goal(m,s)){if(atomicAdd(&stats->finish,1u)==0u)*victor=s;return;}
   if(dep>=m.deepStop){atomicAdd(&stats->reach,1u);return;}
 }
 u32 j=atomicAdd(&stats->alive,1u);
 ready[j]={s,area};
 if(s.tag!=1&&m.buckets){
   u32 b=u32(hash(storedKey(s),code(s)))&(m.buckets-1);
   u64 tag=(u64(epoch)<<32)+(u64(s.loss)<<21)+j;
   atomicMin(locks+b,tag);
 }
}
KERN void expand_nodes(const Info*inf,const Live*ready,Node*queue,Counters*stats,u32 max,u32 start,u32 upto,Memo*db,u64*locks){
 u32 k=(blockIdx.x*blockDim.x+threadIdx.x)+start;
 if(k>=stats->alive||k>=upto)return;
 if(ready[k].s.tag!=1&&inf->buckets&&duplicate(db,locks,inf->buckets,ready,k,stats)){atomicAdd(&stats->repeat,1u);return;}
 if(inf->sample&&((k&32767)==0)){
   int j=atomicAdd(inf->size,1u);if(j<1200000)inf->sample[j]=ready[k].s;
 }
 Output out={queue,stats,max};
 expand(*inf,ready[k],out);
}
KERN void clear_slots(Memo*db,u64*locks,u32 n){
 u32 k=blockIdx.x*blockDim.x+threadIdx.x;
 if(k>=n)return;
 locks[k]=~0ull;
 for(int j=0;j<4;j++)db[k].slot[j].key=0;
}
KERN void clear_counter(Counters*stats){
 if(blockIdx.x==0&&threadIdx.x==0)*stats={};
}
KERN void sizecheck(u32* checks){
 checks[0]=sizeof(Node);checks[1]=sizeof(Info);checks[2]=sizeof(Counters);checks[3]=sizeof(Live);checks[4]=sizeof(Memo);
}
#endif
#undef FN
}


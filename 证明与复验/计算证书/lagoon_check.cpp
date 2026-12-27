#include <algorithm>
#include <array>
#include <cassert>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#if __has_include("board.h")
#include "board.h"
#else
#include "../board.h"
#endif
#ifndef SURF_CORE
#define SURF_CORE "shoal_core.h"
#endif
#include SURF_CORE
namespace Sea {
static Info m{};static V palette[3]{};
static unsigned seed=1234567;
unsigned randn(int n){seed=1664525*seed+1013904223;return (uint64_t(seed)*n)>>32;}
int dist(int p,int q){return std::abs(p%13-q%13)+std::abs(p/13-q/13);}
static int sums[3][5001];
void setup(){
 for(int p=0;p<169;p++){
   int k=cells[p];m.type[k]=m.type[k]|one(p);
   for(int q=0;q<169;q++)if(dist(p,q)==1)m.around[p]=m.around[p]|one(q);
   if(p!=122&&std::abs(p%13-5)<=1&&std::abs(p/13-9)<=1)m.hazard[4]=m.hazard[4]|one(p);
 }
 m.zoneCell[0]=14;m.zoneCell[1]=16;m.zoneCell[2]=122;
 m.hp[0]=m.type[RedHP];m.hp[1]=m.type[BlueHP];m.hp[2]=m.type[GreenHP];
 palette[1]=one(30)|one(117)|one(123);palette[2]=palette[1]|one(39);m.bottles=palette;m.upperA=41;
 for(int k=G;k<=D;k++)m.points[k]=k==W?3:(k==G||k==R||k==B||k==D?1:2);
 for(int r=0;r<=2;r++){
   std::array<bool,5500> ok{};
   for(int red=0;red<=r;red++)for(int blue=0;blue<43;blue++)for(int bonus=0;bonus<54;bonus++){
     int v=50*red+125*blue+100*bonus;
     if(v<int(ok.size()))ok[v]=true;
   }
   int i=0;for(int n=0;n<=5000;n++){while(i<n||!ok[i])i++;sums[r][n]=i;}
 }
}
int exact(int origin,int need,int red){
 int i=std::max(0,need-origin);
 if(i>5000)std::abort();
 return origin+sums[red][i];
}
long long permutations=0,allocations=0,needBlue=0,needBoth=0;
// Independent oracle. Enumerate all subsets and permutations of C and X.
// A token can erase one entrance. A double token is granted to the common
// north tile. Extra red availability is reset between stages in both models.
int oracle(const Node&s,int F,int spare,int nx,int x,int base,int red,bool due){
 int avail=0;
 for(int j=0;j<3;j++)if(!s.open.has(m.zoneCell[j]))avail|=1<<j;
 bool single=!spare&&!s.open.has(109)&&!s.open.has(121)&&!s.open.has(135);
 int top=99999;
 bool blue=nx>0 && !s.open.has(41) && nx==(m.type[X]-s.open).n() && !s.open.has(54) &&
           !spare&&!s.open.has(40)&&!s.open.has(28)&&!s.open.has(42);
 if(blue)needBlue++;
 for(int keep=0;keep<8;keep++){
   if(keep&~avail)continue;
   int order[6]={},len=nx,dropped=0;
   for(int i=0;i<3;i++){
     if(keep>>i&1)order[len++]=m.zoneCell[i];
     else if(avail>>i&1)dropped+=200;
   }
   do{
     ++permutations;
     int segment=0,h=s.hate;
     int charge[3]={},waive[3]={};int mandatory=-1;
     for(int i=0;i<len;i++){
        int p=order[i];
        if(!p){charge[segment++]+=x;h+=5;continue;}
        charge[segment]+=h;h=h/2+5;
        if(p==122&&single&&due&&segment<nx)mandatory=segment;
        if(!segment&&dist(s.pos,p)==1)continue;
        charge[segment]+=50;
        // The final entry to 123 itself is never waived if 45 is unavailable.
        if(!(p==122&&single&&!s.open.has(45)))++waive[segment];
        if(p==122&&single&&!s.open.has(124)&&(!F||!s.open.has(45))){
           if(segment||!(s.pos==110||s.pos==136)){
              charge[segment]+=50;++waive[segment];
           }
        }
     }
     int tokens=F+int(F&&(avail&3)==3&&(spare||s.open.has(153)));
     for(int a=0;a<=waive[0];a++)for(int b=0;b<=waive[1];b++)for(int c=0;c<=waive[2];c++){
       if(a+b+c>tokens)continue;
       int paid[3]={charge[0]-50*a,charge[1]-50*b,charge[2]-50*c};
       // A forced blue can have been drunk in ANY interval up to the attack.
       for(int t=mandatory<0?-1:0;t<=mandatory;t++)for(int y=blue?0:-1;y<(blue?nx:0);y++){
         if(y>=0&&t>=0)needBoth++;
         ++allocations;
         int z=dropped+paid[nx];
         for(int j=0;j<nx;j++)z+=exact((j?0:base)+(j==t?125:0)+(j==y?125:0),paid[j]+(j?0:s.loss),red);
         top=std::min(top,z);
       }
     }
   }while(std::next_permutation(order,order+len));
 }
 return top;
}
void fail(int n,const char*test,const Node&s,int cost,int reference){
 std::printf("FAIL %d %s cn=%d p=%d L=%d h=%d reported=%d oracle=%d\n",n,test,carriers(s.open),s.pos,s.loss,s.hate,cost,reference);
 std::exit(1);
}
void test(int n){
 setup();
 long long rejected=0,profiles=0,schedules=0,lower=0;
 int loc[]={0,1,3,13,15,17,27,28,29,40,45,67,69,80,91,98,101,104,106,107,108,109,110,119,120,121,123,124,134,135,136,153};
 for(int i=0;i<n;i++){
   Node s{};V&o=s.open;
   int cn=i%8;
   for(int t=0;t<3;t++)if(!(cn>>t&1))o=o|one(m.zoneCell[t]);
   for(int p:{1,3,15,45,109,121,124,135,153,123,30,117,64})if(randn(4)==0)o=o|one(p);
   s.pos=loc[randn(sizeof(loc)/sizeof(loc[0]))];o=o|one(s.pos);
   s.loss=250+randn(1300);s.hate=randn(181);
   int oldR=0,oldB=0;
   o=o|one(98)|one(115);o=o-one(41);
   for(int p:{21,28,42,40})if(randn(4)==0)o=o|one(p);
   s.mark=(oldR||oldB)?1+((44*oldR+4*oldB)<<15):0;s.cover=1+randn(2);
   int red=2-std::max(oldR,int(o.has(30)+o.has(117)));
   int x=randn(195),base=25*((s.loss+int(randn(650))-175)/25)-1;
   int f=(i/8)%3,spare=(i/24)%2;
   const bool due=!o.has(123)&&!oldB;
   int price=oracle(s,f,spare,0,x,base,red,due);
   int fee=bayTax(m,s,cn,pop64(cn),f,spare);
   if(fee>price)fail(i,"tax",s,fee,price);
   if(cn!=7)for(int nx=1;nx<=(m.type[X]-o).n();nx++){
     int cap=oracle(s,f,spare,nx,x,base,red,due);
     if(!surfSchedule(m,s,cn,f,spare,nx,x,base,cap))fail(i,"schedule",s,cap,cap);
     if(surfSchedule(m,s,cn,f,spare,nx,x,base,cap-1))++lower;
     ++schedules;
   }
   // Prices are selected independently. Compare the whole remaining-loss
   // inequality to direct billing with all classes of future X timings.
   ++profiles;
   int nx=1+(i/48)%2;
   for(int p:{21,41,98,115})o=o|one(p);
   o=o-one(21);if(nx>1)o=o-one(41);
   o=o|one(64)|one(2);
   int digs=4-(o&m.type[Rock]).n();
   if(digs<spare||digs<0)continue;
   for(int p:{5,7,18,20,26})if(digs>spare&&!o.has(p)){o=o|one(p);--digs;}
   if(digs!=spare)continue;
   for(int p:{44,60,84})if(randn(2)&&((o&m.type[Door]).n()<3))o=o|one(p);
   for(int p:{79,94,106,108,144})if(randn(4)==0)o=o|one(p);
   s.fly=f;s.phase=1;
   Prices pf{};int nominal=0;
   int before[25]={},after[25]={},units[25]={},plain[25]={};
   for(int t=G;t<=D;t++)if(t!=C){
      before[t]=t==G?250+randn(40):t==X?x:randn(80);
      after[t]=t==G?40:t==X?x+30+randn(100):40+randn(100);
      pf.pre[t-G]=before[t];pf.post[t-G]=after[t];
      after[t]=std::min(after[t],100*m.points[t]);
      plain[t]=std::min(before[t],after[t]);units[t]=(m.type[t]-o).n();
      nominal+=units[t]*plain[t];
   }
   int left=randn(475);
   if(surf(m,s,pf,base+1,left))continue;
   ++rejected;
   if(left-price>=before[G]-plain[G])fail(i,"G gate",s,left,price);
   for(int used=0;used<=f;used++){
      int w=surfDebt(m,s,pf,used,spare);
      int bill=oracle(s,f-used,spare,0,x,base,red,due);
      int cash=s.loss+nominal+left;
      if(left<w+bill)continue;
      if(cn==7)fail(i,"three C",s,left,w+bill);
      for(int t=G;t<=D;t++)if(t!=C&&t!=X&&before[t]-plain[t]>left-w-bill)cash-=units[t]*after[t];
      for(int when=0;when<=nx;when++){
         if((nx-when)*(after[X]-plain[X])+w+bill>left)continue;
         int paid=when?oracle(s,f-used,spare,when,x,base,red,due):s.loss+bill;
         int total=paid+w+(nx-when)*after[X];
         if(total<=cash){std::printf("when %d, nx=%d x=%d afterX=%d used=%d f=%d base=%d left=%d w=%d bill=%d paid=%d nominal=%d spare=%d calcspare=%d\n",when,nx,x,after[X],used,f,base,left,w,bill,paid,nominal,spare,axes(m,o)-int(shieldNeed(m,o))-int(requireEast(m,s)));fail(i,"complete",s,cash,total);}
      }
   }
 }
 std::printf("X41 blue %lld, two-blue allocations %lld\n",needBlue,needBoth);
 std::printf("passed profiles=%lld schedules=%lld favourable_relaxations=%lld completed_rejections=%lld permutations=%lld allocations=%lld\n",profiles,schedules,lower,rejected,permutations,allocations);
}
}
int main(int argc,char**argv){Sea::test(argc>1?std::atoi(argv[1]):500000);}

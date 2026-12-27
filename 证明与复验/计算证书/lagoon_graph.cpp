// Independent CPU graph oracle for the additional key/flight test.
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#if __has_include("board.h")
#include "board.h"
#else
#include "../board.h"
#endif
#ifndef SURF_CORE
#define SURF_CORE "shoal_core.h"
#endif
#include SURF_CORE
namespace Audit{
using namespace Sea;
enum Region{Outer=0,West=1,Bottom=2,Middle=3};
enum Link{NA=1,NB=2,NI=4,BI=8};
static Info m{};static V pot[2]{};
static long long cases=0,runs=0,states=0,terminal=0;
// Allow paying for 53,120,104 remotely, reaching 54 from anywhere in N
// or I, collecting 80 anywhere in I, and reaching A after the drop if
// one key is still unspent. Other keys can be used from the beginning.
int endings(int start,int links,int keys,bool key80,int f,int used,bool oldA){
 ++runs;
 bool seen[4096]{};int queue[4096],head=0,tail=0,out=0;
 auto put=[&](int pos,int open,int left,int flight,int visited){
    int z=pos|(open<<2)|(left<<6)|(flight<<7)|((visited|(1<<pos))<<8);
    if(!seen[z]){seen[z]=true;queue[tail++]=z;}
 };
 put(start,links,keys,f,0);
 while(head<tail){
    ++states;
    int z=queue[head++],p=z&3,open=z>>2&15,left=z>>6&1,flight=z>>7&1,visited=z>>8;
    if(p==Outer||p==Middle){
       ++terminal;
       bool a=oldA||(open&NA)||left;
       int reached=int(a)+2*int(bool(visited&(1<<Bottom)))+4*int(bool(visited&(1<<Middle)));
       out|=1<<reached;
    }
    auto walk=[&](int flag,int a,int b){
       if(open&flag&&(p==a||p==b))put(p==a?b:a,open,left,flight,visited);
    };
    walk(NA,Outer,West);walk(NB,Outer,Bottom);walk(NI,Outer,Middle);walk(BI,Bottom,Middle);
    if(left&&(key80||(visited&(1<<Middle))))for(int door:{NA,NI,BI})if(!(open&door))put(p,open|door,0,flight,visited);
    if(flight){
       if(!used)put(Outer,open,left,0,visited);
       else{
          put(Bottom,open,left,0,visited);put(Middle,open,left,0,visited);
          if((open&NA)||oldA)put(West,open,left,0,visited);
       }
    }
 }
 return out;
}
void run(){
 for(int p=0;p<169;p++)m.type[cells[p]]=m.type[cells[p]]|one(p);
 for(int t=Sea::G;t<=Sea::D;t++)m.points[t]=reward[t];
 pot[1]=one(39);m.bottles=pot;
 for(int na:{-1,26,40,53})for(int nb:{-1,132,146,158})for(int ni:{-1,55,69,82,95,109,120,121}){
 int links=(na>=0?NA:0)|(nb>=0?NB:0)|(ni>=0?NI:0);
 for(int start=0;start<4;start++)for(int keys=0;keys<=1;keys++)for(int key80=1-keys;key80<=1;key80++)
 for(int f=0;f<=1;f++)for(int used=0;used<=f;used++)for(int covered=0;covered<=1;covered++){
    Node s{};s.phase=1;s.open=m.type[Air]|one(64)|one(23);s.fly=f;s.cover=covered;
    V&o=s.open;
    for(int gate:{na,nb,ni})if(gate>=0)o=o|one(gate);
    for(int door:{44,60,84})if((m.type[Sea::Door]&o).n()<3-keys)o=o|one(door);
    if((o&m.type[Sea::Door]).n()!=3-keys)std::abort();
    if(key80)o=o|one(80);
    int initial[]={32,39,143,91};s.pos=initial[start];o=o|one(s.pos);
    bool oldA=covered||o.has(39);
    int paths=endings(start,links,keys,key80,f,used,oldA);
    for(int db:{0,40,90})for(int dr:{0,10,75})for(int dd:{0,40,99})for(int zero=0;zero<4;zero++){
       V save=o;
       if(zero&1)o=o|one(144);if(zero&2)o=o|one(79);
       Prices fees{};
       fees.post[Sea::B-Sea::G]=db;fees.post[Sea::R-Sea::G]=dr;fees.post[Sea::D-Sea::G]=dd;
       int a=oldA?0:125,b=o.has(144)?0:db,i=(o.has(79)?0:db)+2*dr+dd;
       int expected=9999;
       for(int g=0;g<8;g++)if(paths>>g&1)expected=std::min(expected,(g&1?0:a)+(g&2?0:b)+(g&4?0:i));
       int got=surfDebt(m,s,fees,used,0);
       if(got>expected){
         std::printf("FAIL na%d nb%d ni%d start%d keys%d key80%d f%d used%d covered%d a%d b%d i%d got%d expected%d\n",
          na,nb,ni,start,keys,key80,f,used,covered,a,b,i,got,expected);std::exit(2);
       }
       o=save;cases++;
    }
 }
 }
 std::printf("passed graph_inputs=%lld states=%lld endpoints=%lld prices=%lld\n",runs,states,terminal,cases);
}
}
int main(){Audit::run();}

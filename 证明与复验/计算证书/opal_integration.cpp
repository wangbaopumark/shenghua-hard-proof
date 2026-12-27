// Unmodified prepare/expand on board.h, with synthetic prices.
// Inputs have phase=0 and zero base stat upgrades so one table layer suffices.
#define OPAL_LIBRARY
#include "opal_check.cpp"
namespace Probe{
long long records=0,children=0,fights=0,explosions=0,renewals=0,airK=0,airD=0,mandatory=0;
void setup(){
 init();m.zoneCell[0]=14;m.zoneCell[1]=16;m.zoneCell[2]=122;
 m.highR=m.highI=1;m.NL=8;m.magicN=2;m.highK=m.preK=3;m.highB=5;
 m.gateSet=m.board;m.cost=11000;
 for(int i=0;i<45;i++)m.filterCell[i]=m.tagFlight[i]=m.tagStone[i]=-1,m.filterAct[i]=3;
 for(int t=Sea::G;t<=Sea::D;t++){
    m.points[t]=reward[t];m.monsters=m.monsters|m.type[t];
    V &k=m.points[t]==1?m.weight1:m.points[t]==2?m.weight2:m.weight3;
    k=k|m.type[t];
 }
 static Score price[15360]{};m.whole=price;
 for(auto&p:m.tables)p=price;
 static u16 hits[3*4*4*3*4*10]{};
 for(int i=0;i<int(std::size(hits));i++)hits[i]=roll(300);
 m.hit=hits;
}
void once(){
 Node s{};s.fly=roll(3);
 s.open=m.type[Air]|m.type[Spade]|m.type[Sea::Key]|m.type[Wing]|one(2);
 for(int p=0;p<169;p++)if(cells[p]>=15&&cells[p]<=24&&roll(4)==0)s.open=s.open|one(p);
 for(int p:{1,5,9,24,25,45,153})if(axes(m,s.open)>0&&roll(5)==0)s.open=s.open|one(p);
 for(int p:{44,60,84,102,104})if((s.open&m.type[Sea::Door]).n()<3&&roll(5)==0)s.open=s.open|one(p);
 u32 seen=sub(32767u),paid=sub(seen);
 s.open=s.open|masks[paid];s.cover=u16(seen^paid);
 u32 k=sub(s.cover),d=sub(s.cover&~k);s.mark=signature(k,d,roll(2));
 int hp=baseHP(m,s)+val[paid];s.loss=hp-1-roll(std::min(hp,300));s.hate=roll(130);
 do s.pos=roll(169);while(!s.open.has(s.pos));
 s.tag=3;
 auto initialMark=s.mark;V region;
 check(prepare(m,s,region)==1,"unbounded fixture unexpectedly pruned");
 records++;if(initialMark!=s.mark)renewals++;k=oldX(s);d=oldPin(s);
 u32 fresh=s.cover&~(oldPin(s)|oldX(s));
 check(!(pmask(neighbor(m,region))&~(fresh|paid)),"unobserved local potion");
 check((s.cover&paid)==0,"input masks");keyCheck(s);
 Sink a{sinkbuf};
 expand(m,{s,region},a);
 auto total=paid|s.cover;
 for(int j=0;j<a.n;j++){
    const auto&u=sinkbuf[j];children++;
    auto o=pmask(u.open);
    check(!(u.cover&o),"unpaid and paid overlap");
    check((u.cover|o)==total,"potion history vanished");
    check(!((oldX(u)|oldPin(u))&~u.cover)&&!(oldX(u)&oldPin(u)),"pending partitions");
    check(!(s.open-u.open).any(),"lost open");
    check(u.loss>=s.loss,"decreasing charge");
    check(clinic(m,u,baseHP(m,u))>u.loss,"must be alive");
    keyCheck(u);
    if(u.fly<s.fly){
       if(o&k)airK++;if(o&d)airD++;
       int expected=s.loss+charged(o^paid,k,d,pinParity(s));
       check(expected==u.loss,"wrong landing");
    }
    if((u.open&m.monsters).n()>(s.open&m.monsters).n())fights++;
    if((u.open&m.type[Sea::X]).n()>(s.open&m.type[Sea::X]).n()){
       explosions++;check(u.cover==u.mark,"explosion reset");
    }
    if(o!=paid)mandatory++;
 }
}
}
int main(int argc,char**argv){
 using namespace Probe;setup();
 int limit=argc>1?std::atoi(argv[1]):10000;
 for(seq=0;seq<limit;seq++)once();
 std::printf("ok inputs=%lld outputs=%lld fights=%lld X=%lld renewed=%lld flownK=%lld flownD=%lld added_pills=%lld\n",records,children,fights,explosions,renewals,airK,airD,mandatory);
}

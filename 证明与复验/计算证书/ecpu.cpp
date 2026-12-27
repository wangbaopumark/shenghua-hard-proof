#include "ecpu_init.h"
#include "ecpu_board.h"
#include "ecpu_search.h"
int main(int argc,char**argv){
 using namespace Pilot;
 auto val=[&](int j,int d){return argc>j?atoi(argv[j]):d;};
 init();

 alo=val(4,38);ahi=val(5,38);rlow=val(6,1);rhigh=val(7,1);klow=val(8,3);khigh=val(9,3);
 flavor=val(10,0);direction=1;groupN=1;bmin=val(11,5);bmax=val(12,5);imin=val(13,1);imax=val(14,1);preK=min(khigh,bmax-2*imin);
 orderType=val(37,0);gear=val(38,3);if((gear!=3&&gear!=1)||orderType<0||orderType>3)return 7;
 if(orderType){bmin=0;bmax=25;imin=0;imax=rhigh;preK=khigh;if(flavor)return 7;}
 if(ahi<alo||alo<38||ahi>48||rlow<0||rhigh>11||rhigh<rlow||klow<0||khigh>3||klow>khigh||bmin<0||bmax>25||bmin>bmax||imax<imin||imin<0||2*imin>bmax||imax>rhigh||flavor<0||flavor>2)return 7;
 int bits=val(1,22),q=val(2,6),power=val(3,16),check=val(16,0),line=val(17,0);
 if(bits<0||bits>28||(bits&&bits<4)||q<1||q>128||power<8||power>21)return 8;
 LIM=val(33,1708);if(LIM<1||LIM>1709)abort();planWages();basic();
 auto &m=Pilot::map;
 m.deepStop=val(18,45);m.NL=val(19,8);m.tight=val(20,1);m.detour=val(21,1);
 for(int j=0;j<5;j++)m.filterCell[j]=val(22+j*2,-1),m.filterAct[j]=val(23+j*2,-1);
 if(line)setLine(line==1);
 printf("order %d (0=plus minus 1=minus plus 2=one or two drops 3=no drop) equipment %d\n",orderType,gear);
 printf("cost %d A %d-%d r %d-%d k %d-%d location %d b %d-%d i %d-%d check %d line %d depth %d NL %d tight %d sleep %d\n",m.cost,alo,ahi,rlow,rhigh,klow,khigh,flavor,bmin,bmax,imin,imax,check,line,m.deepStop,m.NL,m.tight,m.detour);
 printf("bits %d batchPower %d qMillions %d first",bits,power,q);for(int j=0;j<5;j++)printf(" %d/%d",m.filterCell[j],m.filterAct[j]);puts("");fflush(stdout);
 verifyLedger=val(34,0);m.prefix=val(36,0);
 if(m.deepStop<1||m.deepStop>45||m.prefix<0||m.prefix>43)return 7;
 prepareSerial();
 Checker run;run.initTT(bits);
 run.limit=1000000LL*val(15,100);
 run.push(start());
 run.report();if(run.tail){puts("UNRESOLVED");return 2;}puts("complete");
}

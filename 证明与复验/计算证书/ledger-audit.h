// Included inside each namespace after its own CUDA ledger kernel.
// All values are ordinary integers. This test replaces later rows by
// hypothetical non-negative values, not by other rows from the same kernel.
static unsigned state=190251;
static int dice(int n){
 state=1664525u*state+1013904223u;
 unsigned x=state; x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;
 return x%n;
}
static unsigned salt;
static int hi,NM,NL,rankHere,profileHere;
static long long reads=0;
static void insist(bool ok){if(!ok){printf("bad dependency %s row=%d\n",LABEL,profileHere);exit(54);}}
using Four=array<int,4>;
static Four costs(int raw){
 unsigned z=unsigned(raw)*1664525u+salt;
 Four a;
 for(int&v:a){z=1664525u*z+1013904223u;v=int(z>>16)%8281;if(v>6832)v=10000;}
 return a;
}
static int dim(int a,int d,int i,int j,int l){return ((((a*18+d)*NM+i)*3+j)*NL+l);}
static int wave(int id){
 insist(id>=0&&id<hi*18*NM*3*NL*15360);
 int z=0;
 for(int p:{4,8,4,3,2,4,5}){z+=id%p;id/=p;}
 z+=__builtin_popcount(unsigned(id%NL)&3u);id/=NL;
 z+=2-id%3;id/=3;z+=NM-1-id%NM;id/=NM;z+=17-id%18;id/=18;
 return z+hi-1-id;
}
struct Reader{
 Tag4 operator[](int i)const{
    reads++;insist(wave(i)<rankHere);
    auto a=costs(i);return {(short)a[0],(short)a[1],(short)a[2],(short)a[3]};
 }
};
struct Charges{
 FeesGPU row[2];
 const FeesGPU&operator[](int p)const{
    insist(p==profileHere||(p==profileHere-1&&(profileHere%NL)%2));return row[profileHere-p];
 }
};
#include KERNEL_BODY
static void audit(int repeat){
 const int bad=10000,threshold=4*1708;
 const Four empty={bad,bad,bad,bad};
 long long count=0;
 for(int raw=0;raw<15360;raw++)for(int trial=0;trial<repeat;trial++){
    ++count;
    hi=38+dice(10);NL=1<<dice(4);
    int maxMagic=min(12,2099999999/(hi*18*3*NL*15360));
    NM=1+dice(maxMagic);
    bool ruby=RUBY&&dice(2);if(ruby)NM=3;
    bool west=WEST&&dice(2),full=dice(2);
    int tight=dice(3);
    int a=dice(hi),d=dice(18),i=dice(NM),j=dice(3),mode=dice(NL);
    int n[10]={},rem=raw;
    constexpr int order[7]={9,0,5,8,6,7,3},ranges[7]={4,8,4,3,2,4,5};
    for(int u=0;u<7;u++){n[order[u]]=rem%ranges[u];rem/=ranges[u];}
    int c=n[7],t=n[8],h=n[6];
    int weight[10]={1,1,1,2,2,3,2,2,2,1};
    const int profile=dim(a,d,i,j,mode);
    profileHere=profile;
    const int id=profile*15360+raw;
    salt=(unsigned)state|1;
    Charges fees{};
    int charges[2][10];
    for(int u=0;u<2;u++){
       FeesGPU& f=fees.row[u];
       f.valid=dice(16)!=0;f.terminal=dice(11)==0?bad:dice(1301)*4;
       for(int v=0;v<10;v++){
          f.pay[v]=dice(19)==0?50000:dice(300);
          #if BLUE
            f.blue[v]=dice(19)==0?50000:dice(300);
            charges[u][v]=t==2?f.blue[v]:f.pay[v];
          #else
            charges[u][v]=f.pay[v];
          #endif
       }
    }
    rankHere=wave(id);
    threadIdx.x=id%(18*NM*3*NL*15360);
    resultId=-1;
    Reader tab;
    CALL_LEDGER
    insist(resultId==id);
    Four answer=empty;
    auto lower=[](Four&out,Four v){for(int k=0;k<4;k++)out[k]=min(out[k],v[k]);};
    auto fetch=[&](int a2,int d2,int i2,int j2,int l2){
       if(a2>=hi||i2>=NM)return empty;
       int z=dim(a2,min(17,d2),i2,j2,l2);
       for(int k=7;k-->0;)z=z*ranges[k]+n[order[k]];
       insist(wave(z)<rankHere);
       return costs(z);
    };
    if(fees.row[0].valid&&(!(mode&4)||h)){
       if(!c&&(ANY_STAGE||j==2)){
          int total=fees.row[0].terminal;
          for(int k=0;k<10;k++)total+=400*n[k]*weight[k];
          answer.fill(min(bad,total));
       }
       if(mode&1){
          int immediate=fetch(a,d,i,j,mode^1)[0]+(tight&&!(AIR_CHEAP&&tight==2)?400:200);
          for(int&v:answer)v=min(v,immediate);
       }
       if(j<2&&!(j==1&&tight&&full&&(mode&1)))lower(answer,fetch(a,d,i,j+1,mode));
       if(ruby)lower(answer,fetch(a,d,i+1,j,mode));
       for(int enemy=0;enemy<10;enemy++){
          const bool real=enemy!=1&&enemy!=2&&enemy!=4;
          if(real&&!n[enemy])continue;
          int fee=charges[0][enemy],l=mode;
          if(enemy==7&&(mode&1)&&(INDEPENDENT||!(mode&4))){
             int pay=STRONG?(tight==1?100:50):(tight?100:50);
             fee=min(fee,charges[1][7]+pay);
          }
          if(fee>=2500)continue;
          if(enemy==0||enemy==6)l&=~4;
          if(enemy==7)l&=~1;
          if(enemy==4&&(!west||j==2))l&=~2;
          if(real)n[enemy]--;
          int extra=0;
          if(enemy!=7)for(int k=0;k<c;k++)extra+=20>>k;
          const int p=weight[enemy];
          Four up=fetch(a+p,d,i,j,l);
          if(d!=17||real||l!=mode)lower(up,fetch(a,d+p,i,j,l));
          if(!ruby)lower(up,fetch(a,d,i+p,j,l));
          Four stay=(real||l!=mode)?fetch(a,d,i,j,l):empty;
          if(real)n[enemy]++;
          int hp=stay[p==1?2:3];
          for(int k=0;k<4;k++){
             int z;
             if(enemy==3){
                int f=fee;
                if(k==1&&f){
                   if(f<=50)f=50;
                   else if(f<=100)f=100;
                   else while(f%25)f++;
                }
                if(k>1)f=max(f,100*(k-1));
                int tail=min(hp,up[1])+extra;
                if(!c)while(tail%100!=(threshold+4)%100)tail++;
                z=4*f+tail;
             }else{
                int v=up[0]+4*fee,w=hp+4*fee;
                if(k&&enemy!=7){v=max(v,up[k]);w=max(w,stay[k]);}
                z=extra+min(v,w);
             }
             answer[k]=min(answer[k],z);
          }
       }
    }
    for(int&v:answer)if(v>threshold)v=bad;
    Four seen={result.b,result.r,result.u,result.v};
    if(seen!=answer){
       printf("mismatch %s row %d / %d attack %d d %d i %d j %d mode %d\n",LABEL,raw,trial,a,d,i,j,mode);
       for(int q=0;q<4;q++)printf(" %d vs %d\n",seen[q],answer[q]);exit(57);
    }
 }
 printf("%s  rows %lld  values %lld  dependencies %lld\n",LABEL,count,count*4,reads);fflush(stdout);
}


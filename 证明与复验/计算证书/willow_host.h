
namespace Pilot {
bool byData(const N&a,const N&b){return memcmp(&a,&b,sizeof a)<0;}
struct CPUOut{
 vector<N> v;
 void push(const N&n){v.push_back(n);}
};
void compareGPU(const Map&cpu,GP input,u32 count,const Cnt&r,GP children){
 vector<N> src(count),dst(r.out);gpu::fetch(src.data(),input,sizeof(N)*count);
 if(r.out)gpu::fetch(dst.data(),children,sizeof(N)*r.out);
 CPUOut e;u32 lives=0,leaf=0,win=0;
 for(N s:src){
    V loc;
    if(!Sea::prepare(cpu,s,loc))continue;
    if(s.tag==0){
      if(Sea::goal(cpu,s)){win++;continue;}
      if((s.open&cpu.monsters).n()>=cpu.deepStop){leaf++;continue;}
    }
    lives++;Sea::expand(cpu,L{s,loc},e);
 }
 if(lives!=r.alive||leaf!=r.reach||win!=r.finish||dst.size()!=e.v.size()){
    printf("FAIL step %u -- %u/%u %u/%u %u/%u %zu/%zu\n",count,lives,r.alive,leaf,r.reach,win,r.finish,e.v.size(),dst.size());exit(72);
 }
 sort(dst.begin(),dst.end(),byData);sort(e.v.begin(),e.v.end(),byData);
 for(int j=0;j<r.out;j++)if(memcmp(&dst[j],&e.v[j],sizeof(N))){
    puts("FAIL transition");show(dst[j]);show(e.v[j]);exit(73);
 }
}
struct Run{
 GP grid=0,ready=0,info=0,db=0,locks=0,stats=0,victor=0,saved=0;
 F pass1,pass2;
 u32 capacity=0,batch=0;
 I limit=0,work=0,alive=0,born=0,turns=0,same=0,clash=0,major=0,leaf=0,verifyCount=0;int deep=0;
 double t0=0,previous=0;
 Map cpu{};
 int check=0,trace=0;
 void allocate(int bits,int batchPower,int qMillions,int verifying){
    check=verifying;
    if(check)cpu=hostCopy();
    map.buckets=bits?1u<<(bits-2):0;
    if(check&&bits)abort();
    batch=1u<<batchPower;capacity=u32(qMillions)*1000000u;
    if(map.buckets){
      db=gpu::alloc(sizeof(Sea::Memo)*map.buckets);locks=gpu::alloc(8ull*map.buckets);
      gpuSelect("clear_slots");gpu::run((map.buckets+255)/256,256,db,locks,map.buckets);
    }
    info=publish(&map,1);grid=gpu::alloc(sizeof(N)*capacity);
    ready=gpu::alloc(sizeof(L)*batch);stats=gpu::alloc(sizeof(Cnt));victor=gpu::alloc(sizeof(N));
    if(check)saved=gpu::alloc(batch*sizeof(N));
    gpuSelect("filter_nodes");pass1=gpu::fun;gpuSelect("expand_nodes");pass2=gpu::fun;
    gpu::sync();
 }
 void report(u32 n){
    double elapsed=timer()-t0;
    printf("%.3fs work %lld %.2fM/s live %lld opened %lld active %lld repeated %lld clash %lld queue %u deep %d leaf %lld round %lld verified %lld\n",elapsed,work,work/max(elapsed,1e-6)/1e6,alive,born,major,same,clash,n,deep,leaf,turns,verifyCount);fflush(stdout);previous=timer();
 }
 static constexpr int NB=45*3*4;
 void sampleOut(){
   if(map.sample){
      u32 n;gpu::fetch(&n,GP(map.size),4);n=min(1200000u,n);
      vector<N> buf(n);
      if(n)gpu::fetch(buf.data(),GP(map.sample),n*sizeof(N));
      FILE *f=fopen("logs/willow.bin","wb");if(!f)abort();
      fwrite(buf.data(),sizeof(N),n,f);fclose(f);
   }
 }
 void summary(){
   sampleOut();
   if(!map.histogram)return;
   Sea::u64 buf[NB];
   gpu::fetch(buf,GP(map.histogram),sizeof buf);
   printf("sample 1:64 phase x tag at input\n");
   for(int j=0;j<=deep+1&&j<=44;j++){
     printf("%2d",j);for(int b=0;b<12;b++)printf("%c%llu",b%4?' ':'|',buf[12*j+b]);puts("");
   }
 }
 void go(vector<N> initial){
    u32 count=initial.size();if(count>capacity/2)abort();
    t0=timer();previous=t0;
    gpu::put(grid,initial.data(),count*sizeof(N));
    while(count){
      if(work>=limit){report(count);summary();puts("limit");exit(1);}
      u32 part=min(count,batch);count-=part;
      GP begin=grid+sizeof(N)*count;
      Cnt r{};
      if(check){vector<N> cp(part);gpu::fetch(cp.data(),begin,part*sizeof(N));gpu::put(saved,cp.data(),part*sizeof(N));}
      gpu::put(stats,&r,sizeof r);
      if(turns>=4294967294ll)abort();gpu::fun=pass1;gpu::run((part+127)/128,128,info,begin,ready,part,db,locks,stats,victor,u32(0xfffffffeu-u32(turns)));
      gpu::fun=pass2;gpu::run((part+127)/128,128,info,ready,begin,stats,capacity-count,0u,part,db,locks);
      gpu::fetch(&r,stats,sizeof r);
      if(r.overflow||count+r.out>capacity||r.alive>part){
          report(count);printf("OVERFLOW %u %u input %u batch %u\n",r.alive,r.out,count,part);exit(41);
      }
      if(check){compareGPU(cpu,saved,part,r,begin);verifyCount+=part;}
      count+=r.out;
      work+=part;born+=r.out;alive+=r.alive;same+=r.repeat;clash+=r.collide;major+=r.active;leaf+=r.reach;turns++;
      if(r.deep>deep){deep=r.deep;if(deep>=5)report(count);}
      if(r.finish){report(count);N v;gpu::fetch(&v,victor,sizeof(N));summary();puts("possible finish");show(v);exit(5);}
      if(trace||timer()-previous>10.0){report(count);if(work<=120000000000ll)sampleOut();}
    }
    report(0);summary();
    if(born+initial.size()!=work)abort();
    if(leaf){puts("UNRESOLVED");exit(2);}
    puts("complete");
 }
};
}
int main(int argc,char**argv){
 using namespace Pilot;
 auto val=[&](int j,int d){return argc>j?atoi(argv[j]):d;};
 init();

 alo=val(4,38);ahi=val(5,38);rlow=val(6,1);rhigh=val(7,1);klow=val(8,3);khigh=val(9,3);
 flavor=val(10,0);direction=1;groupN=1;bmin=val(11,5);bmax=val(12,5);imin=val(13,1);imax=val(14,1);preK=min(khigh,bmax-2*imin);
 if(ahi<alo||alo<38||ahi>44||rlow<0||rhigh>3||rhigh<rlow||klow<0||khigh>3||klow>khigh||bmin<0||bmax>9||bmin>bmax||imax<imin||imin<0||2*imin>bmax||imax>rhigh||flavor<0||flavor>2)return 7;
 int bits=val(1,22),q=val(2,6),power=val(3,16),check=val(16,0),line=val(17,0);
 if(bits<0||bits>28||(bits&&bits<4)||q<1||q>128||power<8||power>21)return 8;
 LIM=val(33,1708);if(LIM<1||LIM>1709)abort();planWages();basic();
 auto &m=Pilot::map;
 m.deepStop=val(18,45);m.NL=val(19,8);m.tight=val(20,1);m.detour=val(21,1);
 for(int j=0;j<5;j++)m.filterCell[j]=val(22+j*2,-1),m.filterAct[j]=val(23+j*2,-1);
 if(line)setLine(line==1);
 printf("cost %d A %d-%d r %d-%d k %d-%d location %d b %d-%d i %d-%d check %d line %d depth %d NL %d tight %d sleep %d\n",m.cost,alo,ahi,rlow,rhigh,klow,khigh,flavor,bmin,bmax,imin,imax,check,line,m.deepStop,m.NL,m.tight,m.detour);
 printf("bits %d batchPower %d qMillions %d first",bits,power,q);for(int j=0;j<5;j++)printf(" %d/%d",m.filterCell[j],m.filterAct[j]);puts("");fflush(stdout);
 verifyLedger=val(34,0);m.prefix=val(36,0);
 if(m.deepStop<1||m.deepStop>45||m.prefix<0||m.prefix>43)return 7;
 prepareGpu();if(val(39,0)){m.sample=(N*)gpu::alloc(sizeof(N)*1200000);u32 n=0;m.size=(u32*)publish(&n,1);}
 if(val(35,0)){vector<Sea::u64> count(Run::NB);m.histogram=(Sea::u64*)publish(count.data(),count.size());}
 Run run;run.allocate(bits,power,q,check);
 run.trace=val(32,0);run.limit=1000000LL*val(15,100);
 vector<N> seeds={start()};
 run.go(seeds);
}


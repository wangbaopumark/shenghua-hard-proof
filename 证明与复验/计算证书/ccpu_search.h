namespace Pilot {
using Sea::u64;
struct Checker {
  vector<Sea::Memo> db;
  int deep=0,depth=0;
  I total=0,pass=0,hit=0,tail=0,limit=0;
  double t0=timer(),last=t0;
  N path[768]{};
  void report(){
      double t=timer();
      printf("time %.3f inputs %lld rate %.2f M/s active %lld repeated %lld deep %d leaf %lld\n",t-t0,total,1e-6*total/max(1e-8,t-t0),pass,hit,deep,tail);fflush(stdout);last=t;
  }
  void initTT(int bits){
      if(bits)db.resize(1ull<<(bits-2));t0=last=timer();
  }
  bool seen(const N&s){
      u64 key=Sea::code(s), hash=Sea::hash(Sea::storedKey(s),key);
      auto &row=db[hash%db.size()];
      int j=(hash>>36)&3;
      for(int k=0;k<4;k++){
         auto &x=row.slot[k];
         if(!x.key){j=k;break;}
         if((x.key&((1ull<<51)-1))==key&&x.open==Sea::storedKey(s)){
            if((x.key>>51)<=s.loss)return true;
            j=k;break;
         }
      }
      row.slot[j]={Sea::storedKey(s),key+(u64(s.loss)<<51)};
      return false;
  }
  void push(const N&in){
      N s=in;
      if(depth>=760)abort();
      if(total>=limit){report();puts("limit");exit(1);}
      if((++total&1048575)==0&&timer()-last>=15)report();
      V area;
      if(!Sea::prepare(map,s,area))return;
      path[depth]=s;
      if(!s.tag){
        int n=(map.monsters&s.open).n();
        if(n>deep){deep=n;if(n>=10)report();}
        if(Sea::goal(map,s)){
           report();puts("possible finish");
           for(int j=0;j<=depth;j++)show(path[j]);
           exit(5);
        }
        if(n>=map.deepStop){tail++;return;}
      }
      if(s.tag!=1&&!db.empty()&&seen(s)){hit++;return;}
      pass++;depth++;Sea::expand(map,L{s,area},*this);depth--;
  }
};
}

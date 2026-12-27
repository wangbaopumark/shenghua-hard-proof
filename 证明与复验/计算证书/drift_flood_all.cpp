#include <bit>
#include <cstdio>
#include <cstdlib>
constexpr int L=4096,U=L-1;
int adj[L];
inline int fill(int a,int open){for(;;){int x=a|(adj[a]&open);if(x==a)return a;a=x;}}
int main(){
 for(int j=1;j<L;j++){
   int i=std::countr_zero((unsigned)j),z=1<<i;
   adj[j]=adj[j^z]|(i%4?z>>1:0)|(i%4==3?0:z<<1)|(z<<4&U)|(z>>4);
 }
 long long count=0,deep=0,allClosed=0,split=0;
 // In the old board o, every open cell can be hot or cold.
 // root is any old open cell, including a hot or disconnected one.
 for(int o=1;o<L;o++)for(int c=o;c;c=(c-1)&o){
   int rem=c;
   while(rem){
      int a=fill(rem&-rem,c);rem&=~a;
      int ban=adj[a],candidate=ban&~o;
      while(candidate){
         int p=candidate&-candidate;candidate-=p;
         int pass=o|p,A=fill(a,c|p),touch=adj[A],fringe=touch&~ban&~A;
         if((ban&A&~a)!=p)std::abort();
         for(int k=o;k;){
            int root=k&-k;k-=root;count++;
            int old=fill(root|a,o),cur=fill(root|A,pass);
            if(!(a&root))split++;
            int ref=adj[cur]&~adj[old]&~pass;
            int additions=touch;
            if((fringe&pass)&~old){deep++;additions=adj[fill(A,pass&~old)];}
            if((additions&~adj[old]&~pass)!=ref)std::abort();
            // For any choice of tools, a skipped test is empty.
            if(!(fringe&pass)){
               allClosed++;
               if(ref&~fringe)std::abort();
            }
         }
      }
   }
 }
 std::printf("ok cases=%lld startOutside=%lld deep=%lld closedFringe=%lld\n",count,split,deep,allClosed);
}

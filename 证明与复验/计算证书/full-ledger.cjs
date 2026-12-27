'use strict'
// Run both recurrences on the real fee tables. Only the scheduling and memory layout are replaced.
// Usage: node full-ledger.cjs fjord|shoal workdir
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [name,out]=process.argv.slice(2)
assert(['fjord','shoal'].includes(name)&&out)
const rb=name==='shoal', ref=rb?'shoal':'fig'
const read=x=>fs.readFileSync(path.resolve(__dirname,x),'utf8').replace(/^\ufeff/,'').replaceAll('\r','')
function part(x,start,stop){let a=x.indexOf(start),b=x.indexOf(stop,a);assert(a>=0&&b>a, start);return x.slice(a,b)}
function sub(x,a,b){assert(x.includes(a),a);return x.replace(a,()=>b)}
let cpp=read(name+'.cpp').split('   auto tick=gpu::now();')[0]
let host=part(read(name+'_host.h'),'int main(int argc,char**argv){','planWages();basic();').replace('using namespace Pilot;','')
cpp=sub(cpp,'#include "cuda.h"','')
cpp=sub(cpp,'gpu::GP setup','void setup')
let k=part(read(name+'.cu'),'static __device__','extern "C" __global__ void select_rows(')
k=k.replaceAll('__device__ __forceinline__','inline')
k=sub(k,'extern "C" __global__ void ledger(Tag4* tab,','static inline void kernel(int lane,Window tab,')
k=sub(k,'blockIdx.x*blockDim.x+threadIdx.x','lane')
k=sub(k,'int id=a*aa+k;','int id=a*aa+k; if(id!=tab.expected)abort();')
cpp=sub(cpp,'static constexpr int NR=',String.raw`
namespace ordinary {
using Tag4=Price4;
struct Window {
  Tag4* all;
  int base,len,expected,origin;
  Tag4& operator[](int id){
     if(id<base||id>=base+len)abort();
     int offset=id-base+origin;if(offset>=len)offset-=len;
     return all[offset];
  }
};
`+k+'\n}\nstatic constexpr int NR=')
let v=read(ref+'_verify.h')
v=v.slice(v.indexOf('void verify('))
v=sub(v,'gpu::GP out,','')
v=sub(v,'array<vector<Price4>,4> layer;\n    for(auto&v:layer)v.resize(stride);',
 'vector<Price4> buf(4ull*stride);array<Price4*,4> layer;for(int j=0;j<4;j++)layer[j]=buf.data()+j*stride;')
v=v.replaceAll('gpu::now()','timer()')
v=sub(v,'gpu::fetch(here.data(),out+8ull*stride*a,8ull*stride);','')
v=sub(v,'for(int d=0;d<18;d++)for(int i=0;i<mag;i++)for(int j=0;j<3;j++)','for(int d=17;d>=0;d--)for(int i=mag-1;i>=0;i--)for(int j=2;j>=0;j--)')
v=sub(v,'Price4 ref=here[(profile*NR+r)%stride];',String.raw`
          const int id=profile*NR+r, ix=id-a*stride;
          const int rank=(hi-1-a)+(17-d)+(mag-1-i)+(2-j)+n+g+w+t+h+c+x+__builtin_popcount(unsigned(mode&3));
          if(rank<0||rank>hi+43+mag||ix<0||ix>=stride)abort();
          here[ix]={-1,-1,-1,-1};
          ordinary::kernel(ix,{buf.data(),a*stride,4*stride,id,(a%4)*stride},fees.data(),rank,hi,mag,LIM*4,nl,tight,int(bmin-2*imax==3),int(flavor==2)`+(rb?',ruby':'')+String.raw`);
          Price4 ref=here[ix];
`)
v=sub(v,'if(a%4==0)','if(a%8==0)')
v=sub(v,'printf("PASS ledger recurrence', 'if(checked!=4ll*hi*stride)abort();printf("PASS ledger recurrence')
cpp=sub(cpp,'#include "'+ref+'_verify.h"',v)
cpp+='\n   verify(tight'+(rb?',ruby':'')+');\n }\n} ledger;\n'
cpp+=host+String.raw`
 const char *rowid=getenv("PROOF_ROW");
 if(!rowid)return 7;
 int qid=atoi(rowid);if(qid<0||qid>=`+(rb?'19':'13')+String.raw`||val(19,8)!=8||LIM!=1708)return 7;
 int table=qid%6;
 int ruby=(qid>=13);
 shieldLayer=(qid>=6&&qid<12);
 if(qid==12)table=0;
 if(ruby)table=qid-13;
 printf("cost %d A %d-%d r %d-%d k %d-%d location %d b %d-%d i %d-%d row %d tight %d blue %d red %d shield %d\n",LIM,alo,ahi,rlow,rhigh,klow,khigh,flavor,bmin,bmax,imin,imax,qid,table%3,table/3,ruby,shieldLayer);
 fflush(stdout);
 planWages();
 ledger.setup(qid==12?1:8,qid==12?0:1,table%3,table/3`+(rb?',ruby':'')+String.raw`);
}
`
assert(!cpp.includes('gpu::'))
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(path.join(out,name+'-fee.cpp'),cpp)


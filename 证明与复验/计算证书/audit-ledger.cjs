'use strict'
// Build a CPU translation of each distinct ledger in finished.txt. No nvrtc needed.
const fs=require('node:fs'),p=require('node:path'),assert=require('node:assert/strict')
const text=n=>fs.readFileSync(p.join(__dirname,n),'utf8').replaceAll('\r','').replace(/^\ufeff/,'').trim()
const cases=new Map,formal=text('finished.txt').split('\n').map(l=>l.trim().split(/\s+/)[1]).filter(id=>id&&!id.endsWith('cpu'))
const ids=[...new Set([...formal,...process.argv.slice(3)])]
for(const id of ids){
 assert(/^[a-z0-9]+$/.test(id))
 const raw=text(id+'.cu')
 let src=raw.slice(0,raw.indexOf('extern "C" __global__ void select_rows(')).trim()
 assert(src.endsWith('}')&&src.includes('void ledger('))
 if(!cases.has(src))cases.set(src,[])
 cases.get(src).push(id)
}
const names=[]
let z=['#include <array>','#include <algorithm>','#include <cstdio>','#include <cstdlib>','using namespace std;']
for(const [raw,versions] of cases){
 const family='Case'+names.length
 names.push(family)
 // Select the intended rules from the version, without inferring them from the kernel.
 function rules(id){
   const basic=['oak','pine'].includes(id),air=id==='bloom',blue=id==='willow'
   const red=['ruby','scarlet','coral','reef','sand','coast','strand','shoal'].includes(id)
   const sword=['fig','amber','cobalt','garnet','opal','quartz','lake','ford','fjord','shale','skiff','ferry'].includes(id)
   assert(basic||air||blue||red||sword,'unclassified '+id)
   return {BLUE:blue||sword||red,WEST:sword||red,RUBY:red,ANY_STAGE:basic,INDEPENDENT:sword||red,STRONG:!basic,AIR_CHEAP:air}
 }
 const flags=rules(versions[0])
 for(const id of versions)assert.deepEqual(rules(id),flags)
 const {WEST:east,RUBY:red}=flags
 const src=raw.replace('extern "C" __global__ void ledger(Tag4* tab,const FeesGPU* fees,','void ledger(Reader tab,const Charges& fees,')
 .replaceAll('tab[id]=','resultId=id;result=')
 .replaceAll('__device__ ','').replaceAll('__forceinline__ ','inline ').replaceAll('__align__(8)','alignas(8)')
 assert(src.includes('resultId=id;result=dead;')&&src.includes('resultId=id;result={'))
 assert(!src.includes('tab[id]'))
 let start=src.indexOf('void ledger(');assert(start>=0)
 const label=JSON.stringify(versions.join('/'))
 const call='ledger(tab,fees,rankHere,hi,NM,threshold,NL,tight,full'+(east?',west':'')+(red?',ruby':'')+');'
 const audit=text('ledger-audit.h').replace('#include KERNEL_BODY',()=>src.slice(start)).replace('CALL_LEDGER',call)
 z.push('namespace '+family+' {',...Object.entries(flags).map(([k,v])=>'#define '+k+' '+Number(v)),
  'constexpr const char* LABEL='+label+';','struct Unit{int x=0;};static Unit threadIdx,blockIdx,blockDim{1};',
  src.slice(0,start),'int resultId;Tag4 result;',audit,...Object.keys(flags).map(k=>'#undef '+k),'}')
}
z.push('int main(int argc,char**argv){int n=argc>1?atoi(argv[1]):16;if(n<1)return 1;',...names.map(n=>n+'::audit(n);'),'}')
fs.writeFileSync(process.argv[2]||'local-ledger.cpp',z.join('\n')+'\n')
console.log(ids.length+' solver(s), '+cases.size+' ledger variant(s)')


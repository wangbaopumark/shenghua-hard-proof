'use strict'
// 结构检查只核对命令、编码和数组下标。计算的数学依据见 02。
const fs=require('fs'), assert=require('node:assert/strict'), path=require('path')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r/g,'').replace(/^\ufeff/,'').trim()
const rows=read('finished.txt').split('\n').map(s=>s.trim().split(/\s+/))
const cpus={ocpu:'oak',ecpu:'elm',ccpu:'cedar'}
const seen=new Set()
let maxTable=0, maxBatch=0, maxMagic=0, expanded=0
for(let [id,exe,...nums] of rows){
  const v=(n,d)=>nums[n-1]==null?d:+nums[n-1]
  const core=cpus[exe]||exe, cpu=!!cpus[exe]
  const header=read(core+'_core.h'), init=read(exe+(cpu?'_init.h':'.cpp'))
  const [all,ma,mi]=header.match(/short last\[(\d+)\]\[35\]\[(\d+)\]/)
  const hi=v(5), M=v(7)+1, NL=v(19,8)
  assert(hi<Number(ma)&&M<=Number(mi)&&Number(ma)<=49)
  assert(M===1||M>1&&M<=12)
  assert([1,2,4,8].includes(NL))
  const size=hi*18*M*3*NL*15360
  assert(size<2100000000)
  maxTable=Math.max(maxTable,size)
  maxBatch=Math.max(maxBatch,2**v(3))
  maxMagic=Math.max(maxMagic,M-1)
  assert(v(3)<=21&&v(3)>=8&&v(33,1708)===1708)
  const narrow=Number(mi)===4, pledge=header.includes('u8 tag:2, red:2, blue:2')
  const settled=header.includes('FN bool atMost(')
  const lossBit=settled?51:pledge?53:!cpu&&narrow?49:51
  if(pledge)assert(narrow&&!cpu)
  assert(narrow||Number(mi)===12)
  if(narrow){assert.equal(v(37,0),0);assert.equal(v(38,3),3)}
  if(seen.has(exe))continue
  seen.add(exe)
  assert(init.includes('#include "'+core+'_core.h"'))
  assert(header.includes('a*35+d)*'+mi+'+i)*3+j)*4+eq)*4+r)*3+b)*4+k)*10;'))
  const props=[['cover',0,32767],['pos',15,168],['fly',23,2],['phase',25,2],['ap',27,Number(ma)-2],['dp',33,34],['mp',39,Number(mi)-1],['hate',narrow?41:43,44*5],['loss',lossBit,1709]]
  if(settled)props.push(['cold',49,1])
  if(pledge)props.push(['red',49,3],['blue',51,2])
  let used=0n
  for(const [name,off,lim] of props){
    const k=BigInt(off),mask=BigInt(2**(32-Math.clz32(lim))-1)<<k
    assert.equal(used&mask,0n)
    used|=mask
    if(name==='cold'){assert(header.includes('code(s)+(u64(s.tag==1)<<49)'));continue}
    const body=name==='hate'&&narrow?'carriers(s.open)?s.hate:0':'s.'+name
    if(off&&name!=='loss')assert(header.includes('(u64('+body+')<<'+off+')'),exe+' / '+name)
  }
  assert(used<2n**64n)
  if(narrow){
    if(header.includes('FN u32 oldPin(')){
       assert(header.includes('return (u32(s.cover)&~s.mark)+(u64(s.pos)<<15)'))
       assert(header.includes('u32 other=(u32(s.cover)&~(s.mark>>15))|((s.mark>>30)<<15);'))
       assert(header.includes('a.c|=u64(other)<<41;'))
       const pairs=new Set()
       for(const [cover,k,d] of [[0,0,0],[1,0,0],[1,1,0],[1,0,1]])pairs.add((cover&~k)+2*(cover&~d))
       assert.equal(pairs.size,4)
    }else assert(header.includes('a.c|=u64(s.mark)<<41;'))
    assert((131n<<15n|32767n)<(1n<<23n))
    assert.equal(169+23,192)
  }
  if(cpu){
    let src=read(exe+'_search.h')
    assert(src.includes('x.open=='+(narrow?'Sea::storedKey(s)':'s.open')))
    assert(src.includes('x.key&((1ull<<51)-1)')&&src.includes('(x.key>>51)<=s.loss'))
    assert(src.includes('key+(u64(s.loss)<<51)'))
  }else{
    const src=read(exe+'.cu'), host=read(exe+'_host.h'),off=lossBit
    assert(src.endsWith(header),exe+' / CUDA 与串行头文件不一致')
    assert(src.includes('int a=hi-1+(17-d)+(NM-1-i)+(2-j)+n+x+c+g+w+t+h+(mode&1)+((mode>>1)&1)-level;'))
    assert(init.includes('z<=hi+43+mag'))
    if(settled){
      for(let s of ['u64 key=z+(u64(s.loss)<<51)','int delta=int(y>>51)-int(x>>51);','(a.a!=b.a)||(a.b!=b.b)||((a.c^b.c)&((1ull<<41)-1))','(x^y)&(((1ull<<41)-(1ull<<15))|(1ull<<49))','if(atMost(prev,value,stored,key))return true;','if(s.tag!=1&&m.buckets)','if(ready[k].s.tag!=1&&inf->buckets&&duplicate'])assert(header.includes(s),s)
    }else{
    assert(header.includes('value&((1ull<<'+off+')-1)')&&header.includes('(value>>'+off+')<=s.loss'))
    assert(header.includes('key=z+(u64(s.loss)<<'+off+')'))
    assert(header.includes('row[j].open.a==s.open.a&&row[j].open.b==s.open.b&&row[j].open.c=='+(narrow?'stored.c':'s.open.c')))
    }
    assert(header.includes('(u64(epoch)<<32)+(u64(s.loss)<<21)+j'))
    assert(host.includes('0xfffffffeu-u32(turns)')&&host.includes('born+initial.size()!=work'))
  }
}
let cnt=0,mini=0,ranks=0
for(let r=0;r<15360;r++){
 const n=r%4,u=(r>>2)%192,c=Math.floor(r/768)%4,x=Math.floor(r/3072)
 const g=u%8,w=(u>>3)%4,t=Math.floor(u/32)%3,h=Math.floor(u/96)
 assert.equal(r,((x*4+c)*192+g+8*w+32*t+96*h)*4+n)
 assert(n<=3&&h<=1&&x<=4&&c<=3&&g<=7&&w<=3&&t<=2)
 for(let [value,step]of [[n,1],[g,4],[w,32],[t,128],[h,384],[c,768],[x,3072]]){
   if(!value)continue
   const q=r-step,v=(q>>2)%192
   assert.equal(q%4+v%8+(v>>3)%4+Math.floor(v/32)%3+Math.floor(v/96)+Math.floor(q/768)%4+Math.floor(q/3072), n+g+w+t+h+c+x-1)
   ranks++
 }
 if(t===2&&w===3){
    const i=(x*4+c)*64+32*h+4*g+n,b=i%64
    assert.equal(i,mini++)
    assert.equal(r,Math.floor(i/64)*768+Math.floor(b/32)*384+b%32+352)
 }
 cnt++
}
assert.equal(mini,1280)
assert(maxBatch<=2**21)
console.log('已检查 '+seen.size+' 个程序、'+rows.length+' 条命令。表的最大行数 '+maxTable+'，最高魔防点数 '+maxMagic+'，批量上限 '+maxBatch+'。计数下标 '+cnt+'，紧凑下标 '+mini+'，逐怪转移 '+ranks+'。')


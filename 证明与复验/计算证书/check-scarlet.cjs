'use strict'
// 核对 scarlet、ruby、coral、reef 的红宝石附表，不建立大表，不启动 GPU。
// node --single-threaded check-scarlet.cjs [--plans]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=fs.existsSync(path.join(__dirname,'board.h'))?__dirname:path.resolve(__dirname,'..')
const exists=s=>fs.existsSync(path.join(root,s))
const read=s=>fs.readFileSync(path.join(root,s),'utf8').replaceAll('\r','').replace(/^\ufeff/,'').trim()
const pack=s=>s.replace(/\s/g,'')
const files={scarlet:'SC',ruby:'RB',coral:'CR',reef:'RF',sand:'SD',coast:'CS',strand:'ST',shoal:'SL'}
const ids=Object.keys(files).filter(id=>exists(id+'_core.h'))
const done=read('finished.txt').split('\n').filter(Boolean).map(s=>s.trim().split(/\s+/))
for(const [,id] of done)if(Object.hasOwn(files,id))assert(ids.includes(id),'缺失 '+id+'_core.h')
if(!ids.length){console.log('当前目录没有使用红宝石附表的求解器');return}
function need(s,...lines){s=pack(s);for(const line of lines)assert(s.includes(pack(line)),line)}
for(const id of ids){
 const cpp=read(id+'.cpp'),gpu=read(id+'.cu'),bd=read(id+'_board.h'),core=read(id+'_core.h')
 assert(gpu.endsWith(core))
 need(cpp,'mag=ruby?3:rhigh+1;','const int i=rhigh,red=ri+1;',
  'auto &k=fees[key(a,d,ri,j,l)];','int none=(l&1)&&t!=C;',
  'int may=3-int((l&2)!=0)-int(tight&&none);',
  'int m=20*i+obMod(j)+((t==G||t==T||t==W)?0:10*min(khigh,may));',
  'if(t==G||t==T||t==W){if(j==2)m=max(m,10*bmin-50);}else if(j<2)m=min({m,10*bmax+50*j,20*i+10*preK+50*j});',
  'int x=a+1+red,v=INF,w=INF;',
  'if(x<=min(ahi,a+4-none-int((l&4)!=0))){',
  'for(int y=2*d+(d<DA);y<=(d==DA?max(x+4,38):2*d+2);y++){',
  'int fee=best(t,x,y,m,3-2*int((l&1)!=0)-int((l&2)!=0));',
  'v=min(v,fee);if(!restrictBlue||d==DA||y<=2*d+1)w=min(w,fee);',
  'k.pay[t-G]=v;k.blue[t-G]=w;','k.valid=j>=1;',
  'for(int i=rhigh;i<=rhigh;i++)for(int k=klow;k<=khigh;k++)if(2*i+k>=bmin){',
  'int price=terminal(A,D,20*i+10*k-50,3)-7440;',
  'for(int a=A-4;a<A;a++)for(int d=max(0,(D-1)/2);d<=D/2;d++)if(a+d+i<=67)for(int l=0;l<nl;l++)for(int ri=0;ri<mag;ri++){',
  'auto &z=fees[key(a,min(d,DA),ri,2,l)].terminal;z=min(z,4*(price+100*(a+d+i)));',
  'int(flavor==2),ruby);','const int small=total/3*BR;')
 need(core,'if(b.j==1&&b.i==m.highR&&b.w==3&&b.t==2&&(o&m.type[Blue]).any())b.gem=(o&m.type[Red]).n();',
  'if(gem){costs=m.redTable[(tight?(air?2:1):0)+3*shade];base=((a*18+min2(d,17))*3+gem-1)*num;}',
  'int idx=mini?(x*4+k)*64+32*h+4*g+n:', 'Score p=costs[(base+mode)*block+idx];')
 need(gpu,'int aj=15360*NL,ai=aj*3,ad=NM*ai,aa=18*ad;',
  'if(ruby&&i+1<NM){Tag4 o=tab[id+ai];p=min(p,int(o.b));rr=min(rr,int(o.r));hh=min(hh,int(o.u));bb=min(bb,int(o.v));}',
  'if(!ruby&&i+pts<NM)adv=merge(adv,tab[base+pts*ai]);',
  'const int* fee=t==2?f.blue:f.pay;',
  'if(!c&&j==2)p=min(bad,f.terminal+400*(n+2*x+g+3*w+2*t+2*h));',
  'int profile=i/1280, loc=i%1280;',
  'int all=(profile/nl*3+1)*nl+profile%nl;',
  'int raw=all*15360+(loc/64)*768+(loc%64/32)*384+(loc%32)+352;')
 need(bd,'vector<Sea::Score> quoteHost[13];','auto &bag=quoteHost[7+row];',
  'bag.resize(1ull*ahi*18*3*map.NL*BR);','host.redTable[row]=bag.data();',
  'for(int row=0;row<6;row++)map.redTable[row]=(const Sea::Score*)ledger.setup(map.NL,1,row%3,row/3,1);')
}
// reef 增加独立的盾附表。仅对前三版要求全部实现相同，另对所有版本逐段比较红表。
function redParts(name){
 const cpp=pack(read(name+'.cpp')),gpu=pack(read(name+'.cu')),bd=pack(read(name+'_board.h'))
 function part(s,a,b){
   const start=s.indexOf(a),end=s.indexOf(b,start+a.length)
   assert(start>=0&&end>start,name+' '+a)
   return s.slice(start,end)
 }
 return [
   part(cpp,'for(intri=0;ri<mag;ri++)for(intj=0;j<3;j++)','autotick=gpu::now();'),
   part(cpp,'if(ruby){if(!thin||mag!=3)abort();','}elseif('),
   part(gpu,'extern"C"__global__voidledger','extern"C"__global__voidselect_rows'),
   part(gpu,'extern"C"__global__voidred_rows','dst[i]=src[raw];}'),
   part(bd,'auto&bag=quoteHost[7+row];','host.redTable[row]=bag.data();')
 ]
}
const first=redParts(ids[0])
for(const id of ids.slice(1)){
 assert.deepEqual(redParts(id),first)
 for(const ext of ["reef","sand","coast","strand","shoal"].includes(id)?['_verify.h']:['.cpp','_board.h','_verify.h']){
   const neutral=name=>read(name+ext).replaceAll(name+'_','solver_').replaceAll(name+'.cu','solver.cu')
   assert.equal(neutral(ids[0]),neutral(id))
 }
 if(!["reef","sand","coast","strand","shoal"].includes(id))assert.equal(read(ids[0]+'.cu').split('// Device and serial')[0],read(id+'.cu').split('// Device and serial')[0])
}
// 以压缩表的 1280 个怪数坐标为一层。高位 profile 和低位 loc 的转换独立核对。
let rows=0,profiles=0,adv=0
for(let x=0;x<=4;x++)for(let c=0;c<=3;c++)for(let h=0;h<=1;h++)for(let g=0;g<=7;g++)for(let n=0;n<=3;n++){
 const loc=(x*4+c)*64+32*h+4*g+n
 const raw=Math.trunc(loc/64)*768+Math.trunc(loc%64/32)*384+loc%32+352
 const direct=((x*4+c)*192+g+8*3+32*2+96*h)*4+n
 assert.equal(loc,rows++)
 assert.equal(raw,direct)
 assert(raw<15360)
}
for(const nl of [1,2,4,8]){
 let prev=0
 for(let a=0;a<44;a++)for(let d=0;d<18;d++)for(let red=1;red<=3;red++)for(let l=0;l<nl;l++){
   const profile=((a*18+d)*3+red-1)*nl+l
   assert.equal(profile,prev++)
   const full=(Math.trunc(profile/nl)*3+1)*nl+profile%nl
   const key=(i,j)=>(((a*18+d)*3+i)*3+j)*nl+l
   assert.equal(full,key(red-1,1))
   assert((full+1)*15360<=44*18*3*3*nl*15360&&44*18*3*3*nl*15360<2100000000)
   profiles++
   for(let j=1;j<=2;j++)if(red<3){
     assert.equal(key(red-1,j)*15360+3*15360*nl,key(red,j)*15360)
     const level=i=>43-a+17-d+2-i+2-j+23+(l&1)+((l>>1)&1)
     assert(level(red-1)===1+level(red)&&level(red-1)<=44+43+3)
     adv++
   }
 }
}
// 费用的独立公式。以 0..9 表示 G R B X Z W H C T D，另以 10、11 表示两个首领。
const INF=50000
function fight(t,A,D,M,gear){
 const x=A+3*(gear&1)-(gear>>1),y=Math.max(0,D+6*(gear>>1)-(gear&1)),m=Math.max(0,M+20*(gear>>1)),g=x-y
 switch(t){
   case 0:return g>0?(Math.ceil(80/g)-1)*g+2*m:INF
   case 1:return g>0?Math.max(0,(Math.ceil(100/g)-1)*g-m):INF
   case 2:return g>0?Math.max(0,(Math.ceil(60/g)-1)*x-m):INF
   case 3:return g>0?Math.max(0,(Math.ceil(200/g)-1)*g-m):INF
   case 4:return x>2?Math.max(0,2*(Math.ceil(80/(x-2))-1)*Math.max(0,20-y)-m):INF
   case 5:return x>8?(Math.ceil(180/(x-8))-1)*Math.max(0,28-y)+2*m:INF
   case 6:return x>6?Math.max(0,354-m):INF
   case 7:return x>1?Math.max(0,(Math.ceil(120/(x-1))-1)*Math.max(0,25-y)-m):INF
   case 8:return x>5?10*(Math.ceil(100/(x-5))-1)+2*m:INF
   case 9:return g>0?Math.max(0,119*g-m):INF
   case 10:return x>34?Math.max(0,339*Math.max(0,34-y)-m):INF
   case 11:return x>40?Math.max(0,2536-m):INF
 }
 throw Error('type')
}
function best(t,A,D,M,mask){
 let low=INF
 for(let gear=0;gear<4;gear++)if((gear&mask)===gear)low=Math.min(low,fight(t,A,D,M,gear))
 return low
}
const end=(x,y,m)=>[10,2,8,5,8,11].reduce((s,t)=>s+best(t,x,y,m,3),0)
const configs=new Set()
function add(p){
 const nums=p.map(Number)
 assert(nums[3]>=38&&nums[4]<=44&&nums[6]<=3&&nums[8]<=3)
 configs.add(nums.slice(3,14).join(','))
}
for(const [,id,...p] of done){
 if(ids.includes(id))add(p)
}
if(process.argv.includes('--plans'))for(const id of ids){
 const file='proof'+files[id]+'.dat'
 if(exists(file))for(const row of read(file).split('\n'))if(row.trim())add(row.trim().split(/\s+/).slice(1))
}
if(!configs.size)console.log('没有对应的正式运行参数，当前仅核查源码和下标。开发目录可加 --plans。')


let fights=0,limited=0,visited=0,ends=0
for(const cfg of configs){
 const [A0,hi,r0,r,k0,k1,loc,b0,b1,i0,i1]=cfg.split(',').map(Number)
 const preK=Math.min(k1,b1-2*i0)
 // 附表只在魔防点数恰为 r 的第一阶段进表。
 if(r>i1||2*r>b1||2*r+k1<b0)continue
 for(let j=1;j<=2;j++)for(let l=0;l<8;l++)for(let tight=0;tight<=1;tight++)for(let t=0;t<10;t++){
   const none=!!(l&1)&&t!==7
   const may=3-Number(!!(l&2))-Number(tight&&none),pure=t===0||t===5||t===8
   const allowed=3-2*Number(!!(l&1))-Number(!!(l&2))
   const base=20*r+(j===1?50:-50)
   let M=base+(pure?0:10*Math.min(k1,may))
   if(pure&&j===2)M=Math.max(M,b0*10-50)
   else if(!pure&&j===1)M=Math.min(M,b1*10+50,20*r+10*preK+50)
   // 真实绿色选择使用当前已取得颗数，逐一对照净化下界或普通上界。
   const greens=[]
   for(let k=0;k<=k1;k++){
     if((l&2)&&k===3)continue
     if(tight&&none&&k>3-Number(!!(l&2))-1)continue
     if(j===1?2*r+k>b1:2*r+k<b0)continue
     assert(pure?M<=base+10*k:M>=base+10*k)
     greens.push(k)
   }
   if(!greens.length)continue
   for(let a=0;a<hi;a++)for(let red=1;red<=3;red++){
     const x=a+1+red
     if(x>hi)continue
     const missed=Number(none)+Number(!!(l&4))
     if(red>3-missed)continue
     assert(x<=Math.min(hi,a+4-Number(none)-Number(!!(l&4))))
     for(let d=0;d<=17;d++){
       const y0=2*d+Number(d<17),y1=d===17?Math.max(38,x+4):2*d+2
       let v=INF,w=INF
       for(let y=y0;y<=y1;y++){
         const fee=best(t,x,y,M,allowed)
         v=Math.min(v,fee)
         if(d===17||y<=2*d+1)w=Math.min(w,fee)
       }
       assert(v<=w)
       // 防御点数 17 及以后，直接走遍仍有总点数预算的裸防值。
       const last=d<17?d:Math.min(33,67-r-a)
       for(let q=d;q<=last;q++)for(let blue=1;blue<=2;blue++)for(const k of greens){
         const y=2*q+blue
         for(let gear=0;gear<=3;gear++){
           if((gear&2)&&(l&1)||(gear&1)&&(l&2))continue
           const actual=fight(t,x,y,base+10*k,gear)
           if(actual===INF)continue
           assert(v<=actual)
           fights++
           if(blue===1){assert(w<=actual);limited++}
         }
       }
       visited++
     }
   }
 }
 // 反推终层按 A,D 遍历，直接方向按点数 p,q、红蓝绿实取量遍历。
 // 前者按 3 个红索引各写一次。两边都在写入时才合并 q>=17。
 const back=new Uint16Array(hi*18*3).fill(10000),forward=new Uint16Array(hi*18).fill(10000)
 for(let A=A0;A<=hi;A++)for(let D=0;D<=68;D++)for(let k=k0;k<=k1;k++)if(2*r+k>=b0){
   const fee=end(A,D,20*r+10*k-50)-7440
   for(let p=A-4;p<A;p++)for(let q=Math.max(0,Math.trunc((D-1)/2));q<=Math.floor(D/2);q++)if(p+q+r<=67){
     for(let ri=0;ri<3;ri++){
       const key=(18*p+Math.min(q,17))*3+ri
       back[key]=Math.min(back[key],4*(fee+100*(p+q+r)))
     }
   }
 }
 for(let p=A0-4;p<hi;p++)for(let q=0;p+q+r<=67;q++)for(let red=0;red<=3;red++)for(let blue=0;blue<=2;blue++)for(let k=k0;k<=k1;k++){
   const x=p+1+red,y=2*q+blue
   if(x<A0||x>hi||2*r+k<b0)continue
   const fee=4*(100*(p+q+r)+end(x,y,20*r+10*k-50)-7440),key=18*p+Math.min(q,17)
   assert(fee>=0)
   forward[key]=Math.min(forward[key],fee)
   ends++
 }
 for(let key=0;key<forward.length;key++)for(let ri=0;ri<3;ri++)assert.equal(back[key*3+ri],forward[key])
}
console.log(JSON.stringify({ids,configs:configs.size,profiles,rows,adv,visited,fights,limited,ends}))

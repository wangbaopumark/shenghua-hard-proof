'use strict'
// 承诺量的支配比较、下标、去重键的有限检查。无 GPU 和外部依赖。
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const root=fs.existsSync(path.join(__dirname,'board.h'))?__dirname:path.resolve(__dirname,'..')
const text=name=>fs.readFileSync(path.join(root,name),'utf8').replace(/^\ufeff/,'').replaceAll('\r','').trim()
const board=text('board.h').split('[169]={')[1].split('}')[0].split(',').map(Number)
const count=v=>board.filter(x=>x===v).length
assert.deepEqual([count(3),count(4),count(5),count(6),count(7),count(8)],[3,2,3,2,10,3])
for(const id of ["fjord","shoal"]){
  if(!fs.existsSync(path.join(root,id+'_core.h')))continue
  const core=text(id+'_core.h'),tab=text(id+'_board.h')
  assert(text(id+'.cu').endsWith(core))
  const settled=core.includes('FN bool atMost(')
  for(const s of [...(core.includes('FN void stamp(')?['if(beforeStamp!=s.mark&&s.tag!=0){s.hist={};s.tag=3;}']:[]),'V via=o|m.type[Exit]|m.free|m.equip|m.potion;',settled?'if(atMost(storedKey(other),settleKey(other)+(u64(other.loss)<<51),stored,key))return true;':'if(storedKey(other)==stored&&code(other)==z&&other.loss<=s.loss)','if(ready[k].s.tag!=1',core.includes('FN u32 oldPin(')?'a.c|=u64(other)<<41;':'a.c|=u64(s.mark)<<41;'])assert(core.includes(s),id+' '+s)
  if(!['quartz','amber'].includes(id)){
     assert(tab.includes('map.free=cvt(freeThings);'))
     assert(core.includes('V jewels=(front-ban)&(m.type[Red]|m.type[Blue]|m.type[Green]);'))
  }else{
     assert(tab.includes('map.free=(cvt(freeThings)|map.equip)-cvt(typ[Green]);'))
     assert(core.includes('V jewels=(front-ban)&m.type[Green];'))
  }
  assert.equal(tab.includes('if(red)z=min(z,int(pay'),id==='quartz')
  assert.equal(tab.includes('if(blue)z=min(z,int(pay'),id==='quartz')
  const shift=settled?51:id==='amber'?53:49
  for(const s of settled?['atMost(prev,value,stored,key)','u64 key=z+(u64(s.loss)<<51);','int delta=int(y>>51)-int(x>>51);']:['(1ull<<'+shift+')-1','(value>>'+shift+')<=s.loss','z+(u64(s.loss)<<'+shift+')'])assert(core.includes(s),s)
  if(id==='amber')for(const s of ['u8 tag:2, red:2, blue:2, spare:2;','(u64(s.red)<<49)+(u64(s.blue)<<51)','int old=min2(above[blue],best);','best=above[blue]=min2(old,pay);','if(pay>=old)continue;','Node a=s;a.red=red;a.blue=blue;','m.hit[ix+120*red+40*blue+(t-G)]'])assert(core.includes(s),s)
}
const index=(a,d,i,j,e,r,b,k)=>(((((((a*35+d)*4+i)*3+j)*4+e)*4+r)*3+b)*4+k)*10
let offsets=0
for(let a=0;a<44;a++)for(let d=0;d<=34;d++)for(let i=0;i<=3;i++)for(let j=0;j<=2;j++)for(let e=0;e<=3;e++)
for(let k=0;k<4;k++)for(let red=0;red<4;red++)for(let blue=0;blue<3;blue++){
  const v=index(a,d,i,j,e,0,0,k)+120*red+40*blue
  if(v!==index(a,d,i,j,e,red,blue,k))throw Error('offset')
  offsets++
}
const fields=[
 ['cover',0,15,32767],['pos',15,8,168],['fly',23,2,2],['phase',25,2,2],['ap',27,6,43],['dp',33,6,34],['mp',39,2,3],['hate',41,8,44*5],['red',49,2,3],['blue',51,2,2],['loss',53,11,1709]
]
let full=0n,ones=0n
for(const [name,off,len,lim] of fields){
 const mask=((1n<<BigInt(len))-1n)<<BigInt(off)
 assert((ones&mask)===0n&&lim<2**len,name)
 ones|=mask;full|=BigInt(lim)<<BigInt(off)
}
assert.equal(ones,2n**64n-1n)
for(const [name,off,len,lim] of fields)assert.equal(Number((full>>BigInt(off))&((1n<<BigInt(len))-1n)),lim,name)
let keyChecks=0
const base=(1n<<49n)-1n
for(let r=0;r<=3;r++)for(let b=0;b<=2;b++)for(let l=0;l<=1709;l++){
 const z=base+(BigInt(r)<<49n)+(BigInt(b)<<51n),stored=z+(BigInt(l)<<53n)
 assert(stored<2n**64n&&stored>>53n===BigInt(l)&&(stored&(2n**53n-1n))===z)
 keyChecks++
}
assert((131n<<15n)+32767n<2n**23n)
assert.equal(169-128+23,64)
const vals=new Uint8Array(12),bestAt=new Uint8Array(12)
let matrices=0,pairs=0,kept=0
// 承诺量已有下限时剩下的是较小矩形。所有行宽和行高都单独检查。
for(let n=1;n<=4;n++)for(let m=1;m<=3;m++){
 for(let z=0;z<3**(n*m);z++){
   matrices++
   let rem=z
   for(let k=0;k<n*m;k++){vals[k]=rem%3;rem=Math.floor(rem/3)}
   let above=[3,3,3]
   for(let r=0;r<n;r++){
     let best=3
     for(let b=0;b<m;b++){
       const i=m*r+b,pay=vals[i],old=Math.min(above[b],best)
       best=above[b]=Math.min(old,pay)
       bestAt[i]=pay>=old?3:pay
       kept+=+(pay<old)
       let valid=false
       for(let x=0;x<=r;x++)for(let y=0;y<=b;y++)if(bestAt[m*x+y]<=pay)valid=true
       if(!valid)throw Error(JSON.stringify({n,m,z,r,b,pay}))
       pairs++
     }
   }
 }
}
console.log({matrices,pairs,kept,keyChecks,offsets})

'use strict'
const assert=require('node:assert/strict'), fs=require('fs'), path=require('path')
const read=fn=>fs.readFileSync(path.resolve(__dirname,fn),'utf8').replace(/^\ufeff/,'')
const board=read('board.h').split('cells[169]={')[1].split('}')[0].split(',').map(Number)
const floor='game/生化研究所2.9/project/floors/MT0.js'
const original=read((fs.existsSync(path.resolve(__dirname,'../../'+floor))?'../../':'../../../')+floor).split('"map":')[1].split('],\n    "firstArrive"')[0].split('],\r\n    "firstArrive"')[0]
const tileIds=[0,1,21,27,28,29,31,32,33,35,38,47,50,81,89,201,202,203,204,213,214,215,216,255,334,335]
const raw=JSON.parse(original+']').flat()
assert.deepEqual(board.map(i=>tileIds[i]),raw)
const cells=board.map((t,p)=>p)
const type=i=>cells.filter(p=>board[p]===i)
const eq=(x,y)=>assert.deepEqual(x.slice().sort((a,b)=>a-b),y.slice().sort((a,b)=>a-b))
const wall=type(1),door=type(13),potion=[6,7,8].flatMap(type)
const carries=type(22),burn=type(18),stones=type(25)
eq(carries,[14,16,122]); eq(burn,[21,41,98,115]);eq(stones,[23,54])
eq(type(2),[80,159,163]);eq(type(11),[70,155,164]);eq(type(12),[64])
eq(type(3),[0,118,168]);eq(type(5),[4,11,114]);eq(type(10),[2]);eq(type(9),[12])
assert.equal(potion.length,15)
const close=(i,j)=>Math.abs(i%13-j%13)+Math.abs((i/13|0)-(j/13|0))===1
const around=p=>cells.filter(q=>close(p,q))
const field=(p,c)=>p!==c&&Math.abs(p%13-c%13)<=1&&Math.abs((p/13|0)-(c/13|0))<=1
const cost=p=>carries.filter(c=>field(p,c)).length
const attackFrom=c=>around(c)
const enemies=cells.filter(i=>board[i]>=15&&board[i]<=24)
const threatening=burn.flatMap(attackFrom)
assert.equal(enemies.length,44)
for(const c of carries)for(const u of attackFrom(c))assert(!threatening.includes(u))
// Unique overlapping attack square for two C, and its opposite starting square.
eq(attackFrom(14).filter(p=>attackFrom(16).includes(p)),[15])
assert.equal(cost(15),2);assert(wall.includes(168-15))
// South. Only 123 remains after reserving all surplus axes.
eq(around(122),[109,121,123,135]);eq(around(122).filter(x=>wall.includes(x)),[109,121,135])
eq(around(123),[110,122,124,136]);assert(wall.includes(124));assert(wall.includes(168-123))
for(let p of [110,123,136]){assert.equal(cost(p),1);assert(!threatening.includes(p))}
// Access to the west potion, east sword, center shield, south-east pickaxe.
function boundary(group){return [...new Set(group.flatMap(around))].filter(p=>!group.includes(p))}
eq(boundary([39,52,65]),[26,40,53,66,78]);eq(boundary([11,12]),[10,24,25]);eq(around(10),[9,11,23])
eq(around(2),[1,3,15]);eq(boundary([142,155,168]),[129,141,154,167])
assert.equal(168-142,26); assert.equal(board[142],0);assert.equal(board[155],11);assert.equal(board[168],3)
for(let p of [1,3,5,9,15,18,24,25,26,40,45,66,78,129,154])assert(wall.includes(p))
assert(door.includes(53));assert.equal(board[141],21);assert.equal(board[167],15)
console.log('地图和局部入口检查通过')
const north=cells.filter(p=>field(p,14)||field(p,16))
const contact=enemy=>north.filter(i=>close(i,enemy))
const ordinary=enemies.filter(p=>!carries.includes(p))
eq([...new Set(ordinary.flatMap(contact))],[28,30]);eq([...new Set(burn.flatMap(contact))],[28]);eq(stones.flatMap(contact),[])
// Compute exact minimal fees in a relaxed local graph. All outside cells are one
// vertex. All walls except the two sealed cells in the second test are free.
function local(sealed){
 const ex=169
 const sealedSet=sealed?[5,18]:[]
 const occupied=[14,16,...sealedSet]
 const links=q=>around(q).filter(p=>!occupied.includes(p)).map(p=>north.includes(p)?p:ex)
 const allowExit=north.filter(q=>links(q).includes(ex))
 const priv=sealed?[0,2,4]:[0,2]
 const adjMask=i=>priv.reduce((m,p,j)=>m|(i===ex?+around(p).some(v=>!north.includes(v)&&!occupied.includes(v)):+close(i,p))<<j,0)
 // Can obtain items from any adjacent position. This relaxes every route.
 const options=[Infinity,Infinity,Infinity,Infinity,Infinity,Infinity]
 const dt=new Map(),queue=[]
 function visit(q,mask,d){
   mask|=adjMask(q)
   const key=q*8+mask
   if((dt.get(key)??Infinity)<=d)return
   dt.set(key,d);queue.push([q,mask,d])
 }
 visit(ex,0,0)
 for(let z=0;z<queue.length;z++){
   let [q,mask,d]=queue[z]
   if(dt.get(q*8+mask)!==d)continue
   if(q!==ex&&(close(q,14)||close(q,16))){
      const dbl=+(q===15)
      options[dbl]=Math.min(options[dbl],d)
      if(mask&2)options[2+dbl]=Math.min(options[2+dbl],d)
   }
   if(mask&&(q===ex||[28,30].includes(q)))options[4]=Math.min(options[4],d)
   if(mask&&q===ex)options[5]=Math.min(options[5],d)
   for(const p of q===ex?allowExit:links(q))visit(p,mask,d+(p===ex?0:cost(p)))
 }
 const unlock=sealed?2:1
 assert(options[0]>=1&&options[1]>=2&&options[2]>=1+unlock&&options[3]>=2+unlock&&options[4]>=unlock&&options[5]>=unlock)
 console.log('北角',sealed?'封住 5 和 18':'全部开放',options)
}
local(false);local(true)
// All extant pairs that cause pinch consist of two identical R/Z/W. No
// potion is itself a pinch square. Horizontal checks never cross a row.
let pins=[]
for(let i of cells)for(let n of [1,13])if(close(i,i-n)&&close(i,i+n)&&[16,19,20].includes(board[i-n])&&board[i-n]===board[i+n])pins.push(i)
eq(pins,[37,47,57,73,89,107,121,139,143,147]);assert(!pins.some(p=>potion.includes(p)))
console.log('夹击格',pins)
// Validate the affine hate lower bound for every possible hate at the
// beginning and every possible interleaving of ordinary kills before C.
let checked=0
for(let h=0;h<=220;h++)for(let a=0;a<=43;a++){
    const y=h+5*a,yy=Math.floor(y/2)+5
    assert.equal(4*y,4*h+20*a);checked++
    for(let b=0;a+b<=42;b++){
       const v=yy+5*b, vv=Math.floor(v/2)+5
       assert(4*(y+v)>=6*h+18+30*a+20*b);checked++
       for(let c=0;a+b+c<=41;c++){
          const z=vv+5*c
          assert(4*(y+v+z)>=7*h+45+35*a+30*b+20*c);checked++
       }
    }
}
console.log('仇恨不等式检查',checked)
// Any actual healing in a reset segment is an integer combination of
// 50,100,125,200,300. Ignoring stock can only decrease a lower bound.
const heal=[true]
for(let i=1;i<=1750;i++)heal[i]=[50,100,125,200,300].some(v=>!!heal[i-v])
for(let i=0;i<=1709;i++){
   let j=i;while(!heal[j])j++
   assert.equal(i===0?0:i<=50?50:i<=100?100:25*Math.ceil(i/25),j)
}
// Verify minimal target residue above x in quarter units.
for(let T of [1708,1709])for(let x=0;x<4*T;x++){
   const y=4*(T+1)-100*Math.floor((4*(T+1)-x)/100)
   assert(y>=x&&y<x+100&&y%100===4*((T+1)%25))
   for(let prior=24;prior<=T;prior+=25)if(x<=4*(T-prior))assert(y<=4*(T-prior))
}
console.log('自爆段可用回血面额、余数预算检查通过')
// Enumerate all possible stock and demand states. A set is componentwise
// minimal iff removing any one of its actual bottles makes payment fail.
let tests=0,minima=0
for(let ar=0;ar<=2;ar++)for(let ab=0;ab<=10;ab++)for(let ag=0;ag<=3;ag++){
  for(let need=1;need<=2250;need++){
    const alg=[],ref=[]
    for(let g=0;g<=ag;g++)for(let r=0;r<=ar;r++){
       const rem=need-300*g-50*r
       const b=rem<=0?0:Math.ceil(rem/125)
       if(b<=ab&&125*b-rem<(r?50:b?125:300))alg.push(r*44+b*4+g)
       for(let k=0;k<=ab;k++){
          const cost=50*r+125*k+300*g
          if(cost>=need&&(!r||cost-50<need)&&(!k||cost-125<need)&&(!g||cost-300<need))ref.push(r*44+k*4+g)
       }
    }
    assert.deepEqual(alg,ref);tests++;minima+=ref.length
  }
}
console.log('自爆用药枚举',tests,'种库存/缺口，共',minima,'个极小组合')
// Check the single-color lower bound and the future cost of crossing a
// previously unstepped bottle. Only cardinalities matter.
for(let n=0;n<=10;n++)for(let old=0;old<=n;old++)for(let paid=0;paid<=old;paid++)for(let overlap=0;overlap<=old;overlap++)for(let added=0;added<=n-old;added++){
   const low=added+Math.max(overlap,paid)
   let least=Infinity
   for(let same=0;same<=Math.min(overlap,paid);same++)if(overlap+paid-same<=old)least=Math.min(least,added+paid+overlap-same)
   assert.equal(low,least)
   if(added<n-old)assert.equal(low+1,added+1+Math.max(overlap,paid))
   if(overlap<old&&overlap>=paid)assert.equal(low+1,added+Math.max(overlap+1,paid))
}
console.log('自爆药水重合及过瓶费用检查通过')

assert(!threatening.some(p=>field(p,122)))
const increments=[[0],[0,50],[0,50,100]]
for(let r=0;r<=2;r++){
  const S=new Set()
  for(let a of increments[r])for(let b=0;b<=20;b++)for(let c=0;c<24;c++)S.add(a+b*125+c*100)
  const values=Array.from(S).sort((a,b)=>a-b)
  const floor=n=>{
    if(n<=0)return 0
    if(n<=50&&r)return 50
    if(n<=100)return 100
    if(n<=125)return 125
    if(r)return 25*Math.ceil(n/25)
    const b=n-n%100, k=n%100
    if(k===0)return b
    if(k<=25)return b+25
    if(k<=50&&b>=200)return b+50
    if(k<=75&&b>=300)return b+75
    return b+100
  }
  for(let n=-100;n<=2250;n++)assert.equal(floor(n),values.find(x=>x>=n))
}
console.log('末次自爆收入和站位检查通过')

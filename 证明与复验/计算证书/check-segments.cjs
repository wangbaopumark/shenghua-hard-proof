
'use strict'
// 独立检查解锁费能否安排在一段内。含无飞、已预挖盾墙、强档首 C 收 100。
// 同时枚举实际拟打的 C、剩余飞行、已在站位等参数，核对未用的抵扣。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base=fs.existsSync(path.join(__dirname,'board.h'))?__dirname:path.resolve(__dirname,'..')
const cell=fs.readFileSync(path.join(base,'board.h'),'utf8').split('[169]={')[1].split('}')[0].split(',').map(Number)
const pos=cell.map((t,p)=>p)
const near=(p,q)=>Math.abs(p%13-q%13)+Math.abs((p/13|0)-(q/13|0))===1
const zone=(p,q)=>Math.abs(p%13-q%13)<=1&&Math.abs((p/13|0)-(q/13|0))<=1
const heat=p=>+zone(p,14)+ +zone(p,16)
const north=pos.filter(p=>heat(p)&&cell[p]!==22)
const all=[-1,...north]
const cpos=pos.filter(p=>cell[p]===22),xpos=pos.filter(p=>cell[p]===18),att=pos.filter(p=>cell[p]>=15&&cell[p]!==22)
assert.deepEqual(cpos,[14,16,122])
assert.deepEqual(north.filter(p=>att.some(q=>near(p,q))),[28,30])
for(const q of xpos)for(const p of pos.filter(p=>near(p,q))){
  assert(!cpos.some(c=>near(p,c)))
  assert(![110,136].includes(p))
}
for(const p of north)assert(!zone(168-p,122))
const bit=new Map([0,1,2,3,4,15].map((p,j)=>[p,1<<j]))
let states=0,hits=0,tests=0,marks=0,borrow=0
function run(level,F,delta){
 const toll=level===2?2:1, direct=!F?toll:1
 const locked=level>0?21:5
 const wall=p=>level>0&&(p===5||p===18)||level===2&&F&&(p===26||p===151)
 const outside=p=>pos.some(q=>near(p,q)&&!heat(q)&&!wall(q))
 const walk=(p,q)=>p<0?outside(q):q<0?outside(p):near(p,q)
 const seen=new Set(),todo=[]
 function add(v,obtained,flights,spent,z){
   for(const [p,b] of bit)if(walk(v,p))obtained|=b
   spent=Math.min(spent,4)
   const id=((((v+1)*64+obtained)*3+flights)*5+spent)*4+z
   if(seen.has(id))return
   seen.add(id)
   todo.push([v,obtained,flights,spent,z])
 }
 add(-1,F?0:42,0,0,3)
 let counted=0
 for(const [v,obtained,p,d,z] of todo){
   states++
   if(v<0||v===28||v===30){
      const newZ=z<3?z:(d+p>=toll?Math.max(0,toll-d):3)
      if(obtained&locked){
         assert(newZ<3)
         marks++
      }
      if(newZ<3){
         // 当下未必再在本段实付，先前借用不超过已经消耗的北区飞行次数。
         assert(newZ<=p)
         for(let A=0;A<=1;A++)for(let k=F+A+delta;k<=3;k++)for(let S=0;S<=1;S++){
            const final=k+S-F-A-delta
            assert(k+S-(F-p)-A-delta>=final+newZ)
            tests++
         }
      }
      add(v,obtained,p,0,newZ)
   }
   if(v>=0&&(near(v,14)||near(v,16))){
      hits++;counted++
      const b=v===15?2:1
      const charge=z<3?z:(obtained&4?direct:0)
      // d 已经扣除了以前用于解锁或自爆保底的段。先前预支 z 只能从这里及以后收回。
      assert(d+p+delta>=b+charge)
      if(z>0&&z<3)borrow++
      for(let A=0;A<=1;A++)for(let k=Math.max(1,F+A+delta);k<=3;k++)for(let S=0;S<=1;S++){
         const final=k+S-F-A-delta
         const after=Math.max(0,k-b+S-(F-p)-A)
         assert(d+after>=final+charge)
         tests++
      }
   }
   for(const q of all){
      if(q===v||wall(q)||bit.has(q)&&!(obtained&bit.get(q)))continue
      if(walk(v,q))add(q,obtained,p,d+(q<0?0:heat(q)),z)
      if(p<F&&(delta||q!==15)&&!(v>=0&&wall(168-v))&&!(q>=0&&wall(168-q)))add(q,obtained,p+1,d,z)
   }
 }
 return [seen.size,counted]
}
for(let F=0;F<=2;F++)for(let j=0;j<3;j++)for(let d=0;d<=Math.min(F,1);d++){
 const [count,strike]=run(j,F,d)
 console.log({flights:F,level:j,dual:d,states:count,strike})
}
console.log({states,hits,marks,tests,borrow})


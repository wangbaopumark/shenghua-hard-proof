'use strict'
// 北部有两次飞行时，计入 153 用镐分支的额外抵扣和跨战斗的解锁选择。
const assert=require('node:assert/strict')
const all=[-1,0,1,2,3,4,13,15,17,26,27,28,29,30]
const core=[0,1,2,3,4,15],bit=new Map(core.map((p,i)=>[p,1<<i]))
const adjacent=(p,q)=>Math.abs(p%13-q%13)+Math.abs((p/13|0)-(q/13|0))===1
for(const p of all)if(p!==-1)assert(![108,109,110,121,122,123,134,135,136].includes(168-p))
function solve(level,dual,pmax=2,trace=true){
 // level=0 为普通、1 为一飞早绿 50、2 为强档 100。
 const tight=level===2, green=level>0, toll=tight?2:1
 const outside=q=>q>=26||(!green&&(q===4||q===17))
 const near=(p,q)=>p===-1?outside(q):q===-1?outside(p):adjacent(p,q)
 const Q=[],seen=new Set()
 let hits=0,check=0
 // d 是自最近事件起的实付，p 是涉及北区的飞行累计，
 // z 为首次能支付解锁价时的抵扣占用数，此后固定，3 表示尚无方案。
 function add(i,k,p,d,z,path){
    for(const v of core)if(near(i,v))k|=bit.get(v)
    d=Math.min(d,4)
    const id=((((i+1)*64+k)*3+p)*5+d)*4+z
    if(seen.has(id))return
    seen.add(id);Q.push({i,k,p,d,z,path})
 }
 add(-1,0,0,0,3,[])
 for(const {i,k,p,d,z,path} of Q){
    if(i!==-1&&(adjacent(i,14)||adjacent(i,16))){
       hits++
       const b=i===15?2:1, direct=z===3&&d+p+dual>=b+Number(!!(k&4))
       const paid=z<3&&d+p-z+dual>=b
       if(!direct&&!paid)throw Error(JSON.stringify({level,dual,i,k,p,d,z,path}))
    }
    if(i===-1||i===28||i===30){
      let a=z===3&&d+p>=toll?Math.min(z,Math.max(0,toll-d)):z
      if(k&(green?21:5)){
         check++
         if(a>=3)throw Error(JSON.stringify({level,dual,i,k,p,d,z,path,why:'early'}))
      }
      add(i,k,p,0,a,trace?path.concat('|'):null)
    }
    for(const q of all)if(i!==q&&(!tight||q!==26)&&(!bit.has(q)||k&bit.get(q))){
       if(near(i,q))add(q,k,p,d+(q<0?0:q%13===2?2:1),z,trace?path.concat(q):null)
       if(p<pmax&&(dual||q!==15)&&(!tight||q!==17&&i!==17))add(q,k,p+1,d,z,trace?path.concat('@'+q):null)
    }
 }
 return {level,dual,pmax,states:seen.size,hits,check}
}
for(let level=0;level<=2;level++)for(let dual=0;dual<=1;dual++)console.log(solve(level,dual))


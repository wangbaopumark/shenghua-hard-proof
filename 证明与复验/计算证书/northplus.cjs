'use strict'
// Cost is in units of 50. A flight from anywhere to any open cell is
// allowed for one unit, subsequently reimbursed in the main estimate.
const assert=require('node:assert/strict')
const land=[-1,0,1,2,3,4,13,15,17,26,27,28,29,30],mask={0:1,1:2,2:4,3:8,4:16,15:32}
const adj=(i,j)=>Math.abs(i%13-j%13)+Math.abs((i/13|0)-(j/13|0))===1
const near=(i,j)=>i===-1?j>=26||j===4||j===17:j===-1?i>=26||i===4||i===17:adj(i,j)
const unit=i=>i<0?0:i%13===2?2:1
for(let maxF=0;maxF<=1;maxF++){
 const queue=[],dist=new Map()
 function add(i,m,f,d){
    for(const q of land)if(mask[q]&&near(i,q))m|=mask[q]
    const key=(i+1)*256+4*m+f
    if((dist.get(key)??1e5)<=d)return
    dist.set(key,d);queue.push({key,i,m,f,d})
 }
 add(-1,0,0,0)
 let stats=[99,99,99,99,99]
 for(const e of queue){
    const {key,i,m,f,d}=e;if(dist.get(key)!==d)continue
    if(i>=0&&(adj(i,14)||adj(i,16))){
      let b=+(i===15)
      stats[b]=Math.min(stats[b],d)
      if(m&4)stats[2+b]=Math.min(stats[2+b],d)
    }
    if((i===-1||i===28||i===30)&&(m&5))stats[4]=Math.min(stats[4],d)
    for(const q of land)if(i!==q&&(!mask[q]||(m&mask[q]))){
       if(near(i,q))add(q,m,f,d+unit(q))
       if(f<maxF)add(q,m,f+1,d+1)
    }
 }
 console.log('可飞次数',maxF,'局面',dist.size,'费用',stats)
 assert(stats[0]>=1&&stats[1]>=2&&stats[2]>=2&&stats[3]>=3&&stats[4]>=2)
}



'use strict'
// 正向构造含真损失、真药量、隐藏费用、奖励、仇恨和自爆的具体后缀。
// 倒序只沿该后缀给出的决策计算四列，不取其他分支的最小值。
// 同时检查几种故意错误的公式。此脚本不模拟整张地图与所有行动。
const assert=require('node:assert/strict')
let seed=0xbcdeb073
const random=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*n/4294967296)}
const moves=[0,50,100,125,200,250,300]
const clip=x=>x===0?0:x<=50?50:x<=100?100:25*Math.ceil(x/25)
const hatred=(h,k)=>[0,4*h,6*h+18,7*h+45][k]
const anger=k=>[0,20,30,35][k]
const round=(x,LIM)=>4*(LIM+1)-100*Math.floor((4*(LIM+1)-x)/100)
const stats={generated:0,feasible:0,zero:0,hidden:0,credit:0,discarded:0,events:0,blasts:0,carriers:0,full:0}
const negative=[0,0,0,0,0],examples=[]
function make(){
 const LIM=1708+random(2)
 const must=200+25*random(31)
 const reserve=[0,0,0,0,1+random(99),-1-random(120),100+random(100),200+random(100)][random(8)]
 const loss=must-1-reserve
 if(loss<0)return
 let income=must+moves[random(7)]+moves[random(4)]
 while(income<=loss)income+=moves[1+random(6)]
 let trueLoss=loss+random(Math.min(income-loss,65))
 const start={loss,must,reserve,trueLoss,income,LIM}
 let hate=random(166),h0=hate
 let k=random(4),left=k,feeOut=0,credit=0
 const extra=random(4-k)*200+random(2)*125
 const q=[]
 let n=1+random(12)
 const trigger=random(3)
 if(trigger===0){
   const amount=50*(1+random(2))
   credit=left?50*random(1+amount/50):0
   q.push({kind:'L',fee:amount,debit:amount-credit,credit})
 }
 for(let j=0;j<n;j++){
   if(left&&random(n-j+1)<left){q.push({kind:'C'});left--}
   const y=random(12)
   q.push({kind:y<4?'X':y<6?'V':'N'})
 }
 while(left>0){q.push({kind:'C'});left--}
 let lead=0
 while(lead<q.length&&q[lead].kind!=='C')lead++
 if(trigger===0){
   let unlock=q.shift()
   q.splice(random(lead),0,unlock)
 }
 left=k
 let used=0
 for(const x of q){
   x.left=left
   const kind=x.kind
   x.before=trueLoss
   const ordinary=random(90)
   x.reward=kind==='L'?0:kind==='N'||kind==='V'?100*random(4):200*random(2)
   x.fee=kind==='L'?x.fee:ordinary
   let payment=(kind==='L'?x.debit:ordinary)+random(8)
   if(kind==='C'){
     x.entry=50*random(3)
     payment+=hate+x.entry+credit
     feeOut+=x.entry
     credit=0
     hate=(hate>>1)+5
     left--
   }else if(kind!=='L')hate+=5
   if(random(4)===0)income+=moves[random(7)]
   while(income<=trueLoss+payment)income+=moves[1+random(6)]
   if(kind==='X'){trueLoss=income-1;used++}
   else trueLoss+=payment
   x.after=trueLoss
   x.actualReward=x.reward
   income+=x.reward
   if(trueLoss+extra>LIM)return
 }
 const tail=LIM-trueLoss-extra-random(12)
 if(tail<0||used===0)return
 return {start,h0,k,feeOut,extra,q,tail}
}
function price(s,bug){
 const {start,h0,k,feeOut,extra,q,tail}=s,{LIM,loss,reserve}=start
 let next=Array(4).fill(tail*4)
 for(let j=q.length-1;j>=0;j--){
   const {kind,left,fee,reward}=q[j]
   if(kind==='V')continue
   const cost=fee*4
   const add=(kind==='N'||kind==='X')?anger(left):0
   const col=reward===0?0:reward===100?2:3, b=next[col]
   if(kind==='X'){
     let aft=add+next[reward?col:1]
     if(!left||bug===2)aft=round(aft,LIM)
     next=[fee,clip(fee),Math.max(fee,100),Math.max(fee,200)].map(v=>4*v+aft)
   }else if(kind==='C'||kind==='L'){
     const v=cost+b
     if(bug===3&&kind==='C')next=next.map(x=>Math.max(v,x))
     else if(bug===4&&kind==='L')next=next.map(x=>Math.max(v,cost+x))
     else next=[v,v,v,v]
   }else{
     next=next.map((x,j)=>add+(j===0?cost+b:Math.max(cost+b,x)))
   }
 }
 let v=next[0]
 if(reserve===0||bug===1)v=Math.max(v,next[1])
 if(reserve>=100)v=Math.max(v,next[2])
 if(reserve>=200)v=Math.max(v,next[3])
 return loss+extra+feeOut+Math.ceil((hatred(h0,k)+v)/4)
}
const n=Number(process.argv[2]||120000)
for(let i=0;i<n;i++){
 stats.generated++
 const s=make()
 if(!s)continue
 stats.feasible++
 const {start,q}=s
 stats.zero+=+(start.reserve===0)
 stats.hidden+=+(start.reserve===0&&start.trueLoss>start.loss&&start.income-start.trueLoss>1)
 stats.credit+=+q.some(x=>x.credit>0)
 stats.full+=+q.some(x=>x.left===3)
 for(const x of q){
   stats.events++
   stats.blasts+=+(x.kind==='X')
   stats.carriers+=+(x.kind==='C')
   stats.discarded+=+(x.kind==='V')
 }
 for(let bug=0;bug<5;bug++){
   const v=price(s,bug)
   if(v>start.LIM){
      if(!bug)throw Error(JSON.stringify({i,s,v}))
      negative[bug]++
      if(!examples[bug])examples[bug]={i,v,LIM:start.LIM,seq:q.map(x=>x.kind).join('')}
   }
 }
}
assert(stats.hidden>0&&stats.credit>0&&stats.discarded>0&&stats.full>0)
assert(negative[0]===0)
if(n>=120000)assert(negative.slice(1).every(x=>x>0))
console.log({stats,negative,examples:examples.slice(1)})



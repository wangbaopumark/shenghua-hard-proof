'use strict'
/* Regression checks on small abstract maps. They supplement the argument in
   reserve.md and do not replace the complete tower search. */
// mode 0 pays to open any adjacent gate in place. Mode 1 adds the pending
// reduction and the new reserve rule. Mode 2 deliberately drops that rule.
// Mode 3 repeats mode 1 with a dead-end reduction: in mode 3 only the cost
// of achieving a set of kills counts, not standing at an arbitrary dead end.
const assert=require('node:assert/strict')
const N=12,A=1<<N,U=A-1
const nth=x=>31-Math.clz32(x&-x)
const touch=new Uint16Array(A),count=new Uint8Array(A),tf=new Uint16Array(A)
for(let n=1;n<A;n++){
 let p=nth(n),b=1<<p,m=n^b
 touch[n]=touch[m]|(p%4?b>>1:0)|(p%4===3?0:b<<1)|(b>>4)|(b<<4&U)
 count[n]=1+count[m];tf[n]=tf[m]|1<<(N-1-p)
}
function fill(z,o){
 for(;;){
    const c=z|touch[z]&o
    if(z===c)return c
    z=c
 }
}
let seed=0x732fb432
function rand(x){seed=1664525*seed+1013904223>>>0;return Math.floor(x*seed/4294967296)}
function prepare(){
 const v='..###||kyfAB'.split('')
 for(let i=1;i<N;i++){const j=i+rand(N-i);[v[i],v[j]]=[v[j],v[i]]}
 const mask=q=>v.reduce((z,b,i)=>z|((q.includes(b)?1:0)<<i),0)
 const air=mask('.'),rock=mask('#'),door=mask('|'),pick=mask('y'),key=mask('k'),wing=mask('f'),ma=mask('A'),mb=mask('B')
 const free=pick|key|wing, monster=ma|mb
 const fireA=rand(A)&~1,fireB=rand(A)&~1,fireC=rand(A)&rand(A)&~1
 let have=rand(4), wallBase=have&1,keyBase=have>>1,flyBase=rand(4)>0?1:0
 return {v:v.join(''),air,rock,door,pick,key,wing,ma,mb,free,monster,fireA,fireB,fireC,wallBase,keyBase,flyBase}
}
let qp=0,prepCount=0
function solve(m,mode) {
 const {air,rock,door,pick,key,wing,ma,mb,free,monster,fireA,fireB,fireC,wallBase,keyBase,flyBase}=m
 const dt=new Map(),queue=[],marked=new Uint8Array(4*N);marked.fill(255)
 function visit(o,t,pos,d,before=0,p=0){
   const hot=(o&ma?0:fireA)|(o&mb?0:fireB)|fireC
   let area=pos
   for(;;){
      if(!(pos&hot))area=fill(area,o&~hot)
      const add=touch[area]&free&~o
      if(!add)break
      o|=add;before=p=0
   }
   const code=nth(area)+16*(t+4*(o+A*(before+A*p)))
   if((dt.get(code)??Infinity)<=d)return
   dt.set(code,d)
   queue.push([o,t,area,d,before,p,hot,code])
 }
 visit(air,0,1,0)
 for(let i=0;i<queue.length;i++){
    const [o,t,area,d,before,p,hot,code]=queue[i]
    if(d!==dt.get(code))continue
    qp++
    const w=wallBase+count[o&pick]-count[o&rock]
    const k=keyBase+count[o&key]-count[o&door]
    const f=flyBase+count[o&wing]-t
    assert(w>=0&&k>=0&&f>=0)
    const g=(w?rock:0)|(k?door:0)
    const front=touch[area]&~touch[before]
    const canfly=f||!(o&wing)
    let b=area
    const score=N*((o&ma?1:0)+(o&mb?2:0))
    while(b){
       const j=nth(b)+score;b&=b-1
       if(marked[j]>d)marked[j]=d
    }
    b=front&monster&~o
    while(b){const h=b&-b;b^=h;visit(o|h,t,area,d)}
    b=front&o&~area
    while(b){const h=b&-b;b^=h;visit(o,t,h,d+!!(hot&h))}
    if(mode===0){
      b=front&g&~o
      while(b){const h=b&-b;b^=h;visit(o|h,t,area,d)}
    }else{
      b=front&g&~o
      while(b){
         const h=b&-b;b^=h
         let tag=!(hot&(area|h))?area:0
         if(mode===3&&tag&&!canfly){
           let beyond=touch[h]&~touch[area]&~area
           if(!k)beyond&=~(door&~o)
           if(w<=!!(h&rock))beyond&=~(rock&~o)
           if(!beyond)continue
         }
         visit(o|h,t,h,d+!!(hot&h),tag,tag?h:0)
      }
      if((mode===1||mode===3)&&before&&canfly){
         const old=fill(1|before,o&~p),now=fill(1|area,o)
         b=touch[now]&~touch[old]&g&~o
         while(b){const h=b&-b;b^=h;prepCount++;visit(o|h,t,area,d)}
      }
    }
    if(f){
      b=tf[area]&~area&(o|(mode?touch[fill(1|area,o)]&g:0))
      while(b){const h=b&-b;b^=h; visit(o|h,t+1,h,d)}
    }
 }
 return marked
}
let countMaps=Number(process.argv[2]||12000),obsolete=0,example=null
for(let j=0;j<countMaps;j++){
   let map=prepare()
   let real=solve(map,0), fast=solve(map,1), old=solve(map,2)
   if(real.some((x,i)=>x<fast[i])){
      console.log({j,map,real,fast});throw Error('false negative')
   }
   if(real.some((x,i)=>x<old[i])){
      obsolete++
      if(!example){let i=real.findIndex((x,i)=>x<old[i]);example={index:j,board:map.v,goalPos:i%N,mask:i/N|0,actual:real[i],reserve:fast[i],without:old[i]}}
   }
   const reduced=solve(map,3)
   for(let a=0;a<4;a++)assert(Math.min(...real.subarray(a*N,(a+1)*N))>=Math.min(...reduced.subarray(a*N,(a+1)*N)))
}
console.log({countMaps,oldDisagreements:obsolete,states:qp,prepBranches:prepCount,example})


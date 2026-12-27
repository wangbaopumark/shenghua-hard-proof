'use strict'
// 0 直接实取实开，1 garnet，2 quartz，3 amber。
// 4 故意从去重键中漏掉红蓝承诺，5 故意在下一红行不重置最低价，
// 6 故意禁止 tag=1 后收新区域里的宝石，7 故意忽略落点预开分支。
const assert=require('node:assert/strict')
const n=12,size=1<<n,all=size-1,near=new Uint16Array(size),mir=new Uint16Array(size),pop=new Uint8Array(size)
const idx=v=>31-Math.clz32(v&-v)
for(let a=1;a<size;a++){
 const b=a&-a,p=idx(b),q=a^b
 near[a]=near[q]|(p%4?b>>1:0)|(p%4===3?0:b<<1)|(b>>4)|(b<<4&all)
 mir[a]=mir[q]|(1<<(11-p))
 pop[a]=pop[q]+1
}
function fill(a,o){for(;;){let b=a|(near[a]&o);if(b===a)return a;a=b}}
let seed=0x51a63eb
function random(k){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed*k/4294967296)}
function map(){
 let raw=['.##|kfgrboxy','.##|kfgrbrxy','.##|kfgrbbxy','.##|kfgrbgxy','.##|kfgrb.xy'][random(5)].split('')
 assert.equal(raw.length,n)
 for(let j=1;j<n;j++){let i=j+random(n-j);[raw[i],raw[j]]=[raw[j],raw[i]]}
 function set(c){return raw.reduce((v,x,p)=>v|(x===c?1<<p:0),0)}
 const key=set('k'),wing=set('f'),wall=set('#'),door=set('|'),stone=set('o'),a=set('x'),b=set('y'),green=set('g'),red=set('r'),blue=set('b')
 const cap=random(pop[green]+1),pre=random(cap+1)
 const hits=Array.from({length:2*2*3*4*3},()=>random(11))
 return {air:set('.'),name:raw.join(''),key,wing,wall,door,stone,a,b,red,blue,green,cap,pre,hits,w:random(3),k:random(2),f:random(2),
  h0:random(size)&random(size)&~1,h1:random(size)&~1,h2:random(size)&~1}
}
let total=0,priorMoves=0,reserve=0,transposition=0,commit=0
function solve(m,mode){
 const {air,key,wing,wall,door,stone,a,b,red,blue,green,cap,pre,hits,w,k,f,h0,h1,h2}=m
 const dual=mode>=2&&mode<=5,amber=mode>=3&&mode<=5
 const auto=key|wing|(dual?red|blue:0)
 const jewels=green|(dual?0:red|blue)
 const score=Array(8).fill(65535),queue=[],dt=new Map()
 function add(o,p,t,d,r=0,l=0,prior=0,old=0,gap=0){
    const hot=h0|(o&a?0:h1)|(o&b?0:h2)
    if(pop[o&green]>(o&stone?cap:pre))return
    let area=p&-p
    for(;;){
       if(!(hot&p))area=fill(area,o&~hot)
       const plus=auto&near[area]&~o
       if(!plus)break
       o|=plus;prior=old=gap=0
    }
    const rc=mode===4?0:r*3+l
    const id=o+size*(rc+12*(t+3*(idx(area)+12*((gap?idx(gap)+1:0)+13*old))))
    const oldv=dt.get(id)
    if(oldv!==undefined&&oldv<=d){transposition++;return}
    dt.set(id,d)
    queue.push({id,o,area,t,d,r,l,prior,old,gap,hot})
 }
 add(air,1,0,0)
 for(let i=0;i<queue.length;i++){
    const {id,o,area,t,d,r,l,prior,old,gap,hot}=queue[i]
    if(dt.get(id)!==d)continue
    total++
    const s=Number(!!(o&a))+2*Number(!!(o&b))+4*Number(!!(o&stone))
    score[s]=Math.min(score[s],d)
    const picks=w-pop[o&wall],keys=k+pop[o&key]-pop[o&door],flights=f+pop[o&wing]-t
    assert(picks>=0&&keys>=0&&flights>=0)
    const paywall=(picks?wall:0)|(keys?door:0),front=near[area]&~o&~near[old]
    if(!(mode===6&&old))for(let v=front&jewels;v;v&=v-1)add(o|(v&-v),area,t,d,r,l)
    if(front&stone)add(o|stone,area,t,d,r,l)
    const hiR=pop[red&o],hiB=pop[blue&o]
    for(let v=front&(a|b);v;v&=v-1){
      const u=v&-v
      const above=[Infinity,Infinity,Infinity]
      const base=(((u===a?0:1)*2+Number(!!(o&stone)))*3+pop[o&green])*12
      let best=Infinity
      for(let rr=dual?r:hiR;rr<=hiR;rr++){
        if(mode!==5)best=Infinity
        for(let bb=dual?l:hiB;bb<=hiB;bb++){
           const pay=hits[base+rr*3+bb],before=Math.min(best,above[bb])
           if(amber){
             best=above[bb]=Math.min(before,pay)
             if(pay>=before)continue
             commit++
           }
           add(o|u,area,t,d+pay,amber?rr:0,amber?bb:0)
        }
      }
    }
    if(!mode){
       for(let v=near[area]&paywall&~o;v;v&=v-1)add(o|(v&-v),area,t,d)
    }else{
       if(mode!==7&&old&&(flights||!(o&wing))){
          const before=fill(1|old,o&~gap),now=fill(1|area,o)
          for(let v=near[now]&~near[before]&paywall&~o;v;v&=v-1){
             reserve++
             add(o|(v&-v),area,t,d,r,l)
          }
       }
       for(let v=front&paywall;v;v&=v-1){
          let u=v&-v
          if(!(hot&(area|u))&&!flights&&(o&wing)){
             let beyond=near[u]&~near[area]&~area
             if(!keys)beyond&=~(door&~o)
             if(picks<=Number(!!(wall&u)))beyond&=~(wall&~o)
             if(!beyond)continue
          }
          let prev=hot&(area|u)?0:area
          add(o|u,u,t,d+Number(!!(u&hot)),r,l,0,prev,prev?u:0)
       }
    }
    for(let v=near[area]&o&~area&~near[old]&~prior;v;v&=v-1){
       let u=v&-v
       if(prior)priorMoves++
       add(o,u,t,d+Number(!!(u&hot)),r,l,mode?prior|area:0)
    }
    if(flights){
       let land=o|(mode?near[fill(1|area,o)]&paywall:0)
       for(let v=mir[area]&~area&land;v;v&=v-1){
          let u=v&-v;add(o|u,u,t+1,d,r,l)
       }
    }
 }
 return score
}
let maps=Number(process.argv[2]||2000),negative=Array(8).fill(0),examples=[]
for(let j=0;j<maps;j++){
 const m=map(),real=solve(m,0)
 for(let mode=1;mode<=7;mode++){
    const got=solve(m,mode),ix=real.findIndex((x,k)=>x<got[k])
    if(ix===-1)continue
    if(mode<=3)throw Error(JSON.stringify({j,m,mode,real,got,ix}))
    negative[mode]++
    if(!examples[mode])examples[mode]={j,mode,name:m.name,ix,real:real[ix],got:got[ix]}
 }
}
console.log({maps,total,priorMoves,reserve,transposition,commit,negative,examples:examples.slice(4)})

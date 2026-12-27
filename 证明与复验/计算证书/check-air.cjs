'use strict'
// 与主程序独立的小图。仅当两北 C 活着、当前在领域外、
// 0/1/2/3/4/15/28 未开、只剩一飞时检验。
// strong 多要求 5、18 未开，而且今后不给这两处镐。
const assert=require('node:assert/strict')
const all=[-1,0,1,2,3,4,13,15,17,26,27,28,29,30]
const items=[0,1,2,3,4,15], bit=new Map(items.map((p,i)=>[p,1<<i]))
const around=(p,q)=>Math.abs(p%13-q%13)+Math.abs((p/13|0)-(q/13|0))===1
for(const strong of [false,true]){
 const side=p=>p>=26||(!strong&&(p===4||p===17))
 const edge=(p,q)=>p<0?side(q):q<0?side(p):around(p,q)
 const Q=[],dist=new Map(), best=[99,99,99,99,99,99,99,99]
 function add(p,k,f,h){
    for(const v of items)if(edge(p,v))k|=bit.get(v)
    const key=128*(p+1)+2*k+f
    if((dist.get(key)??1e9)<=h)return
    dist.set(key,h);Q.push({key,p,k,f,h})
 }
 add(-1,0,0,0)
 for(const {key,p,k,f,h} of Q){
    if(dist.get(key)!==h)continue
    const at=(id,v=h)=>best[id]=Math.min(best[id],v)
    if(p>=0&&(around(p,14)||around(p,16))){
       const c=+(p===15)
       at(c)
       if(k&4)at(2+c)
    }
    if(p<0||p===28||p===30){
       if(k&1)at(4)
       if(k&4)at(5)
       if(k&16)at(6)
       if(k&(strong?21:5))at(7,h-f)
    }
    for(const q of all)if(p!==q&&(!bit.has(q)||k&bit.get(q))){
       // 步行按领域计价。飞可从任何格到任一已开格，借记一份待外层抵扣。
       if(edge(p,q))add(q,k,f,h+(q<0?0:q%13===2?2:1))
       if(!f)add(q,k,1,h+1)
    }
 }
 console.log({strong,states:dist.size,best})
 assert(best[0]>=1&&best[1]>=2&&best[2]>=2&&best[3]>=3)
 assert(best[4]>=2&&best[5]>=2&&(!strong||best[6]>=2)&&best[7]>=1)
}
// 在 strong 情况下，首 C 以外的战斗若已用绿 4，至少付一份实费。
// 5/18 至少开一个时，不可使用 strong。验证在有余镐的全部组合中，
// 若实际为这两处花镐，总有可选方案既不暂扣剑，也不另扣绿 4。
// S 为有剑门条件，L 为南区基本限制，M 是保留盾、东、西、153 后剩镐。
for(let M=1;M<=4;M++)for(let S=0;S<=1;S++)for(let L=0;L<=1;L++)
for(let e=1;e<=M;e++)for(let z=0;z<=S;z++)for(let u=0;u<=L;u++){
 if(e+z+u>M)continue
 const options=[]
 if(M>=S+L)options.push({hold:false,south:false})
 else for(let i=0;i<=S;i++)if(i<=M)options.push({hold:S&&!i,south:L&&M===i})
 assert(options.some(o=>!o.hold&&(!o.south||L&&!u)))
}
console.log('一飞提前取绿及余镐分配检查通过')


'use strict'
// 与主程序独立的小图。仅当两北 C 活着、当前在领域外、
// 0/1/2/3/4/15/28 未开、只剩一飞时检验。
// 要求 5、18、26、151 未开且今后不给这四处镐。17 的起飞位是 151。
const assert=require('node:assert/strict')
const all=[-1,0,1,2,3,4,13,15,17,26,27,28,29,30]
const items=[0,1,2,3,4,15], bit=new Map(items.map((p,i)=>[p,1<<i]))
const around=(p,q)=>Math.abs(p%13-q%13)+Math.abs((p/13|0)-(q/13|0))===1
{
 const side=p=>p>=26
 const edge=(p,q)=>p<0?side(q):q<0?side(p):around(p,q)
 const Q=[],dist=new Map(), best=[99,99,99,99,99,99,99,99]
 function add(p,k,f,h){
    for(const v of items)if(edge(p,v))k|=bit.get(v)
    const key=256*(p+1)+2*k+f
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
       if(k&21)at(7,h-f)
    }
    for(const q of all)if(q!==26&&p!==q&&(!bit.has(q)||k&bit.get(q))){
       // 步行按领域计价。飞可从任何格到任一已开格，借记一份待外层抵扣。
       if(edge(p,q))add(q,k,f,h+(q<0?0:q%13===2?2:1))
       if(!f&&q!==17)add(q,k,1,h+1)
    }
 }
 console.log({states:dist.size,best})
 assert(best[0]>=1&&best[1]>=2&&best[2]>=3&&best[3]>=3)
 assert(best[4]>=3&&best[5]>=3&&best[6]>=3&&best[7]>=2)
}




// 直接从地形核对关键格。枚举出的区内可攻击北 C 以外怪物的位置必须只在 28、30。
const fs=require('node:fs'), src=fs.readFileSync(__dirname+'/board.h','utf8')
const types=src.split('enum Type{')[1].split('}')[0].split(',')
const cells=src.split('cells[169]={')[1].split('}')[0].split(',').map(Number)
assert.equal(cells.length,169)
const place=(name,...a)=>a.forEach(p=>assert.equal(types[cells[p]],name))
place('Wall',1,3,5,15,18,26,66,78,151,153)
place('Red',0);place('Shield',2);place('Green',4);place('Bpot',28);place('Blue',65)
place('C',14,16,122);place('T',52);place('G',31);place('X',41)
assert.equal(168-17,151)
const grid=cells.map((_,p)=>p)
const exit=all.filter(p=>p>=0&&grid.some(q=>around(p,q)&&q!==14&&q!==16&&cells[q]>=15&&cells[q]<=25))
assert.deepEqual(exit,[28,30])
assert.deepEqual(grid.filter(q=>around(65,q)),[52,66,78])
assert.equal(cells.filter(q=>types[q]==='T').length,2)
const walls=[5,18,26,151,66,78]
for(const p of [1,3,15,9,24,25,109,121,135,124,45,153])assert(!walls.includes(p))
console.log('地形、可攻击位置和条件下的用镐位置互斥检查通过')

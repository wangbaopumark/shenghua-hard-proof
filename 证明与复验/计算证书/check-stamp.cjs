'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const src=fs.readFileSync(path.join(__dirname,'board.h'),'utf8')
const kinds=src.split('enum Type{')[1].split('}')[0].split(',')
const t=src.split('cells[169]={')[1].split('}')[0].split(',').map(x=>kinds[Number(x)])
const cap=['Rpot','Bpot','Gpot'].map(y=>t.filter(x=>x===y).length),w=[50,125,300]
assert.deepEqual(cap,[2,10,3])
const sum=z=>z.reduce((s,x,j)=>s+w[j]*x,0)
function *up(lo,hi){
 for(let r=lo[0];r<=hi[0];r++)for(let b=lo[1];b<=hi[1];b++)for(let g=lo[2];g<=hi[2];g++)yield [r,b,g]
}
const zero=[0,0,0]
let samples=0,packs=0
for(const avail of up(zero,cap)){
 const index=44*avail[0]+4*avail[1]+avail[2]
 assert(index<256)
 for(let mask=0;mask<32768;mask++){
   let r=(index<<15)+mask
   assert(r<(1<<23)&&((r>>15)===index)&&(r&32767)===mask)
   ++packs
 }
 for(const paid of up(zero,avail))for(const actual of up(paid,avail)){
   // True life at least one. More simulated life makes the new cut weaker.
   const smallest=1+sum(avail)-sum(actual)
   for(const plus of [0,1,24,25,49,50,124,125,299,300,1250]){
     const hp=smallest+plus
     for(let j=0;j<3;j++){
       let bound=Math.max(paid[j],avail[j]-Math.floor((hp-1)/w[j]))
       assert(paid[j]<=bound&&bound<=actual[j])
     }
     samples++
   }
 }
}
// The two cell treasure room and the monster at its only nominal entrance.
const ns=p=>[p-13,p-1,p+1,p+13].filter(q=>q>=0&&q<169&&Math.abs(p%13-q%13)<=1)
const inside=[10,11,12]
const edge=[...new Set(inside.flatMap(ns).filter(q=>!inside.includes(q)))].sort((u,v)=>u-v)
assert.deepEqual(edge,[9,23,24,25])
assert.deepEqual(edge.map(p=>t[p]),['Wall','Ob','Wall','Wall'])
assert.deepEqual(inside.map(p=>t[p]),['Z','Green','Sword'])
assert.deepEqual(ns(10).sort((u,v)=>u-v),[9,11,23])
assert.equal(t[54],'Ob')
const remained=200+125-79-50-78
assert.equal(Math.floor(remained/2),59)
assert.equal(Math.floor((remained-125+50)/2),21)
console.log('药量下界通过 '+samples+' 组核对。'+packs+' 个集合和计数组合编码无误，东侧剑区边界已核对。')

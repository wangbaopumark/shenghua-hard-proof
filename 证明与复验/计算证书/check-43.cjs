'use strict'
// The post-X3 claim with all pinches removed. Coordinates are zero-based.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/^\ufeff/,'')
const type=read('board.h').match(/cells\[169\]=\{([^}]+)\}/)[1].trim().split(',').map(Number)
assert.equal(type.length,169)
const t=JSON.parse(read(fs.existsSync(path.join(__dirname,'video.json'))?'video.json':'../通关录像/video.json')).trace.slice(0,43)
const st=t[42]
assert.deepEqual([st.i,st.h,st.a,st.d,st.m,st.hat,st.P,st.F,st.bd+st.zd],[42,1,21,14,100,43,0,0,1049])
for(const s of t)if(!s.act.startsWith('@')){
  const [x,y]=s.act.split(',').map(parseFloat),p=x+13*y
  assert(type[p]>0);type[p]=0
}
const tiles=(...types)=>type.flatMap((z,p)=>types.includes(z)?[p]:[])
const around=p=>[p-1,p+1,p-13,p+13].filter(q=>q>=0&&q<169&&Math.abs(p%13-q%13)<=1)
function reach(through){
  const s=new Set([42])
  for(const p of s)for(const q of around(p))if(through(q))s.add(q)
  return p=>around(p).some(i=>s.has(i))
}
const south=p=>Math.abs(p%13-5)<=1&&Math.abs(Math.floor(p/13)-9)<=1
assert.deepEqual(tiles(11,12),[])
assert.deepEqual(tiles(6),[117])
assert.deepEqual(tiles(24),[94,113])
assert.deepEqual(tiles(22,18),[98,122])
assert.deepEqual(tiles(25),[54])
assert.deepEqual(tiles(5),[])
assert.equal(tiles(15).length,5);assert.equal(tiles(23).length,2)
assert.deepEqual(around(122).filter(p=>type[p]!==1),[123])
assert.deepEqual(around(123).filter(p=>type[p]!==1&&p!==122),[110,136])
assert.equal(type[123],7)
assert([110,136].every(p=>south(p)&&type[p]===0))
// Before an HP reward, ignore locked doors, all non-potion items, Z and stairs.
const hit=reach(p=>!south(p)&&[0,2,3,4,5,9,10,11,12,13,14,19].includes(type[p]))
const options=tiles(16,17,24).filter(hit)
assert.deepEqual(options,[86,113])
const gear=[[0,0,0],[3,-1,0],[-1,6,20],[2,5,20]]
const best=(a,d,m,t)=>Math.min(...gear.map(([x,y,z])=>{
 const A=a+x,g=A-d-y,M=m+z
 if(g<1)return 50000
 if(t===15)return Math.floor(79/g)*g+2*M
 return Math.max(0,(t===17?Math.floor(59/g)*A:119*g)-M)
}))
for(const p of options)for(const d of [14,15])assert(best(21,d,100,type[p])>0)
// To reach D94 before X, let the hero take 123 and remove all but
// purification monsters, the remaining stone, walls and other potions.
const can94=reach(p=>p!==94&&(p===123||![1,6,7,8,15,20,23,25].includes(type[p])))
assert(!can94(94))
for(let d=14;d<=68;d++)for(let a=21;a<=38;a++){
 assert(best(a,d,0,24)>=99)
 if(d>=16)assert(best(a,d,0,15)>=60)
 if(d<=15&&a>=24)assert(best(a,d,100,24)>=118)
}
assert(559-225-5*54-2*20===24)
assert(5*(60-54)>24&&42>24)
console.log('OK X3, zero pinch. Before +100 the only adjacent non-G one-point enemies can be 86 and 113. D94 is sealed until X4. Residual budget 24.')


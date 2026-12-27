'use strict'
// node surf_check.cjs [header containing surfDebt]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const home=fs.existsSync(path.join(__dirname,'board.h'))?__dirname:path.join(__dirname,'..')
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'surf.h'),'utf8')
const board=fs.readFileSync(path.join(home,'board.h'),'utf8')
const cells=board.split('cells[169]={')[1].split('}')[0].split(',').map(Number)
const symbol='.#krbg+PQS@!f|>GRBXZWHCTDO'.split('')
assert.equal(cells.length,169)
const all=[...cells.keys()],type=p=>symbol[cells[p]],of=t=>all.filter(p=>type(p)===t)
const adj=p=>[p-13,p-1,p+1,p+13].filter(q=>q>=0&&q<169&&Math.abs(q%13-p%13)<=1)
const dist=(p,q)=>Math.max(Math.abs(p%13-q%13),Math.abs((p/13|0)-(q/13|0)))
const gates={NA:[26,40,53],AI:[66,78],BI:[104,105,119],NI:[54,55,69,82,95,109,120,121],NB:[132,146,158]}
const rooms={A:[39,52,65],B:[117,118,130,131,143,144,145,156,157],I:[67,68,79,80,81,91,92,93,94,106,107,108]}
const label=all.map(_=>'N')
for(const [l,ps] of Object.entries({...gates,...rooms}))for(const p of ps){
 assert.equal(label[p],'N');label[p]=l
}
for(const g of ['roots','gates']){
 const str=src.slice(src.indexOf('int surfDebt(')).split(g+'{')[1].split('}')[0]
 const mask=str.split(',').map(v=>BigInt(v.trim().replace(/ull$/i,'')))
 assert.equal(mask.length,3)
 for(const p of all)assert.equal(!!(mask[p>>6]&(1n<<BigInt(p%64))),g==='roots'?!label[p].includes('N'):label[p].length===2)
}
let checked=0
for(const p of all)for(const q of adj(p))if(p<q){
 assert([...label[p]].some(z=>label[q].includes(z)))
 checked++
}
assert.equal(checked,312)
assert.equal(type(39),'P')
assert.equal(label[39],'A')
for(const p of [39,79,144,94,106,108])for(const q of adj(p))assert(label[q].includes(label[p]))
for(const p of [79,144,94,106,108]){
 assert.equal(label[p],p===144?'B':'I')
 assert.equal(type(p),p===94?'D':p===106||p===108?'R':'B')
}
for(const p of Object.values(gates).flat()){
 assert(['#','|','G','O'].includes(type(p)),'unexpected gate type '+p)
 assert(![1,3,15,9,24,25].includes(p))
}
const border=all.filter(p=>label[p].length===2)
assert.equal(border.length,19)
assert.deepEqual(border.filter(p=>type(p)==='G'),[82,132,158])
assert.deepEqual(border.filter(p=>type(p)==='O'),[54])
assert.deepEqual(border.filter(p=>'GO'.includes(type(p))).map(p=>label[p]),['NI','NI','NB','NB'])
assert.deepEqual(of('k'),[80,159,163])
assert.deepEqual(of('O'),[23,54])
assert.deepEqual(of('C'),[14,16,122])
assert.deepEqual(of('X'),[21,41,98,115])
const Cstands=of('C').flatMap(adj),Xstands=of('X').flatMap(adj)
for(const p of [...Cstands,110,136]){
 assert(label[p].includes('N'),'non-N tax stand '+p)
 assert(!Xstands.includes(p),'simultaneous X/C stand '+p)
}
for(const p of Xstands)assert(dist(p,122)>1)
assert.deepEqual([...Cstands,110,136].filter(p=>label[p].length===2),[109,121])
assert([109,121].every(p=>label[p]==='NI'&&type(p)==='#'))
assert.deepEqual(adj(2),[1,3,15])
assert.equal(type(2),'@')
assert([1,3,15,9,24,25].every(p=>type(p)==='#'))
assert.deepEqual([...new Set(Cstands.filter((p,i)=>Cstands.indexOf(p)!==i))],[15])
assert.deepEqual(adj(122),[109,121,123,135])
assert.deepEqual(adj(123),[110,122,124,136])
assert.equal(type(123),'P')
assert.equal(168-123,45);assert.equal(168-15,153)
for(const p of [45,109,121,124,135,153])assert.equal(type(p),'#')
// A four-vertex graph collapses all parallel edges. Adding a free connection
// from N to an extra starting room or a non-N landing creates one more
// ordinary edge in this graph, even if the endpoint is on an internal gate.
const edges=Object.keys(gates)
function seen(set){
 const reach=new Set('N')
 for(let j=0;j<3;j++)for(const e of set)if(reach.has(e[0])||reach.has(e[1])){reach.add(e[0]);reach.add(e[1])}
 return reach
}
for(let mask=0;mask<1<<edges.length;mask++){
 const active=edges.filter((_,i)=>(mask>>i)&1),before=seen(active)
 const after=seen([...active,'NI','NB'])
 assert(Number(before.has('I'))+Number(before.has('B'))+Number(after.has('A'))<=active.length)
}
console.log('verified 312 adjacencies, 19 gate labels, 2 masks, all carrier and X stands, 32 reduced graphs')

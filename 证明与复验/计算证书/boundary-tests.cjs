'use strict'
// Only tests. Nothing here is counted as a full-map exclusion.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const code=__dirname,home=path.resolve(code,'..')
const read=(...a)=>fs.readFileSync(path.join(...a),'utf8').replaceAll('\r','').replace(/^\uFEFF/,'').trim()
const source=(f)=>read(home,'阈值对照',f)
const video=JSON.parse(read(home,'通关录像','video.json'))
const line=read(home,'通关录像','video.in').split('\n').map(r=>r.trim().split(/\s+/).map(Number))
assert.equal(line.length,87)
line.forEach((row,i)=>{
  const t=video.trace[i]
  const [,air,x,y,o]=t.act.match(/^(@?)(\d+),(\d+)(.*)$/)
  const pos=Number(x)+13*Number(y),[sx,sy]=t.at.split(',').map(Number)
  const option=o==='-'?1:Math.max(0,'ADMH'.indexOf(o))
  assert.deepEqual(row,[sx+13*sy,air?-1-pos:pos,option,t.k,t.walk])
})
const pts=video.trace[86]
assert.deepEqual([pts.pts,pts.k,pts.bd+pts.zd,pts.h],[67,44,1609,2741])
const commands=source('tvsl.dat').split('\n').map(l=>l.split(/\s+/))
const args=i=>commands[i].slice(1).map(Number)
const a=args(0),b=args(1),c=args(2)
assert.deepEqual(a.slice(0,32),b.slice(0,32))
assert.equal(a.length,33);assert.equal(b.length,33)
assert.deepEqual([a[16],a[32],b[32],c[0],c[15],c[16]],[1,1709,1708,0,1,0])
const official=new Set(read(code,'finished.txt').split('\n').map(l=>l.split(/\s+/)[0]))
for(const [key] of commands)assert(!official.has(key))
for(const [k,id] of ['tslpass','tsldeny','tslcheck'].entries()){
  assert.equal(commands[k][0],id)
  const log=source(id+'.txt')
  assert(!/OVERFLOW|UNRESOLVED|mismatch|FAIL/.test(log))
  const config='cost '+(k===0?1709:1708)+' A 38-38 r 1-1 k 3-3 location 1 b 5-5 i 1-1 check '+(k===2?1:0)+' line '+(k===2?0:1)+' depth 45'
  assert(log.includes(config))
  if(k===0){assert(log.includes('possible finish'));assert(log.includes('loss 1609 ap 34 dp 13 mp 1'));assert(log.includes('deep 44 leaf 0'))}
  if(k===1){assert(log.endsWith('\ncomplete'));assert(!log.includes('possible finish'));assert.match(log,/queue 0 deep 18 leaf 0/)}
  if(k===2){assert.match(log,/work 4004171 .*verified 4004171\nlimit$/)}
}
const rows=source('ledger-256.txt').split('\n')
assert.equal(rows.length,5)
for(const s of rows)assert.match(s,/rows 3932160 +values 15728640 +dependencies [0-9]+$/)
console.log('87 个地面事件、录像约束下的 1709 和 1708 对照、4004171 个 CPU/GPU 后继对照及五种费用表日志一致。')


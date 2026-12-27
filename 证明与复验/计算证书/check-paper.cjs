'use strict'
// Direct enumeration from the formulae in the theorem. Does not import a solver.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base=fs.existsSync(path.resolve(__dirname,'../已完成日志'))?path.resolve(__dirname,'..'):path.resolve(__dirname,'../证明与复验')
const read=(...p)=>fs.readFileSync(path.join(base,...p),'utf8').replace(/^\uFEFF/,'').replaceAll('\r','').trim()
const item=(p,f)=>read(p,f).split('\n')
const gear=[[0,0,0],[3,-1,0],[-1,6,20],[2,5,20]]
const pos=x=>Math.max(x,0),div=(x,y)=>Math.floor(x/y),sum=a=>a.reduce((p,q)=>p+q,0)
const rawSlots=[7,10,4,4,7,3,1,3,2,3] // G R B X Z W H C T D
const pts=[1,1,1,2,2,3,2,2,2,1]
assert.equal(sum(rawSlots),44);assert.equal(sum(pts.map((x,j)=>x*rawSlots[j])),67)
function end(a,d,m,k) {
  const t=Array(5).fill(Infinity)
  for(let e=0;e<4;e++)if((e&k)===e){
    const [x,y,z]=gear[e],A=a+x,D=pos(d+y),M=pos(m+z)
    if(A>34)t[0]=Math.min(t[0],pos(339*pos(34-D)-M))
    if(A>D)t[1]=Math.min(t[1],pos(A*div(59,A-D)-M))
    if(A>5)t[2]=Math.min(t[2],10*div(99,A-5)+2*M)
    if(A>8)t[3]=Math.min(t[3],div(179,A-8)*pos(28-D)+2*M)
    if(A>40)t[4]=Math.min(t[4],pos(2536-M))
  }
  return sum(t)+t[2]
}
function ground(k,a,d,P){
 const c=Array(10).fill(Infinity)
 const relax=(i,x)=>{c[i]=Math.min(c[i],pos(x))}
 for(let e=0;e<4;e++)if((e&k)===e){
   const [x,y,z]=gear[e],A=pos(a+x),D=pos(d+y),M=P+z,g=A-D
   if(g>0){
      relax(0,g*div(79,g)); relax(1,g*div(99,g)-M)
      relax(2,A*div(59,g)-M); relax(3,g*div(199,g)-M);relax(9,119*g-M)
   }
   if(A>2)relax(4,2*div(79,A-2)*pos(20-D)-M)
   if(A>8)relax(5,div(179,A-8)*pos(28-D))
   if(A>6)relax(6,354-M)
   relax(7,0)
   if(A>5)relax(8,10*div(99,A-5))
 }
 return c
}
const gcache=new Map()
function init(k,a,P){
 const key=[k,a,P].join()
 if(gcache.has(key))return gcache.get(key)
 let t=a===1?pts.map(x=>100*x):init(k,a-1,P).slice()
 for(let d=0;d<=68;d++){
    const c=ground(k,a,d,P)
    for(let j=0;j<10;j++)t[j]=Math.min(t[j],c[j])
 }
 gcache.set(key,t)
 return t
}
const cat=[],split=[],stats=[],byGrade=[0,0,0,0,0,0,0]
let tested=0,bases=0
for(let k of [0,1,2,3]){
 let min=Infinity
 for(let a=38;a<=71;a++){
   const wages=new Map()
   for(let d=0;d<=68;d++){
     const n=a-4+Math.max(0,Math.ceil((d-2)/2))
     if(n>67)continue
     for(let m=-200;m<=130+20*(67-n);m+=10){
       const u=100*n+end(a,d,m,k),v=u-4*pos(m)
       assert(v>=7440);tested++
       if(!wages.has(m))wages.set(m,[])
       wages.get(m).push([u,67-n])
       min=Math.min(min,v)
       const j=Math.min(a-38,6)
       if(k===3)byGrade[j]=Math.min(byGrade[j]||Infinity,v)
     }
   }
   if(!(k&1))continue
   for(let r=0;r<=17;r++)for(let t=0;t<=3;t++)for(let u=0;u<=2;u++)for(let v=0;u+v<=2;v++){
      bases++
      const P=20*r+10*t+50*u,m=P-100*v
      const z=Math.min(...(wages.get(m)||[]).filter(([_,x])=>x>=r).map(a=>a[0]))
      if(z+100*r>9148)continue
      const g=12+sum(init(k,a,P).map((x,j)=>rawSlots[j]*x))
      const cost=g+z+100*r-7440
      if(cost>1708)continue
      const c=[k,a,r,t,u,v,cost]
      cat.push(c.join(' '))
      if(u*v){
        split.push([c,1,0,0,0])
        for(let i=0;i<=r;i++)for(let h=0;h<=t;h++)for(const s of [1,2])split.push([c,0,s,i,h])
      }else split.push([c,v?2:3,0,0,0])
   }
 }
 stats.push(min)
}
assert.equal(tested,275672);assert.equal(bases,29376)
assert.deepEqual(cat,item('已完成日志','catalog.txt').filter(s=>/^\d+ /.test(s)))
assert.deepEqual([cat.length,split.length],[983,6077])
assert.deepEqual(byGrade,[7440,7482,7585,7688,7791,7885,7950])
console.log({tested,byGrade,stats,bases,retained:cat.length,groups:split.length})
const jobs=item('计算证书','finished.txt').map(s=>s.split(/\s+/))
let total=0n,proof={},dup=0,tally=Array.from({length:4},()=>[0,0])
for(const [label,program,...args] of jobs){
   const t=item('已完成日志',label+'.txt')
   assert.equal(t.at(-1),'complete')
   const n=BigInt(t.at(-2).match(/ (?:work|inputs) (\d+) /)[1])
   assert(t.at(-2).includes('leaf 0'))
   const p=proof[program]??={n:0,g:0,work:0n}
   p.work+=n;p.n++;total+=n
}
const csv=read('04-逐项覆盖.csv').split('\n').slice(1)
const ids=new Map()
for(const [c,o,s,i,h] of split){
   const [k,a,r,t,u,v,price]=c
   const p=[k,a,r,t,u,v,o,s,i,h].join(' ')
   assert(!ids.has(p));ids.set(p,price);tally[o][(k-1)/2]++
}
for(const row of csv){
 const x=row.split(',')
 const [k,a,r,t,u,v,o,s,i,h]=[x[1]==='已取盾'?3:1,...x.slice(2,7).map(Number),['先加后减','先减后加','有减无加','无减'].indexOf(x[7]),['','东23','西54'].indexOf(x[8]),+x[9],+x[10]]
 const p=[k,a,r,t,u,v,o,s,i,h].join(' ')
 assert.equal(ids.get(p),+x[12]);ids.delete(p)
 const hits=[]
 for(const [id,prog,...a0] of jobs){
   const z=[0,...a0.map(Number)],inside=(n,l)=>z[l]<=n&&n<=z[l+1]
   if((z[38]??3)!==k||(z[37]??0)!==o||!inside(a,4)||!inside(r,6)||!inside(t,8))continue
   if(!o&&((z[10]&&z[10]!==s)||!inside(2*i+h,11)||!inside(i,13)))continue
   proof[prog].g++;hits.push(id)
 }
 assert(hits.length>=1);assert.equal(hits.join(' '),x[14])
 if(hits.length>1){assert.deepEqual(hits,['obasis42up','efast']);dup++}
}
assert.equal(ids.size,0)
assert.deepEqual(tally,[[970,4124],[64,226],[31,406],[11,245]])
assert.deepEqual([dup,jobs.length,total],[600,53,2214123894150n])
console.log({proof,tally,dup,total})


// Compare the published tables (including the printed map), not just the CSV.
const live=fs.existsSync(path.resolve(__dirname,'paper.md'))
const paper=live?fs.readFileSync(path.join(__dirname,'paper.md'),'utf8'):read('生化研究所-正常通关上限证明.md')
const table=first=>{
  const lines=paper.replaceAll('\r','').split('\n')
  const at=lines.findIndex(x=>x.startsWith('| '+first+' |'))
  assert(at>=0,first)
  const rows=[]
  for(let i=at+2;lines[i]?.startsWith('|');i++)
    rows.push(lines[i].split('|').slice(1,-1).map(s=>s.trim()))
  return rows
}
const fp=path.resolve(base,'../game/生化研究所2.9/project/floors/MT0.js')
const raw=fs.existsSync(fp)?fs.readFileSync(fp,'utf8'):''
const env=[0,1,21,27,28,29,31,32,33,35,38,47,50,81,89,201,202,203,204,213,214,215,216,255,334,335]
const marks=Array.from('·#kadmrbgSQpf门↑GRBXZWHCTDo')
assert.equal(marks.length,env.length)
const h=read('计算证书','board.h').split('cells[169]={')[1].split('}')[0].split(',').map(Number)
assert.equal(h.length,169)
const grid=raw?JSON.parse(raw.slice(raw.indexOf('=')+1)).map:Array.from({length:13},(_,j)=>h.slice(13*j,13*(j+1)).map(z=>env[z]))
const rendered=table('y')
assert.deepEqual(rendered,grid.map((r,y)=>[String(y),...r.map(code=>marks[env.indexOf(code)])]))
console.log(raw?'Map sources: MT0.js + board.h.':'NO ORIGINAL GAME. Only the included board.h is checked for the map.')
assert.deepEqual(h.map(x=>env[x]),grid.flat())
for(const [symbol,name,count,points] of table('代号')){
 const slot=env[marks.indexOf(symbol)]
 assert.equal(Number(count),grid.flat().filter(x=>x===slot).length)
 assert.equal(Number(points),pts['GRBXZWHCTD'.indexOf(symbol)])
}
for(const [tag,...row] of table('裸攻')){
 const k=tag==='已取盾'?3:1
 const list=cat.map(x=>x.split(' ').map(Number)).filter(r=>r[0]===k)
 assert.deepEqual(row.map(Number),[...Array.from({length:11},(_,i)=>list.filter(r=>r[1]===38+i).length),list.length])
}
const globalSum=[53,split.length+dup,total]
for(const [app,n,g,x] of table('程序')){
 const p=proof[app];assert(p||app==='合计')
 assert.deepEqual([+n,+g,BigInt(x.replaceAll(',',''))],p?[p.n,p.g,p.work]:globalSum)
}
assert.deepEqual(table('装备可用范围')[0].slice(1).map(Number),stats)
assert.deepEqual(table('a')[0].slice(1).map(Number),byGrade)
assert.deepEqual(table('a')[1].slice(1).map(Number),byGrade.map(z=>z-7440))
const scores=read('通关录像','video.json')
const trace=JSON.parse(scores).trace
assert.deepEqual(table('终层次序').map(x=>+x.at(-1)),trace.slice(-6).map(z=>z.h))
assert.equal(trace.length,94)
for(const [col,score] of [[1,5],[2,68]]){
 const r=JSON.parse(read('异常录像',score+'血','run.json'))
 assert.deepEqual(r.outputs.slice(1).map(t=>t.h),[1,1,1,126,score===5?18:68,score===5?9:68,score,2740+score,2536+score,score])
 const expect=table('位置或事件').map(row=>Number(row[col].split('=').at(-1)))
 assert.deepEqual(expect,[1,126,score===5?76:126,score===5?18:68,score===5?9:68,score,2740+score,score])
}
console.log('Published tables OK: 169 squares, monster counts, terminal prices and replay HP, group counts, both live scores.')

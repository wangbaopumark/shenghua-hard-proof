'use strict'
// An offline verifier for this particular 661-action witness. No game code or solver is loaded.
// All rules used here are stated in sections 2-4 of the paper.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const base=fs.existsSync(path.resolve(__dirname,'../通关录像/video.json'))?path.resolve(__dirname,'..'):path.resolve(__dirname,'../证明与复验')
const file=(...ps)=>path.join(base,...ps)
const read=(...ps)=>fs.readFileSync(file(...ps),'utf8').replace(/^\ufeff/,'').replaceAll('\r','').trim()
const rel='生化研究所-正常通关上限证明.md'
let grid=read(rel).split('## 二　')[1].split('**图例')[0].split('\n').filter(x=>x.startsWith('|')).slice(2).flatMap((s,k)=>{
 const row=s.split('|').slice(1,-1).map(v=>v.trim());assert.equal(+row.shift(),k);assert.equal(row.length,13);return row
})
assert.equal(grid.length,169)
const {route,trace}=JSON.parse(read('通关录像','video.json'))
const dict={U:'up',D:'down',L:'left',R:'right',u:'turn:up',d:'turn:down',l:'turn:left',r:'turn:right',T:'getNext',P:'item:pickaxe',F:'item:centerFly',S:'equip:sword1',s:'unEquip:0',Q:'equip:shield2',q:'unEquip:1',1:'choices:0',2:'choices:1',3:'choices:2',4:'choices:3'}
const inv=Object.fromEntries(Object.entries(dict).map(([x,y])=>[y,x]))
assert.equal(Object.keys(inv).length,19)
const codes=process.argv.includes('--write') ? route.map(x=>{assert(inv[x]);return inv[x]}).join('')
  :read('08-取等路线逐项验算.md').split('\n').filter(s=>/^\| \d+ \|/.test(s)).map(s=>s.split('|')[4].trim()).join('')
assert.deepEqual([...codes].map(c=>dict[c]),route)
assert.equal(codes.length,661)
let pos=162,face='U',hp=200,a=1,d=0,m=0,picks=1,flights=1,keys=0,equip=0,owned=0,hat=0,battles=0,steps=0,stage=0,win=false,slog=0,dm=0,zone=0
const inputRows=[],csv=[]
const adj=(p,q)=>p>=0&&q>=0&&p<169&&q<169&&Math.abs(p%13-q%13)+Math.abs((p/13|0)-(q/13|0))===1
const near=c=>{let q=pos+({U:-13,D:13,L:-1,R:1})[c];assert(adj(pos,q));return q}
const mx=x=>Math.max(x,0)
const atk=()=>a+3*(equip&1)-(equip>>1)
const def=()=>mx(d-(equip&1)+6*(equip>>1))
const mag=()=>mx(m+20*(equip>>1))
const ap=[0,0,0,0]
let groundPotion=0,loc=0
function fee(id){
 const A=atk(),D=def(),M=mag(),g=A-D
 const cuts=(h,s)=>{assert(s>0);return Math.ceil(h/s)-1}
 switch(id){
 case 'G':return g*cuts(80,g)+2*M
 case 'R':return mx(g*cuts(100,g)-M)
 case 'B':return mx(A*cuts(60,g)-M)
 case 'D':assert(g>0);return mx(119*g-M)
 case 'X':return mx(g*cuts(200,g)-M)
 case 'Z':return mx(2*cuts(80,A-2)*mx(20-D)-M)
 case 'H':assert(A>6);return mx(354-M)
 case 'C':return mx(cuts(120,A-1)*mx(25-D)-M)+hat
 case 'T':return 10*cuts(100,A-5)+2*M
 case 'W':return cuts(180,A-8)*mx(28-D)+2*M
 case '卫':assert(A>34);return mx(339*mx(34-D)-M)
 case '守':assert(A>40);return mx(2536-M)
 default:assert.fail(id)
 }
}
const takeable=x=>'kadmrbgSQpf'.includes(x)
function take(q){
 const tile=grid[q];assert(takeable(tile))
 if(tile==='k')keys++
 if(tile==='a')a++
 if(tile==='d')d++
 if(tile==='m')m+=10
 if(tile==='p')picks++
 if(tile==='f')flights++
 if(tile==='S')owned|=1
 if(tile==='Q')owned|=2
 if('rbg'.includes(tile)){const t={r:50,b:125,g:300}[tile];hp+=t;groundPotion+=t}
 grid[q]='·'
}
function enter(q){
 let loss=0
 for(const p of [14,16,122]){
  if(grid[p]==='C'&&p!==q&&Math.abs(q%13-p%13)<=1&&Math.abs((q/13|0)-(p/13|0))<=1)loss+=50
 }
 for(const k of [1,13])if(adj(q-k,q)&&adj(q+k,q)&&grid[q+k]===grid[q-k]&&'RZW'.includes(grid[q+k])){
    assert(hp>loss);loss+=Math.floor((hp-loss)/2);break
 }
 assert(hp>loss);hp-=loss;zone+=loss;pos=q;steps++
}
while(loc<codes.length){
 assert(!win)
 const start=loc,prior=zone
 let name='',target=-1,damage=0,reset=0
 while(!name){
  assert(loc<codes.length)
  const cmd=codes[loc++]
  if('udlr'.includes(cmd)){face=cmd.toUpperCase();continue}
  if('SsQq'.includes(cmd)){
   const bit='Ss'.includes(cmd)?1:2
   assert(owned&bit)
   assert.equal(!!(equip&bit),cmd===cmd.toLowerCase())
   equip^=bit;continue
  }
  if(cmd==='F'){
    assert(flights>0);flights--;target=168-pos;assert.equal(grid[target],'·');pos=target;name='飞';continue
  }
  if(cmd==='P'){
    assert(picks>0);picks--;target=near(face);assert.equal(grid[target],'#');grid[target]='·';name='墙';continue
  }
  if(cmd==='T'){
    const q=pos+({U:-13,D:13,L:-1,R:1})[face]
    const opts=[pos-13,pos+13,pos-1,pos+1].filter(v=>adj(pos,v)&&takeable(grid[v]))
    if(!opts.includes(q))assert.equal(opts.length,1)
    target=opts.includes(q)?q:opts[0];name=grid[target];take(target);continue
  }
  assert('UDLR'.includes(cmd));face=cmd;target=near(face)
  const tile=grid[target]
  if(tile==='·'){enter(target);continue}
  name=tile
  if(takeable(tile)){take(target);enter(target);continue}
  if(tile==='门'){assert(keys>0);keys--;grid[target]='·';continue}
  if(tile==='o'){
    const k=codes[loc++];assert('12'.includes(k));m+=k==='1'?50:-100;grid[target]='·';continue
  }
  if(tile==='↑'){
    assert.equal(stage,0);enter(target)
    assert.deepEqual([a,d,m,hp,groundPotion,dm,zone,steps],[38,28,0,2741,2250,1409,200,478])
    assert.deepEqual(ap,[34,13,1,19]);stage=1
    grid=Array(169).fill('墙')
    Array.from('守·TWTB卫·').forEach((x,i)=>grid[71+13*i]=x)
    pos=162;face='U';continue
  }
  damage=fee(tile);assert(hp>damage);hp-=damage;dm+=damage;battles++
  if(tile==='C')hat=Math.floor(hat/2)
  hat+=5
  if(tile==='X'){reset=hp-1;dm+=reset;hp=1}
  grid[target]='·'
  if(!stage){
    const k=Number(codes[loc++])-1,n='GRBD'.includes(tile)?1:tile==='W'?3:2
    assert(k>=0&&k<=3)
    ap[k]+=n
    if(k===0)a+=n
    if(k===1)d+=2*n
    if(k===2)m+=20*n
    if(k===3)hp+=100*n
  }
  if(tile==='守'){assert.equal(target,71);win=true}
 }
 const e=trace[slog++]
 const got=[loc,pos,stage,hp,a,d,m,hat,steps,equip,owned,battles,picks,keys,flights,dm,zone,zone-prior,damage,reset]
 const expect=[e.l,e.i,e.f,e.h,e.a,e.d,e.m,e.hat,e.steps,e.eq,e.have,e.k,e.P,e.Y,e.F,e.bd,e.zd,e.walk,e.loss,e.boom]
 assert.deepEqual(got,expect,'event '+slog)
 const segment=codes.slice(start,loc)
 const row=[slog,loc,name+target,segment,zone-prior,damage,reset,hp,a+'/'+d+'/'+m,hat]
 inputRows.push(row)
 csv.push([slog,start+1,loc,segment,name,target,target%13,target/13|0,zone-prior,damage,reset,hp,a,d,m,['无','剑','盾','剑盾'][equip],hat,picks,keys,flights,stage,pos,steps,dm+zone])
}
assert.deepEqual([loc,steps,slog,win,battles,hp],[661,484,94,true,50,1])
assert.equal(inputRows.map(t=>t[3]).join(''),codes)
const l=['# 取等路线的全部 661 条操作',
'## 读法',
'从 Hard 开局照表依次读。每个字符恰好代表一条录像指令，大小写有区别。上、下、左、右分别写作 U、D、L、R，小写 u、d、l、r 只转向。T 为轻取，P 为破墙，F 为中心飞。S、s 分别为装剑、卸剑，Q、q 为装盾、卸盾。1、2、3、4 为菜单从上往下的选项。战后依次为攻、防、魔防、生命，黑曜石前两项为加 50、减 100。',
'“末条”为该行结束时的累计指令数。“目标”是地图代号及格号，飞行列落点，墙为挖墙，↑ 为上楼，卫、守是终层首怪和末怪。地损包括本行所有行走损失，战损不含归一额外失血。裸属性顺序为攻、防、魔防。生命与仇恨均为行末值。']
for(let i=0;i<94;i+=24){
 const rows=inputRows.slice(i,i+24)
 l.push('## 事件 '+(i+1)+' 至 '+(i+rows.length))
 l.push(['| 序 | 末条 | 目标 | 本行指令 | 地损 | 战损 | 归一 | 生命 | 裸属性 | 仇恨 |','|---:|---:|---|---|---:|---:|---:|---:|---|---:|',...rows.map(z=>'| '+z.join(' | ')+' |')].join('\n'))
}
l.push('在计算证书目录执行 '+String.fromCharCode(96)+'node witness.cjs'+String.fromCharCode(96)+'，按第二节地图与第三、四节公式重算每行，并和录像的可读指令及事件状态核对。更完整的结算在[逐事件表](通关录像/逐事件表.csv)中。从原版文件验证游戏规则和录像编码仍需原包。')
const detail=['事件,起始指令,结束指令,本行指令,目标,目标格号,目标横坐标,目标纵坐标,地损,战损,归一,生命,裸攻,裸防,裸魔防,装备,仇恨,镐,钥匙,中心飞,事后楼层,事后格号,步数,累计总损失',...csv.map(x=>x.join(','))].join('\n')
for(const [out,text] of [['08-取等路线逐项验算.md',l.join('\n\n')],['通关录像/逐事件表.csv',detail]]){
 if(process.argv.includes('--write'))fs.writeFileSync(file(out),(out.endsWith('csv')?'\ufeff':'')+text+'\n')
 assert.equal(read(out),text)
}
console.log('WITNESS OK. 661 instructions, 94 events, 484 steps, 50 fights. MT0 damage 1409+200, terminal 2740. 1 HP.')


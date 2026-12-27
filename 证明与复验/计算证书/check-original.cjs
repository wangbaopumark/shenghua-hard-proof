'use strict'
/*
    只读检查原图数据、终层界、初筛清单、分支与运行日志。
    直接解析游戏资源，独立按技能算伤害，不加载游戏脚本，不调用搜索程序。
    用法为 node check-original.cjs [原游戏的 project 目录] [证书源码目录] [日志目录]
    如需列出缺少的组合，在命令行的末尾追加 --list。
*/
const fs = require('node:fs'), path = require('node:path')
const assert = require('node:assert/strict')
const args = process.argv.slice(2).filter(s=>s!=='--list')
const source = args[1] || (fs.existsSync(path.resolve(__dirname,'board.h'))?__dirname:path.resolve(__dirname, '..'))
const game = args[0] || ['../game/生化研究所2.9/project','../../game/生化研究所2.9/project'].map(p=>path.resolve(source,p)).find(p=>fs.existsSync(p))
const logs = args[2] || ['logs','../已完成日志'].map(p=>path.resolve(source,p)).find(p=>fs.existsSync(p))
assert(game&&logs,"请提供原游戏的 project 目录和证书数据目录")
const read = (base, file)=>fs.readFileSync(path.resolve(base,file),'utf8').replace(/^\uFEFF/,'').replaceAll('\r','').trim()
const json = f=>{const s=read(game,f+'.js'); return JSON.parse(s.slice(s.indexOf('=')+1))}
const data = json('data'), MT0=json('floors/MT0'), MT1=json('floors/MT1')
const enemies=json('enemys'), items=json('items'), tiles=json('maps'), events=json('events')
const hero=data.firstData.hero, v=data.values
const board=read(source,'board.h')
const parseArray = name=>board.split(name+'[')[1].split('{')[1].split('}')[0].split(',').map(Number)
const env=[0,1,21,27,28,29,31,32,33,35,38,47,50,81,89,201,202,203,204,213,214,215,216,255,334,335]
const exactTiles=MT0.map.flat(), count=x=>exactTiles.filter(n=>n===x).length
const names=x=>tiles[x].id, enemy=x=>enemies[names(x)]
assert.deepEqual(exactTiles,parseArray('cells').map(x=>env[x]))
assert.equal(exactTiles.length,169)
assert.deepEqual(parseArray('reward'),env.map(x=>x&&enemy(x)?enemy(x).point:0))
assert.deepEqual([hero.hp,hero.atk,hero.def,hero.mdef,hero.loc.x,hero.loc.y],[200,1,0,0,6,12])
assert.deepEqual(data.main.floorIds,['MT0','MT1'])
assert.deepEqual(data.main.levelChoose.find(h=>h.name==='Hard').action.map(x=>[x.name,x.operator,x.value]),
 [['item:centerFly','+=','1'],['item:pickaxe','+=','1']])
assert.equal(data.flags.enableAddPoint,true)
assert.equal(data.flags.enableNegativeDamage,false)
assert.equal(data.flags.betweenAttackMax,false)
assert.equal(MT1.firstArrive[0].name,'enableAddPoint')
assert.equal(MT1.firstArrive[0].value,false)
assert.equal(MT0.canUseQuickShop||MT1.canUseQuickShop,false)
assert.deepEqual(Object.keys(MT0.events).sort(),['10,1','2,4'])
for(const group of Object.values(MT0.events)){
 assert.deepEqual(group[0].choices.slice(0,2).map(z=>[z.action[0].name,z.action[0].operator,z.action[0].value,z.action[1].type,z.action[1].remove]),
 [['status:mdef','+=','50','hide',true],['status:mdef','-=','100','hide',true]])
 assert.deepEqual(group[0].choices[2].action,[{type:'hide',remove:true}])
 assert.deepEqual(group[0].choices[3].action,[])
}
assert.deepEqual(events.commonEvent['加点事件'][1].choices.map(x=>[x.action[0].name,x.action[0].operator,x.action[0].value]),
 [['status:atk','+=','1*flag:arg1'],['status:def','+=','2*flag:arg1'],['status:mdef','+=','20*flag:arg1'],['status:hp','+=','100*flag:arg1']])
assert.deepEqual([v.redGem,v.blueGem,v.greenGem,v.redPotion,v.bluePotion,v.greenPotion,v.purify,v.hatred],[1,1,10,50,125,300,3,5])
assert.deepEqual([27,28,29,31,32,33,35,38,47,50,81,89].map(names),
 ['redGem','blueGem','greenGem','redPotion','bluePotion','greenPotion','sword1','shield2','pickaxe','centerFly','yellowDoor','portal'])
assert.deepEqual([21,27,28,29,31,32,33,35,38,47,50,335].map(count),[3,3,2,3,2,10,3,1,1,3,1,2])
const mobs=env.filter(x=>x&&enemy(x))
assert.equal(mobs.reduce((s,x)=>s+count(x),0),44)
const points=mobs.reduce((s,x)=>s+count(x)*enemy(x).point,0)
const pots=count(31)*v.redPotion+count(32)*v.bluePotion+count(33)*v.greenPotion
const full=hero.hp+pots+points*100
assert.deepEqual([points,pots,full],[67,2250,9150])
assert.equal(MT0.changeFloor['6,0'].floorId,'MT1')
assert.deepEqual(MT0.changeFloor['6,0'].loc,[6,12])
for(let y=0;y<13;y++)for(let x=0;x<13;x++)if(y<5||x!==6)assert.equal(MT1.map[y][x],20)
const final=MT1.map.slice(5,13).reverse().map(r=>r[6])
assert.deepEqual(final,[0,332,203,255,214,255,0,331])
assert.equal(MT1.afterBattle['6,5'][0].type,'win')
assert.equal(tiles[20].canBreak,undefined)
assert.equal(tiles[1].canBreak,true)
assert.equal(tiles[1].trigger,undefined)
assert.equal(tiles[81].trigger,'openDoor')
assert.deepEqual(tiles[81].doorInfo.keys,{yellowKey:1})
assert.equal(tiles[335].cls,'terrains')
assert(!tiles[335].canPass)
assert.equal(items.centerFly.cls,'tools')
assert.equal(items.pickaxe.cls,'tools')
assert(items.centerFly.canUseItemEffect.includes('return id == null;'))
assert(!MT0.canFlyTo&&!MT0.canFlyFrom&&!MT1.canFlyTo&&!MT1.canFlyFrom)
assert.equal(MT0.ratio,1)
assert.equal(MT1.ratio,1)
assert.deepEqual([31,32,33,27,28,29].map(x=>items[names(x)].itemEffect),
  ['hp','hp','hp','atk','def','mdef'].map((key,n)=>'core.status.hero.'+key+' += core.values.'+names([31,32,33,27,28,29][n])+' * core.status.thisMap.ratio'))

const equipment = [{},items.sword1.equip.value,items.shield2.equip.value]
equipment.push(Object.fromEntries(['atk','def','mdef'].map(n=>[n,(equipment[1][n]||0)+(equipment[2][n]||0)])))
assert.deepEqual(equipment,[{},{def:-1,atk:3},{mdef:20,def:6,atk:-1},{atk:2,def:5,mdef:20}])
const dataEnemy={}
for(const id of new Set(mobs.concat(final).filter(Boolean))){
 const e=enemy(id)
 assert(!e.exp&&!e.money)
 assert(e.special.every(x=>[2,3,4,9,10,15,16,17,19].includes(x)))
 if(e.special.includes(17))assert(id===216)
 if(e.special.includes(15))assert(id===216&&e.zone===50&&e.zoneSquare===true)
 if(e.special.includes(19))assert(id===204)
 if(e.special.includes(16))assert([202,213,214].includes(id))
 dataEnemy[id]={...e,mask:e.special.reduce((s,x)=>s|(1<<x),0)}
}
// 直接按怪物技能重算。仇恨另外算。M 为装备前魔防。
function price(id,a,d,m,eq){
 const e=dataEnemy[id], z=e.mask
 const A=Math.max(0,a+(eq.atk||0)),D=Math.max(0,d+(eq.def||0)),M=Math.max(0,m+(eq.mdef||0))
 const atk=z&(1<<10)?A:e.atk
 let def=z&(1<<10)?D:e.def
 if(z&(1<<3))def=Math.max(def,A-1)
 if(A<=def)return Infinity
 const per=Math.max(0,atk-(z&(1<<2)?0:D))*(z&(1<<4)?2:1)
 const init=z&(1<<9)?Math.floor((e.purify||v.purify)*M):0
 return Math.max(0,init+(Math.ceil(e.hp/(A-def))-1)*per-M)
}
const line=final.filter(Boolean)
function endPrice(q,a,d,m){
 const out=[]
 for(const id of line){
   let best=Infinity
   for(let e=0;e<4;e++)if((e&q)===e)best=Math.min(best,price(id,a,d,m,equipment[e]))
   out.push(best)
 }
 return out
}
assert.deepEqual(endPrice(3,38,28,0),[0,164,20,0,20,2536])
// 初层单怪下界从全裸防 0..68 直接得到，不使用裸防 ≤ 裸攻+4 的缩减。
// 净化给 -200，其他怪在每套装备上先算裸魔防零，再减去本组所有正魔防。
const floors=new Map()
for(const gear of [1,3]){
 const cheapest=mobs.map(id=>Infinity)
 for(let a=1;a<=71;a++){
  for(let d=0;d<=68;d++)for(let e=0;e<4;e++)if((e&gear)===e){
    for(let j=0;j<mobs.length;j++){
      const id=mobs[j]
      const h=price(id,a,d,enemy(id).special.includes(9)?-200:0,equipment[e])
      cheapest[j]=Math.min(cheapest[j],h)
    }
  }
  floors.set(gear+','+a,cheapest.slice())
 }
}
const retained=[], costs=Array.from({length:4},()=>Array(72).fill(Infinity))
let checked=0, raw=0, extended=0
function initial(gear,attack,peak){
 let amt=0,hatred=0
 const fee=floors.get(gear+','+attack)
 for(let j=0;j<mobs.length;j++){
   const id=mobs[j], e=enemy(id)
   if(e.special.includes(17)){
     for(let n=0;n<count(id);n++){amt+=hatred; hatred=Math.floor(hatred/2)+v.hatred}
   }else{
     const hit=e.special.includes(9)?fee[j]:Math.max(0,fee[j]-peak)
     amt+=count(id)*Math.min(100*e.point,hit)
   }
 }
 return amt
}
for(let q=0;q<4;q++)for(let a=38;a<=71;a++){
 // 终局单独枚举所有真实可能的裸防和魔防，计算攻防点的乐观下界。
 const base=new Map()
 for(let d=0;d<=68;d++){
   const n=a-4+Math.max(0,Math.ceil((d-2)/2))
   if(n>67)continue
   for(let m=-200;m<=130+20*(67-n);m+=10){
     ++checked
     const val=100*n+endPrice(q,a,d,m).reduce((u,v)=>u+v,0)
     costs[q][a]=Math.min(costs[q][a],val-4*Math.max(0,m))
     if(!base.has(m))base.set(m,[])
     base.get(m).push([val,67-n])
   }
 }
 if(!(q&1))continue
 for(let r=0;r<=33;r++)for(let k=0;k<=3;k++)for(let plus=0;plus<=2;plus++)for(let minus=0;minus+plus<=2;minus++){
   if(r<=17)raw++; else extended++
   const peak=r*20+k*10+50*plus
   const m=peak-100*minus
   const F=Math.min(...(base.get(m)||[]).filter(([x,cap])=>r<=cap).map(([x])=>x))
   const fee=F-7440+r*100+initial(q,a,peak)
   if(fee>1708)continue
   assert(r<=17)
   retained.push([q,a,r,k,plus,minus,fee].join(' '))
 }
}
assert.equal(checked,275672)
assert.deepEqual(costs[3].slice(38,45),[7440,7482,7585,7688,7791,7885,7950])
assert.equal(Math.min(...costs[3].slice(44)),7950)
assert.equal(Math.min(...costs[1]),7863)
assert.equal(Math.min(...costs.flat()),7440)
assert.equal(raw,29376)
const catalog=read(logs,'catalog.txt').split('\n').filter(l=>/^\d+ /.test(l))
assert.deepEqual(catalog,retained)
assert.equal(retained.length,983)
console.log('原图 169 格和 44 份奖励逐项一致。终局校验 '+checked+' 项。初筛 '+raw+' 项，另验魔防 18..33 点 '+extended+' 项。983 项清单含费用全部一致。')


// 按原版两块石的所有动作顺序生成分支，兼容放弃、打碎。
// 同一统计组只保留程序实际区分的动作顺序。先加后减单独计时机与位置。
const choices=[]
for(const u of [1,2])for(let n=0;n<=2;n++)for(let k=0;k<3**n;k++){
 const seq=[]
 for(let j=0;j<n;j++)seq.push([50,-100,0][Math.floor(k/(3**j))%3])
 const plus=seq.filter(x=>x===50).length, minus=seq.filter(x=>x===-100).length
 const group=plus&&minus?(seq[0]===50?0:1):(minus?2:3)
 choices.push({plus,minus,group,first:group===0?u:0})
}
const branches=new Set()
for(const item of retained){
 const [q,a,r,k,plus,minus]=item.split(' ').map(Number)
 for(const m of choices)if(m.plus===plus&&m.minus===minus){
    for(let i=0;i<=(m.group?0:r);i++)for(let h=0;h<=(m.group?0:k);h++)
      branches.add([q,a,r,k,plus,minus,m.group,m.first,i,h].join(' '))
 }
}
assert.equal(branches.size,6077)
let projections=0
// 检查分组边界是否容纳真实战局在任何黑曜石阶段的魔防。
// 对非净化怪给尽量多的绿宝石，对净化怪给尽量少的绿宝石。
function verifyProjection(r,k,plus,minus,group,i,h,i0,i1,b0,b1,k1){
 const preK=Math.min(k1,b1-2*i0)
 const seq=group===0?[0,50,-50]:group===1?[0,-100,-50]:group===2?[0,-100,-200]:[0,50,100]
 assert.equal(seq[plus+minus],50*plus-100*minus)
 if(group===0){
   assert(i>=i0&&i<=i1&&h<=preK&&2*i+h>=b0&&2*i+h<=b1)
   if(b0-2*i1===3)assert.equal(h,3)
 }
 for(let j=0;j<=plus+minus;j++)for(let t=0;t<=r;t++)for(let n=0;n<=k;n++){
    if(group===0&&(j<2?t>i||n>h:t<i||n<h))continue
    assert(j<2?t<=i1&&2*t<=b1:t>=i0&&2*t+k1>=b0)
    if(group===0&&j===1&&i===t&&n===h)assert(t>=i0&&2*t+Math.min(preK,n)>=b0)
    const cur=20*t+seq[j], actual=cur+10*n
    const minPure=group===0&&j===2?Math.max(cur,b0*10-50):cur
    const maxOrdinary=j===2?cur+10*Math.min(k1,n):Math.min(cur+10*Math.min(n,preK),10*b1+50*j)
    assert(minPure<=actual&&actual<=maxOrdinary)
    projections++
 }
}

const recs=read(source,'finished.txt').split('\n').map(l=>l.trim().split(/\s+/)).filter(row=>row[0])
let sum=0n
const seen=new Set()
for(const [label,runner,...argv] of recs){
 assert(!seen.has(label));seen.add(label)
 const report=read(logs,label+'.txt'),lines=report.split('\n')
 const row=lines.find(l=>l.startsWith('cost '))
 const pattern=/^cost 1708 A (\d+)-(\d+) r (\d+)-(\d+) k (\d+)-(\d+) location ([012]) b (\d+)-(\d+) i (\d+)-(\d+) check 0 line 0 depth 45 NL ([1248]) tight ([01]) sleep ([01])$/
 assert(pattern.test(row),label)
 const [a0,a1,r0,r1,k0,k1,place,b0,b1,i0,i1,nl,tight,sleep]=row.match(pattern).slice(1).map(Number)
 assert.equal(sleep,0,label)
 const orderLine=lines.find(l=>l.startsWith('order '))||'order 0'
 const order=+orderLine.split(' ')[1],eq=+(orderLine.split('equipment ')[1]||'3')
 const opt=(n,fallback)=>Number(argv[n-1]??fallback)
 assert.equal(opt(37,0),order,label);assert.equal(opt(38,3),eq,label)
 assert.deepEqual(argv.slice(3,10).map(Number),[a0,a1,r0,r1,k0,k1,place],label)
 if(!order)assert.deepEqual(argv.slice(10,14).map(Number),[b0,b1,i0,i1],label)
 else assert(place===0&&b0===0&&b1>=2*r1+3&&i0===0&&i1===r1,label)
 assert.deepEqual([opt(16,0),opt(17,0),opt(18,45),opt(19,8),opt(20,1),opt(21,1),opt(33,1708)],[0,0,45,nl,tight,sleep,1708],label)
 assert(lines.includes('bits '+opt(1)+' batchPower '+opt(3)+' qMillions '+opt(2)+' first'+(' -1/-1').repeat(5)),label)
 for(let p=22;p<=31;p++)assert.equal(opt(p,-1),-1,label)
 assert.equal(lines.at(-1),'complete',label)
 const last=lines.at(-2)
 assert.match(last,/\bleaf 0\b/)
 assert(!/limit|possible finish|OVERFLOW|UNRESOLVED|FAIL|mismatch/.test(report),label)
 const count=BigInt(last.match(/\b(work|inputs) (\d+) /)[2])
 sum+=count
 if(last.includes(' work ')){
   assert.match(last,/\bqueue 0\b/)
   assert.equal(BigInt(last.match(/\bopened (\d+) /)[1])+1n,count,label)
   assert(BigInt(last.match(/\bround (\d+) /)[1])<4294967295n,label)
 }
 assert(a1*18*3*(r1+1)*nl*15360<2100000000,label)
 for(const key of branches){
    const [q,a,r,k,plus,minus,group,first,i,h]=key.split(' ').map(Number)
    if(q!==eq||a<a0||a>a1||r<r0||r>r1||k<k0||k>k1||order!==group||place&&place!==first)continue
    if(!group&&(2*i+h<b0||2*i+h>b1||i<i0||i>i1))continue
    verifyProjection(r,k,plus,minus,group,i,h,i0,i1,b0,b1,k1)
    branches.delete(key)
 }
}
console.log('原始顺序推得 6077 项，已核 '+recs.length+' 份完整日志，合计 '+sum+' 个输入，未覆盖 '+branches.size+' 项。')
console.log("覆盖范围内已核实的阶段魔防组合数 "+projections)
if(process.argv.includes('--list'))for(const key of branches)console.log(key)
if(branches.size)process.exitCode=2


// 从 661 条动作逐条执行，逐事件核对裸属性、库存、位置、伤害和胜利条件。
// 不对搜索投影路线作任何补全。
function routeCheck(video){
 const dir={up:-13,down:13,left:-1,right:1}
 const adj=(p,q)=>Math.abs(p%13-q%13)+Math.abs(Math.floor(p/13)-Math.floor(q/13))===1
 let field=exactTiles.slice(), cursor=0, event=0, defeated=0
 let hp=hero.hp, atk=hero.atk, def=hero.def, magic=hero.mdef, gear=0, own=0, hatred=0
 let pos=162, facing='up', level=0, steps=0, picks=1, wings=1, keys=0, bd=0, zd=0
 let boom=0, win=false
 const deaths=[], top=[]
 function next(d){
   const q=pos+dir[d]
   return q>=0&&q<=168&&adj(pos,q)?q:-1
 }
 function note(){
   const t=video.trace[event++]
   assert(t&&cursor===t.l,'event '+event+' command '+cursor)
   const observed=[level,pos,steps,hp,atk,def,magic,gear,own,hatred,picks,keys,wings,bd,zd,defeated]
   assert.deepEqual(observed,[t.f,t.i,t.steps,t.h,t.a,t.d,t.m,t.eq,t.have,t.hat,t.P,t.Y,t.F,t.bd,t.zd,t.k],'event '+event)
   if(event===43){
     assert.equal(boom,3)
     assert.deepEqual([pos,hp,atk,def,magic,hatred,picks,wings,keys,bd+zd],[42,1,21,14,100,43,0,0,0,1049])
     assert.equal(field.filter(x=>x===47||x===50).length,0)
     assert.equal(field[54],335)
     assert.equal(field[123],32)
     for(const p of [109,121,135,124,105,93,119,95])assert.equal(field[p],1)
     assert.deepEqual([field[68],field[133],field[106],field[108],field[122],field[98]],[32,32,202,202,216,204])
     assert.equal(field.filter(x=>x===31).length,1)
     assert.equal(field.filter(x=>x===201).length,5)
     assert.equal(field.filter(x=>x===255).length,2)
     // 黄门和未禁的怪物全视为空地，仍不能避开两种蓝药到达夹击格。
     const reachable=new Set([pos])
     for(const x of reachable){
       for(const d of Object.values(dir)){
          const y=x+d
          if(y<0||y>168||!adj(x,y)||y===68||y===133||[1,335,201,255].includes(field[y]))continue
          reachable.add(y)
       }
     }
     assert(!reachable.has(107))
   }
 }
 function choose(){
    const t=video.route[cursor++]
    assert(/^choices:[0-3]$/.test(t))
    return +t.at(-1)
 }
 function take(p){
   const id=field[p]
   assert.equal(tiles[id].cls,'items')
   if(id===21)keys++
   else if(id===27)atk+=v.redGem
   else if(id===28)def+=v.blueGem
   else if(id===29)magic+=v.greenGem
   else if(id===31)hp+=v.redPotion
   else if(id===32)hp+=v.bluePotion
   else if(id===33)hp+=v.greenPotion
   else if(id===35)own|=1
   else if(id===38)own|=2
   else if(id===47)picks++
   else if(id===50)wings++
   else assert.fail('unexpected item')
   field[p]=0
 }
 function enter(p){
    let fee=0
    for(let q=0;q<field.length;q++)if(field[q]===216&&Math.abs(q%13-p%13)<=1&&Math.abs(Math.floor(q/13)-Math.floor(p/13))<=1)fee+=enemy(216).zone
    for(const d of [1,13]){
      if(!adj(p,p+d)||!adj(p,p-d)||!field[p+d]||field[p+d]!==field[p-d])continue
      if([202,213,214].includes(field[p+d])){
         fee+=Math.floor((hp-fee)/2)
         break
      }
    }
    zd+=fee;hp-=fee;assert(hp>0)
    pos=p;steps++
 }
 while(cursor<video.route.length){
    const action=video.route[cursor++], [verb,param]=action.split(':')
    assert(!win)
    if(verb==='turn'){
      assert(param in dir);facing=param;continue
    }
    if(verb==='equip'){
       const bit=param==='sword1'?1:param==='shield2'?2:0
       assert(bit&&(own&bit)&&!(gear&bit))
       gear|=bit;continue
    }
    if(verb==='unEquip'){
       assert(gear&(1<<Number(param)));gear&=~(1<<Number(param));continue
    }
    if(verb==='getNext'){
       const p=[facing,...Object.keys(dir)].map(next).find(x=>tiles[field[x]]?.cls==='items')
       assert(p!==undefined)
       take(p);note();continue
    }
    if(verb==='item'){
       if(param==='centerFly'){
          assert(wings>0&&field[168-pos]===0);wings--;pos=168-pos
       }else{
          const p=next(facing)
          assert(param==='pickaxe'&&picks>0&&tiles[field[p]].canBreak)
          picks--;field[p]=0
       }
       note();continue
    }
    assert(action in dir)
    facing=action
    const p=next(facing), id=field[p]
    assert(p>=0)
    if(!id){enter(p);continue}
    if(tiles[id].cls==='items'){take(p);enter(p);note();continue}
    if(id===81){assert(keys>0);keys--;field[p]=0;note();continue}
    if(id===335){
       const z=choose();assert(z!==3)
       if(z<2)magic+=z===0?50:-100
       field[p]=0;note();continue
    }
    if(id===89){
       enter(p)
       assert.deepEqual([hp,atk,def,magic,bd+zd],[2741,38,28,0,1609])
       field=MT1.map.flat();pos=162;level=1;facing='up';note();continue
    }
    assert(dataEnemy[id])
    const hit=price(id,atk,def,magic,equipment[gear])+(id===216?hatred:0)
    assert(hit<hp)
    if(level)top.push(hit)
    bd+=hit;hp-=hit;defeated++
    if(id===216)hatred=Math.floor(hatred/2)
    if(id===204){bd+=hp-1;hp=1;deaths.push(bd+zd);boom++}
    hatred+=v.hatred
    field[p]=0
    if(!level){
       const pts=enemy(id).point, type=choose()
       if(type===0)atk+=pts
       if(type===1)def+=2*pts
       if(type===2)magic+=20*pts
       if(type===3)hp+=100*pts
    }
    if(id===331){assert(level===1&&p===71);win=true}
    note()
 }
 assert.deepEqual(deaths,[324,499,1049,1299])
 assert.deepEqual(top,[0,164,20,0,20,2536])
 assert.deepEqual([event,hp,steps,defeated,win],[94,1,484,50,true])
 console.log('独立执行录像 '+cursor+' 条指令。全部 '+event+' 个事件一致，第三次自爆后的蓝药阻断已验，最终 1 血。')
}
const routeFile=[path.resolve(source,'video.json'),path.resolve(source,'../通关录像/video.json')].find(f=>fs.existsSync(f))
if(routeFile)routeCheck(JSON.parse(read('.',routeFile)))
else console.log('未找到配套的 video.json，跳过录像动作检查。')





'use strict'
// Read only the original map, monsters, equipment and the first 43 video events.
// Each quiet movement cost is the supplied trace cost. This is not a route verifier.
const {map, ids, mon, items, data} = require('./frame-base.cjs')
const t = require('../通关录像/video.json').trace.slice(0,43)
const assert = require('node:assert/strict')
const b = Array.from(map.flat(), z => ids[z]?.id ?? '.')
const slots = ['sword1','shield2'].map(k => items[k].equip.value)
const rules = data.values
const hard = data.main.levelChoose.find(x=>x.name==='Hard')
assert.deepEqual(Array.from(hard.action, x=>[x.name,x.operator,+x.value]),
                 [['item:centerFly','+=',1],['item:pickaxe','+=',1]])
const bonus=(e,k)=>slots.reduce((v,w,j)=>v+((e>>j&1)?w[k]||0:0),0)
function loss(id,a,d,m,e,h=0){
  const E=mon[id]
  const has=s=>E.special.includes(s)
  const A=a+bonus(e,'atk'), D=Math.max(0,d+bonus(e,'def')), M=Math.max(0,m+bonus(e,'mdef'))
  const atk=has(10)?A:E.atk
  let def=has(10)?D:E.def
  if(has(3))def=Math.max(def,A-1)
  if(A<=def)return Infinity
  const hits=Math.floor((E.hp-1)/(A-def))
  const hit=Math.max(0,atk-(has(2)?0:D))*(has(4)?2:1)
  return Math.max(0,hit*hits+(has(9)?rules.purify*M:0)-M)+(has(17)?h:0)
}
let {atk:a,def:d,mdef:m,hp}=data.firstData.hero
let hate=0, flies=1, axes=1, keys=0, lost=0, have=0
for (const s of t) {
  const f=s.act.startsWith('@')
  const [x,y]=s.act.replace('@','').split(',').map(parseFloat)
  const p=x+13*y,id=b[p]
  let direct=0,boom=0
  if (f) { flies--; assert.equal(id,'.') }
  else {
    assert.notEqual(id,'.')
    b[p]='.'
    if(id==='T335') { assert(s.act.endsWith('+')); m+=50 }
    else if(mon[id]){
      const E=mon[id]
      assert.equal(s.eq & have,s.eq)
      direct=loss(id,a,d,m,s.eq,hate)
      assert(hp>direct)
      hp-=direct
      if(E.special.includes(19)){boom=hp-1; hp=1}
      if(E.special.includes(17)) hate=Math.floor(hate/2)
      hate+=rules.hatred
      const opt=s.act.at(-1)
      assert('ADM'.includes(opt))
      a+=E.point*(opt==='A')
      d+=2*E.point*(opt==='D')
      m+=20*E.point*(opt==='M')
    } else if (id.endsWith('Potion')) hp+=rules[id]
    else if (id==='redGem') a+=rules.redGem
    else if (id==='blueGem') d+=rules.blueGem
    else if (id==='greenGem') m+=rules.greenGem
    else if (id==='sword1')have|=1
    else if (id==='shield2')have|=2
    else if (id==='yellowDoor')keys--
    else if (id==='yellowKey')keys++
    else if (id==='yellowWall')axes--
    else if (id==='pickaxe')axes++
    else if (id==='centerFly')flies++
    else assert.fail(id)
  }
  assert([flies,keys,axes].every(x=>x>=0))
  hp-=s.walk
  lost+=direct+boom+s.walk
  assert.deepEqual([direct,boom,hp,a,d,m,hate,axes,keys,flies,lost],
                   [s.loss,s.boom,s.h,s.a,s.d,s.m,s.hat,s.P,s.Y,s.F,s.bd+s.zd],s.act)
}
assert.deepEqual([t.at(-1).i,hp,a,d,m,hate,axes,keys,flies,lost],[42,1,21,14,100,43,0,0,0,1049])
assert(!b.some(id=>['pickaxe','centerFly','greenGem'].includes(id)))
assert.equal(b[149],'.')
const near=p=>[p-13,p-1,p+1,p+13].filter(q=>q>=0&&q<169&&Math.abs(p%13-q%13)<=1)
const S1=[67,79,80,81,94,106,107,108,120]
const S2=[134,147,148,149,159,160,162,163,164,165,166]
const frontier=S=>[...new Set(S.flatMap(near).filter(q=>!S.includes(q)))].sort((x,y)=>x-y)
function check(S,allowed){
  const side=frontier(S)
  assert(!side.includes(42)&&!S.includes(42))
  const live=side.filter(p=>b[p]!=='yellowWall').map(p=>p+' '+b[p])
  assert.deepEqual(live,allowed)
  console.log('Inside',S.join(','),' non-wall boundary',live.join(', '))
}
check(S1,['54 T335','68 bluePotion','82 greenSlime','92 greenPotion','133 bluePotion'])
check(S2,['133 bluePotion','136 .','152 bluePotion','158 greenSlime','167 greenSlime'])
const cells=id=>b.flatMap((z,i)=>z===id?[i]:[])
assert.deepEqual(cells('redSlime'),[106,108,134,160])
assert(cells('redSlime').every(p=>S1.includes(p)||S2.includes(p)))
assert.equal(b[94],'E334')
assert.deepEqual(cells('redPotion'),[117])
assert.deepEqual(cells('slimeman'),[122])
assert.equal(mon.slimeman.zone,50)
assert(mon.slimeman.zoneSquare)
assert.deepEqual(near(122).filter(q=>b[q]!=='yellowWall'),[123])
assert.deepEqual(near(123).map(q=>b[q]),['.','slimeman','yellowWall','.'])
assert.deepEqual(near(123).filter(q=>b[q]==='.'),[110,136])
assert.equal(b[123],'bluePotion')
assert.deepEqual([...new Set(b.filter(id=>mon[id]?.point===1))].sort(),
                 ['E334','blackSlime','greenSlime','redSlime'])
function low(id,as,ds,m){
  let fee=Infinity
  for(let a=as[0];a<=as[1];a++)for(let d=ds[0];d<=ds[1];d++)
     for(let e=0;e<4;e++)fee=Math.min(fee,loss(id,a,d,m,e))
  return fee
}
assert.equal(low('blackSlime',[21,21],[14,15],100),20)
assert.equal(low('E334',[21,21],[14,15],100),237)
assert.equal(low('E334',[24,38],[14,15],100),118)
assert.equal(low('E334',[24,38],[14,68],0),99)
assert.equal(low('greenSlime',[21,38],[16,68],0),60)
console.log('OK. Event 43. Fixed boundary sets checked on the original map. First B/D cost at least 20/237. D94 before/after drop costs at least 118/99.')

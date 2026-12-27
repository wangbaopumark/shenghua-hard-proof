'use strict'
// Independent local checks for the two complete-root solver variants. No search,
// no GPU. Pass --plans to audit candidate parameters separately from finished runs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const file=n=>path.join(__dirname,n)
const read=n=>fs.readFileSync(file(n),'utf8').replace(/^\ufeff/,'').replaceAll('\r','').trim()
const has=n=>fs.existsSync(file(n))
const compact=s=>s.replace(/\s/g,'')
const need=(s,...parts)=>{s=compact(s);for(const p of parts)assert(s.includes(compact(p)),p)}
const rows=n=>read(n).split('\n').filter(s=>s.trim()).map(s=>s.trim().split(/\s+/))
const board=read('board.h')
const names=/enum Type\{([^}]+)\}/.exec(board)[1].split(',')
const b=/cells\[169\]=\{([^}]+)\}/.exec(board)[1].split(',').map(z=>names[Number(z)])
const pts=/reward\[Count\]=\{([^}]+)\}/.exec(board)[1].split(',').map(Number)
const cells=(...ts)=>b.flatMap((t,p)=>ts.includes(t)?[p]:[])
const hit=(g,h)=>g.some(p=>h.includes(p))
const adj=p=>[p-13,p-1,p+1,p+13].filter(q=>q>=0&&q<169&&Math.abs(p%13-q%13)<=1)
const distinct=g=>[...new Set(g)].sort((a,b)=>a-b)
const edge=g=>distinct(g.flatMap(adj).filter(p=>!g.includes(p)))
const zone=(p,q)=>Math.abs(p%13-q%13)<=1&&Math.abs(Math.floor(p/13)-Math.floor(q/13))<=1
const first=names.indexOf('G'),last=names.indexOf('D')
assert.equal(b.length,169)
const enemies=b.flatMap((t,p)=>names.indexOf(t)>=first&&names.indexOf(t)<=last?[p]:[])
assert.equal(enemies.length,44)
assert.equal(enemies.reduce((s,p)=>s+pts[names.indexOf(b[p])],0),67)
assert.deepEqual(cells('Key'),[80,159,163])
assert.deepEqual(cells('Pick'),[70,155,164])
assert.deepEqual(cells('Fly'),[64])
{
  const {map,ids,mon,data}=require('./frame-base.cjs')
  const ref=['.','yellowWall','yellowKey','redGem','blueGem','greenGem','redPotion','bluePotion','greenPotion','sword1','shield2','pickaxe','centerFly','yellowDoor','portal','greenSlime','redSlime','blackSlime','slimelord','zombie','zombieKnight','rock','slimeman','whiteSlimeman','E334','T335']
  const raw=Array.from(map.flat(),z=>ids[z]?.id??'.')
  assert.deepEqual(raw,b.map(t=>ref[names.indexOf(t)]))
  for(const p of enemies)assert.equal(mon[raw[p]].point,pts[names.indexOf(b[p])])
  const start=data.firstData.hero
  assert.deepEqual([start.loc.x+13*start.loc.y,start.hp,start.atk,start.def,start.mdef],[162,200,1,0,0])
  assert.deepEqual(Array.from(data.main.levelChoose.find(t=>t.name==='Hard').action,t=>[t.name,t.operator,+t.value]),
                   [['item:centerFly','+=',1],['item:pickaxe','+=',1]])
}
assert.equal(b[162],'Open')
assert.deepEqual(cells('C'),[14,16,122])
const north=b.flatMap((_,p)=>(zone(p,14)||zone(p,16))&&b[p]!=='C'?[p]:[])
const south=b.flatMap((_,p)=>zone(p,122)&&b[p]!=='C'?[p]:[])
const sep=north.filter(p=>hit(adj(p),[...enemies.filter(q=>b[q]!=='C'),...cells('Ob')]))
assert.deepEqual(sep,[28,30])
const xstands=distinct(cells('X').flatMap(adj)), cstands=distinct(cells('C').flatMap(adj))
assert(!hit(xstands,[...cstands,110,136]))
assert(!hit(north.map(p=>168-p),south))
assert.deepEqual(adj(14).filter(p=>adj(16).includes(p)),[15])
assert.equal(b[168-15],'Wall')
assert.equal(b[168-123],'Wall')
// While the north air lock is active, a paid-but-unrecorded shield wall
// cannot be a certified destination. Its neighbours are all outside Z.
const closed=[0,1,2,3,4,14,15,16,28]
for(const p of [1,3,15])assert(adj(p).every(q=>closed.includes(q)))
assert.deepEqual(edge([10,11,12]),[9,23,24,25])
assert.deepEqual(edge([39,52,65]),[26,40,53,66,78])
assert.deepEqual(edge([142,155,168]),[129,141,154,167])
assert.deepEqual(adj(65),[52,66,78])
assert.deepEqual(adj(41),[28,40,42,54])
assert.deepEqual(adj(80),[67,79,81,93])
const I=[67,68,79,80,81,91,92,93,94,106,107,108]
const B=[117,118,130,131,143,144,145,156,157]
assert(adj(80).every(q=>I.includes(q)))
assert([23,54].every(q=>!hit(adj(q),B)))
assert.deepEqual(adj(122),[109,121,123,135])
assert.deepEqual(adj(123),[110,122,124,136])
assert([110,136].every(p=>south.includes(p)&&b[p]==='Open'))
const S=[1,3,15],E=[9,24,25],W=[26,40,66,78],D=[153],R=[45,109,121,124,135]
const A=[5,18,26,151],Q=[66,78],V=[26,129,154]
const paid=[S,E,W,D,R,A,Q,V]
for(const set of paid)assert(set.every(p=>b[p]==='Wall'))
for(const group of [S,E])for(const g of paid)if(group!==g)assert(!hit(group,g))
let allocations=0,wallChoices=0
for(const air of [false,true])for(const west of [false,true]){
  const group=distinct([...(west&&air?[]:air?A:[5,18]),...(west?[]:[...Q,...V])])
  const zones=[E,group,R,west?W:[],air?D:[]]
  // All real walls needed to bypass a rule belong to one of these disjoint
  // sets. A chosen wall may be in the past as a deferred payment.
  for(const g of zones)for(const h of zones)if(g!==h)assert(!hit(g,h))
  const U=distinct(zones.flat()), flags=new Set()
  function choose(j,picks,mask){
    if(picks>4)return
    if(j===U.length){flags.add(mask+32*picks);wallChoices++;return}
    choose(j+1,picks,mask)
    const i=zones.findIndex(z=>z.includes(U[j]))
    choose(j+1,picks+1,mask|1<<i)
  }
  choose(0,0,0)
  for(const x of flags){
    const uses=x&31
    for(let spare=x>>5;spare<=4;spare++)for(let active=0;active<32;active++){
      if((active&8)&&!west||(active&16)&&!air)continue
      const bypass=uses&active
      const E0=active&1,V0=active>>1&1,R0=active>>2&1,W0=active>>3&1,D0=active>>4&1
      let good=false
      // Replicate the choice structure, not the prices, of Bill::options and
      // the two enclosing branches of bound. A 1 means that a restriction is gone.
      for(let twin=0;twin<=D0;twin++)for(let giveWest=0;giveWest<=W0;giveWest++){
        const n=spare-twin-giveWest
        if(n<0)continue
        function option(u,v,s){
          const mask=u|(v<<1)|(s<<2)|(giveWest<<3)|(twin<<4)
          if((mask&bypass)===bypass)good=true
        }
        if(!n)option(0,0,0)
        else if(n>=E0+V0+R0)option(E0,V0,R0)
        else for(let u=0;u<=E0;u++)for(let v=0;v<=V0;v++)
          if(u+v<=n)option(u,v,+(R0&&n>u+v))
      }
      assert(good,JSON.stringify({uses,active,spare,air,west}))
      allocations++
    }
  }
}
// Check the income sets independently by unbounded coin propagation, with at
// most two 50s. Compare the closed form for all gaps in the whole game.
let incomes=0
for(let reds=0;reds<=2;reds++){
  const possible=new Uint8Array(10001)
  for(let i=0;i<=reds;i++)possible[50*i]=1
  for(let j=0;j<possible.length;j++)if(possible[j])for(const v of [100,125,300])possible[j+v]=1
  let ceiling=10000
  for(let gap=10000;gap>=0;gap--){
    if(possible[gap])ceiling=gap
    const z=100*Math.floor(gap/100),r=gap-z
    const got=!gap?0:gap<=50&&reds?50:gap<=100?100:gap<=125?125:
              reds?25*Math.ceil(gap/25):!r?z:r<=25?z+25:r<=50&&z>=200?z+50:r<=75&&z>=300?z+75:z+100
    assert.equal(got,ceiling)
    incomes++
  }
}
const variants={fjord:'FJ',strand:'ST',shoal:'SL',ferry:'FY'}
const ids=Object.keys(variants).filter(id=>has(id+'_core.h'))
assert(ids.length)
let done=0,planned=0
function checkArgs([name,...str]){
  const v=[null,...str.map(Number)]
  assert.equal(v[16],0,name)
  assert.equal(v[17],0,name)
  assert.equal(v[18],45,name)
  assert.equal(v[19],8,name)
  assert(v[3]<=21&&v[2]<=128)
  for(let ix=22;ix<=31;ix++)assert.equal(v[ix],-1,name)
  assert.equal(v[33],1708,name)
  assert.equal(v[36],0,name)
}
for(const id of ids){
  const h=read(id+'_core.h'),c=read(id+'.cu'),a=read(id+'_board.h'),host=read(id+'_host.h')
  assert(compact(c).endsWith(compact(h)))
  need(h,'if(s.phase==1&&bayGrade(m,s,f,must,left)<9)return false;',
    'if(s.phase==1&&!surf(m,s,f,must,left))return false;',
    'if(s.loss+bound(m,s,must)>m.cost)return 0;if(!ahead(m,s,must))return 0;',
    'if(s.tag!=1&&m.buckets)','if(ready[k].s.tag!=1&&inf->buckets&&duplicate',
    'if(spare>=int(tight||blue||corner)+int(sword)+int(south))return lookup(m,lock,0,false,false,false);',
    'if(west){left+=125;if(spare)left=min2(left,b.options(m,sword,south,lock,dbl,spare-1,tight,corner));}',
    'if(twin&&!o.has(153)&&spare){b.free++;',
    'if(spare>=2)paid=min2(paid,b.options(m,sword,south,lock,dbl,spare-2,tight,corner));',
    'bool blue=!west&&!o.has(65)&&!o.has(66)&&!o.has(78);','corner=corner&&!west;',
    'bool tight=m.tight&&dbl&&(!flights||(!west&&!o.has(26)&&!o.has(151)));',
    'if(requireEast(m,s)){if(!spare)return 50000;sword=false;spare--;}',
    'if(gap<=50&&red>0)return basic+50;','if(mod<=75&&base>=300)return basic+base+75;')
  need(a,'N start(){N s{};s.open=cvt(typ[Open]);s.pos=162;s.fly=1;return s;}',
    'for(int i=0;i<=44;i++)map.filterCell[i]=map.filterAct[i]=map.tagStone[i]=map.tagFlight[i]=-1;')
  need(host,'if(line)setLine(line==1);','vector<N> seeds={start()};run.go(seeds);',
    'if(work>=limit){report(count);summary();puts("limit");exit(1);}',
    'if(born+initial.size()!=work)abort();','if(leaf){puts("UNRESOLVED");exit(2);}')
  assert(!h.includes('settle.h'))
  if(id==='strand'||id==='shoal'){
    need(h,'bool thin=!spare&&keys<=1','bool lockedI=!f&&!(o&edgeI).any()&&!roomI.has(s.pos);',
      'bool bottle=nx==cnt(m,o,X)&&!o.has(41)&&!o.has(54)&&!o.has(40)&&!spare&&blue.has(28)&&blue.has(42);')
    if(id==='strand'&&has('reef_core.h')&&has('review_prune/lagoon.cjs'))assert.equal(require('../review_prune/lagoon.cjs')(read('reef_core.h'),true).trim(),h)
  }
  if(id==='shoal'||id==='ferry'){
    const src=(id==='shoal'?'strand':'fjord')+'_core.h'
    if(has(src)&&has('review_prune/drift.cjs'))assert.equal(require('../review_prune/drift.cjs')(read(src),{flood:true}).trim(),h)
    need(h,'V from=area-older;','if(area.has(dest)||prior.has(dest)||(!on&&touch.has(dest)&&!blocked.has(dest)))continue;',
      'if(!s.fly||area.has(d)||d==p)continue;','if(((fringe&pass)-oldZone).any())added=neighbor(m,fill(m,area,pass-oldZone));')
  }
  for(const [name,solver,...fields] of rows('finished.txt'))if(solver===id){checkArgs([name,...fields]);done++}
  if(process.argv.includes('--plans'))for(const row of rows('proof'+variants[id]+'.dat')){checkArgs(row);planned++}
}
console.log(JSON.stringify({ids,wallChoices,allocations,incomes,done,planned}))

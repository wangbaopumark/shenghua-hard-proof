'use strict'
// 从原版原封不动地加载角色/敌人公式，在独立 JS 环境中提供本塔无增益、无支援的输入。
const {files}=require('./check-archive.cjs')
const assert=require('node:assert/strict'), path=require('node:path'), vm=require('node:vm'), cp=require('node:child_process')
const total=71*69*100*4*12
const program=path.resolve(process.argv[2]||'./damage_scan.exe')
const p=cp.spawnSync(program,[],{maxBuffer:total*2+5000,windowsHide:true})
if(p.error)throw p.error
assert.equal(p.status,0)
assert.equal(p.stdout.length,2*total)
const ctx=vm.createContext({bytes:p.stdout},{codeGeneration:{strings:false,wasm:false}})
function load(f){const text=files[f];assert(text);vm.runInContext(text,ctx,{timeout:2000})}
for(let s of ['data','enemys','maps','functions'])load('project/'+s+'.js')
load('libs/enemys.js')
const tag=f=>files['project/'+f+'.js'].match(/\bvar\s+(\w+)\s*=/)[1]
const source=`(function(){
 const map=${tag('maps')},enemies=${tag('enemys')},cfg=${tag('data')},fn=${tag('functions')}.enemys
 const ids=[201,202,203,204,213,214,215,216,255,334,331,332]
 const mob=ids.map(i=>enemies[map[i].id])
 
 let hatred=0
 globalThis.flags={}
 globalThis.core={values:cfg.values,flags:cfg.flags,enemys:fn,status:{floorId:"MT0",checkBlock:{needCache:false}},
      getFlag:(n,f)=>n==='hatred'?hatred:f, removeFlag:()=>{},
      getStatusOrDefault:(h,n)=>h[n], getRealStatusOrDefault:(h,n)=>h[n],
      getEnemyValue:enemys.prototype.getEnemyValue,hasSpecial:enemys.prototype.hasSpecial}
 const hero={hp:9150,atk:0,def:0,mdef:0}
 const items=${tag('items')},sword=items[map[35].id].equip.value,shield=items[map[38].id].equip.value
 const seq=[{},sword,shield,{}]
 for(let field of ['atk','def','mdef'])seq[3][field]=(sword[field]||0)+(shield[field]||0)
 let z=0,blocked=0,max=0
 for(let a=1;a<=71;a++)for(let d=0;d<=68;d++)for(let m=-200;m<=790;m+=10)for(let q=0;q<4;q++){
   const eq=seq[q]
   hero.atk=a+(eq.atk||0);hero.def=d+(eq.def||0);hero.mdef=m+(eq.mdef||0)
   hatred=(a+3*d+7*q+790-m)%221
   for(let h=0;h<12;h++){
      const r=fn.getDamageInfo(mob[h],hero,null,null,h>=10?'MT1':'MT0')
      const real=r==null?50000:r.damage-(h===7?hatred:0)
      const model=bytes[z]+256*bytes[z+1]
      if(real!==model)throw Error(JSON.stringify({a,d,m,q,h,id:ids[h],real,model,hero,hatred}))
      if(!r)blocked++;else if(real>max)max=real
      z+=2
   }
 }
 return [z/2,blocked,max]
})()`
load('project/items.js')
const stats=vm.runInContext(source,ctx,{timeout:1200000})
assert.equal(stats[0],total)
console.log('战损检查通过。原版与 C++ 逐一比较 '+stats[0]+' 组，不能破防 '+stats[1]+' 组，最高可战基础伤害 '+stats[2]+'。')


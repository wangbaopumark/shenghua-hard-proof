'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const {root,files}=require('./check-archive.cjs')
const cert=path.join(root,'证明与复验')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\ufeff/,''))
const context=vm.createContext({core:{maps:{blocksInfo:JSON.parse(files['project/maps.js'].slice(files['project/maps.js'].indexOf('=')+1))}}},{codeGeneration:{strings:false,wasm:false}})
for(const f of ['libs/thirdparty/lz-string.min.js','libs/utils.js'])vm.runInContext(files[f],context,{timeout:3000})
vm.runInContext('core.utils=utils.prototype',context)
for(const [score,n,steps,seed] of [[1,661,484,293771],[5,694,475,164632719],[68,662,440,1816968925]]){
 const src=score===1?path.join(cert,'通关录像'):path.join(cert,'异常录像',score+'血')
 const filename=path.join(src,'shenghua_Hard_'+score+'.h5route')
 context.b64=fs.readFileSync(filename,'ascii')
 const recorded=JSON.parse(vm.runInContext('LZString.decompressFromBase64(b64)',context,{timeout:3000}))
 assert.deepEqual([recorded.hard,recorded.name,recorded.version,recorded.seed],['Hard','shenghua','Ver 1.4.2',seed])
 context.serial=recorded.route
 const actions=JSON.parse(vm.runInContext('JSON.stringify(core.utils.decodeRoute(serial))',context,{timeout:3000}))
 assert.equal(actions.length,n)
 const play=read(path.join(src,'replay.json'))
 const r=play.state
 if(score===1){
   assert(play.ok&&!r.failed&&!r.rest)
   assert.deepEqual(r.route,actions)
   assert.deepEqual([r.h,r.steps,r.k,r.hard,r.seed,r.debug,r.gameOver],[1,484,50,'Hard',seed,false,true])
   console.log('1 HP. All 661 actions played, 50 battles, 484 steps.');continue
 }
 const {final:t,proof}=read(path.join(src,'run.json'))
 assert.deepEqual([t.h,t.steps,t.k,t.hard,t.seed,t.debug,t.failed,t.gameOver],[score,steps,50,'Hard',seed,false,false,true])
 assert.deepEqual(actions,t.route)
 assert.equal(proof.length,94)
 for(const f of proof)assert(f.hard==='Hard'&&f.seed===seed&&!f.debug&&!f.failed&&!f.playback)
 assert.deepEqual(proof.slice(48,51).map(x=>[x.act,x.h]),[['7,7A',1],['6,9',126],['5,9A',score===5?18:68]])
 assert.equal(proof[87].h,2740+score)
 assert.deepEqual(actions.filter(x=>x.startsWith('move:')),score===5?['move:6:8']:['move:6:8','move:6:9','move:4:11','move:3:8'])
 const j=actions.indexOf('move:6:8')
 assert.equal(j,273)
 assert.deepEqual([play.failedAt,play.move,r.failed,r.h,r.p,r.zone,r.k,r.gameOver,r.seed,r.debug,r.rest],[274,'move:6:8',true,1,99,50,21,false,seed,false,n-274])
 assert.deepEqual(r.route,actions.slice(0,j))
 console.log(score+' HP live only. Playback stopped at move:6:8, action 274 of '+n+'.')
}

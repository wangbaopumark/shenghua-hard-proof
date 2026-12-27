'use strict'
// Local input regression only. Keep the game files and all in-game functions unmodified.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http')
const {game:root}=require('./frame-base.cjs')
let pw;try{pw=require('playwright')}catch{pw=require(path.resolve(process.execPath,'../../node_modules/playwright'))}
const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'manual-zero.json'),'utf8'))
const {route,trace}=expected
const prefix=route.slice(0,trace[48].l)
assert.deepEqual(route.slice(prefix.length,trace[49].l),['left','left','down','getNext'])
const big=process.argv.includes('--four'); const dir=path.join(__dirname,'pure-'+(big?'68':'5')+'-'+Date.now())
fs.mkdirSync(dir,{recursive:true})
console.log('dir',dir)
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.json':'application/json','.woff':'font/woff'}
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(204);return res.end()}
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
  if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error('missing')
  const data=fs.readFileSync(file)
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Content-Length':data.length})
  res.end(data)
 }catch{res.writeHead(404);res.end()}
})
let browser,host,page,errors=[]
const state=()=>page.evaluate(()=>{
 const s=core.status,h=s.hero
 return {seed:core.getFlag('__seed__'),hard:s.hard,debug:core.hasFlag('debug'),event:s.event.id,selection:s.event.selection,
   h:h.hp,loc:h.loc,hold:s.heroStop,moving:s.heroMoving,wait:core.control.needUpdate,
   playback:s.replay.replaying,failed:s.replay.failed,rest:s.replay.toReplay.length,
   floor:s.floorId,shown:s.event.data?.floorId,visited:!!core.hasVisitedFloor('MT1'),a:h.atk,d:h.def,m:h.mdef,gear:Array.from(h.equipment),hat:core.getFlag('hatred',0),k:h.statistics.battle,bd:h.statistics.battleDamage,steps:h.steps,gameOver:!!s.gameOver,p:h.loc.x+13*h.loc.y,type:s.event.data?.type,zone:s.checkBlock.damage['6,8']||0,press:(s.stepPostfix||[]).length,route:Array.from(s.route)}
})
const show=(tag,o)=>console.log(tag,JSON.stringify({...o,n:o.route.length,route:o.route.slice(-5)}))
async function open(){
 if(page)await page.close()
 page=await browser.newPage({viewport:{width:1120,height:800},deviceScaleFactor:1,locale:'zh-CN',serviceWorkers:'block'})
 page.on('dialog',d=>d.dismiss())
 page.on('pageerror',e=>{errors.push(e.message);console.log('JS',e.message)})
 page.on('console',m=>{if(/录像文件出错/.test(m.text()))console.log(m.text())})
 await page.route('**/*',r=>{
   const req=r.request()
   if(!req.url().startsWith(host))return r.abort()
   return ['GET','HEAD'].includes(req.method())?r.continue():r.fulfill({status:204})
 })
 await page.goto(host+'index.html')
 await page.waitForSelector('#replayGame',{timeout:15000})
 await page.waitForFunction(()=>window.core&&core.status&&core.platform&&core.platform.fileReader&&core.firstData.name==='shenghua')
}
const outputs=[],inputs=[]
const capture=async name=>{
 const s=await state()
 show(name,s)
 await page.locator('#gameGroup').screenshot({path:path.join(dir,name+'.png')})
 outputs.push({name,...s,route:s.route.slice(-7),count:s.route.length})
 return s
}
const key=async k=>{inputs.push(k);await page.keyboard.press(k)}
const ready=()=>page.waitForFunction(()=>!core.isMoving()&&!core.status.lockControl&&!core.status.event.id&&!core.status.replay.animate||core.status.gameOver,null,{timeout:8000})
const tile=async(x,y)=>{
 const r=await page.locator('#data').boundingBox()
 return [r.x+(x+.5)*r.width/13,r.y+(y+.5)*r.height/13]
}
async function special(x,y){
 const before=await state()
 const damage=()=>page.evaluate(k=>core.status.checkBlock.damage[k]||0,x+','+y)
 const baseDamage=await damage()
 assert(baseDamage>0)
 await page.mouse.move(...await tile(x,y))
 await page.mouse.down()
 inputs.push('MouseDown('+x+','+y+')')
 await key('PageUp')
 await key('Enter')
 await key('ArrowUp')
 await page.waitForTimeout(85)
 const view=await state()
 assert.equal(view.shown,'MT1')
 assert.equal(await damage(),0)
 if(y===8&&x===6) await capture('02-view')
 await page.keyboard.down('Escape')
 inputs.push('Escape','MouseUp')
 await Promise.all([page.keyboard.up('Escape'),page.mouse.up()])
 await page.waitForTimeout(360)
 const now=await state()
 console.log('jump',before.p,before.h,baseDamage,now.p,now.h,now.route.slice(-2))
 assert.equal(now.p,x+y*13)
 assert.equal(now.h,before.h)
 assert.equal(now.route.at(-1),'move:'+x+':'+y)
 assert.equal(await damage(),baseDamage)
 if(y===8&&x===6)await capture('03-landing')
}
async function change(act){
 const [action,w]=act.split(':')
 await key('q')
 await page.waitForFunction(()=>core.status.event.id==='equipbox',null,{timeout:2500})
 const remove=action==='unEquip'
 const slot=remove?Number(w):await page.evaluate(t=>core.getToolboxItems('equips').indexOf(t),w)
 assert(slot>=0&&slot<2)
 const idx=remove?slot:12+slot
 if((await state()).selection!==idx){
    const x=remove?slot*5+1:slot*2+1,y=remove?4:9
    inputs.push('Select('+x+','+y+')')
    await page.mouse.click(...await tile(x,y))
    assert.equal((await state()).selection,idx)
 }
 await key('Enter')
 await page.waitForTimeout(55)
 await key('q')
 await ready()
 const after=await state()
 if(remove)assert(!after.gear[slot])
 else assert(after.gear.includes(w))
}
async function step(act){
 if(act.startsWith('choices:')){
   await page.waitForFunction(()=>core.status.event.data?.type==='choices',null,{timeout:4000})
   await key(String(Number(act.slice(8))+1))
   return
 }
 await ready()
 if(act.startsWith('turn:')){
   const d=act.slice(5)
   for(let i=0;i<4&&(await state()).loc.direction!==d;i++)await key('z')
   assert.equal((await state()).loc.direction,d)
 }else if(act.includes('quip:'))await change(act)
 else if(act==='item:centerFly'){
   await key('3')
   await page.waitForFunction(()=>core.status.event.id==='centerFly',null,{timeout:3500})
   await key('Enter')
 }else if(act==='item:pickaxe')await key('1')
 else if(act==='getNext')await key('Space')
 else await key('Arrow'+act[0].toUpperCase()+act.slice(1))
}
async function play(){
 await open()
 await page.locator('#playGame').click()
 await page.locator('#levelChooseButtons .startButton',{hasText:'困难'}).click()
 await page.waitForFunction(()=>core.status.floorId==='MT0'&&!core.status.event.id&&!core.isMoving()&&!core.status.lockControl)
 await capture('00-start')
 const proof=[]
 for(let i=0;i<trace.length;i++){
   const e=trace[i]
   let seq=route.slice(trace[i-1]?.l||0,e.l)
   if(i===49){await special(6,8);seq=['turn:down','getNext']}
   if(big&&i===50){await step('up');await ready();await special(6,9);seq=['left','choices:0']}
   if(big&&i===51){await special(4,11);seq=['down','choices:0']}
   if(big&&i===54){await special(3,8);seq=['left','choices:0']}
   for(const act of seq)await step(act)
   if(i===trace.length-1){
     await page.waitForTimeout(380)
     const before=await state()
     if(!before.gameOver&&before.k<50)await key('Enter')
     await page.waitForFunction(()=>core.status.gameOver||core.status.hero.statistics.battle===50,null,{timeout:10000})
     await page.waitForTimeout(1600)
   }else await ready()
   const s=await state()
   console.log('event',i+1,e.act,s.p,s.h,s.a,s.d,s.m,s.k,s.hat,s.route.length)
   const labels={48:'01-X',49:'04-blue',50:'05-carrier',51:'06-first-pinch',54:'07-second-pinch',87:'08-floor',92:'09-last-fight',93:'10-score'}
   if(labels[i])await capture(labels[i])
   assert(!s.debug&&!s.failed&&!s.playback&&s.hard==='Hard')
   const h=big&&i>=50?e.h+(i<51?50:i<54?59:63):e.h
   assert.deepEqual([s.h,s.a,s.d,s.m,s.k,s.bd,s.hat],[h,e.A,e.D,e.M,e.k,e.bd,e.hat],e.act)
   proof.push({event:i+1,act:e.act,count:s.route.length,...s,route:undefined})
 }
 const s=await state()
 assert(s.gameOver&&s.h===(big?68:5)&&s.k===50)
 assert.equal(errors.length,0)
 fs.writeFileSync(path.join(dir,'run.json'),JSON.stringify({outputs,inputs,final:s,proof},null,2))
 console.log('PASS live',s.h,s.k)
}

async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 host='http://127.0.0.1:'+server.address().port+'/'
 const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
 browser=await pw.chromium.launch({...(fs.existsSync(edge)?{executablePath:edge}:{}),headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-networking','--disable-gpu','--disable-gpu-compositing','--disable-accelerated-2d-canvas','--renderer-process-limit=1','--disable-sync']})


 await play()
}
run().catch(async e=>{
 console.error(e.stack)
 if(page){
   await state().then(s=>show('error',s)).catch(()=>{})
   await page.screenshot({path:path.join(dir,'error.png')}).catch(()=>{})
 }
 process.exitCode=1
}).finally(async()=>{if(browser)await browser.close();server.close()})

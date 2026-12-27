'use strict'
// Local input regression only. Keep the game files and all in-game functions unmodified.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http'),vm=require('node:vm')
const {game:root,ids}=require('./frame-base.cjs')
let pw;try{pw=require('playwright')}catch{pw=require(path.resolve(process.execPath,'../../node_modules/playwright'))}
const route=JSON.parse(fs.readFileSync(path.join(__dirname,'../通关录像/video.json'),'utf8')).route
const prefix=route.slice(0,40)
assert.equal(route[40],'getNext')
const info=JSON.parse(fs.readFileSync(path.join(__dirname,'../通关录像/video.h5route'),'utf8'))
const ctx={LZString:require(path.join(root,'libs/thirdparty/lz-string.min.js')),core:{maps:{getNumberById(id){return Object.keys(ids).find(k=>ids[k].id===id)||0}}}}
vm.runInNewContext(fs.readFileSync(path.join(root,'libs/utils.js'),'utf8'),ctx)
ctx.core.utils=ctx.utils.prototype
const encode=(route,seed=info.seed)=>Buffer.from(JSON.stringify({...info,seed,route:ctx.core.utils.encodeRoute(route)}))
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
   pinch:s.checkBlock.damage['11,2']||0,red:core.getBlockId(4,2)||null,route:Array.from(s.route)}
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
async function replay(input,seed){
 await open()
 const fc=page.waitForEvent('filechooser')
 await page.locator('#replayGame').click()
 await (await fc).setFiles({name:'frame-test.h5route',mimeType:'application/json',buffer:encode(input,seed)})
 await page.waitForFunction(()=>core.isReplaying()&&core.status.floorId==='MT0'&&!core.status.event.id&&!core.status.replay.animate,null,{timeout:15000})
 for(let i=0;i<5;i++)await page.keyboard.press('c')
 await page.keyboard.press('Space')
 await page.waitForFunction(()=>!core.isReplaying()&&core.status.event.id==='confirmBox',null,{timeout:22000})
 return state()
}
async function manual(){
 await open()
 await page.locator('#playGame').click()
 await page.locator('#levelChooseButtons .startButton',{hasText:'困难'}).click()
 await page.waitForFunction(()=>core.status.floorId==='MT0'&&!core.status.event.id&&!core.isMoving()&&!core.status.lockControl)
 const key=button=>page.keyboard.press(button)
 const ready=()=>page.waitForFunction(()=>!core.isMoving()&&!core.status.lockControl&&!core.status.event.id,null,{timeout:3500})
 for(let j=0;j<prefix.length;j++){
   const act=prefix[j]
   if(act.startsWith('choices:')){
     await page.waitForFunction(()=>core.status.event.data?.type==='choices',null,{timeout:3500})
     await key(String(Number(act.slice(8))+1))
     continue
   }
   await ready()
   if(act.startsWith('turn:')){
     const dir=act.slice(5)
     for(let i=0;i<4&&(await state()).loc.direction!==dir;i++)await key('z')
     assert.equal((await state()).loc.direction,dir)
   }else if(act==='item:centerFly'){
     await key('3')
     await page.waitForFunction(()=>core.status.event.id==='centerFly',null,{timeout:3500})
     await key('Enter')
   }else if(act==='item:pickaxe')await key('1')
   else if(act==='getNext')await key('Space')
   else if(act==='equip:sword1'){
     await key('q')
     await page.waitForFunction(()=>core.status.event.data?.selectId==='sword1',null,{timeout:3500})
     await key('Enter')
     await key('q')
   }else await key('Arrow'+act[0].toUpperCase()+act.slice(1))
   if(process.argv.includes('--trace'))show(j+1+' '+act,await state())
 }
 await ready()
 await page.waitForTimeout(160)
}
async function standby(){
 if(!process.argv.includes('--prefix'))return manual()
 const r=await replay(prefix)
 assert(!r.failed&&!r.debug&&r.hard==='Hard')
 assert.deepEqual(r.route,prefix)
 await page.keyboard.press('Enter')
 await page.waitForFunction(()=>!core.status.event.id&&!core.isMoving())
 await page.waitForTimeout(120)
}
async function attempt(delay){
 const pre=await state()
 show('ready',pre)
 assert(!pre.debug&&!pre.playback&&!pre.wait)
 assert.equal(pre.h,1)
 assert.equal(pre.loc.x,5)
 assert.equal(pre.loc.y,2)
 assert.equal(pre.loc.direction,'left')
 assert.equal(pre.red,'redPotion')
 assert.equal(pre.pinch,0)
 const box=await page.locator('#data').boundingBox()
 await page.mouse.move(box.x+11.5*box.width/13,box.y+2.5*box.height/13)
 await page.keyboard.down('Space')
 await page.mouse.down()
 await page.waitForTimeout(50)
 if(delay){
   await page.keyboard.up('Space')
   await page.waitForTimeout(delay)
   await page.mouse.up()
 }else await Promise.all([page.keyboard.up('Space'),page.mouse.up()])
 await page.waitForTimeout(500)
 const after=await state()
 show(delay?'later':'same',after)
 assert(!after.debug&&!after.playback&&after.hard==='Hard')
 assert.equal(after.loc.x,11)
 assert.equal(after.loc.y,2)
 return after
}
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 host='http://127.0.0.1:'+server.address().port+'/'
 const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
 browser=await pw.chromium.launch({...(fs.existsSync(edge)?{executablePath:edge}:{}),headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-networking','--disable-gpu','--disable-gpu-compositing','--disable-accelerated-2d-canvas','--renderer-process-limit=1','--disable-sync']})
 let early
 for(let i=0;i<3;i++){
   await standby()
   const a=await attempt(0)
   if(a.h===51){early=a;break}
 }
 assert(early,'时间窗口未命中')
 console.log('manualRoute',JSON.stringify(early.route))
 assert.deepEqual(early.route.slice(-2),['getNext','move:11:2'])
 await standby()
 const late=await attempt(120)
 assert.equal(late.h,26)
 const verify=await replay(early.route,early.seed)
 show('replay',verify)
 assert(verify.failed&&verify.h===51&&verify.loc.x===5&&verify.loc.y===2)
 assert.deepEqual(verify.route,early.route.slice(0,-1))
 const good=await replay(late.route,late.seed)
 show('replay-control',good)
 assert(!good.failed&&good.h===26&&good.loc.x===11&&good.loc.y===2)
 assert.deepEqual(good.route,late.route)
 assert.equal(errors.length,0)
}
run().catch(async e=>{console.error(e.stack);if(page)await state().then(s=>show('error',s)).catch(()=>{});process.exitCode=1})
.finally(async()=>{if(browser)await browser.close();server.close()})

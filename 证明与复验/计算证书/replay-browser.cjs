'use strict'
// Local input regression only. Keep the game files and all in-game functions unmodified.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),http=require('node:http')
const {game:root}=require('./frame-base.cjs')
let pw;try{pw=require('playwright')}catch{pw=require(path.resolve(process.execPath,'../../node_modules/playwright'))}
const score=Number(process.argv[2]||1)
assert([1,5,68].includes(score))
const source=path.join(__dirname,'..',score===1?'通关录像':'异常录像/'+score+'血')
const file=path.join(source,'shenghua_Hard_'+score+'.h5route')
const dir=path.resolve(process.argv[3]||path.join(__dirname,'test-import-'+Date.now()))
fs.mkdirSync(dir,{recursive:true})
console.log('import dir',dir)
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
async function replay(){
 await open()
 const fc=page.waitForEvent('filechooser')
 await page.locator('#replayGame').click()
 await (await fc).setFiles({name:path.basename(file),mimeType:'application/json',buffer:fs.readFileSync(file)})
 await page.waitForFunction(()=>core.isReplaying()&&core.status.floorId==='MT0'&&!core.status.event.id&&!core.status.replay.animate,null,{timeout:15000})
 for(let i=0;i<5;i++)await page.keyboard.press('c')
 await page.keyboard.press('Space')
 await page.waitForFunction(()=>core.status.gameOver||(!core.isReplaying()&&core.status.event.id==='confirmBox'),null,{timeout:125000})
 return state()
}

const outputs=[],inputs=[]
const capture=async name=>{
 const s=await state()
 show(name,s)
 await page.locator('#gameGroup').screenshot({path:path.join(dir,name+'.png')})
 outputs.push({name,...s,route:s.route.slice(-7),count:s.route.length})
 return s
}
async function verifyFailure(s){
 const r=await replay()
 const j=s.route.indexOf('move:6:8')
 show('replay failure',r)
 assert(j===273&&r.zone===50&&r.failed&&r.h===1&&r.p===99&&r.k===21)
 assert.deepEqual(r.route,s.route.slice(0,j))
 await capture('11-replay-failed')
 fs.writeFileSync(path.join(dir,'replay.json'),JSON.stringify({failedAt:j+1,move:s.route[j],state:r},null,2))
 console.log('PASS failure at',j+1)
}
async function run(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 host='http://127.0.0.1:'+server.address().port+'/'
 const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
 browser=await pw.chromium.launch({...(fs.existsSync(edge)?{executablePath:edge}:{}),headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required','--disable-background-networking','--disable-gpu','--disable-gpu-compositing','--disable-accelerated-2d-canvas','--renderer-process-limit=1','--disable-sync']})

 if(score===1){
   const video=JSON.parse(fs.readFileSync(path.join(source,'video.json'),'utf8'))
   await replay()
   await page.waitForTimeout(1600)
   const ok=await capture('01-replay-win')
   assert(ok.hard==='Hard'&&!ok.debug&&ok.gameOver&&!ok.failed&&ok.k===50&&ok.h===1&&!ok.rest)
   assert.deepEqual(ok.route,video.route)
   fs.writeFileSync(path.join(dir,'replay.json'),JSON.stringify({ok:true,state:ok},null,2))
   console.log('PASS 1 original',ok.route.length)
 }else {
   const sample=JSON.parse(fs.readFileSync(path.join(source,'run.json'),'utf8')).final
   assert(sample.gameOver&&sample.hard==='Hard'&&!sample.debug&&!sample.failed&&sample.k===50)
   await verifyFailure(sample)
 }
 assert.equal(errors.length,0)
}
run().catch(async e=>{
 console.error(e.stack)
 if(page){
   await state().then(s=>show('error',s)).catch(()=>{})
   await page.screenshot({path:path.join(dir,'error.png')}).catch(()=>{})
 }
 process.exitCode=1
}).finally(async()=>{if(browser)await browser.close();server.close()})

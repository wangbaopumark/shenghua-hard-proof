'use strict'
// Read the original methods directly. One VM realm is important because
// enemys.hasSpecial uses instanceof Array. No browser, disk writes or network.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const info=fs.existsSync(path.join(__dirname,'frame-base.cjs'))?require('./frame-base.cjs'):require('../base.cjs')
const {game,ids,map,map1,mon,data,load,items}=info
module.exports=function(){
 const core={}
 const ctx=vm.createContext({core,clearInterval(){}})
 const run=name=>vm.runInContext(fs.readFileSync(path.join(game,name+'.js'),'utf8'),ctx,{filename:name+'.js'})
 run('project/functions')
 const f=ctx[Object.keys(ctx).find(k=>k.startsWith('functions_'))]
 for(const name of ['control','ui','maps','enemys','events','items']){run('libs/'+name);core[name]=Object.create(ctx[name].prototype)}
 const scan={up:{x:0,y:-1},left:{x:-1,y:0},down:{x:0,y:1},right:{x:1,y:0}}
 const floors={MT0:load('floors/MT0'),MT1:load('floors/MT1')}
 const h=structuredClone(data.firstData.hero)
 h.hp=200;h.flags={};h.loc={x:6,y:11,direction:'up'};h.statistics={hp:0,extraDamage:0,moveDirectly:0,ignoreSteps:0}
 const s={floorId:'MT0',played:true,hero:h,thisMap:floors.MT0,replay:{replaying:true,pausing:true,speed:24,toReplay:[]},event:{},checkBlock:{},maps:floors,hard:'Hard',route:[],shops:{},automaticRoute:{},heroMoving:0,heroStop:true}
 const blocks={}
 const key=(x,y)=>x+','+y
 const loc=p=>key(p%13,Math.floor(p/13))
 for(const [floorId,grid] of [['MT0',map],['MT1',map1]]){
    blocks[floorId]={}
    for(const [p,n] of grid.flat().entries()){
       if(!n)continue
       const event={...ids[n],noPass:true}
       if(event.cls==='items'){event.noPass=false;event.trigger='getItem'}
       if(n===89){event.noPass=false;event.trigger='changeFloor'}
       blocks[floorId][loc(p)]={x:p%13,y:Math.floor(p/13),event}
    }
 }
 s.mapBlockObjs=blocks
 core.control.controldata=f.control;core.enemys.enemydata=f.enemys;core.events.eventdata=f.events
 const nop=()=>{}
 Object.assign(core,{
    status:s,flags:structuredClone(data.flags),values:structuredClone(data.values),floors,utils:{scan},interval:{},
    floorIds:['MT0','MT1'],material:{items,enemys:vm.runInContext('('+JSON.stringify(mon)+')',ctx)},
    bigmap:{width:13,height:13,extend:1},__SIZE__:13,__PIXELS__:416,
    statusBar:{hard:{innerText:'Hard',getAttribute(){return 'red'}}},
    getRealStatusOrDefault:(hero,k)=>(hero??h)[k],getStatusOrDefault:(hero,k)=>(hero??h)[k],
    getStatus:k=>h[k],getRealStatus:k=>h[k],setStatus:(k,v)=>h[k]=v,getEnemyValue:(e,k)=>e[k],
    setFlag:(k,z)=>h.flags[k]=z,hasFlag:k=>!!h.flags[k],getFlag:(k,v)=>h.flags[k]??v,removeFlag:k=>delete h.flags[k],
    hasItem:k=>k==='book',inArray:(a,v)=>a.includes(v),isPlaying:()=>true,isMoving:()=>!!s.heroMoving,
    getHeroLoc:k=>h.loc[k],setHeroLoc:(k,v)=>h.loc[k]=v,nextX:()=>h.loc.x+scan[h.loc.direction].x,nextY:()=>h.loc.y+scan[h.loc.direction].y,
    getMapBlocksObj:(floorId=s.floorId)=>blocks[floorId],getBlock:(x,y,floorId=s.floorId)=>blocks[floorId][key(x,y)],
    getBgMapArray:()=>Array.from({length:13},()=>Array(13).fill(0)),onSki:()=>false,
    clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),lockControl:()=>s.lockControl=true,unlockControl:()=>s.lockControl=false,
    getLvName:nop,setStatusBarInnerHTML:nop,getStatusLabel:nop,formatBigNumber:nop,getNextLvUpNeed:nop,
    setTwoDigits:nop,itemCount:()=>0,drawStatusBar:nop,updateDamage:nop,checkAutoEvents:nop,
    canMoveHero:()=>true,getBlockId:(x,y)=>core.getBlock(x,y)?.event.id,replaceText:t=>t,playSound:nop,
    removeBlock:(x,y)=>{delete blocks[s.floorId][key(x,y)];core.updateStatusBar()},
    clearRouteFolding:nop,clearMap:nop,drawBg:nop,drawEvents:nop,drawFg:nop,drawHero:nop,
    fillRect:nop,setTextAlign:nop,setFont:nop,fillText:nop,calWidth:()=>40,markedFloorIds:{},animateFrame:{},
    drawTip:nop,drawHeroAnimate:nop,updateFollowers:nop,checkRouteFolding:nop,
    trigger(x,y){assert.equal(core.getBlock(x,y),undefined,'synthetic normal step must land on air')},
    replay(){throw Error('unexpected next replay action')}
 })
 core.maps.getBgMapArray=core.getBgMapArray
 core.maps.generateMovableArray=()=>Array.from({length:13},(_,x)=>Array.from({length:13},(_,y)=>
   Object.keys(scan).filter(k=>x+scan[k].x>=0&&x+scan[k].x<13&&y+scan[k].y>=0&&y+scan[k].y<13)))
 core.maps.drawBg=core.maps.drawFg=core.maps.drawEvents=nop
 core.maps.generateGroundPattern=nop;core.ui.clearUI=nop;core.events.checkLvUp=nop
 core.control._updateStatusBar_setToolboxIcon=nop;core.control.updateDamage=nop
 core.drawThumbnail=(...args)=>core.maps._drawThumbnail_realDrawTempCanvas(...args)
 for(const [name,methods] of Object.entries({events:['getNextItem'],maps:['getFaceDownId','canMoveDirectly'],control:['isReplaying','updateCheckBlock','updateStatusBar','moveOneStep','checkBlock','moveDirectly','setHeroMoveInterval'],enemys:['hasSpecial','getSpecialFlag']})){
    for(const key of methods)core[key]=core[name][key].bind(core[name])
 }
 core.enemys.getEnemyInfo=f.enemys.getEnemyInfo
 return {core,f,s,h,blocks,loc}
}

module.exports.info=info

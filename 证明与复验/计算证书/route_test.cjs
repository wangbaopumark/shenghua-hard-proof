'use strict'
const assert=require('node:assert/strict')
const {core,f,s,h,blocks,loc}=require('./route_engine.cjs')()
const map=require('./route_engine.cjs').info.map.flat()
let count=0
const fields=[14,16,122],pins=[37,47,57,73,89,107,121,139,143,147]
for(let mask=0;mask<8;mask++)for(const hp of [1,2,49,50,51,52,99,100,101,102,200,301]){
 h.hp=hp
 for(let j=0;j<3;j++)blocks.MT0[loc(fields[j])].disable=!(mask>>j&1)
 core.updateStatusBar()
 for(let p=0;p<169;p++){
   let z=0
   for(let j=0;j<3;j++){
     const c=fields[j]
     if((mask>>j&1)&&p!==c&&Math.abs((p/13|0)-(c/13|0))<=1&&Math.abs(p%13-c%13)<=1)z+=50
   }
   const fee=z+(pins.includes(p)?Math.max(0,Math.floor((hp-z)/2)):0)
   assert.equal(s.checkBlock.damage[loc(p)]||0,fee,'tile '+p)
   count++
 }
}
console.log('full board damage cells compared',count)
delete blocks.MT0[loc(149)] // G149 already killed, hero stands there.
assert.equal(map[149],201)
assert.equal(map[136],0)
for(const replay of [false,true]){
 h.hp=200;s.replay.replaying=replay;s.replay.pausing=true
 core.updateCheckBlock()
 assert.equal(s.checkBlock.damage[loc(136)],50)
 assert.equal(core.canMoveDirectly(6,10),-1)
 core.ui._drawViewMaps(1)
 assert.equal(s.event.id,'viewMaps')
 assert.equal(s.checkBlock.damage[loc(136)]||0,0)
 core.ui.closePanel()
 assert.equal(!!s.event.id,false)
 let fee=s.checkBlock.damage[loc(136)]||0
 const distance=core.canMoveDirectly(6,10)
 assert.equal(fee,replay?50:0)
 assert.equal(distance,replay?-1:1)
 if(replay)assert.equal(core.control._replayAction_moveDirectly('move:6:10'),false)
 console.log(replay?'replay':'manual','immediately after closing MT1','cached field',fee,'instant move steps',distance)
 core.control.updateStatusBar_update()
 assert.equal(s.checkBlock.damage[loc(136)],50)
}
let called=0
core.control._moveAction_moving(function(){called++;assert.equal(h.hp,150);assert.equal(h.loc.y,10)})
assert.equal(called,1)
console.log('24x normal step before callback',h.hp,'expected',150)

for(const replay of [false,true]){
 const {core,s,h,blocks,loc}=require('./route_engine.cjs')()
 for(const p of [31,34,23,24])delete blocks.MT0[loc(p)]
 h.hp=1;h.loc={x:5,y:2,direction:'left'}
 s.replay.replaying=replay
 core.updateCheckBlock()
 assert.equal(s.checkBlock.damage[loc(37)]||0,0)
 let cb=0
 if(replay){
    core.replay=()=>{cb++;assert.equal(h.hp,51);assert.equal(s.checkBlock.damage[loc(37)],25)}
    assert.equal(core.control._replayAction_getNext('getNext'),true);assert.equal(cb,1)
 }else assert.equal(core.getNextItem(),true)
 assert.equal(h.hp,51)
 assert.equal(s.checkBlock.damage[loc(37)]||0,replay?25:0)
 const distance=core.canMoveDirectly(11,2)
 if(replay)assert.equal(distance,-1)
 else assert(distance>0)
 console.log(replay?'replay':'manual','getNext 1 -> 51, pinch',s.checkBlock.damage[loc(37)]||0,'distance',distance)
}

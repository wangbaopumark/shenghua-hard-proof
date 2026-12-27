'use strict'
const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),cp=require('node:child_process'),assert=require('node:assert/strict')
const ids=['sl1e','fj2w','fj2e','sl12w','sl12e'], jobs=fs.readFileSync(p.resolve(__dirname,'finished.txt'),'utf8').trim().split(/\r?\n/).map(l=>l.split(/\s+/))
const dest=p.resolve(process.argv[2]), parallel=+(process.argv[3]||3)
const which=process.argv[4]||'all'
const subset=process.argv[5]?.split(',').map(Number)
let queue=[]
for(const y of [12,0,13,6,1,14,7,2,15,8,3,16,9,4,17,10,5,18,11])for(const k of ids){
 let f=jobs.find(row=>row[0]===k);assert(f)
 if(y>12&&f[1]!=='shoal')continue
 if(which!=='all'&&!which.split(',').includes(k))continue
 if(!subset||subset.includes(y))queue.push([y,...f])
}
const read=log=>fs.readFileSync(log,'utf8').replaceAll('\r','').trim()
if(subset)queue.reverse()
const total=queue.length
let passes=0,failed=false,active=0,sum=0
function next(){
 if(failed)return
 while(queue.length){
    const [row,k,exe,...args]=queue.shift()
    const log=p.resolve(dest,k+'-'+row+'.txt')
    const expected=4*39*18*3*(row>12?3:(+args[6]+1))*(row===12?1:8)*15360
    const ok=()=>fs.existsSync(log)&&read(log).includes('PASS ledger recurrence '+expected+' values ')
    if(ok()){passes++;sum+=expected;continue}
    const sink=log+'.'+process.pid+'.partial'
    const fd=fs.openSync(sink,'wx')
    const child=cp.spawn(p.resolve(dest,exe+'-fee.exe'),args,{stdio:['ignore',fd,fd],windowsHide:true,env:{...process.env,PROOF_ROW:''+row}})
    os.setPriority(child.pid,os.constants.priority.PRIORITY_BELOW_NORMAL)
    active++
    fs.closeSync(fd)
    console.log(new Date().toISOString(),k,row,child.pid)
    child.on('exit',code=>{
      active--
      if(code!==0||!read(sink).includes('PASS ledger recurrence '+expected+' values ')){console.log('FAIL',k,row,code,read(sink).slice(-530));failed=true;process.exitCode=1;return}
      if(!fs.existsSync(log))fs.renameSync(sink,log)
      else if(!ok()){console.log('conflicting log file',log);failed=true;process.exitCode=1;return}
      passes++;sum+=expected
      console.log('OK',k,row,passes+'/'+total,sum,read(log).split('\n').at(-1))
      next()
    })
    return
 }
 if(active===0)console.log('checked',passes,total,sum)
}
assert(parallel>=1&&parallel<=16);for(let i=0;i<parallel;i++)next()


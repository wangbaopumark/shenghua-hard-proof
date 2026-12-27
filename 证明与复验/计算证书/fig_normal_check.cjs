'use strict'
// Reuses reserve_check's maps and unrestricted oracle. Adds representative
// merging without history in the key, minimum-loss replacement and hist.
const fs=require('fs'),path=require('path')
const src=fs.readFileSync(path.join(__dirname,'reserve_check.cjs'),'utf8').replaceAll('\r','')
let s=src.slice(0,src.indexOf('let countMaps='))
function sub(a,b){if(!s.includes(a))throw Error(a);s=s.replace(a,b)}
sub('let qp=0,prepCount=0','let qp=0,prepCount=0,back=0,back1=0,eq=0,strict=0')
sub('function solve(m,mode) {','function solve(m,mode,order=0) {')
sub('function visit(o,t,pos,d,before=0,p=0){','function visit(o,t,pos,d,before=0,p=0,hist=0,cold=0){')
sub('o|=add;before=p=0','o|=add;before=p=hist=cold=0')
sub('if((dt.get(code)??Infinity)<=d)return\n   dt.set(code,d)\n   queue.push([o,t,area,d,before,p,hot,code])','queue.push([o,t,area,d,before,p,hot,code,hist,cold])')
sub('for(let i=0;i<queue.length;i++){\n    const [o,t,area,d,before,p,hot,code]=queue[i]\n    if(d!==dt.get(code))continue',[
'for(let i=0;i<queue.length;){',
'    const index=order===0?i:order===1?queue.length-1:i+rand(queue.length-i)',
'    const [o,t,area,d,before,p,hot,code,hist,cold]=queue[index]',
'    if(order===0)i++;else{queue[index]=queue.at(-1);queue.pop()}',
'    if(!before){',
'       const z=dt.get(code)',
'       if(z&&z.d<=d){if(z.hist&~hist){if(z.d===d)eq++;else strict++}continue}',
'       dt.set(code,{d,hist})',
'    }'].join('\n'))
sub('while(b){const h=b&-b;b^=h;visit(o,t,h,d+!!(hot&h))}',[
'    if(b&hist)back++',
'    if(b&cold)back1++',
'    b&=~hist',
'    while(b){const h=b&-b;b^=h;visit(o,t,h,d+!!(hot&h),0,0,mode?hist|area:0,mode?cold|(before?area:0):0)}'].join('\n'))
function test(){
 const maps=Number(process.argv[2]||5000)
 for(let j=0;j<maps;j++){
   let m=prepare(),base=solve(m,0)
   for(let order=0;order<3;order++){
     let reduced=solve(m,3,order)
     for(let a=0;a<4;a++)assert(Math.min(...base.subarray(a*N,(a+1)*N))>=Math.min(...reduced.subarray(a*N,(a+1)*N)))
   }
 }
 console.log({maps,expanded:qp,prep:prepCount,histBlocked:back,tag1Ancestor:back1,equalMoreHistory:eq,lowerMoreHistory:strict})
}
eval(s+'\n;('+test.toString()+')()')



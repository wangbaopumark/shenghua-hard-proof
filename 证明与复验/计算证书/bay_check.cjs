// Geometric and rounding checks. Run inside analysis: node review_prune/bay_check.cjs
const fs=require('fs'),path=require('path'),assert=require('assert/strict')
const t=fs.readFileSync(path.join(__dirname,'board.h'),'utf8').split('[169]={')[1].split('}')[0].split(',').map(Number)
assert.equal(t.length,169)
const tile='.#krbg+PQS@!f|>GRBXZWHCTDO'.split('')
function ns(p){return [p-13,p-1,p+1,p+13].filter(q=>q>=0&&q<169&&Math.abs(p%13-q%13)<=1)}
function boundary(set){return Array.from(new Set(set.flatMap(ns).filter(q=>!set.includes(q)))).sort((x,y)=>x-y)}
const A=[39,52,65],B=[117,118,130,131,143,144,145,156,157],I=[67,68,79,80,81,91,92,93,94,106,107,108]
assert.deepEqual(boundary(A),[26,40,53,66,78])
assert.deepEqual(boundary(B),[104,105,119,132,146,158])
assert.deepEqual(boundary(I),[54,55,66,69,78,82,95,104,105,109,119,120,121])
assert.deepEqual(ns(122),[109,121,123,135])
assert.deepEqual(ns(123),[110,122,124,136])
assert.equal(168-123,45)
assert.equal(168-15,153)
assert.ok(ns(144).every(p=>B.includes(p)))
assert.equal(tile[t[39]],'P')
for(let p of [26,40,66,78,105,119,146,109,121,135,124,45,153,1,3,15,9,24,25])assert.equal(tile[t[p]],'#')
for(let p of [53,104,120])assert.equal(tile[t[p]],'|')
for(let p of [82,132,158])assert.equal(tile[t[p]],'G')
for(let p of [14,16,122])assert.equal(tile[t[p]],'C')
for(let p of [106,108])assert.equal(tile[t[p]],'R')
for(let p of [79,144])assert.equal(tile[t[p]],'B')
assert.equal(tile[t[94]],'D')
assert.deepEqual(t.flatMap((v,p)=>tile[v]=='O'?[p]:[]),[23,54])
assert.deepEqual(t.flatMap((v,p)=>tile[v]=='X'?[p]:[]),[21,41,98,115])
for(let x of [21,41,98,115])for(let c of [14,16,122]){
 assert.ok(ns(x).every(p=>!ns(c).includes(p)))
 assert.ok(c!=122||ns(x).every(p=>Math.abs(p%13-c%13)>1||Math.abs((p/13|0)-(c/13|0))>1))
}
assert.deepEqual(ns(14).filter(p=>ns(16).includes(p)),[15])
let masks={A,B,I,NA:[26,40,53],AI:[66,78],BI:[104,105,119],NI:[54,55,69,82,95,109,120,121],NB:[132,146,158]}
let m=t.map(_=>'N')
for(let [p,arr] of Object.entries(masks))for(let k of arr){
 assert.equal(m[k],'N')
 m[k]=p
}
let edges=0
for(let p=0;p<169;p++)for(let q of ns(p))if(p<q){
 ++edges
 assert.ok([...m[p]].some(r=>m[q].includes(r)),p+' '+q+' '+m[p]+' '+m[q])
}
function mask(arr){
 let x=[0n,0n,0n];for(let p of arr)x[p>>6]|=1n<<BigInt(p%64)
 return x.map(k=>'0x'+k.toString(16)+'ull').join(',')
}
console.log('geometry and all '+edges+' adjacencies verified')
console.log('gates',mask(m.flatMap((p,i)=>p.length==2?[i]:[])))
console.log('add a free root if current position is in',mask(m.flatMap((p,i)=>p.includes('N')?[]:[i])))
console.log('gates excluding free ob/g positions',mask(m.flatMap((p,i)=>p.length==2&&i!=54&&tile[t[i]]!='G'?[i]:[])))
// lowerIncome rounds down to a lower bound on the actually needed amount.
function lowerIncome(gap,red){
 if(gap<=0)return 0
 if(gap<=50&&red>0)return 50
 if(gap<=100)return 100
 if(gap<=125)return 125
 let base=100*Math.floor(gap/100),mod=gap-base
 if(red>0)return 25*Math.ceil(gap/25)
 if(!mod)return base
 if(mod<=25)return base+25
 if(mod<=50&&base>=200)return base+50
 if(mod<=75&&base>=300)return base+75
 return base+100
}
for(let reds=0;reds<=2;reds++){
 let fees=new Set()
 for(let r=0;r<=reds;r++)for(let i=0;i<40;i++)for(let j=0;j<40;j++)fees.add(50*r+100*i+125*j)
 let v=[...fees].sort((a,b)=>a-b)
 for(let gap=-4000;gap<=3400;gap++)assert.ok(lowerIncome(gap,reds)<=v.find(x=>x>=gap))
}
console.log('rounding lower bounds verified')

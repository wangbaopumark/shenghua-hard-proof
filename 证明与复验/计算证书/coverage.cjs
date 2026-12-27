'use strict'
/* 枚举已经过最粗费用筛查的每组参数，核对完成日志和参数清单。
   这里只做分支并集的检查，不替代最短路计算或原版回放。 */
const fs=require('fs'),assert=require('node:assert/strict'),path=require('path')
const root=__dirname
const logs=path.resolve(root,process.argv[2]||'../已完成日志')
const read=f=>fs.readFileSync(f,'utf8').replace(/^\ufeff/,'').replaceAll('\r','').trim()
const log=name=>read(path.join(logs,name+'.txt'))
const entries=read(path.join(root,'finished.txt')).split('\n').map(x=>x.trim().split(/\s+/)).filter(a=>a.length>2).map(([name,exe,...string])=>{
 const nums=string.map(Number)
 const v=(i,d)=>nums[i-1]??d
 const l=log(name)
 assert(l.endsWith('\ncomplete'),name)
 assert(!l.match(/possible finish|OVERFLOW|UNRESOLVED|\nlimit|mismatch|FAIL/),name)
 const row=l.split('\n').at(-2)
 assert(row.match(/\bleaf 0\b/),name)
 const deep=+row.match(/\bdeep (\d+) /)[1]
 const inputs=Number(row.match(/(?:inputs|work) (\d+) /)[1])
 assert(nums.every(Number.isSafeInteger)&&nums.length<=39,name)
 assert.equal(v(16,0),0)
 for(let i of [32,34,35,36])assert.equal(v(i,0),0,name)
 assert([0,1].includes(v(39,0)),name)
 assert(v(3)<=21&&v(3)>=8,name)
 assert.equal(v(21,1),0)
 assert(l.includes('bits '+v(1)+' batchPower '+v(3)+' qMillions '+v(2)+' first'+(' -1/-1').repeat(5)),name)
 if(row.includes(' work ')){
  assert(row.includes(' queue 0 '))
  assert.equal(+row.match(/ opened (\d+) /)[1]+1,inputs)
  assert(+row.match(/ round (\d+) /)[1]<4294967295)
 }
 const order=v(37,0),eq=v(38,3),al=v(4),ah=v(5),rl=v(6),rh=v(7),kl=v(8),kh=v(9),loc=v(10)
 assert([0,1,2,3].includes(order)&&[1,3].includes(eq))
 const loB=order?0:v(11),hiB=order?25:v(12)
 const loI=order?0:v(13),hiI=order?rh:v(14)
 assert.equal(v(33,1708),1708)
 assert(v(17,0)===0&&v(18,45)===45)
 for(let i=22;i<=31;i++)assert.equal(v(i,-1),-1,name)
 if(order)assert.equal(loc,0)
 if(l.includes('order '))assert(l.includes('order '+order+' ('))
 else assert.equal(order,0)
 if(eq===1)assert(l.includes('equipment 1\n'))
 assert(l.includes('cost 1708 A '+al+'-'+ah+' r '+rl+'-'+rh+' k '+kl+'-'+kh+' location '+loc+' b '+loB+'-'+hiB+' i '+loI+'-'+hiI+' check 0 line 0 depth 45 NL '+v(19,8)+' tight '+v(20,1)+' sleep '+v(21,1)),name)
 const args=nums.join(' ')
 const accept=(q,a,r,k,d,i,b,h)=>eq===q&&al<=a&&a<=ah&&rl<=r&&r<=rh&&kl<=k&&k<=kh&&order===d&&(!loc||loc===h)&&loI<=i&&i<=hiI&&loB<=b&&b<=hiB
 return {name,exe,args,accept,inputs,deep}
})
const cells=log('catalog').split('\n').filter(x=>/^\d+ /.test(x)).map(x=>x.split(' ').map(Number))
assert(log('catalog').includes('GROUPS total 29376 retained '+cells.length))
const uncovered=[]
let count=0
const distinct=new Set(), details=[],totals=Array.from({length:4},()=>[0,0,0,0])
const orderName=['先加后减','先减后加','有减无加','无减']
function step(q,a,r,k,d,i,b,h,plus=1,minus=1,fee=0){
 count++
 const row=[q,a,r,k,d,i,b,h]
 const id=[...row,plus,minus].join(',')
 assert(!distinct.has(id),id)
 distinct.add(id)
 const match=entries.filter(g=>g.accept(...row)).map(g=>g.name)
 if(!match.length)uncovered.push(row)
 const j=q===1?0:2
 totals[d][j]++
 if(match.length)totals[d][j+1]++
 details.push([count,q===1?'未取盾':'已取盾',a,r,k,plus,minus,orderName[d],h?['','东23','西54'][h]:'',h?i:'',h?b-2*i:'',h?b:'',fee,match.length?'排除':'未覆盖',match.join(' ')].join(','))
}
for(const [q,a,r,k,plus,minus,fee] of cells) {
 assert(fee<=1708)
 if(plus&&minus){
    assert.equal(plus+minus,2)
    step(q,a,r,k,1,0,0,0,plus,minus,fee)
    for(let i=0;i<=r;i++)for(let k0=0;k0<=k;k0++)for(let h=1;h<=2;h++)step(q,a,r,k,0,i,2*i+k0,h,plus,minus,fee)
 } else step(q,a,r,k,minus?2:3,0,0,0,plus,minus,fee)
}
console.log('初筛留下 '+cells.length+' 组，按顺序、时机、位置拆为 '+count+' 组。')
console.log('完整日志 '+entries.length+' 份，未覆盖 '+uncovered.length+' 组。')
const map=new Map()
for(const [q,a,r,k,d,i,b,h] of uncovered){
 const key=[q,d,r,i].join(' ')
 if(!map.has(key))map.set(key,[new Set(),new Set(),new Set(),new Set(),0])
 const z=map.get(key)
 z[0].add(a);z[1].add(k);z[2].add(b);z[3].add(h);z[4]++
}
for(const [key,z] of map)console.log('q order r i',key,'a/k/b/location',z.slice(0,4).map(s=>[...s].sort((x,y)=>x-y).join(',')).join(' / '),'未覆盖',z[4])
if(process.argv.includes('--table'))for(const {name,exe,inputs,deep} of entries)console.log('| '+[name,exe,inputs,deep].join(' | ')+' |')
if(process.argv.includes('--list'))for(const c of uncovered)console.log(c.join(' '))
if(process.argv.includes('--by-order'))for(let d=0;d<4;d++){
  const [a,b,c,e]=totals[d]
  console.log(['',orderName[d],b+' / '+a,e+' / '+c,b+e+' / '+(a+c),a+c-b-e,''].join(' | ').trim())
}
const csv='序号,装备,终局裸攻,终局魔防点数,终局绿宝石数,加50次数,减100次数,黑曜石顺序,先加位置,减前魔防点数,减前绿宝石数,减前b,初筛费用下界,结果,完整日志名'
if(process.argv.includes('--csv'))process.stdout.write([csv,...details].join('\n')+'\n')
if(uncovered.length)process.exitCode=2


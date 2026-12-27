'use strict'
// Check all 83 CPU logs by the solver host parameter order, the height of each table and its four columns.
// Does not execute the recurrence. Use check-fees.ps1 for a separate execution.
const fs=require('node:fs'),p=require('node:path'),assert=require('node:assert/strict')
const base=fs.existsSync(p.join(__dirname,'../已完成日志'))?p.join(__dirname,'..'):p.join(__dirname,'../证明与复验')
const place=process.argv.slice(2).find(s=>!s.startsWith('--'))
const work=place?p.resolve(place):p.join(base,'费用表复核')
const get=f=>fs.readFileSync(f,'utf8').replaceAll('\r','').replace(/^\ufeff/,'').trim()
const primary=p.join(base,'已完成日志')
const jobs=get(p.join(base,'计算证书','finished.txt')).split('\n').map(l=>l.trim().split(/\s+/))
const outputs=['记录,程序,费用表,参数行,限制,蓝宝石限制,状态行数,四列值总数,程序原日志表序号,CPU核对日志']
const csv=p.join(base,'09-末段费用表对照.csv')
let count=0,checked=0,total=0
for(const tag of ['fj2w','fj2e','sl1e','sl12w','sl12e']){
 const [name,prog,...a]=jobs.find(r=>r[0]===tag),r=[-1,...a.map(Number)]
 assert.equal(prog,tag.startsWith('fj')?'fjord':'shoal')
 const headers=get(p.join(primary,name+'.txt')).split('\n').filter(s=>s.startsWith('table '))
 const second=p.join(base,'复算日志',name+'.txt')
 if(fs.existsSync(second)){
    const drop=s=>s.slice(s.indexOf(' nl '))
    assert.deepEqual(get(second).split('\n').filter(s=>s.startsWith('table ')).map(drop),headers.map(drop))
 }
 const expected=prog==='shoal'?19:13
 assert.equal(headers.length,expected)
 assert.deepEqual([r[4],r[5],r[19],r[33]],[38,39,8,1708])
 const sort=[0,1,2,3,4,5,12,...(expected===19?[13,14,15,16,17,18]:[]),6,7,8,9,10,11]
 for(const [j,row] of sort.entries()){
   const extra=row>12,shield=row>=6&&row<=11,compact=row!==12
   const id=extra?row-13:row===12?0:row%6
   const kind=extra?'红宝石':shield?'暂扣盾':compact?'一般紧凑表':'完整表'
   const tight=id%3, blue=Math.floor(id/3), mode=compact?r[19]:1
   const n=r[5]*18*(extra?3:r[7]+1)*3*mode*15360
   const fname=tag+'-'+row+'.txt',f=p.join(work,fname)
   assert(headers[j].includes(' nl '+mode+' tight '+tight+' price entries '+(4*n)+' compact '),fname)
   const heading='cost '+r[33]+' A '+r[4]+'-'+r[5]+' r '+r[6]+'-'+r[7]+' k '+r[8]+'-'+r[9]+' location '+r[10]+' b '+r[11]+'-'+r[12]+' i '+r[13]+'-'+r[14]+' row '+row+' tight '+tight+' blue '+blue+' red '+Number(extra)+' shield '+Number(shield)
   total+=4*n
   if(process.argv.includes('--progress')&&(!fs.existsSync(f)||!get(f).includes('PASS ledger recurrence ')))continue
   const lines=get(f).split('\n')
   assert.equal(lines[0],heading,fname)
   assert.equal(lines.length,7,fname)
   assert.deepEqual(lines.slice(1,-1).map(s=>+s.match(/^CPU attack layer (\d+) elapsed [0-9.]+$/)[1]),[32,24,16,8,0])
   const last=lines.at(-1).match(/^PASS ledger recurrence (\d+) values [0-9.]+s$/)
   assert(last,fname)
   assert.equal(Number(last[1]),4*n,fname)
   checked+=4*n
   count++
   outputs.push([name,prog,kind,row,tight,blue,n,4*n,j+1,fname].join(','))
 }
}
console.log('CPU 费用递推 '+count+'/83 张表，'+checked+'/'+total+' 个值。')
assert.equal(total,206510653440)
if(process.argv.includes('--progress'))process.exit(0)
assert.equal(checked,total);assert.equal(count,83)
if(process.argv.includes('--export'))fs.writeFileSync(csv,'\ufeff'+outputs.join('\r\n')+'\r\n')
if(!place||fs.existsSync(csv))assert.equal(get(csv),outputs.join('\n'))
console.log('对应五条命令的实际参数和每张表的规模均相符。')


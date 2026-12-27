'use strict'
// Validates shipped evidence without executing the game or any external binary.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),assert=require('node:assert/strict')
const base=path.resolve(__dirname,'..')
function read(rel){return fs.readFileSync(path.join(base,rel),'utf8').replace(/^\ufeff/,'').replaceAll('\r','').trim()}
const file='SHA256SUMS.txt'
const list=new Map()
for(const line of read(file).split('\n')){
 const m=line.match(/^([0-9a-f]{64})  (.+)$/)
 assert(m,'Invalid row');const [,expected,rel]=m
 assert(!rel.split('/').some(x=>x==='.'||x==='..'||!x)&&!rel.includes('\\')&&!rel.includes(':'))
 assert(!list.has(rel));list.set(rel,expected)
 const f=path.join(base,rel)
 assert(fs.lstatSync(f).isFile(),rel)
 const got=crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
 assert.equal(got,expected,rel)
}
for(const name of ['生化研究所-正常通关上限证明.pdf','生化研究所-正常通关上限证明.md','04-逐项覆盖.csv','08-取等路线逐项验算.md','计算证书/finished.txt','计算证书/verify-package.cjs','通关录像/shenghua_Hard_1.h5route','异常录像/5血/shenghua_Hard_5.h5route','异常录像/68血/shenghua_Hard_68.h5route']) assert(list.has(name),name)
const jobs=read('计算证书/finished.txt').split('\n').map(s=>s.split(/\s+/))
assert.equal(jobs.length,53)
const twice=list.has('07-两次运行对照.csv')
for(const [id,exe] of jobs){
 assert(list.has('计算证书/'+exe+'.cpp'))
 assert(list.has('已完成日志/'+id+'.txt'))
 if(twice){
  assert(list.has('复算日志/'+id+'.txt'))
  assert(read('已完成日志/'+id+'.txt')!==read('复算日志/'+id+'.txt'),'重复日志 '+id)
 }
}
console.log('清单中的 '+list.size+' 个文件均完整。SHA-256 用于核对文件是否发生变化。')
if(process.argv.includes('--files'))process.exit(0)
function run(src,args=[],rows=2){
 const r=cp.spawnSync(process.execPath,[path.join(__dirname,src),...args],{cwd:__dirname,encoding:'utf8',maxBuffer:16e6})
 if(r.status!==0){console.error(r.stderr);console.error(r.stdout);throw Error(src+' failed')}
 console.log(r.stdout.trim().split(/\r?\n/).slice(-rows).join('\n'))
}
run('check-paper.cjs')
run('witness.cjs')
if(list.has('09-末段费用表对照.csv')){
 const parts=read('09-末段费用表对照.csv').split('\n').slice(1)
 assert.equal(parts.length,83)
 for(const line of parts)assert(list.has('费用表复核/'+line.split(',').at(-1)))
 run('check-fees.cjs')
}
run('coverage.cjs')
if(twice){
 run('coverage.cjs',['../复算日志'])
 run('compare-runs.cjs',['--portable'],3)
}
console.log('随包核验通过。该步骤核验表格、取等路线和记录范围，不重新运行上界搜索。')


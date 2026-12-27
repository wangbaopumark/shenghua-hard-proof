'use strict'
// Run this inside the published certificate. No external dependencies.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process')
const read=x=>fs.readFileSync(x,'utf8').replace(/^\ufeff/,'').replaceAll('\r','').trim()
const list=read(path.join(__dirname,'finished.txt')).split('\n').map(l=>l.trim().split(/\s+/))
const a=path.resolve(__dirname,'../已完成日志'),b=path.resolve(__dirname,process.argv.slice(2).find(x=>!x.startsWith('--'))||'../复算日志')
assert.notEqual(fs.realpathSync(a),fs.realpathSync(b),'请使用两份不同的运行目录')
const invoke=(name,args)=>{
 const j=cp.spawnSync(process.execPath,[path.resolve(__dirname,name),...args],{encoding:'utf8',cwd:__dirname,maxBuffer:8e6})
 if(j.status)console.error(j.stdout.slice(0,340),j.stderr.slice(0,480))
 assert.equal(j.status,0,name)
 return j.stdout
}
const catalog=dir=>read(path.join(dir,'catalog.txt'))
assert.equal(catalog(a),catalog(b))
const check=(dir)=>{
  const proof=invoke('coverage.cjs',[dir,'--csv'])
  if(!process.argv.includes('--portable')){
    const original=invoke('check-original.cjs',[path.resolve(__dirname,'../../game/生化研究所2.9/project'),__dirname,dir])
    assert.match(original,/未覆盖 0 项/)
  }
  assert.match(proof,/未覆盖 0 组/)
  const rows=proof.slice(proof.indexOf('序号,装备,')).trim().replaceAll('\r','')
  assert.equal(rows.split('\n').length,6078)
  assert.equal(rows,read(path.join(__dirname,'../04-逐项覆盖.csv')))
}
check(a);check(b)
function stats(dir,key,cpu){
  const s=read(path.join(dir,key+'.txt'))
  const row=s.split('\n').at(-2)
  const field=k=>{const x=row.match(new RegExp(' '+k+' (\\d+)'));assert(x,key+' '+k);return BigInt(x[1])}
  const n=field(cpu?'inputs':'work')
  assert(n>0n&&field('leaf')===0n&&field('deep')<45n)
  if(!cpu)assert(field('queue')===0n&&field('opened')+1n===n)
  const head=s.split('\n').filter(t=>/^(cost |equipment |order |bits )/.test(t))
  return {n,head,counts:['active','repeated','deep'].map(field)}
}
let x=0n,y=0n,c=0,rows=['记录,程序,首次输入数,复算输入数,首次最深战数,复算最深战数']
for(const [tag,exe] of list){
  const cpu=exe.endsWith('cpu')
  const old=stats(a,tag,cpu),fresh=stats(b,tag,cpu)
  assert.deepEqual(old.head,fresh.head,tag)
  if(cpu){c++;assert.deepEqual(old,fresh,tag)}
  rows.push([tag,exe,old.n,fresh.n,old.counts[2],fresh.counts[2]].join(','))
  x+=old.n;y+=fresh.n
}
console.log('原始和重算日志均完整覆盖 6077 项，逐项分组及命令一致。')
console.log('CPU '+c+' 份关键统计完全一致，GPU '+(list.length-c)+' 份均清空队列。')
console.log('输入总数 '+x+' 和 '+y+'。')
const summary='\ufeff'+rows.join('\r\n')+'\r\n'
if(!process.argv.includes('--export')&&b===path.resolve(__dirname,'../复算日志')){
  const pub=path.join(__dirname,'../07-两次运行对照.csv')
  assert.equal(read(pub),summary.replace(/^\ufeff/,'').trim().replaceAll('\r',''))
}
if(process.argv.includes('--portable'))console.log('仅核对随包数据，未载入原始游戏。')
if(process.argv.includes('--export'))fs.writeFileSync(path.join(__dirname,'../07-两次运行对照.csv'),'\ufeff'+rows.join('\r\n')+'\r\n')


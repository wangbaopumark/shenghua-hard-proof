'use strict'
// 只读比对原包、原始游戏引擎和两种录像表示。仅对本次校验过的压缩包执行解码。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const crypto=require('node:crypto'),zlib=require('node:zlib'),vm=require('node:vm')
const root=[path.resolve(__dirname,'../..'),path.resolve(__dirname,'..')].find(d=>fs.existsSync(path.join(d,'shenghua.zip')))
assert(root,'缺少同一版本的原始 shenghua.zip')
const file=fs.readFileSync(path.join(root,'shenghua.zip')),u=i=>file.readUInt16LE(i),v=i=>file.readUInt32LE(i)
const sha=crypto.createHash('sha256').update(file).digest('hex').toUpperCase()
assert.equal(sha,'9D5F7FFF7A611171130357E94672EAE015B819C0C360D210F0DBF81979F1C026')
const at=file.lastIndexOf(Buffer.from([80,75,5,6]))
assert(at>=0)
let n=0,files={}
for(let k=0,off=v(at+16);k<u(at+10);k++){
   assert.equal(v(off),0x02014b50)
   const s=off+46, local=v(off+42),name=file.subarray(s,s+u(off+28)).toString('latin1').split('/').slice(1).join('/')
   const method=u(off+10),len=v(off+20)
   off=s+u(off+28)+u(off+30)+u(off+32)
   if(!/^(index\.html|main\.js|(libs|project)\/.+\.js)$/.test(name))continue
   assert(!files[name]&&[0,8].includes(method))
   assert.equal(v(local),0x04034b50)
   const p=local+30+u(local+26)+u(local+28)
   const buf=file.subarray(p,p+len),raw=method?zlib.inflateRawSync(buf):buf
   const disk=fs.readFileSync(path.join(root,'game','生化研究所2.9',name))
   assert(raw.equals(disk),name)
   n++
   files[name]=raw.toString('utf8')
}
assert.equal(n,33)
const json=name=>JSON.parse(files[name].slice(files[name].indexOf('=')+1))
const dir=path.join(root,'证明与复验','通关录像')
const load=name=>JSON.parse(fs.readFileSync(path.join(dir,name),'utf8').replace(/^\ufeff/,''))
const data=json('project/data.js'),route=load('video.h5route'),expected=load('video.json'),rec=load('video-clean.json')
assert.deepEqual([route.name,route.version,route.hard,route.seed],[data.firstData.name,data.firstData.version,'Hard',293771])
const context=vm.createContext({core:{maps:{blocksInfo:json('project/maps.js')}},payload:route.route},{codeGeneration:{strings:false,wasm:false}})
for(const f of ['libs/thirdparty/lz-string.min.js','libs/utils.js'])vm.runInContext(files[f],context,{timeout:3000})
const download=fs.readFileSync(path.join(dir,'shenghua_Hard_1.h5route'),'ascii')
context.download=download
assert.deepEqual(JSON.parse(vm.runInContext('LZString.decompressFromBase64(download)',context,{timeout:3000})),route)
const res=JSON.parse(vm.runInContext('core.utils=utils.prototype; JSON.stringify(core.utils.decodeRoute(payload))',context,{timeout:3000}))
assert.deepEqual(res,expected.route)
assert.deepEqual(res,rec.route)
assert.deepEqual([rec.remaining,rec.failed],[0,false])
assert.deepEqual([rec.name,rec.version,rec.mode,rec.seed,rec.debug,rec.gameOver,rec.hp,rec.steps,rec.statistics.battle,rec.equal,rec.errors],['shenghua','Ver 1.4.2','Hard',293771,false,true,1,484,50,true,[]])
assert.equal(res.length,661)
console.log('原包 SHA-256 匹配，'+n+' 份游戏文件与压缩包逐字节一致。用原版 decodeRoute 解出 '+res.length+' 条指令，和独立验证的录像逐项一致。')

module.exports={files,root}

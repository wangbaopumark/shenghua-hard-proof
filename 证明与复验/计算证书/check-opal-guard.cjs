'use strict'
// node --single-threaded check-opal-guard.cjs
// 核对逐瓶延付公式、历史、补落点和取剑条件，不访问 GPU 或运行地图搜索。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base=fs.existsSync(path.join(__dirname,'board.h'))?__dirname:path.resolve(__dirname,'..')
const exists=n=>fs.existsSync(path.join(base,n)),read=n=>fs.readFileSync(path.join(base,n),'utf8').replaceAll('\r','').replace(/^\ufeff/,'').trim()
const compact=s=>s.replace(/\s/g,'')
function need(src,...pieces){const t=compact(src);for(const p of pieces)assert(t.includes(compact(p)),p)}
const known=['opal','lake','coral','spray','ripple','ford','tuna','fern','fjord','reef','shale','sand','skiff','coast','strand','shoal','ferry']
const ids=known.filter(id=>exists(id+'_core.h'))
if(exists('finished.txt'))for(const row of read('finished.txt').split('\n')){
 const id=row.trim().split(/\s+/)[1]
 if(known.includes(id))assert(ids.includes(id),'缺失 '+id+'_core.h')
}
if(!ids.length){console.log('当前目录没有使用逐瓶延付或取剑限制的求解器');return}
let opal=0,force=0,blade=0
for(const id of ids){
 const h=read(id+'_core.h'),gpu=read(id+'.cu'),cpp=read(id+'.cpp')
 assert(gpu.endsWith(h))
 if(["fjord","shale","skiff","ferry"].includes(id)||["reef","sand","coast","strand","shoal"].includes(id))need(h,'FN void opalPay','if(hold&&(mode&4)){')
 if(["fjord","shale","skiff","ferry"].includes(id)){need(h,'FN bool force25');need(cpp,'int greenLimit(')}
 if(h.includes('FN void opalPay')){
   opal++
   need(h,'int must=clinic(m,s,basic);if(must<=s.loss||',
     'return pillValue(s.cover&~oldX(s))-((pinParity(s)+pillValue(d))>>1);',
     'if(k&bit)a.loss+=pillValue(bit);if(d&bit){p+=pillValue(bit);a.loss+=p>>1;}',
     'a.mark=deferred(k&~bit,d&~bit,p);a.cover^=u16(bit);',
     'payLanding(u,u.cover&m.pid[dest]);u.open=u.open|one(dest);',
     'a.loss+=gross-((score+1-p)>>1);',
     'a.mark=deferred(k,d&~paid,p+score);',
     'a.loss+=hp/2;a.mark=deferred(k,a.cover&~k,hp);',
     'if(paid||old!=a.mark){a.hist={};a.tag=3;}',
     'collect=(near&m.potion)-s.open-m.bottles[s.cover&~(oldX(s)|oldPin(s))];',
     's.mark=deferred(oldX(s)&~bits,oldPin(s)&~bits,pinParity(s));',
     'u.open=u.open|one(p);u.pos=p;u.cover&=u16(~m.pid[p]);',
     'return (u32(s.cover)&~s.mark)+(u64(s.pos)<<15)',
     'u32 other=(u32(s.cover)&~(s.mark>>15))|((s.mark>>30)<<15);')
 }
 if(h.includes('FN bool force25')){
   force++
   need(h,'return m.upperA<=40&&!o.has(12)&&!o.has(11)&&!o.has(25)&&(o&m.type[Green]).n()>=m.highK;',
     'if(force25(m,s))return true;',
     'if(requireEast(m,s)){if(!spare)return 50000;sword=false;spare--;}',
     'if(rem==0)walls=(want?m.around[2]:V{})|(east?(force25(m,s)?one(25):one(9)|one(24)|one(25)):V{});',
     'V jewels=(front-ban)&(m.type[Red]|m.type[Blue]|m.type[Green]);',
     'return !o.has(12)&&!o.has(10)&&!o.has(11)&&!o.has(9)&&!o.has(24)&&!o.has(25);')
 }
 if(cpp.includes('greenLimit(')){
   blade++
   need(cpp,'int greenLimit(int k,int lock){return max(0,k-int(ahi<=40&&(lock&2)));}',
     'min(10*greenLimit(k,locked),(locked&2?20:30))',
     'min(greenLimit(khigh,l),(l&2)?1:2)*10',
     '10*min(greenLimit(khigh,l),may)',
     'int *q=unit[khigh][(l&3)+((l&4)*2)][a][d][i][j];',
     'int price=terminal(A,D,20*i+10*k-50,3)-7440;')
   need(h,'int flag=sword&&!u?2+lock:lock;',
     'if(spare>=int(tight||blue||corner)+int(sword)+int(south))return lookup(m,lock,0,false,false,false);')
   need(gpu,'jump(fee[4],1,0,2,west&&j<2?0:mode&2,0);')
 }
}
const halves=z=>Math.floor(z/2)
let chain=0,pinches=0,landings=0,capacity=0,canonical=0
// 枚举 25 的所有倍数，包含部分不可达的宽松组合。c 是本次确认的 C，
// d 是本次确认的 D，u 是仍留在 D 的真实已喝金额，t 是仍留在 C 的真实已喝金额。
for(const p of [0,1]){
 for(let d=0;d<=2250;d+=25){
   const h=halves(p+d),q=(p+d)%2
   for(let c=0;c+d<=2250;c+=25){
     const score=2*c+d,gross=c+d
     assert.equal(gross-halves(score+1-p),h)
     assert.equal((p+score)%2,q)
     for(const gap of [gross-h-1,gross-h,gross-h+1]){
       assert((score>=2*gap-1+p)===(gross-h>=gap));capacity++
     }
   }
   for(let u=0;u+d<=2250;u+=25){
     assert.equal(halves(p+d+u),h+halves(q+u))
     assert(d+u-halves(p+d+u)>=u-halves(p+u))
     if(u%2===0){assert.equal(halves(q+u),halves(u));canonical++}
     chain++
     // 飞行选定 K、D、C。验证补费及后续义务，K 项加法相消。
     for(const v of [50,125,300]){
       if(d+u+v>2250)continue
       for(const kind of [0,1,2]){
         const k=kind===0?v:0,wasPin=kind===1?v:0
         const prior=k+halves(p+d+u+wasPin)
         const bill=kind===0?v:kind===1?halves(p+v):0
         const newP=(p+wasPin)%2
         assert.equal(prior-bill,halves(newP+d+u))
         assert(v>=bill)
       }
       landings++
     }
     // 连续夹击时无需枚举 k，两个分子均含 k，差值中恰好减去这一整数。
     for(let t=0;t+d+u<=2250;t+=25)for(const after of [0,1])for(const slack of [0,1]){
       const delta=halves(after+t+u+halves(q+u)+slack)
       assert(delta>=halves(after+t+u))
       // 若类别没变，C 空且新旧有效奇偶相同，可回到早先损失更低的祖先。
       if(!t&&after===q)assert(delta>=halves(q+u))
       pinches++
     }
   }
 }
}
// 地图局部上下界。把东北口袋外的每格直接当可站立位置，墙外预付和所有飞行均可用。
const cells=read('board.h').split('cells[169]={')[1].split('}')[0].split(',').map(Number)
const around=p=>[p-13,p-1,p+1,p+13].filter(q=>q>=0&&q<=168&&Math.abs(q%13-p%13)<=1)
assert.deepEqual(around(12),[11,25])
assert.deepEqual(around(11),[10,12,24])
assert.deepEqual(around(10),[9,11,23])
assert.deepEqual([9,10,11,12,23,24,25].map(p=>cells[p]),[1,19,5,9,25,1,1])
assert.deepEqual(cells.flatMap((v,p)=>v===5?[p]:[]),[4,11,114])
assert.deepEqual(cells.flatMap((v,p)=>v===9?[p]:[]),[12])
for(const p of [9,24,25])assert(![1,3,15,5,18,26,151,153,109,121,135,124,40,66,78,129,154].includes(p))
function closure(block){
 const available=new Set(cells.map((_,p)=>p).filter(p=>![9,10,11,12,23,24,25].includes(p)))
 for(const p of available)for(const q of around(p))if(!block.includes(q))available.add(q)
 return available
}
assert(!closure([11,25]).has(12))
const z=closure([9,10,24,25])
assert(!z.has(11)&&!z.has(12))
const west=closure([9,23,24,25])
assert(!west.has(10)&&!west.has(11)&&!west.has(12))
// 枚举真实当前和上楼绿宝石集合。标号 1、2、4 分别对应 4、11、114。
let prices=0,reservations=0,strict=0
const n=s=>(s&1)+((s>>1)&1)+((s>>2)&1)
for(let hi=38;hi<=44;hi++)for(let k=0;k<=3;k++)for(let mode=0;mode<8;mode++)
for(let tight=0;tight<=2;tight++)for(const C of [false,true])for(let now=0;now<8;now++)for(let end=0;end<8;end++){
 if((now&~end)||n(end)>k)continue
 const lock=!!(mode&2),north=!!(tight&&(mode&1)&&!C)
 if(lock&&((now&2)||(hi<=40&&!(end&2))))continue
 if(north&&(now&1))continue
 const ordinary=Math.max(0,k-Number(hi<=40&&lock))
 const may=3-Number(lock)-Number(north)
 const blue=Math.min(ordinary,may)
 const pay=north?Math.min(ordinary,lock?1:2):Math.min(ordinary,lock?2:3)
 assert(n(now)<=pay&&n(now)<=blue)
 if(blue<Math.min(k,may))strict++
 prices++
}
// 扣除固定用途后再分配余镐，每个真实选项都必须有同等或更宽松的对应选择。
for(let left=0;left<=4;left++)for(let sword=0;sword<=1;sword++)for(let cluster=0;cluster<=1;cluster++)
for(let south=0;south<=1;south++)for(let actualE=0;actualE<=sword;actualE++)
for(let actualV=0;actualV<=cluster;actualV++)for(let actualS=0;actualS<=south;actualS++){
 if(actualE+actualV+actualS>left)continue
 let good=left>=sword+cluster+south
 for(let u=0;u<=sword;u++)for(let v=0;v<=cluster;v++)
   if(u+v<=left&&u>=actualE&&v>=actualV&&left-u-v>=actualS)good=true
 assert(good)
 reservations++
}
console.log(JSON.stringify({ids,opal,force,blade,chain,pinches,landings,capacity,canonical,prices,strict,reservations}))

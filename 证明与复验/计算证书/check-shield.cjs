'use strict'
// node --single-threaded check-shield.cjs [--plans]
// 核对右下角和银盾的先后、附表计价、原表转移及压缩下标。只读本地源码和参数。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const base=fs.existsSync(path.join(__dirname,'board.h'))?__dirname:path.resolve(__dirname,'..')
const exists=n=>fs.existsSync(path.join(base,n))
const read=n=>fs.readFileSync(path.join(base,n),'utf8').replace(/^\ufeff/,'').replaceAll('\r','').trim()
const pack=s=>s.replace(/\s/g,'')
const need=(s,...parts)=>{s=pack(s);for(const p of parts)assert(s.includes(pack(p)),p)}
const files={fjord:'FJ',reef:'RF',shale:'SH',sand:'SD',skiff:'SK',coast:'CS',strand:'ST',shoal:'SL',ferry:'FY'}
const ids=Object.keys(files).filter(id=>exists(id+'_core.h'))
const lines=s=>s.split('\n').filter(x=>x.trim()).map(x=>x.trim().split(/\s+/))
const done=lines(read('finished.txt')).filter(([,id])=>Object.hasOwn(files,id))
for(const [,id] of done)assert(ids.includes(id),'缺失 '+id+'_core.h')
if(!ids.length){console.log('当前目录没有使用盾附表的求解器');return}
const plans=[]
if(process.argv.includes('--plans'))for(const id of ids){
 const file='proof'+files[id]+'.dat'
 if(exists(file))for(const [name,...args] of lines(read(file)))plans.push([name,id,...args])
}
for(const [name,id,...args] of [...done,...plans]){
 const v=(j,fallback)=>args[j-1]===undefined?fallback:Number(args[j-1])
 assert(38<=v(4)&&v(4)<=v(5)&&v(5)<=44&&0<=v(6)&&v(6)<=v(7)&&v(7)<=3,name)
 assert(v(19,8)===8&&v(37,0)===0&&v(38,3)===3,name)
 assert(v(5)*18*(v(7)+1)*3*8*15360<2100000000,name)
}
// 按 board.h 重新生成四邻接，不使用求解器的邻接表。
const board=read('board.h'),model=read('model2.h')
const names=pack(board).split('enumType{')[1].split('}')[0].split(',')
const cells=pack(board).split('cells[169]={')[1].split('}')[0].split(',').map(i=>names[Number(i)])
assert.equal(cells.length,169)
const squares=t=>cells.flatMap((v,p)=>v===t?[p]:[])
const adj=p=>cells.flatMap((_,q)=>Math.abs(q%13-p%13)+Math.abs(Math.floor(q/13)-Math.floor(p/13))===1?[q]:[])
const rim=group=>[...new Set(group.flatMap(adj))].filter(p=>!group.includes(p)).sort((a,b)=>a-b)
const cap=[142,155,168],north=adj(2),south=[26,129,154],walls=north.concat(south)
assert.deepEqual(squares('Pick'),[70,155,164])
assert.deepEqual(squares('Shield'),[2])
assert.deepEqual(squares('Red'),[0,118,168])
assert.deepEqual(squares('H'),[141])
assert.deepEqual(['X','C','G','W','T','H','D'].map(t=>squares(t).length),[4,3,7,3,2,1,3])
assert.deepEqual(north,[1,3,15])
assert.deepEqual(rim(cap),[129,141,154,167])
assert.deepEqual(cap.map(p=>cells[p]),['Open','Pick','Red'])
assert.deepEqual(cap.map(p=>168-p),[26,13,0])
assert.equal(cells[167],'G')
assert.equal(new Set(walls).size,6)
assert(walls.every(p=>cells[p]==='Wall'))
need(model,'adj[i]=neighbors(bit[i]);','for(int t:{Key,Sword,Shield,Pick,Fly})freeThings=freeThings|typ[t];',
 'if(e&1)c=min(c,fight(t,a,d,m,1));if(e&2)c=min(c,fight(t,a,d,m,2));if(e==3)c=min(c,fight(t,a,d,m,3));')
// 放宽为外部任意站位、所有相邻物品立即可取、任意次中心飞。
// 只保留六面墙、H141、G167、右下三格和盾。六面墙由 paid 指定是否放行。
function accessible(paid,dead=-1){
 const outside=cells.flatMap((_,p)=>[...walls,141,167,...cap,2].includes(p)?[]:[p])
 const seen=new Set(outside)
 if(dead>=0)seen.add(dead)
 for(let i=0;i<6;i++)if(paid>>i&1)seen.add(walls[i])
 for(const p of seen){
   const mirror=168-p
   if(cells[mirror]==='Open')seen.add(mirror)
   for(const q of adj(p))if(cap.includes(q)||q===2)seen.add(q)
 }
 return seen
}
const bits=m=>m?1+bits(m&(m-1)):0
let budgets=0,possible=0
// now 含投影中真实已付但未记录的墙，later 是真实以后才付款的墙。
for(let now=0;now<64;now++)for(let later=0;later<64;later++){
 if(now&later)continue
 const paid=3+bits(now),total=paid+bits(later)
 if(total>4||!((now|later)&7))continue
 budgets++
 assert.equal((now|later)&56,0)
 const a=accessible(now)
 assert(!a.has(142)&&!a.has(155)&&!a.has(168))
 const supply=1+squares('Pick').filter(p=>a.has(p)).length
 if(paid>supply)continue
 assert.equal(now,0)
 assert(!a.has(2))
 possible++
}
assert.equal(budgets,6)
assert.equal(possible,3)
// 正对照。每条外部入口分别放开才允许进入右下区。
for(const mask of [8,16,32])assert(cap.every(p=>accessible(mask).has(p)))
for(const p of [141,167])assert(cap.every(q=>accessible(0,p).has(q)))
for(const mask of [1,2,4])assert(accessible(mask).has(2))
for(const id of ids){
 const cpp=read(id+'.cpp'),board=read(id+'_board.h'),core=read(id+'_core.h'),gpu=read(id+'.cu'),host=read(id+'_host.h')
 assert(gpu.endsWith(core))
 need(host,'flavor=val(10,0);direction=1;groupN=1;','m.NL=val(19,8);')
 need(board,'gpu::setup("'+id+'.cu","ledger");','map.free=cvt(freeThings);','map.around[i]=cvt(adj[i]);',
   's.open=cvt(typ[Open]);s.pos=162;s.fly=1;',
   'if(map.NL!=8)abort();shieldLayer=true;planWages();',
   'for(int row=0;row<6;row++)map.shields[row]=(const Sea::Score*)ledger.setup(map.NL,1,row%3,row/3);shieldLayer=false;planWages();',
   'auto &bag=shieldHost[row];bag.resize(1ull*ahi*18*4*BR);',
   'gpu::fetch(bag.data(),GP(map.shields[row]),bag.size()*sizeof(Sea::Score));host.shields[row]=bag.data();')
 need(core,'const Score *shields[6];',
   'return 4-(open&m.type[Rock]).n();','return !open.has(2)&&!(open&m.around[2]).any();',
   'int want=shieldNeed(m,o);int spare=axes(m,o)-want;',
   'bool corner=!o.has(155)&&!o.has(167)&&!o.has(141)&&!o.has(168)&&!o.has(154)&&!o.has(129)&&!o.has(26)&&s.pos!=142;',
   'corner=corner&&!west;',
   'b.hold=corner&&want&&axes(m,o)==1&&b.i==m.highR&&b.j==1&&b.w==3&&b.t==2&&m.NL==8;',
   'int dest=168-from.pop();','if(!s.open.has(dest)&&!cover.has(dest)){if(!(walls.has(dest)||(keys&&m.tile[dest]==Door)))continue;',
   'bool mini=w==3&&t==2;int num=mini?m.NL:1;',
   'int mode=((k>=free?mask:(mask&2))+4*corner)&(num-1);',
   'int idx=mini?(x*4+k)*64+32*h+4*g+n:',
   'if(hold&&(mode&4)){const Score *aux=m.shields[(tight?(air?2:1):0)+3*shade];',
   'Score h0=aux[((a*18+min2(d,17))*4+(mode&3))*1280+idx];',
   'p.b=max2(p.b,h0.b);p.r=max2(p.r,h0.r);p.u=max2(p.u,h0.u);p.v=max2(p.v,h0.v);',
   'int z=p.b;if(reserve==0)z=max2(z,p.r);if(reserve>=100)z=max2(z,p.u);if(reserve>=200)z=max2(z,p.v);best=min2(best,z+cost);')
 need(cpp,'bool shieldLayer=false;','static constexpr int NR=15360, BR=1280;',
   'return (((a*18+d)*mag+i)*3+j)*nl+l;',
   'int *q=unit[khigh][(l&3)+((l&4)*2)][a][d][i][j];copy(q+G,q+D+1,k.pay);',
   'best(t,x,y,m,3-(((locked&1)||(shieldLayer&&(locked&8)))?2:0)-((locked&2)/2))',
   'if(tight&&(l&1)){for(int t=G;t<=D;t++)if(t!=C){',
   'cut=min(cut,best(t,x,y,m,(l&2)?0:1));k.pay[t-G]=cut;',
   'copy(k.pay,k.pay+10,k.blue);if(restrictBlue&&d<DA)',
   'z=min(z,best(t,x,y,m,3-2*int((l&1)||(shieldLayer&&(l&4)))-int((l&2)!=0)));k.blue[t-G]=z;',
   'int price=terminal(A,D,20*i+10*k-50,3)-7440;',
   'if(shieldLayer){if(!thin||nl!=8||mag!=rhigh+1)abort();const int small=hi*18*4*BR;',
   'dest=gpu::alloc(8ull*small);CUDA(gpu::cuModuleGetFunction(&gpu::fun,gpu::mod,"shield_rows"));',
   'gpu::run((small+255)/256,256,dest,out,small,mag);')
 if(["reef","sand","coast","strand","shoal"].includes(id)){
   need(cpp,'int restrictBlue=0,int ruby=0)','mag=ruby?3:rhigh+1;')
   need(board,'map.redTable[row]=(const Sea::Score*)ledger.setup(map.NL,1,row%3,row/3,1);')
 }else need(cpp,'mag=rhigh+1;')
 need(gpu,'if(!f.valid||((mode&4)&&!h)){tab[id]=dead;return;}',
   'if(!c&&j==2)p=min(bad,f.terminal+400*(n+2*x+g+3*w+2*t+2*h));',
   'if(mode&1)p=min(p,int(tab[id-15360].b)+(tight?400:200));',
   'int base=id-lose-15360*(mode&clear);',
   'const int* fee=t==2?f.blue:f.pay;int q=fee[7];',
   'if(mode&1)q=min(q,(tight==1?100:50)+(t==2?fees[id/15360-1].blue[7]:fees[id/15360-1].pay[7]));',
   'jump(q,c,768,2,1,2);','jump(fee[0],g,4,1,4,0);','jump(fee[6],h,384,2,4,0);',
   'jump(fee[4],1,0,2,west&&j<2?0:mode&2,0);',
   'int profile=i/1280,loc=i%1280;int all=((profile/4*mag+(mag-1))*3+1)*8+4+profile%4;',
   'int raw=all*15360+(loc/64)*768+(loc%64/32)*384+(loc%32)+352;dst[i]=src[raw];')
}
// 各表中的装备掩码。按独立集合判断四种装备可用性，包括强北和蓝列的覆盖分支。
let masks=0,retained=0,pairs=0,profiles=0
for(let L=0;L<8;L++)for(let tight=0;tight<3;tight++)for(let shade=0;shade<=1;shade++)
for(let t=0;t<10;t++)for(let d=0;d<=17;d++)for(let T=0;T<=2;T++)for(const layer of [0,1]){
 const row=tight+3*shade
 assert.equal(row%3,tight)
 assert.equal(Math.floor(row/3),shade)
 const locked=(L&3)+2*(L&4)
 let pay=3-((locked&1||layer&&locked&8)?2:0)-((locked&2)>>1)
 if(tight&&(L&1)&&t!==7)pay=L&2?0:1
 const blue=shade&&d<17?3-2*Number(Boolean((L&1)||(layer&&(L&4))))-Number(Boolean(L&2)):pay
 const gear=T===2?blue:pay
 for(let equip=0;equip<4;equip++){
   const swordOk=!(equip&1)||!(L&2)
   const shieldOk=!(equip&2)||(!(L&1)&&!(layer&&(L&4)))
   assert.equal((gear&equip)===equip,swordOk&&shieldOk)
   masks++
 }
}
// 只要 mode 的 4 位保持，就不许使用盾。先付北区解锁费或先打 C 均不会清除此位。
for(let mask=0;mask<4;mask++)for(let k=0;k<=3;k++)for(let free=0;free<=6;free++){
 const L=((k>=free?mask:(mask&2))+4)&7
 assert(L&4)
 for(const clear of [0,1,2,4]){
   const to=L-(L&clear)
   assert.equal(to,L&~clear)
   assert.equal(Boolean(to&4),clear!==4)
   if(to&4)retained++
 }
}
// 由语义变量向前生成完整索引，再从紧凑表序号反解，逐项相等。
// 最大表有 4 个魔防档和 44 个攻击档。更少攻击档只截短最外层。
const rawLow=[]
for(let X=0;X<=4;X++)for(let C=0;C<=3;C++)for(let H=0;H<=1;H++)for(let G=0;G<=7;G++)for(let D=0;D<=3;D++){
 const loc=(X*4+C)*64+32*H+4*G+D
 assert.equal(loc,rawLow.length)
 const raw=(((X*4+C)*2+H)*3+2)*4+3
 rawLow.push((raw*8+G)*4+D)
}
assert.equal(rawLow.length,1280)
for(let mag=1;mag<=4;mag++){
 const len=44*18*mag*3*8*15360
 assert(len<2100000000)
 let next=0
 for(let a=0;a<44;a++)for(let d=0;d<18;d++)for(let L=4;L<8;L++){
   const upper=(((a*18+d)*mag+mag-1)*3+1)*8+L
   const profile=(a*18+d)*4+(L&3)
   assert.equal(profile,next++)
   profiles++
   for(let loc=0;loc<1280;loc++){
     const z=profile*1280+loc
     const p=Math.trunc(z/1280),q=z%1280
     const all=((Math.trunc(p/4)*mag+(mag-1))*3+1)*8+4+p%4
     const raw=all*15360+Math.trunc(q/64)*768+Math.trunc(q%64/32)*384+q%32+352
     if(raw!==upper*15360+rawLow[loc]||raw>=len||raw<0)throw Error('下标不一致 '+[mag,a,d,L,loc])
     pairs++
   }
 }
 assert.equal(next,44*18*4)
}
// 核查按列取大值、按余量选列的顺序和各表先选列再取大值相符。
// 两表使用同一 k 和外部费用。这里用四位掩码遍历哪些列超过任意给定阈值。
let comparisons=0
for(let p=0;p<16;p++)for(let q=0;q<16;q++)for(const reserve of [0,1,99,100,199,200,201]){
 const used=1+(reserve===0?2:0)+(reserve>=100?4:0)+(reserve>=200?8:0)
 assert.equal(Boolean((p|q)&used),Boolean((p&used)||(q&used)))
 comparisons++
}
console.log(JSON.stringify({ids,finished:done.length,parametersOnly:plans.length,budgets,possible,masks,retained,profiles,locations:rawLow.length,pairs,comparisons}))

'use strict'
// 核对 finished.txt 实际命令的黑曜石顺序、两张终层表、阶段范围和可选装备。
// node check-end.cjs [日志目录] [--plans]。--plans 另验尚未列入清单的指定参数，
// 不把试验参数当成完成结果。此脚本不运行地图搜索，不依赖 GPU。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=fs.existsSync(path.join(__dirname,'board.h'))?__dirname:path.resolve(__dirname,'..')
const arg=process.argv.slice(2)
const logs=arg.find(x=>!x.startsWith('--'))||(['logs','../已完成日志'].map(x=>path.resolve(root,x)).find(x=>fs.existsSync(path.join(x,'catalog.txt'))))
const raw=name=>fs.readFileSync(path.resolve(root,name),'utf8').replace(/^\ufeff/,'').replaceAll('\r','').trim()
const src=name=>raw(name).replace(/\s/g,'')
const rows=txt=>txt.split('\n').filter(x=>x.trim()).map(x=>x.trim().split(/\s+/))
const cat=rows(raw(path.resolve(logs,'catalog.txt'))).filter(v=>v.length===7&&/^\d+$/.test(v[0])).map(v=>v.map(Number))
assert.equal(cat.length,983)
const done=rows(raw('finished.txt')),plans=[]
const samples={garnet:'GX',cobalt:'CB',plum:'PL',dew:'DW',mist:'MS',rain:'RN',scarlet:'SC',ruby:'RB',spray:'SY',ripple:'RI',opal:'OP',lake:'LK',coral:'CR',ford:'FD',tuna:'TU',fern:'FR',fjord:'FJ',reef:'RF',shale:'SH',sand:'SD',skiff:'SK',coast:'CS',strand:'ST',shoal:'SL',ferry:'FY'}
if(arg.includes('--plans'))for(const [id,label] of Object.entries(samples)){
 const fn='proof'+label+'.dat'
 if(!fs.existsSync(path.resolve(root,fn))||!fs.existsSync(path.resolve(root,id+'.cpp')))continue
 for(const [name,...params] of rows(raw(fn)))if(!done.some(r=>r[0]===name))plans.push([name,id,...params])
}
const wide=new Set(['oak','pine','ocpu','ecpu'])
const model=src('model2.h')
for(const line of [
 'a+=(q&1?3:0)-(q&2?1:0);d=max(0,d+(q&2?6:0)-(q&1?1:0));m=max(0,m+(q&2?20:0));int g=a-d;',
 'if(g<=0)return INF;', 'if(t==B)return max(0,59/g*a-m);',
 'if(t==T)return a<=5?INF:(99/(a-5))*10+2*m;',
 'if(t==W)return a<=8?INF:(179/(a-8))*max(0,28-d)+2*m;',
 'if(t==332)return a<=34?INF:max(0,339*max(0,34-d)-m);',
 'if(t==331)return a<=40?INF:max(0,2536-m);',
 'int c=fight(t,a,d,m,0);if(e&1)c=min(c,fight(t,a,d,m,1));if(e&2)c=min(c,fight(t,a,d,m,2));if(e==3)c=min(c,fight(t,a,d,m,3));return c;',
 'for(int t:{332,int(B),int(T),int(W),int(T),331})z+=best(t,a,d,m,e);return z;'
]) assert(model.includes(line.replace(/\s/g,'')),line)
function checkCode(id){
 const cpu=id.endsWith('cpu'),w=wide.has(id),cap=w?48:44,N=w?12:4
 const init=src(id+(cpu?'_init.h':'.cpp')),host=src(id+(cpu?'.cpp':'_host.h')),bd=src(id+'_board.h')
 const head=src(init.match(/#include"(\w+_core\.h)"/)[1]),dp=src(id+(cpu?'_layers.h':'.cu'))
 function has(f,...patterns){for(const p of patterns)assert(f.includes(p.replace(/\s/g,'')),id+' 缺少 '+p)}
 if(!cpu){
   assert(dp.endsWith(head),id+' GPU 定义与主文件不一致')
   has(bd,'gpu::setup("'+id+'.cu","ledger")')
 }
 has(host,'flavor=val(10,0);direction=1;groupN=1;','preK=min(khigh,bmax-2*imin);','ahi>'+cap,'rhigh>'+(N-1))
 has(init,'constexpr int DA=17, CA='+cap+', NM='+(N-1)+';',
      'if(t==G||t==T||t==W){if('+(w?'orderType==0&&':'')+'j==2)m=max(m,10*bmin-50);}else if(j<2)m=min({m,10*bmax+50*j,20*i+10*preK+50*j});')
 has(bd,'for(int e=0;e<4;e++)for(int red=0;red<=3;red++)for(int blue=0;blue<=2;blue++)for(int green=0;green<=3;green++){',
      'int z=best(t,a+1+red,2*d+blue,mg,e'+(w?'&gear':'')+');')
 if(head.includes('Vjewels=(front-ban)&(m.type[Red]|m.type[Blue]|m.type[Green]);')){
   has(bd,'int mg=i*20+obMod(j)+10*green;')
   has(head,'if(s.ap+(s.open&m.type[Red]).n()>=m.upperA||green>m.highK)return 0;',
       'if(s.phase<2&&(green>m.preK||2*max2(s.mp,m.lowI)+green>m.highB))return 0;')
 }else has(bd,'int mg=i*20+obMod(j)+(pure?0:min(green,j==2?khigh:preK)*10);',
       'if('+(w?'orderType==0&&':'')+'pure&&j==2)mg=max(mg,bmin*10-50);',
       'if(!pure&&j<2)mg=min(mg,10*bmax+50*j);',
       'if(red)z=min(z,int(pay[l+t-G-120]));if(blue)z=min(z,int(pay[l+t-G-40]));')
 has(init,'k.valid=j<2?i<=imax&&2*i<=bmax:i>=imin&&2*i+khigh>=bmin;k.terminal=10000;',
      'for(int A=alo;A<=hi;A++)for(int D=0;D<=68;D++)for(int i=max(imin,rlow);i<mag;i++)for(int k=klow;k<=khigh;k++)if(2*i+k>=bmin){',
      'for(int a=A-4;a<A;a++)for(int d=max(0,(D-1)/2);d<=D/2;d++)if(a+d+i<=67)for(int l=0;l<nl;l++){auto &z=fees[key(a,min(d,DA),i,'+(w?'end':'2')+',l)].terminal;z=min(z,4*(price+100*(a+d+i)));')
 has(bd,'for(int a=0;a<='+cap+';a++)for(int d=0;d<=34;d++)for(int i=0;i<='+ (N-1)+';i++){int z=3000;',
     'for(int A=max(alo,a+1);A<=min(ahi,a+4);A++)for(int D=2*d;D<=2*d+2;D++)for(int k=klow;k<=khigh;k++){if(2*i+k<bmin||i<imin)continue;',
     'map.last[a][d][i]=z;','map.limitA=alo;map.upperA=ahi;map.lowR=rlow;map.highR=rhigh;map.lowK=klow;map.highK=khigh;',
     'map.lowB=bmin;map.highB=bmax;map.lowI=imin;map.highI=imax;map.preK=preK;map.magicN=rhigh+1;')
 has(head,'short last['+(cap+1)+'][35]['+N+'];','return (((((((a*35+d)*'+N+'+i)*3+j)*4+eq)*4+r)*3+b)*4+k)*10;',
     'if(s.ap<34||s.mp<m.lowR||s.mp>m.highR)return false;return int(m.last[s.ap][s.dp][s.mp])+int(s.loss)+100*(67-strength(m,s.open))<=m.cost;',
     'if(s.phase<2?(s.mp>m.highI||2*s.mp>m.highB):(s.mp<m.lowI||2*s.mp+m.highK<m.lowB))return 50000;',
     'if(s.phase&&(s.mp<m.lowI||2*s.mp+min2(m.preK,3-cnt(m,s.open,Green))<m.lowB))continue;',
     'if(!s.phase&&((m.location==1&&p!=23)||(m.location==2&&p!=54)))continue;',
     'u.phase++;u.open=u.open|one(p);')
 if(w){
   has(host,'orderType=val(37,0);gear=val(38,3);','if(orderType){bmin=0;bmax=25;imin=0;imax=rhigh;preK=khigh;if(flavor)return 7;}')
   const ends='for(int end=orderType==3?0:orderType==2?1:2;end<=2;end++)'
   has(init,'int obMod(int j){if(orderType==3)return 50*j;if(orderType==2)return -100*j;return j==0?0:j==2?-50:orderType==1?-100:50;}',
     ends+'{int price=terminal(A,D,20*i+10*k+obMod(end),gear)-7440;','gear&(3-((locked&9)?2:0)-((locked&2)/2))')
   has(bd,ends+'z=min(z,100*(a+d+i)+terminal(A,D,20*i+10*k+obMod(end),gear)-7440);',
     'map.location=flavor;map.mode=orderType;map.noShield=gear==1;map.cost=LIM;',
     'if(orderType==0&&pure&&j==2)mg=max(mg,bmin*10-50);','best(t,a+1+red,2*d+blue,mg,e&gear)')
   has(head,'return !m.noShield&&!open.has(2)&&!(open&m.around[2]).any();','bool lock=!m.noShield&&',
     'sink.push(u);if(m.mode==3||(m.mode==2&&(s.phase||cnt(m,s.open,Stone)==2))){u.phase--;sink.push(u);}')
   has(dp,cpu?'if(c==0)initial=min(bad,fee.terminal':'if(!c)p=min(bad,f.terminal')
 }else{
   has(init,'int obMod(int j){return j==0?0:j==2?-50:direction<0?-100:50;}','int price=terminal(A,D,20*i+10*k-50,3)-7440;')
   has(bd,'z=min(z,100*(a+d+i)+terminal(A,D,20*i+10*k-50,3)-7440);',
     'int peak=pure?20*i+50:50+min(bmax*10,20*imax+10*preK);',
     'int down=pure?max(20*i-50,10*bmin-50):20*rhigh+10*khigh-50;',
     'for(int v=2*d;v<=2*d+1;v++){x=min(x,best(t,a+1,v,peak,3));y=min(y,best(t,a+1,v,down,3));}',
     'f.last=i<rlow?3000:map.last[a][d][i];if(a+1<ahi)f.last=min(f.last,cheap[idx+140].last);if(d<34)f.last=min(f.last,cheap[idx+4].last);if(i<rhigh)f.last=min(f.last,cheap[idx+1].last);')
   has(dp,cpu?'if(j==2&&c==0)initial=min(bad,fee.terminal':'if(!c&&j==2)p=min(bad,f.terminal')
 }
}
const solvers=[...new Set([...done,...plans].map(x=>x[1]))]
for(const id of solvers)checkCode(id)
const mod=[[0,50,-50],[0,-100,-50],[0,-100,-200],[0,50,100]]
const traces=[[]]
for(const p of [23,54])for(const u of [0,50,-100]){
 traces.push([[p,u]])
 for(const v of [0,50,-100])traces.push([[p,u],[77-p,v]])
}
assert.equal(traces.length,25)
const groups=[]
for(const seq of traces){
 const plus=seq.filter(x=>x[1]===50).length,minus=seq.filter(x=>x[1]===-100).length
 const order=plus&&minus?(seq[0][1]===50?0:1):minus?2:3
 let j=0,z=0,remain=2
 for(const [p,inc] of seq){
   if(!inc)assert(order===3||(order===2&&(j>0||remain===2)))
   else ++j
   remain--;z+=inc
   assert.equal(z,mod[order][j])
 }
 assert(j>=(order===3?0:order===2?1:2))
 groups.push({plus,minus,order,place:seq.length?(seq[0][0]===23?1:2):0,j,z})
}
// 终层逐战任选可用装备。只有装备集合外的选择不参与取小。
const cache=new Map()
function end(Q,A,D,M){
 const id=(((Q*72+A)*71+D)*100+(M+200)/10)
 if(cache.has(id))return cache.get(id)
 let r=Infinity,b=Infinity,t=Infinity,w=Infinity,l=Infinity
 for(let e=0;e<4;e++)if((e&Q)===e){
   const a=A+3*(e&1)-(e>>1),d=Math.max(0,D+6*(e>>1)-(e&1)),m=Math.max(0,M+20*(e>>1))
   if(a>34)r=Math.min(r,Math.max(0,339*Math.max(0,34-d)-m))
   if(a>d)b=Math.min(b,Math.max(0,(Math.ceil(60/(a-d))-1)*a-m))
   t=Math.min(t,(Math.ceil(100/(a-5))-1)*10+2*m)
   w=Math.min(w,(Math.ceil(180/(a-8))-1)*Math.max(0,28-d)+2*m)
   if(a>40)l=Math.min(l,2536-m)
 }
 const v=r+b+t+w+t+l
 cache.set(id,v)
 return v
}


// 在各命令参数下，分别按正向 map.last 和逆向终层报价的循环构造两张表，
// 再从一条真实路线的加点及宝石数出发，核查它的费用没有被抬高。
function verify(lines,tag) {
 const branches=new Set(),counts={}
 let paths=0,stages=0,terminal=0,feasible=0
 for(const [name,id,...params] of lines){
   const w=wide.has(id),options=params.map(Number),v=(n,d)=>options[n-1]??d
   const A0=v(4),A1=v(5),R0=v(6),R1=v(7),K0=v(8),K1=v(9),loc=v(10),order=v(37,0),Q=v(38,3)
   const b0=order?0:v(11),b1=order?25:v(12),i0=order?0:v(13),i1=order?R1:v(14)
   const preK=Math.min(K1,b1-2*i0),minJ=order===3?0:order===2?1:2
   assert(w||!order&&Q===3)
   assert(A0>=38&&A1<=(w?48:44)&&R1<=(w?11:3))
   assert(!order||!loc)
   if(order)assert(b0===0&&b1>=2*R1+3&&preK===K1)
   const ix=(p,d,r)=>(p*35+d)*(R1+1)+r
   const last=new Uint16Array(A1*35*(R1+1)).fill(3000)
   const fee=new Uint16Array(last.length*3).fill(10000)
   for(let p=A0-4;p<A1;p++)for(let d=0;d<=34;d++)for(let r=Math.max(i0,R0);r<=R1;r++)
   for(let A=Math.max(A0,p+1);A<=Math.min(A1,p+4);A++)for(let D=2*d;D<=2*d+2;D++)
   for(let k=K0;k<=K1;k++)if(2*r+k>=b0)for(let j=minJ;j<=2;j++){
     const at=ix(p,d,r),cost=100*(p+d+r)+end(Q,A,D,20*r+10*k+mod[order][j])-7440
     assert(cost>=0)
     last[at]=Math.min(last[at],cost)
   }
   for(let A=A0;A<=A1;A++)for(let D=0;D<=68;D++)for(let r=Math.max(i0,R0);r<=R1;r++)
   for(let k=K0;k<=K1;k++)if(2*r+k>=b0)for(let j=minJ;j<=2;j++){
     const F=end(Q,A,D,20*r+10*k+mod[order][j])-7440
     for(let p=A-4;p<A;p++)for(let d=Math.max(0,Math.trunc((D-1)/2));d<=Math.floor(D/2);d++)if(p+d+r<=67){
       const at=ix(p,Math.min(d,17),r)*3+j
       fee[at]=Math.min(fee[at],4*(100*(p+d+r)+F))
     }
   }
   for(const [q,A,r,k,plus,minus] of cat)if(Q===q&&A>=A0&&A<=A1&&r>=R0&&r<=R1&&k>=K0&&k<=K1){
     const ends=new Set()
     for(const g of groups)if(g.order===order&&g.plus===plus&&g.minus===minus&&(!loc||loc===g.place))
     for(let i=0;i<=(order?0:r);i++)for(let h=0;h<=(order?0:k);h++){
       if(!order&&(i<i0||i>i1||2*i+h<b0||2*i+h>b1))continue
       assert(2*r+k>=b0&&r>=i0)
       ends.add(g.j)
       branches.add([q,A,r,k,plus,minus,order,order?0:g.place,i,h].join('|'))
       paths++
       // t 为当时已加魔防点数，m 为已取绿宝石数，真实路线加点、拾取均单调。
       for(let j=0;j<=g.j;j++)for(let t=0;t<=r;t++)for(let m=0;m<=k;m++){
         if(!order&&(j<2?t>i||m>h:t<i||m<h))continue
         assert(j<2?t<=i1&&2*t<=b1:t>=i0&&2*t+K1>=b0)
         const base=20*t+mod[order][j],trueMagic=base+10*m
         const lower=(!order&&j===2)?Math.max(base,10*b0-50):base
         const upper=j<2?Math.min(base+10*Math.min(m,preK),10*b1+50*j):base+10*Math.min(m,K1)
         const free=j<2?Math.min(base+10*K1,10*b1+50*j,20*t+10*preK+50*j):base+10*K1
         assert(lower<=trueMagic&&upper>=trueMagic&&free>=trueMagic)
         if(!order&&j<2)assert(2*Math.max(t,i0)+m<=b1&&m<=preK)
         if(!w&&j===1)assert(50+Math.min(b1*10,20*i1+10*preK)>=trueMagic)
         if(!w&&j===2)assert(20*R1+10*K1-50>=trueMagic)
         stages++
       }
     }
     for(const j of ends)for(let red=0;red<=3;red++)for(let blue=0;blue<=2;blue++)
     for(let d=0;d<=67-r-(A-1-red);d++){
       const p=A-1-red,D=2*d+blue,M=20*r+10*k+50*plus-100*minus
       assert(p>=34&&p<A1&&d<=33&&D<=68)
       const actual=100*(p+d+r)+end(Q,A,D,M)-7440
       if(!Number.isFinite(actual))continue
       assert(actual>=100*r&&last[ix(p,d,r)]<=actual&&fee[3*ix(p,Math.min(d,17),r)+j]<=4*actual,name)
       terminal++
       if(actual<=1708)feasible++
     }
   }
   counts[id]=(counts[id]||0)+1
 }
 console.log(JSON.stringify({tag,lines:lines.length,counts,branches:branches.size,paths,stages,terminal,terminalAtMost1708:feasible}))
 return branches
}
const tested=verify(done,'finished')
if(plans.length) {
 const extra=verify(plans,'parameters only')
 console.log('distinct parameter branches including plans',new Set([...tested,...extra]).size)
}

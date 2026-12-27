#!/usr/bin/env node
'use strict';
/*
《生化研究所—单层》Ver 1.4.2 的终层与第三次自爆后验证。
运行 node bounds.cjs。只需 Node.js，无第三方依赖。
*/
const assert = require('node:assert/strict');
const gear = [[0,0,0],[3,-1,0],[-1,6,20],[2,5,20]];
// 裸属性 a,d,m；q 的位 0/1 分别表示有剑、有盾。按场次返回最低伤害。
const big=50000;
function cost(a,d,m,q) {
  const l=[big,big,big,big,big];
  for(let j=0;j<4;j++) if((j&q)===j) {
    const [pa,pd,pm]=gear[j], A=a+pa,D=Math.max(0,d+pd),M=Math.max(0,m+pm);
    if(A>34) l[0]=Math.min(l[0],Math.max(0,339*Math.max(0,34-D)-M));
    if(A>D) l[1]=Math.min(l[1],Math.max(0,Math.floor(59/(A-D))*A-M));
    if(A>5) l[2]=Math.min(l[2],10*Math.floor(99/(A-5))+2*M);
    if(A>8) l[3]=Math.min(l[3],Math.floor(179/(A-8))*Math.max(0,28-D)+2*M);
    if(A>40) l[4]=Math.min(l[4],Math.max(0,2536-M));
  }
  return [l[0],l[1],l[2],l[3],l[2],l[4]];
}
const sum=xs=>xs.reduce((a,b)=>a+b,0);
let checked=0,raw=0,good=0;
let best=Array.from({length:4},()=>Array(72).fill(Infinity));
for(let q=0;q<4;q++) for(let a=38;a<=71;a++) for(let d=0;d<=68;d++) for(let m=-200;m<=790;m+=10){
  raw++;
  const p=a-4+Math.max(0,Math.ceil((d-2)/2));
  if(p>67||m>130+20*(67-p))continue;
  checked++;
  const val=100*p+sum(cost(a,d,m,q))-4*Math.max(m,0);
  assert(val>=7440);
  best[q][a]=Math.min(best[q][a],val);
  if(val===7440)good++;
}
assert.equal(checked,275672);
assert.deepEqual(best[3].slice(38,43),[7440,7482,7585,7688,7791]);
assert.equal(Math.min(...best[3].slice(43)),7885);
assert.equal(Math.min(...best[1]),7863);
assert.deepEqual(cost(38,28,0,3),[0,164,20,0,20,2536]);
console.log({raw,checked,good,terminal:cost(38,28,0,3),prices:best[3].slice(38)});
// 后缀可用上下限。给足裸攻击、任意换装，忽略格子阻挡。用 50000 表示不破防。
function suffix(aMax){
 const min=[big,big,big,big,big,big];
 for(let a=21;a<=aMax;a++)for(let d=14;d<=68;d++)for(const [pa,pd,pm] of gear){
   let A=a+pa,D=d+pd,r=A-D;
   let v=[big,big,big,big,big,big];
   if(r>0) {
    v[0]=Math.floor(79/r)*r+2*pm;               // G，已减 100 魔防
    v[1]=Math.max(0,Math.floor(99/r)*r-pm);    // R，已减
    v[2]=Math.max(0,Math.floor(59/r)*A-pm);    // 黑魔球，已减
    v[3]=Math.max(0,Math.floor(199/r)*r-pm-100); // 自爆怪，未减
    v[4]=Math.max(0,Math.floor(199/r)*r-pm);   // 自爆怪，已减
   }
   v[5]=10*Math.floor(99/(A-5))+2*pm;         // 实验体，已减
   for(let i=0;i<v.length;i++)min[i]=Math.min(min[i],v[i]);
 }
 return min;
}
assert.deepEqual(suffix(39),[54,60,58,60,160,20]);
for(let a=40;a<=43;a++) {
 const [g,,,x,,t]=suffix(a);
 const floor=best[3][a]-7440+5*g+2*t+143;
 assert(floor>559);
}
assert(Math.min(...best[3].slice(44))-7440+143>559);
// 第三次自爆后 2 血目标下的预算
const left=9150-2-7440-1049-100;
assert.equal(left,559);
const allowance=left-5*54-2*20;
assert.equal(allowance,249);
assert(143+60+100>allowance);
assert(200+60>allowance&&143+200>allowance);
assert(143+60+60>allowance);
assert(100+100+43+5+5>allowance);
assert(125+125>allowance);
assert(225+Math.floor(126/2)>allowance);
console.log('OK 终层必要开销 ≥ 7440 + 4 × 非负裸魔防。视频第三次自爆后，2 血目标的剩余开销上限为',left,'。');

'use strict';
// 北部两只携带者都活着。域外并成一个点，非关键墙门和药水一概免费。
// 允许英雄飞往任意已开的格子。每飞一次也暂计一单位，最后统一扣还。
// 进格按 50 一单位，在重叠领域计二。杀掉第一只北部携带者之前做穷尽检查。
const assert=require('node:assert/strict');
const cells=[-1,0,1,2,3,4,13,15,17,26,27,28,29,30];
const adj=(i,j)=>Math.abs(i%13-j%13)+Math.abs((i/13|0)-(j/13|0))===1;
const bits={0:1,1:2,2:4,3:8,4:16,15:32};
const unit=i=>i<0?0:i%13===2?2:1;
function search(which, noflight=false) {
 // 0 为只限制红宝石和盾。1 再限制北绿，允许进出 (5,1)。2 连 (5,1) 也不能开。
 const bound=which===1?1:2;
 const edge=i=>i>=26||(which<2&&i===17)||(!which&&i===4);
 const dist=new Map(),q=[];
 function put(i,m,fly,c){
    for(let j of cells)if(bits[j]&&(i>=0?adj(i,j):edge(j)))m|=bits[j];
    let key=(i+1)*128+2*m+fly;
    if((dist.get(key)??Infinity)<=c)return;
    dist.set(key,c);q.push({i,m,fly,c,key});
 }
 put(-1,noflight?42:0,noflight?1:0,0);
 let ans=[99,99,99,99,99,99];
 for(let t=0;t<q.length;t++){
    const {i,m,fly,c,key}=q[t];if(c!==dist.get(key))continue;
    if(i>=0&&(adj(i,14)||adj(i,16))){
       let z=+(i===15);
       ans[z]=Math.min(ans[z],c);
       assert(c>=1+z);
       if(m&4){ans[2+z]=Math.min(ans[2+z],c);assert(c>=2+z);}
    }
    // 非北部携带者只能在区域外，或从 (2,2)、(4,2) 攻击。
    if((i<0||i===28||i===30)&&(m&(5+(which?16:0)))){
      // 若已挖 (2,1) 且还有飞，也允许未来用一次飞省两次进域费。
      const extra=+(!fly&&!!(m&32));
      ans[4+extra]=Math.min(ans[4+extra],c);
      assert(c>=bound+extra);
    }
    for(let j of cells)if(j!==i&&(!bits[j]||(bits[j]&m))){
       if(i<0?edge(j):j<0?edge(i):adj(i,j))put(j,m,fly,c+unit(j));
       if(!fly)put(j,m,1,c+1);
    }
 }
 console.log({which,noflight,states:dist.size,ans});
}
for(let i=0;i<3;i++){search(i);search(i,true);}


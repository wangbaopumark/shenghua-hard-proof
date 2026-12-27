const fs=require('fs'),path=require('path'),vm=require('vm');
const game=path.join(__dirname,'../../game/生化研究所2.9'),p=path.join(game,'project');
const load=name=>{let f=fs.readFileSync(path.join(p,name+'.js'),'utf8');return vm.runInNewContext('('+f.substring(f.indexOf('=')+1)+'\n)')};
const {map}=load('floors/MT0'),map1=load('floors/MT1').map,ids=load('maps'),mon=load('enemys'),items=load('items'),data=load('data');
const names={0:'.',1:'##',21:'k',27:'a',28:'d',29:'m',31:'r',32:'b',33:'g',35:'S',38:'Q',47:'p',50:'f',81:'|',89:'>>',201:'G',202:'R',203:'B',204:'X',213:'Z',214:'W',215:'H',216:'C',255:'T',334:'D',335:'o'};
if(require.main==module)console.log('   '+map[0].map((_,i)=>String(i).padStart(3)).join('')+'\n'+map.map((r,y)=>String(y).padStart(2)+' '+r.map(t=>names[t].padStart(3)).join('')).join('\n'));
module.exports={game,load,map,map1,ids,mon,items,data,names};

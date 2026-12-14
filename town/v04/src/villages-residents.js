// The original 19 positions also drive the villages' baked contact masks.
import {roadsidePlacements,dyes} from './roadlife-scenes.js';
import {errand} from './roadlife.js';
import {provisions} from './roadlife-goods.js';
import {shifts} from './district-centres.js';
export {roadsidePlacements};
const placement=["horunka","medai","town"];
export const residents=[
 ["apron",-2390.7005,2627.7827,8.312,-0.3428,1.746,1.1361],
 ["wicker",-2391.2565,2626.1836,8.312,2.9398,1.661,2.9074],
 ["verger",-2398.654,2650.0675,8.311,-1.585,1.743,1.1726],
 ["fish",2329.6352,2248.0368,8.834,-1.8874,1.7223,1.1945],
 ["damask",2327.2348,2248.9884,8.834,1.1161,1.7498,4.354],
 ["linen",2331.2945,2254.0927,8.834,-1.7888,1.7726,4.5346],
 ["apron",2333.3364,2261.877,8.834,-1.8655,1.7725,0.6603],
 ["weaver",2330.9157,2262.7758,8.834,1.1381,1.6671,3.8397],
 ["jar",2334.8574,2267.9615,8.834,-1.7674,1.7265,3.8403],
 ["apron",146.9782,8131.256,15.034,1.6862,1.6523,2.1345],
 ["damask",149.5269,8131.3922,15.034,4.6898,1.7002,5.7655],
 ["jar",144.7628,8145.104,15.034,1.6846,1.6852,0.1086],
 ["weaver",143.5253,8152.8138,15.034,1.7772,1.7265,6.0468],
 ["linen",145.9862,8153.4905,15.034,5.0568,1.683,4.1002],
 ["verger",141.1868,8166.3498,15.034,1.7938,1.6597,6.1063],
 ["wicker",178.0889,8143.3348,15.034,-1.3681,1.6873,4.3049],
 ["weaver",175.6255,8142.6671,15.034,1.9115,1.7035,2.3489],
 ["fish",175.8703,8157.2204,15.034,-1.3644,1.7243,2.5083],
 ["damask",173.4541,8171.2943,15.034,-1.3478,1.6329,4.505]
].map((a,i)=>{
 const [dx,dy]=shifts[placement[i<3?0:i<9?1:2]];
 a[1]+=dx;a[2]+=dy;return a;
});
export function populateVillages(data,walker){
 const pack=provisions(data);
 const actors=data.objects.filter(o=>o.k==='C01'),roster=new Map(actors.map(o=>[o.props.actor,o]));
 const basket=data.objects.find(o=>o.k==='C06'&&o.instances.some(p=>p[14]?.carry==='linen'));
 // Rebuilding from an already loaded catalogue must not duplicate anyone.
 for(const model of basket?[...actors,basket]:actors){
  const a=model.instances;
  let n=0;
  for(const instance of a){
   const meta=instance[14];
   if(meta?.district&&/^(Road \/ |Village [0-9]+ \/ )/.test(meta.parent||meta.name))continue;
   a[n++]=instance;
  }
  a.length=n;
 }
 const roadside=roadsidePlacements(walker);
 function add(row,name){
  const {x,y,z,turn,scale,phase,actor,tint,role}=row;
  const model=roster.get(actor);
  if(!model)return;
  const source=pose=>model.instances.find(p=>p[14]?.role===pose&&!p[14].district);
  const gait=role==='walk'&&source('walk');
  // The square solver would put a new 'walk' on an orbit around the clock.
  // Use its standing fallback and let the local route drive the walk sample.
  const template=source(role==='walk'?'wait':role)||(role==='counter'&&source('wait'));
  if(!template||(role==='walk'&&!gait))return;
  const p=template.slice(),beat=row.tempo??(5.013+(phase*1.38+scale)%2.52);
  p[0]=x;p[1]=y;p[2]=z;p[5]=Math.sin(turn*.5);p[6]=Math.cos(turn*.5);
  p[7]=p[8]=p[9]=scale;
  [p[10],p[11],p[12]]=dyes[tint];
  p[14]={...p[14],bind:[x,y,z,turn],beat,offset:phase,name,district:row.site,
   gesture:row.gesture||(role==='counter'?'sell':null),load:row.load,stop:row.stop};
  model.instances.push(p);
  if(row.load)pack(p);
  if(!gait)return;
  // The city sweep tests the 'walk' label. The district controller still
  // owns this gait and never puts it on a clock square orbit.
  if(row.site==='city')p[14].role='walk';
  const nearby=roadside.filter(a=>a.site===row.site&&!a.route);
  p[14].roadlife=errand(row,walker,gait[14].stride,nearby);
  if(actor!=='linen'||!basket)return;
  const trug=basket.instances.find(a=>a[14]?.parent===gait[14].name);
  if(!trug)return;
  const load=trug.slice();
  load[14]={...load[14],parent:name,district:row.site};
  basket.instances.push(load);
 }
 const vendors=new Set([3,5,6,9,12,14,15,17,18]);
 for(let i=0;i<residents.length;i++){
  const [actor,x,y,z,turn,scale,phase]=residents[i];
  const role=vendors.has(i)?'counter':'wait',tint=(5*i+3)%12;
  // Retain the surveyed horizontal positions used by collision. The old
  // blanket lift left a gap above bare earth and the thinner paving.
  const ground=walker?.ground?.(x,y);
  const paving=i<2||i===4 ? 0 : i===2 ? .014 : i<9 ? .012 : .023;
  const feet=Math.abs(z-ground)<.08?ground+paving:z;
  add({actor,x,y,z:feet,turn,scale,phase,tint,role,site:placement[i<3?0:i<9?1:2]},'Village '+i+' / '+actor);
 }
 for(const row of roadside)add(row,'Road / '+row.site+' / '+row.name);
 return roadside;
}

// Frames measured in the yard of the potter. Keep the centre of the
// splash pattern on the axle even if the stall is moved.
import {place} from './craft.js';

export const potterySite={x:456,y:408,yaw:.65253};
export const potteryStall=[8.571,-1.66,Math.PI/2+.14],potteryWheel=[6.236,3.503,.43];
export const potterFloor={...place(potterySite,...potteryStall),id:'field_potter'};
const turn=potteryStall[2],dx=potteryWheel[0]-potteryStall[0],dy=potteryWheel[1]-potteryStall[1];
const axleX=dx*Math.cos(turn)-dy*Math.sin(turn),axleY=dx*Math.sin(turn)+dy*Math.cos(turn);
// Stone dust under both the turning platform and the shop, light wear on
// the way out. Cross the end marks, so grass cannot grow up the joints.
export const potterSoil=[
 ...[-4.12,-3.50,-2.81,-2.16].map(v=>[.66,.91,.19,-6.88,v,-5.89,v,-4.84,v,-3.37,v,-2.42,v]),
 ...[-3.34,-2.47,-1.53,-.61].map(v=>[.784,.85,.095,-4.09,v,-3.12,v,-1.18,v,1.99,v,3.08,v,4.10,v]),
 [.93,.74,.16,-5.11,-3.45,-5.01,-1.98,-4.77,-.58,-5.1,.49],
 [.52,.68,.14,-4.76,-3.91,-4.03,-4.67,-3.38,-5.33,-2.19,-6.58]
];
const {sin,floor}=Math;
function rnd(n){const a=sin(n*12.654+52.83)*2844.353;return a-floor(a)}
const stone=['#a18d78','#a9957c','#ac9073','#a99983','#998777','#9d8978','#a5917d','#897d72'];
function flag(k,x0,y0,x1,y1,n){
 // The worker stands in a shallow worn area of the paving. Set the flags
 // nearly flush. Elsewhere the stones retain their thicker raised edges.
 const x=(x0+x1)*.5,y=(y0+y1)*.5,grip=Math.min(1,Math.max(0,(Math.hypot(x+4.86,y+3.70)-.62)*3));
 const h=.0036+grip*(.004+.005*rnd(n+57));
 const tone=['kilnFloor',stone[floor(rnd(n+425)*stone.length)]];
 const pts=[],fine=k.detail===2,tri=[];
 for(let j=0;j<4;j++){
  const u=j===1||j===2?-1:1,v=j<2?1:-1,t=n*9+j;
  const a=(u>0?x0:x1)+u*(.006+.009*rnd(11+t)),b=(v>0?y0:y1)+v*(.006+.009*rnd(99+t));
  const chip=.012+rnd(t*15)**4*.053;
  const p=[a+u*chip,b],q=[a,b+v*chip*(.5+.72*rnd(813+t))];
  if(fine)pts.push(...(u*v>0?[q,p]:[p,q]));
  else pts.push([a,b]);
 }
 const count=pts.length;
 const plane=(u,v)=>k.g(u,v)+h;
 const p=pts.map(([u,v])=>[u,v,plane(u,v)]),uv=p.map(([u,v])=>[u-axleX,v-axleY]);
 if(!fine){k.face(p,tone,uv);return}
 // Separate arrises, a dark cut edge bedded in the soil and no coplanar
 // layer of 'dirt' above the walking surface.
 const edge=p.map(([u,v,z])=>[u+.008*Math.sign(x-u),v+.008*Math.sign(y-v),z-(.006+.001*rnd(u+v))]);
 const base=edge.map(([u,v,z])=>[u,v,z-.029]);
 for(let i=0;i<count;i++){
  const j=(i+1)%count;
  k.face([base[i],base[j],edge[j],edge[i]],['basalt','#625748']);
  k.face([edge[i],edge[j],p[j],p[i]],['stone','#92806a']);
  tri.push(count,i,j);
 }
 p.push([x,y,plane(x,y)+.00042]);uv.push([x-axleX,y-axleY]);
 k.indexed(p,tone,uv,tri);
}
export function kilnYard(k){
 if(!k.mark)return;
 // Alternating half stones carry the coursing of the shop floor around
 // the corner. The two big jars sit on the earth at the back of the pad.
 for(let i=-2;i<5;i++){
  const y=-1.77+(i/9-.5)*3.726;
  const wide=i%2===0,x=wide?-3.461:-3.259;
  const count=wide?5:6,span=(i<0?-3.41:x)-(-6.04+.109*rnd(i+35));
  let last=i<0?-3.41:x;
  for(let j=1;j<=count;j++){
   const n=(i+2)*11+j;
   const next=last-span/count-(j===1&&!wide?-.116:j===count&&!wide?.116:0)+.038*(rnd(n+17)-.5);
   if(!((i===-2&&j===1)||(i===4&&j===count)))flag(k,next,y,last,y+.414,n);
   last=next;
  }
 }
}


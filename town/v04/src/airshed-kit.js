// Fieldwork of the northern clockmakers. Retain the two cloth dyes from
// the pennant bench and the clock's marine, bone and inlaid gold.
import {colors,lathe,line,hoop,sides,tau,lod,grade,strip} from './watermarks-kit.js';
export {lathe,line,hoop,sides,tau,lod,grade,strip};
const {cos,sin,floor}=Math;
export const m={...colors,
 enamel:['slate','#203b45'],marine:['verdigris','#2d515b'],grey:['slate','#737475'],
 chalk:['marble','#dbcdb0'],bone:['marble','#f4dfac'],fig:['slate','#444137'],
 sun:['gilt','#f5ca77'],hammer:['cast','#9b643d'],oxide:['verdigris','#50817a'],
 dry:['cedar','#957f62'],heart:['oak','#693e2b'],linen:['linen','#eed3a1'],
 tile:['plaster','#b25b3b'],kiln:['plaster','#803e28'],buff:['plaster','#dcaf7a'],
 glaze:['jewel','#2c7778'],shine:['jewel','#9ec8bb'],
 dew:['glass','#81b1ae'],loam:['basalt','#665543'],lichen:['moss','#80804a']};
export function noise(t){const v=sin(47.347*t+2.484)*32859.17;return v-floor(v)}

// Eroded fragments, down to the actual ground under each corner. These
// are flush paving and chips, kept below the height of a boot sole.
export function worn(k,x,y,a,b,turn,seed,mat=m.sand,h=.032){
 if(k.detail<2)return;
 const f=k.frame(x,y,0,turn),n=7+(seed%3);
 let prev;
 for(let i=0;i<=n;i++){
  const t=(i%n)*tau/n,u=seed*39+i%n;
  const X=a*cos(t)*(.764+.236*noise(u)),Y=b*sin(t)*(.804+.196*noise(u+7));
  const p=(l,z)=>[X*l,Y*l,f.g(X*l,Y*l)+z];
  const row=[p(1,-.073),p(.96,h*.51),p(.86,h*(.78+.19*noise(u+19)))];
  if(prev){
   f.face([prev[0],row[0],row[1],prev[1]],m.darkStone);
   f.face([prev[1],row[1],row[2],prev[2]],noise(u)>.83?m.grey:mat);
   f.face([prev[2],row[2],[0,0,f.g(0,0)+h]],mat);
  }
  prev=row;
 }
}
// A few dark chips, never a continuous line pointing the way to the site.
export function grit(k,x,y,rx,ry,seed,count=11){
 if(k.detail!==2)return;
 for(let i=0;i<count;i++){
  const t=seed+19*i,a=2.39996*t,r=.32+.68*noise(t),u=x+cos(a)*rx*r,v=y+sin(a)*ry*r;
  const s=.026+.065*noise(t+101);
  worn(k,u,v,s,s*.69,t,t,[m.darkStone,m.grey,m.loam,m.sand][i%4],.011+s*.21);
 }
}
// Tight helical turns and the crossed ends over a timber or a binding.
export function bind(k,x,y,z,r,h,turns=4,col=m.hemp,axis='z',phase=0){
 if(k.detail===0)return;
 const g=k.frame(x,y,z),w=h/(2*turns),steps=turns*14;
 if(k.detail===1){
  if(axis==='z')g.post(0,0,0,h,r+w,col,7);
  else g.rod([0,0,0],[h,0,0],r+w,col,7);
  return;
 }
 function p(a,d,R=r){
  const u=R*cos(phase+a),v=R*sin(phase+a);
  return axis==='z'?[u,v,d]:[d,u,v];
 }
 line(g,Array.from({length:steps+1},(_,i)=>p(tau*i/14,w+(h-w*2)*i/steps)),w*.978,col,5);
 for(const s of sides)line(g,[p(-1.97,.021*h),p(-1.85+s*.13,h*.33,r+1.71*w),p(-1.76+s*.64,h*.89,r+w*1.62),p(-1.71+s*.74,h)],w*.82,m.cord,5);
}
// Small pins have an iron washer, cut slot and an occasional off-centre blow.
export function rivet(k,x,y,z,r,axis='y',mat=m.brass){
 if(k.detail!==2)return;
 const end=(s,t=0)=>axis==='z'?[x+t,y,z+s]:[x+t,y-s,z];
 k.rod(end(-r*.49),end(.24*r),r*1.23,m.brown,8);
 k.rod(end(.23*r),end(.64*r),r,mat,8,r*.77);
 k.beam(end(r*.645,-r*.62),end(r*.645,r*.62),.17*r,.13*r,m.iron);
}

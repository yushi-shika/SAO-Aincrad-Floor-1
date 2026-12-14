// The overlap between rain tiles creates three little ledges. A wet
// thread at the lip cannot begin inside the ceramic. The bottom of the
// strand, free surface and end of the last channel share this section.
const {hypot,sqrt}=Math;
export const pitchLine=y=>.771+.314*y;
const radius=.173,inner=radius-.021,depth=.112*inner/radius;
const start=1.338,step=.378,len=.469,lap=.035,lip=start-3*step-len;
const height=(j,y)=>pitchLine(y)+lap*(start-j*step-y)/len-depth;
export const mouthRadius=.0065;
export const mouth=[0,lip,height(3,lip)+mouthRadius+.0006];
export const spillY=-.315,stage=.402;
export const exitSpeed=(mouth[1]-spillY)/sqrt(2*(mouth[2]-stage)/9.807);
// In this chart, u=0 is always the release point, even for the far
// mesh. Downstream is +u. The offset tags this centimetre-wide runnel.
export const filmTag=64;

export function filmProfile(tier){
 const pts=[];
 const line=(y,z,w)=>pts.push({y,z,w});
 if(!tier){
  line(start-.06,pitchLine(start-.06)-depth+.008,.014);
 }else for(let j=0;j<4;j++){
  const y=start-step*j, end=y-len;
  if(j===0)line(y-.06,height(j,y-.06)+.0044,.012);
  else{
   // Roll over the rounded lip with a short freely falling arc.
   const prev=pts.at(-1),drop=prev.z-height(j,prev.y)-.0046;
   const gravity=9.807,m=.314-lap/len;
   const speed=exitSpeed, slope=speed*m;
   const dt=(slope+sqrt(slope*slope+2*gravity*drop))/gravity;
   const n=tier===2?7:3;
   for(let i=1;i<=n;i++){
    const t=dt*i/n;
    line(prev.y-t*speed,prev.z-.5*gravity*t*t,.009+.005*(t/dt)**3);
   }
  }
  if(tier===2){
   const p=pts.at(-1);
   for(let i=1;i<6;i++){
    const u=i/6,r=(1-u)*p.y+u*end;
    line(r,height(j,r)+.0047+.0007*Math.sin(j*1.7+u*6.28),.016+.002*Math.cos(9.*u+1.34*j));
   }
  }
  if(j!==3)line(end,height(j,end)+.006,.009);
 }
 line(lip,mouth[2],.009);
 let u=0;
 for(let i=pts.length-1;i>=0;i--){
  const p=pts[i],q=pts[i+1];
  if(q)u-=hypot(q.y-p.y,q.z-p.z);
  p.u=u;
 }
 return pts;
}
export function wetTiles(k){
 const p=filmProfile(k.detail);
 const ridge=(q,s)=>[s*q.w,q.y,q.z], chart=(q,s)=>[q.u,filmTag+s*q.w];
 const m=['runnel','#59857f'];
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i];
  k.face([ridge(a,-1),ridge(b,-1),ridge(b,1),ridge(a,1)],m,
         [chart(a,-1),chart(b,-1),chart(b,1),chart(a,1)]);
 }
}


// The shallow water in the seed bed is registered at the same height as
// the landing of the outflow. The soil height varies with the live terrain.
export const drainStart=[0,-1.112,.1699], drainEnd=-1.173;
export const soakDepth=.00175;
export const measuredSoak=.085967959;
export function drainArc(top=measuredSoak){
 const advance=drainStart[1]-drainEnd;
 const fall=drainStart[2]-top;
 const sweep=fall-.48*advance,dt=sqrt(2*sweep/9.807);
 const speed=advance*hypot(1,.48)/dt;
 const r=mouthRadius*sqrt(exitSpeed/speed);
 return {from:drainStart,to:[0,drainEnd,top],r,sweep,dt,speed};
}


// Only the selected short ramble is drawn. The main atlas and its street
// solver know nothing about the routes through grass or beneath a tree.
import {paths} from './itinerary-trails.js';
import {steering} from './itinerary-drive.js';
const {sin,cos,PI,abs,min,max,atan2,hypot}=Math,rad=PI/180;
const wrap=a=>atan2(sin(a),cos(a));
const clip=u=>min(1,max(0,u));
const smooth=u=>{u=clip(u);return u*u*(3.-2.*u)};
export const trails=paths.map(r=>{
 const at=[0],pts=r.pts;
 for(let i=1;i<pts.length;i++)at.push(at[i-1]+hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 return {...r,at,d:at.at(-1),region:'ramble'};
});
export const trailFromKey=id=>trails.find(r=>id===r.id);

// Orthogonal projection onto the measured route. The first point in the
// path sent to the controller is the projection, never the visitor's feet.
// Ordinary steering controls translation. The head can glance at a sheep
// without turning the feet off the path or clipping the inside of a bend.
export function locateTrail(p,r){
 const {pts,at}=r;
 let gap=Infinity,m=0,x=0,y=0,k=1;
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clip(((p.x-a[0])*dx+(p.y-a[1])*dy)/(dx*dx+dy*dy));
  const u=a[0]+dx*t,v=a[1]+dy*t;
  const dist=(p.x-u)**2+(p.y-v)**2;
  if(dist<=gap){gap=dist;m=at[i-1]+(at[i]-at[i-1])*t;x=u;y=v;k=i}
 }
 return {m,x,y,k,gap:Math.sqrt(gap),d:r.d-m};
}
export function tourGuide(p,r,loc){
 const {m,x,y,k,gap,d}=loc;
 const last=r.pts.at(-1),end=hypot(last[0]-p.x,last[1]-p.y);
 const pts=[[x,y],...r.pts.slice(k,k+13)];
 if(gap>1.16)pts.unshift([p.x,p.y]);
 return {pts,d:d+(gap>1.16?gap:0),gap,m,left:d+gap,end};
}
export function tourDirection(p,r,guide,reduced,automatic=true){
 if(guide.end<.146){
  if(reduced||!automatic)return null;
  // After walking under a fallen tree the last view is over the shoulder.
  // Remain stationary while looking, and allow any manual input to cancel.
  const look=r.end[0]*rad,pitch=r.end[1]*rad;
  if(abs(wrap(look-p.yaw))<.035&&abs(pitch-p.pitch)<.03)return null;
  return {yaw:look,look,pitch,speed:0,distance:0,stop:0,turning:true};
 }
 const a=steering(p,guide);
 if(!a)return null;
 if(guide.d<.57){
  const [x,y]=r.pts.at(-1);
  a.yaw=atan2(x-p.x,y-p.y);a.distance=a.stop=guide.end;
 }
 if(!automatic)return a;
 let weight=0,look=a.yaw,pitch=-.043,slow=0;
 if(!reduced){
  const m=guide.m;
  // Start from the authored eye, blend to the walk and let the scene
  // ahead win again between successive looks. No camera jumps or stops.
  let w=1-smooth(m/5.2);
  let change=wrap(r.yaw-a.yaw)*w,lift=(r.pitch-pitch)*w;
  weight=w;
  for(const [index,y,h] of r.looks){
   const span=min(5.96,max(2.98,(r.at[index+1]-r.at[index-1])*.59));
   const t=abs(m-r.at[index]+.38)/span;
   if(t>=1)continue;
   w=1-smooth(t);
   weight+=w;change+=w*wrap(y*rad-a.yaw);lift+=w*(h*rad+.043);
   slow=max(slow,w*min(1,abs(wrap(y*rad-a.yaw))/.65));
  }
  look+=max(-.831,min(.831,change/max(1,weight)));
  pitch+=lift/max(1,weight);
  // End on the landmark. Leave the big, optional turn until stopped.
  if(abs(wrap(r.end[0]*rad-a.yaw))<1.02){
   const v=1-smooth(guide.d/4.2);
   look+=v*wrap(r.end[0]*rad-look);
   pitch+=v*(r.end[1]*rad-pitch);
  }
 }
 return {...a,look,pitch,speed:1.82-.56*slow};
}


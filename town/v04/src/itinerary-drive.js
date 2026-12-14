import {straight} from './traverse.js';

const {min,max,atan2,hypot}=Math;

// The steering cursor is read before each movement. Distance values are
// in metres. The walker's normal collision and velocity integrator remains
// authoritative for every step, including stops on the last approach.
function street(p,{pts,d}){
 const a=pts[1],first=hypot(a[0]-p.x,a[1]-p.y);
 const stop=max(first,d-hypot(pts[0][0]-a[0],pts[0][1]-a[1])+first);
 let x=a[0],y=a[1],distance=first;
 // Only round a street corner when the full-width body can get there.
 // This prevents cutting through columns and benches at the clock tower.
 if(first<.93&&pts.length>2){
  const b=pts[2],dx=b[0]-x,dy=b[1]-y,len=hypot(dx,dy);
  // A fresh grid anchor can lie just behind the visitor on the outgoing
  // leg. Keep the aim ahead of their projection on that leg. Otherwise
  // the target flips sides every time the first distance crosses 48 cm.
  const projection=((p.x-x)*dx+(p.y-y)*dy)/max(.001,len);
  const k=min(1,max(.97-first,projection+.28)/max(.001,len));
  const u=x+dx*k,v=y+dy*k;
  if(straight(p.x,p.y,u,v,.018)||first<.14&&straight(p.x,p.y,u,v)){
   x=u;y=v;
   if(first<.24)distance=first+len;
  }
 }
 return {yaw:atan2(x-p.x,y-p.y),distance,stop};
}
function fields(p,{pts,d}){
 // Do not steer back to a sample already passed between route updates.
 let best=Infinity,index=1,progress=0,travelled=0,x=pts[0][0],y=pts[0][1];
 for(let i=1;i<pts.length&&travelled<8;i++){
  const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1];
  const len=hypot(dx,dy);
  if(len<1e-6)continue;
  const t=max(0,min(1,((p.x-a[0])*dx+(p.y-a[1])*dy)/(len*len)));
  const u=a[0]+dx*t,v=a[1]+dy*t;
  const delta=(u-p.x)**2+(v-p.y)**2;
  if(delta<=best){
   x=u;y=v;progress=travelled+t*len;best=delta;index=i;
  }
  travelled+=len;
 }
 const stop=max(0,d-progress)+Math.sqrt(best);
 let distance=stop,along=0,look=4.35;
 for(let i=index;i<pts.length-1&&along<20;i++){
  const a=pts[i-1],b=pts[i],c=pts[i+1];
  const u=b[0]-a[0],v=b[1]-a[1],s=c[0]-b[0],t=c[1]-b[1];
  along+=i===index?hypot(b[0]-x,b[1]-y):hypot(u,v);
  const dot=(s*u+t*v)/max(.0000001,hypot(u,v)*hypot(s,t));
  if(dot<.987&&along>.05){
   distance=along;
   // At an acute junction the outgoing arm runs back alongside the
   // incoming arm. Ease into its mouth before looking down the new road.
   if(dot<.82)look=min(look,along+(dot<-.35 ? .14 : .68));
   break;
  }
 }
 for(let i=index;i<pts.length;i++){
  const q=pts[i],u=q[0]-x,v=q[1]-y,len=hypot(u,v);
  if(len>look){x+=u*look/len;y+=v*look/len;break}
  x=q[0];y=q[1];look-=len;
 }
 return {yaw:atan2(x-p.x,y-p.y),distance,stop};
}
export function steering(p,guide){
 if(!guide||guide.pts.length<2)return null;
 return guide.street?street(p,guide):fields(p,guide);
}


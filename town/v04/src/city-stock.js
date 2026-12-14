// The measured F04 stalls share the same twelve slots as the counter
// contact atlas, the shop calendar and the three lamps under each roof.
// The baked props come from several asset groups. Assign their origins
// once, while no one is moving, and only visit the affected slots later.
import {stalls} from './city-fold-sites.js';
const loose=new Set(['S05','S06','S11','S12','S13','S14','G01','G02','G06','G07']);
export function cityStock(objects){
 const rows=stalls.map(()=>[]);
 for(const item of objects){
  // 248 is the balance. All the other S09s, including the floor, stay.
  if(!loose.has(item.k)&&!(item.k==='S09'&&item.id===248))continue;
  const [x,y]=item.base;
  if(Math.abs(x)<49||Math.abs(x)>61||Math.abs(y)>24)continue;
  let best=-1,r2=3.6**2;
  for(const s of stalls){
   const dx=x-s.pose[0],dy=y-s.pose[1],d2=dx*dx+dy*dy;
   if(d2<r2){r2=d2;best=s.n}
  }
  if(best<0)continue;
  rows[best].push(item);
  // Leave a low fan of bedding plants where the florist meets a
  // customer. Keep taller stems, pots and shelf flowers to either side.
  // Scale around the existing root; the contact print does not move.
  if(best>=8&&(item.k==='G06'||item.k==='G07')){
   const p=stalls[best].pose,dx=x-p[0],dy=y-p[1];
   const c=1-2*p[5]*p[5],s=2*p[5]*p[6];
   const station=dx*c+dy*s;
   if(dy*c-dx*s<-.42&&Math.abs(station)<1.72){
    const at=best%2?-.53:.372;
    const t=Math.min(1,Math.max(0,(Math.abs(station-at)-.16)/.94));
    const span=.51+.49*t*t*(3-2*t);
    item.pose[8]*=.61+.39*span;
    item.pose[9]*=.61+.39*span;
    item.pose[10]*=span;
   }
  }
 }
 let mask=0;
 function sync(closed){
  let next=0;
  for(let n=0;n<rows.length;n++)if(closed('city',n))next|=1<<n;
  const change=mask^next;
  for(let n=0;n<rows.length;n++)if(change&(1<<n)){
   const shut=!!(next&(1<<n));
   for(const item of rows[n])item.away=shut;
  }
  mask=next;
  return change;
 }
 return {sync,get mask(){return mask}};
}


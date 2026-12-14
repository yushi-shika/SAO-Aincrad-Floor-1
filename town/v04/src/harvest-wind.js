// Off-road work. A tied bundle moves about its knot, a herb bed about the
// individual roots. Use the same south-westerly gust as the nearby grass.
// Only the bounded vertex ranges marked in the drawing are uploaded.
import * as T from '../../../work/node_modules/three/build/three.module.js';
const {min,max,sin}=Math;
export function harvestWind(part,geo,stage,site){
 if(stage!==2||!part.motions?.some(r=>r.kind==='bed'))return null;
 const pos=geo.getAttribute('position'),records=part.motions.filter(r=>r.kind==='bed');
 pos.setUsage(T.DynamicDrawUsage);
 const begin=records[0].start*3,end=records.at(-1).end*3,buf=pos.array;
 let spans=null,last=-100,alive=false;
 function prep({start,end,pivot,hinge}){
  const [x,y,z]=pivot;
  const head=start*3,tail=end*3,src=buf.slice(head,tail);
  const factor=new Float32Array(src.length/3);
  for(let i=0;i<src.length;i+=3){
   const dz=src[i+2]-z;
   factor[i/3]=hinge?min(0,dz+.013):max(0,dz-.039)**1.74;
  }
  const X=site.x+x,Y=site.y+y;
  const phase=X*.391+Y*.173;
  const press=X*.218+Y*.116;
  const flow=X*.227+Y*.301;
  const jostle=Y*.814;
  return function tick(t,amount){
   if(!amount){buf.set(src,head);return}
   const pulse=t*1.558+phase;
   const gust=sin(1.22*t+press);
   const drift=sin(t*1.173+flow+.712*gust);
   const wave=max(0,drift)*(.597+.403*gust);
   const swing=.078+.154*wave;
   const breeze=.074*(sin(pulse)+.61*gust)+swing*(.588+.374*drift+.122*sin(3.237*t+jostle));
   // Root flex takes the gust first. Gravity damps the slower hanging heads.
   const dx=amount*(hinge?-.296*(breeze+.043*sin(t*3.3+phase)):.559*breeze);
   const dy=.44*dx;
   const dz=(hinge?-.5:-.63)*(dx*dx+dy*dy);
   for(let i=0,j=head,h=0;j<tail;i+=3,j+=3,h++){
    const f=factor[h];
    buf[j]=src[i]+f*dx;
    buf[j+1]=src[i+1]+f*dy;
    buf[j+2]=src[i+2]+f*dz;
   }
  };
 }
 return (t,r,mobile)=>{
  const fade=min(1,max(0,(r-(mobile?15:26))/(mobile?17:22)));
  const weight=1-fade*fade*(3-2*fade);
  if(!weight&&!alive)return false;
  if(alive&&weight&&t>=last&&t-last<.85/(mobile?30:60))return true;
  last=t;
  if(!spans)spans=records.map(prep);
  for(const tick of spans)tick(t,weight);
  pos.clearUpdateRanges();pos.addUpdateRange(begin,end-begin);
  pos.needsUpdate=true;alive=!!weight;
  return true;
 };
}


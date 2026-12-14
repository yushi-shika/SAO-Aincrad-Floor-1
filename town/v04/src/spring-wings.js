import {rail,sweep,unit,minus,cross,offset} from './spring-carving.js';
const {sin,cos,PI}=Math;
const rim=['gilt','#f4cd7a'],jet=['verdigris','#215960'];
const colours=[
 [['verdigris','#2b6873'],['verdigris','#34787e'],['verdigris','#316977']],
 [['alabaster','#92bdb4'],['alabaster','#78aea8'],['alabaster','#99c3bd']],
 [['alabaster','#f4ebd1'],['alabaster','#ece8d6'],['alabaster','#f8edd7']]
];
const curved={carved:true};
// A high wrist on the leading edge, long primaries, and a lower
// sweep of shorter feathers over the tail. The far wing opens first.
function contour(s,t,f){
 const a=sin(t*PI),front=1-t;
 const root=[s*(.145+.018*a),-.238+.63*t,1.085-.115*t];
 const bow=[s*(.79+.125*a-.149*t),-.43+1.135*t,1.829-.836*t+.032*s];
 const tip=[s*(.938+.876*sin(t*2.95)+.188*t),-.146+1.341*t+.055*s,2.167-.94*t+.252*a+.031*s];
 const q=1-f;
 return tip.map((p,j)=>root[j]*q*q+2*bow[j]*q*f+p*f*f);
}

function feather(k,s,t,layer,w,j){
 const high=k.detail===2;
 const span=[1,.746,.491][layer]-.039*(.5+.5*cos(j*2.39+layer));
 const base=[.145,.054,.005][layer];
 const profile=high?[0,.19,.46,.74,.894,.969,1]:[0,.51,.85,1];
 const silhouette=high?[.43,.75,1,.937,.69,.392,.035]:[.51,1,.897,.044];
 const depth=[.041,.044,.048][layer];
 const loc=(u)=>{
  const v=base+u*(span-base);
  const p=contour(s,t,v);
  p[1]-=.015*layer+(.055*layer+.009*sin(6*t+layer))*sin(PI*.74*u);
  p[2]+=.014*layer+.014*sin(u*PI);
  return p;
 };
 const guide=unit(minus(contour(s,t+.02,span),contour(s,t-.02,span)));
 const path=profile.map((u,i)=>{
  const a=silhouette[i];
  return [...loc(u),w*a,depth*(.045+.955*a)];
 });
 const material=colours[layer][j%3];
 sweep(k,path,material,high?8:6,guide,curved);
 if(!high||layer===2)return;
 // Inlaid wire along the raised keel, ending just shy of the point.
 const line=[];
 for(let i=0;i<path.length-1;i++){
  const dir=unit(minus(path[i+1],path[Math.max(0,i-1)]));
  const n=unit(cross(dir,guide));
  const p=offset(path[i],n,(n[1]<0?1:-1)*path[i][4]*1.33);
  line.push([...p,(layer?.006:.008)*(1-.57*profile[i])]);
 }
 sweep(k,line,(j%4===0||layer===1)?rim:jet,5,guide);
}
export function heronWings(k){
 const high=k.detail===2;
 for(const s of [-1,1]){
  const guide=[0,.83,-.56];
  // A continuous shoulder under the feather rows keeps the wing
  // attached to the back at an oblique angle.
  const arm=[[.07*s,.02,1.02,.217,.132],[.28*s,.086,1.112,.339,.174],
   [.47*s,.13,1.242,.377,.137],[.679*s,.13,1.339,.409,.103],
   [.90*s,.245,1.48,.446,.066],[1.13*s,.349,1.575,.246,.022],
   [1.24*s,.42,1.634,.025,.011]];
  sweep(k,rail(arm,high?2:1),['verdigris','#28565a'],high?14:8,guide);
  for(let l=0;l<(high?3:2);l++){
   const count=(high?[14,12,10]:[10,7])[l];
   for(let i=0;i<count;i++){
    const t=(i+.35)/(count-.28);
    const w=[1.52,1.14,.864][l]*(.91+.41*sin(t*3.14))/count;
    feather(k,s,t,l,w,i);
   }
  }
 }
}


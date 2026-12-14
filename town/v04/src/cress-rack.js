import {random,willow,bark,cut,hemp,cord} from './grazing-work.js';
import {sprig} from './cress-leaves.js';
import {sweep} from './spring-carving.js';
const {sin,cos}=Math;
const brass=['brass','#9e723f'],cane=['wood','#a27a48'];
const greens=['#aac067','#8fa655','#8eb553','#718f38','#88a044'].map(s=>['leaves',s]);
const heart=['leaves','#d6da95'];

function lath(k,x,m,s){
 const p=k.frame(x,0,.714),b=.049,d=.756;
 if(k.detail===1){p.box(0,0,-.027,b*2,d*2,.027,m);return}
 const corners=[[-b+.004,-.027],[b-.004,-.027],[b,-.023],[b,-.004],[b-.005,0],[-b+.005,0],[-b,-.004],[-b,-.023]];
 const start=corners.map(([x,z])=>[x,-d+.002*sin(s)+x*.07,z]),end=corners.map(([x,z])=>[x,d+.004*cos(s)+x*.04,z]);
 p.face(start,bark);p.face(end.slice().reverse(),bark);
 for(let j=0;j<8;j++){
  const h=(j+1)%8;
  p.face([start[j],end[j],end[h],start[h]],j===4?m:j===1||j===7?bark:cane);
 }
 for(const j of [-1,1]){
  p.post(0,.593*j,-.035,.036,.008,brass,8,.007);
  p.face([[-.013,.663*j,.0007],[-.017,.748*j,.0007],[-.012,.745*j,.0007]],bark);
 }
}
export function drainingRack(k){
 if(!k.mark||!k.detail)return;
 for(let j=0;j<5;j++)lath(k,.553+j*.104,j%2?willow:cut,j);
 for(const s of [-1,1])k.box(.761,.593*s,.648,.521,.033,.043,bark);
 const rand=random(942);
 let i=0;
 for(let j=0;j<(k.detail===2?4:2);j++){
  for(let k0=0;k0<7-j;k0++){
   const u=(k0-(6-j)*.5)*.0117;
   const x=.765+u,z=.7196+.0099*j;
   const start=[x+u*.64-.049+.007*cos(i),-.416-.182*rand(),z];
   const rise=k.detail===2?.0056:0;
   const at=[x,-.145,z+rise];
   const end=[x+u*1.457+.096+.041*rand(),.17+.187*rand(),z+.012+rand()*.024];
   const stem=[start,[x+.23*u-.023,-.276,z],at];
   // A gradual fan from the cinched neck. Longer stems ease out of
   // the shared bundle earlier, so they never kink along a common line.
   const skew=.006*sin(i*7.536)+.006*cos(j);
   const slices=k.detail===2?7:2;
   for(let h=1;h<=slices;h++){
    const t=h/slices,s=sin(3.14159*t),p=at.map((v,m)=>v+(end[m]-v)*t);
    p[0]-=s*(.019+u*.33+skew);
    p[2]=z+rise*(1-t)+.003*s+(end[2]-z)*t*t;
    stem.push(p);
   }
   sweep(k,stem.map((p,t)=>[...p,.0056-.0015*Math.max(0,(t-2)/slices)**2]),greens[i%5],k.detail===2?7:4);
   if(k.detail===2){
    k.rod(start,[start[0]-.0003,start[1]-.0014,z],.0042,heart,7);
    sprig(k,...end,.107+rand()*.103,1.399+.72*rand(),i+187,false,true);
   }else if(i%2===0)sprig(k,...end,.186,1.712,i+87,false,true);
   i++;
  }
 }
 if(k.detail===2){
  // Two turns under the stems, a cinched knot and two frayed ends.
  for(const u of [-.014,.014]){
   const tie=[[-.035,.71795],[.035,.71795],[.041,.72],[.044,.725],[.043,.731],
    [.026,.759],[.022,.763],[.016,.7642],[-.016,.7642],[-.022,.763],[-.026,.759],
    [-.043,.731],[-.044,.725],[-.041,.72]].map(([a,b])=>[.765+a+u*.147,-.145+u,b]);
   cord(k,tie,.0039,hemp,6,true);
  }
  k.ellipsoid(.776,-.142,.768,.012,.021,.008,hemp,12,6,.33);
  for(const s of [-1,1]){
   const tip=[.856+s*.016,-.114+s*.046,.718];
   cord(k,[[.775,-.146,.767],[.793,-.149+.008*s,.765],[.804,-.147+.013*s,.751],[.816,-.133+.024*s,.728],[.826,-.122+.031*s,.719],tip],.0038,hemp,6);
   for(let j=-1;j<=1;j++)k.rod(tip,[tip[0]+.014,tip[1]+.004*j,.715],.0013,hemp,3,.0005);
  }
 }
}


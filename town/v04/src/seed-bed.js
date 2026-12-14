// Young chard at the foot of the cistern. The outer leaves fall away
// from the crown while the youngest pair are still folded together.
import {noise} from './airshed-kit.js';
import {sweep,minus,cross,unit} from './spring-carving.js';
import {drainEnd,soakDepth} from './rain-tiles.js';
const {min,max,hypot,cos,sin,PI,round}=Math;
const shades=[[88,123,46],[86,120,56],[71,122,58],[95,131,49],[69,104,53]];
const fineArc=[0,.12,.235,.35,.44,.53,.615,.708,.794,.862,.921,.974,1];
const map=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const mat=['leaves','#647b30'];
const midrib=['leaves','#89a158'],stem=['leaves','#8c9a43'];

// Six slightly staggered crowns, with a clear route from the drain to
// the surface. Keep the coarse silhouette and roots on the same ground.
export function bedCrops(){
 const rows=[];
 for(let i=-1;i<=1;i++)for(const s of [-1,1]){
  const q=i+6+5*s;
  let x=i*.374+.044*noise(q),y=-1.485+s*.196+.046*noise(q+14);
  let scale=.74+.217*noise(87+q);
  if(q===10){x=-.385;y=-1.234;}
  if(q===11){x=-.083;y=-1.411;scale=.669;}
  if(q===1){x=.035;y=-1.728;}
  rows.push([x,y,q,scale]);
 }
 return rows;
}
export function sow(k,h){
 const crops=bedCrops();
 const pts=[],N=[],T=[],C=[];
 const nx=[5,20,58][k.detail],ny=[4,16,45][k.detail],stride=nx+1;
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const a=pts.length;
  const u=i+(i===0||i===nx?0:.57*(noise(a+14)-.5));
  const v=j+(j===0||j===ny?0:.57*(noise(a+54)-.5));
  const x=1.17*(u/nx-.5),y=-1.471+.927*(v/ny-.5);
  const fromPool=hypot(x,(y-drainEnd)/.91);
  const nearRoot=Math.min(...crops.map(([dx,dy])=>hypot(x-dx,y-dy)));
  const occlusion=1.-min(1.,nearRoot*9.)**.61;
  const furrow=sin(25*x+.048*sin(53*y));
  const dry=min(1.,max(0.,(fromPool-.064)/.161));
  const dz=k.detail?max(0,min(1,(fromPool-.076)*16.))*
    (.0029+.0033*noise(a+619)+.0021*furrow+.011*occlusion):0;
  const shade=(.815+.243*noise(a+384)+.039*furrow+.101*cos(23*y+.7*sin(42*x)))
     *(.617+.383*dry)*(1.-.576*occlusion);
  pts.push([x,y,h+dz]);N.push([0,0,0]);
  C.push(round(shade*100),round(shade*74),round(shade*53));
  if(i&&j)T.push(a-stride-1,a,a-1,a-stride-1,a-stride,a);
 }
 for(let i=0;i<T.length;i+=3){
  const a=T[i],b=T[i+1],c=T[i+2];
  const n=unit(cross(minus(pts[b],pts[a]),minus(pts[c],pts[a])));
  for(const j of [a,b,c])for(let t=0;t<3;t++)N[j][t]+=n[t];
 }
 k.indexed(pts,'loam',N.map(n=>unit(n)),T,C);
 if(k.detail)for(const [x,y,q,s] of crops)seedling(k,x,y,h,q,s);
}

export function seedling(k,x,y,z,n,s){
 const f=k.frame(x,y,z,n);
 const fine=k.detail===2,rows=fine?fineArc:[0,.26,.53,.81,.964,1];
 const across=fine?[-1,-.58,-.106,0,.106,.58,1]:[-1,0,1],stride=across.length;
 // Ensure some exposed soil at the edge of the tray.
 for(let i=0;i<(fine?9:6);i++){
  const a=2.39996*i+.34*noise(n+i),r=i/9.;
  const reach=(.202-.141*r)*(.78+.34*noise(n+29+i))*s;
  const length=reach*Math.min(1,.81*min(.558-Math.abs(x),.431-Math.abs(y+1.471))/reach);
  const profile=(.136+.048*noise(n+i*7)-.025*r)*s;
  const width=(.038+.014*noise(n+42+i))*(1.-.54*r)*s;
  const shade=shades[(n*13+i+210)%shades.length];
  const flutter=2.82*n+i*3,asym=(noise(n+4.2*i)-.5)*.54;
  const c=cos(a),b=sin(a);
  const at=(t,v)=>{
   const u=t*t*(3.-2*t);
   const leaf=Math.max(0,(t-.135)/.865);
   const lobe=(.034+.966*(sin(PI*leaf)**.55)*(.58+.65*t));
   const roll=sin(3.8*t+flutter)*.18+.28*asym;
   const rip=sin(23.5*t+flutter+v)*.068+.026*cos(41*t+6*v);
   const w=width*lobe, wx=w*v*(1.+asym*v*.26+rip*v*v);
   const across=wx+u*length*asym*(.77-t),h=length*t*(.76+.24*t);
   const tip=.123+.52*r+.24*noise(n+i*6);
   const rise=profile*(sin(PI*t)*(.76-.18*r)+tip*t)+.019*t;
   const lift=width*lobe*(.28*v*v+roll*v-.098*Math.abs(v)+rip*v*v);
   // Every midrib starts 6 mm below the soil.
   return [h*c-across*b,h*b+across*c,-.006+rise+lift];
  };
  const points=[],N=[],C=[],T=[];
  rows.forEach((t,j)=>across.forEach((v,h)=>{
   const p=at(t,v),d=.0004;
   points.push(p);
   const tn=minus(at(min(1,t+d),v),at(max(0,t-d),v));
   const bn=minus(at(t,v+d),at(t,v-d));
   N.push(unit(cross(tn,bn)));
   const rib=.36*(1-Math.abs(v))*(v===0?1:.12);
   const tone=(.43+.68*(1.-(1.-t)**2))*(1.-.15*r)*(.93+.09*noise(n+11*i)+.055*sin(j*2.7+v));
   for(let k=0;k<3;k++)C.push(round((shade[k]*(1.-rib)+[164,178,83][k]*rib)*tone));
   if(j&&h){
    const a=points.length-1;
    T.push(a-stride-1,a-1,a,a-stride-1,a,a-stride);
   }
  }));
  f.indexed(points,mat,N,T,C);
  if(!fine)continue;
  const line=map(9,q=>{const p=at(q*.103,0);return [...p,.00223*(1.-q/9)+.00028]});
  sweep(f,line,i%3===0?['leaves','#9c8140']:stem,5,[-b,c,0]);
  if(i<5)for(const side of [-1,1])for(let h=0;h<4;h++){
   const t=.24+h*.143;
   const rib=map(4,j=>{
    const p=at(t+.11*j/3,side*j*.263);
    p[2]+=.00011;
    return [...p,.00053-.000116*j];
   });
   sweep(f,rib,midrib,3,[0,0,1]);
  }
 }
}
export function soak(k,h){
 const n=[8,16,33][k.detail], water=['water','#573b21'];
 const ring=map(n,i=>{
  const a=2*PI*i/n,q=.069+.003*sin(a*4+.58)+.0039*noise(i*41);
  return [q*cos(a),drainEnd+q*.91*sin(a),h+soakDepth];
 });
 // The chart is measured from the impact, so rings always start
 // where the jet hits, even when the terrain under the bed changes.
 k.face(ring,water,ring.map(([x,y])=>[x+128.,y-drainEnd-128.]));
 if(!k.detail)return;
 // An uneven bank of damp earth turns the little pool into the row.
 for(let i=0;i<n;i++){
  const a=2*PI*i/n,r=.082+.012*noise(i*71);
  const x=r*cos(a),y=drainEnd+r*.814*sin(a);
  const w=.015+.013*noise(i*83);
  k.ellipsoid(x,y,h-.001,w*1.3,w,w*.58,i%4?['loam','#4d3827']:['basalt','#706453'],k.detail===2?8:4,k.detail===2?4:2,a);
 }
}


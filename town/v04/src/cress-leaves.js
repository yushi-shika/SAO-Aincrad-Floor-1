// Rounded, lobed terminal leaflets, opposed in pairs on a fleshy
// ascending stalk. Small variations in curvature distinguish the clumps.
import {random} from './grazing-work.js';
import {sweep,cross,unit,minus} from './spring-carving.js';
const {cos,sin,PI,max,min,round}=Math;
const tones=[[70,110,49],[77,126,60],[69,109,60],[93,134,53],[90,125,55],[96,144,69],[84,128,57]];
const stem=['leaves','#78984b'],vein=['leaves','#aec46b'],petal=['leaves','#fffbe3'];
const shape=[[0,.026],[.165,.092],[.285,.225],[.419,.311],[.609,.356],[.788,.316],[.925,.217],[1,.041]];
const sparse=[[0,.028],[.34,.27],[.71,.342],[1,.104]];
const triangleRows=n=>{
 const data=[];
 for(let j=0;j<n-1;j++)for(let i=0;i<2;i++){
  const m=i+3*j;data.push(m,m+3,m+4,m,m+4,m+1);
 }
 return data;
};
const long=triangleRows(shape.length),short=triangleRows(sparse.length);
function leaf(k,p,a,w,seed,angle,drop,big){
 const c=cos(a),s=sin(a),rng=random(9452+seed*951);
 const skew=(rng()-.5)*.37,twist=(rng()-.5)*.756,tilt=.218+.215*rng();
 const r=tones[seed%7],pos=[],rgb=[],ns=[];
 const fine=k.detail===2&&big,outline=fine?shape:sparse;
 for(let i=0;i<outline.length;i++){
  const [t,v]=outline[i],h=t*(angle+t*drop)+.067*sin(PI*t);
  const phase=.27*seed+2.07*i;
  for(let j=-1;j<=1;j++){
   const y=v*(j+skew*t*t);
   const lateral=w*y,along=w*(t+.042*j*t*sin(phase));
   const rise=h+v*(j*j*tilt+j*(t-.46)*twist)+j*v*.058*sin(phase);
   pos.push([p[0]+c*along-s*lateral,p[1]+c*lateral+s*along,p[2]+w*rise]);
   const f=.795+.218*t-.103*(1-t)*j*j+.041*sin(phase+3*j+.6);
   rgb.push(round(r[0]*f),round(r[1]*f),round(r[2]*f));
  }
 }
 for(let i=0;i<pos.length;i++){
  const tangent=minus(pos[i+3]||pos[i],pos[i-3]||pos[i]);
  const width=minus(pos[i%3===2?i:i+1],pos[i%3===0?i:i-1]);
  ns.push(unit(cross(tangent,width)));
 }
 k.indexed(pos,stem,ns,fine?long:short,rgb);
 if(!fine)return;
 // Lay a narrow pale midrib along the fold. Its end returns into the
 // lamina instead of lifting away from the tapering point.
 const ridge=[];
 for(let i=0;i<7;i++){
  const u=pos[i*3+1],r=(.008-.00093*i)*w;
  ridge.push([u[0]-s*r,u[1]+c*r,u[2]+.00042],[u[0]+s*r,u[1]-c*r,u[2]+.00042]);
  if(i>0)k.face([ridge[2*i-2],ridge[2*i-1],ridge[2*i+1],ridge[2*i]],vein);
 }
}
function flower(k,p,h,rng){
 const B=[p[0]+.011,p[1]+.015,p[2]+h];
 k.rod(p,B,.0025,stem,4,.0016);
 for(let i=0;i<5;i++){
  const phi=i*2.399,t=.011+rng()*.024,x=B[0]+t*cos(phi),y=B[1]+t*sin(phi),z=B[2]+.014+rng()*.024;
  k.rod(B,[x,y,z],.0014,stem,3,.0011);
  for(let j=0;j<4;j++){
   const a=phi+j*PI/2,c=cos(a),s=sin(a);
   const q=(u,v,l)=>[x+c*u-v*s,y+c*v+u*s,z+l];
   k.face([q(0,0,0),q(.007,-.004,.001),q(.013,-.003,.0035),
    q(.014,0,.003),q(.013,.003,.0035),q(.007,.004,.001)],petal);
  }
  k.post(x,y,z-.001,.004,.0034,['petal','#edc046'],6,.002);
 }
}
export function sprig(k,x,y,z,size,a,seed,flowers=false,cut=false){
 if(!k.mark)return;
 const rng=random(710*seed+43);
 const reach=size*(.537+.264*rng()),tall=size*(.64+.259*rng());
 const twist=(rng()-.5)*.93,lean=cut?.637:.92;
 const stemPoint=t=>{
  const l=reach*t*(.48+.52*t),b=a+twist*t*t;
  return [x+l*cos(b),y+l*sin(b),z+tall*t*(1.415-.451*t)*lean];
 };
 const high=k.detail===2;
 const ts=high?[0,.32,.597,.791,1]:[0,.587,1],pts=ts.map(stemPoint);
 sweep(k,pts.map((p,i)=>[...p,(.0048-.0021*ts[i])*(cut?.88:1)]),stem,high?4:3);
 for(let i=1;i<pts.length-1;i++){
  const b=a+twist*ts[i]*ts[i],phase=(rng()-.5)*.331;
  for(const s of [-1,1]){
   const w=size*(.195+.161*rng()+.084*ts[i]);
   leaf(k,pts[i],b+s*(.953+.549*rng())+phase,w,seed*8+i*2+s+1,
      cut?.436:.332+.358*rng(),-.147-.27*rng(),i>1&&size>.222);
  }
 }
 leaf(k,pts.at(-1),a+twist+.251*(rng()-.5),size*.471,seed+73,.285+.371*rng(),-.151-.33*rng(),true);
 if(high&&flowers)flower(k,pts.at(-2),size*.496,rng);
}


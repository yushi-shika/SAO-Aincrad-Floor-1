// Geraniums and primroses for the five roadside gardens. Vertices are
// pot-local until the last step. Every shoot starts in the soil or at a
// real joint. The cuttings are built along with the pot, without a draw call.
const {sin,cos,PI,hypot,round,min,max,abs}=Math, tau=2*PI;
const radial=(angle,r,z)=>[r*cos(angle),r*sin(angle),z];
const add=(p,v,f=1)=>[p[0]+f*v[0],p[1]+f*v[1],p[2]+f*v[2]];
const sub=(p,q)=>add(p,q,-1);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const unit=([x,y,z])=>{const d=hypot(x,y,z)||1;return [x/d,y/d,z/d]};
const mix=(a,b,x)=>add(a,sub(b,a),x);
const leaf=[[76,110,59],[72,98,49],[58,89,47],[57,100,56],[94,130,57],[70,103,51]];
const stemColour=[74,105,49],calyx=[80,114,50];
const coral=[[184,46,64],[216,55,68],[234,83,90],[245,151,140],[252,224,204]];
const ochre=[[231,127,31],[249,169,29],[251,199,51],[251,217,113],[252,235,193]];

import {chartNormal} from './craft-chart.js';
function surface(){
 const pts=[],normals=[],indices=[],tones=[],local=[];
 function vertex(p,n,rgb,light=1,u=-1,v=0){
  local.push([u,v]);
  pts.push(p);normals.push(n);
  for(let j=0;j<3;j++)tones.push(max(0,min(255,round(light*rgb[j]))));
  return pts.length-1;
 }
 function tri(i,j,k){indices.push(i,j,k)}
 function face(i,j,k,l){indices.push(i,j,k,i,k,l)}
 function send(frame,s,material){
  if(!indices.length)return;
  const positions=pts.map(([x,y,z])=>[x*s,y*s,z*s]);
  const chart=chartNormal(frame,normals,local);
  frame.indexed(positions,material,chart,indices,tones);
 }
 return {vertex,tri,face,send};
}

// A common ring frame prevents twisting and open joints on a bent stem.
function shoot(buf,path,r0,r1,rgb=stemColour){
 let x=null,prev;
 const sides=3;
 for(let i=0;i<path.length;i++){
  const t=i/(path.length-1),r=r0+t*(r1-r0);
  const n=unit(sub(path[min(i+1,path.length-1)],path[max(0,i-1)]));
  if(!x)x=abs(n[2])>.8?[1,0,0]:[0,0,1];
  const y=unit(cross(n,x));
  x=unit(cross(y,n));
  let row;
  for(let k=0;k<sides;k++){
   const a=tau*k/sides,v=add(add([0,0,0],x,cos(a)),y,sin(a));
   const id=buf.vertex(add(path[i],v,r),v,rgb,.72+.29*t);
   if(!k)row=id;
  }
  for(let k=0;i&&k<sides;k++){
   const j=(k+1)%sides;
   buf.face(prev+k,prev+j,row+j,row+k);
  }
  prev=row;
 }
}

// The blade rises from the petiole and curls down past the drip line.
// Paired ribs share a light midrib and fan to a lobed, slightly rolled edge.
function blade(buf,foot,along,across,length,width,arch,fall,rgb,phase,n=7){
 const up=unit(cross(along,across)),rise=t=>4*arch*t*(1-t)-fall*t;
 const z=(t,u)=>rise(t)+width*abs(u)*(.14+.095*sin(phase+t*9+u));
 const point=(t,u)=>add(add(add(foot,along,t*length),across,u*width),up,z(t,u));
 const normal=(t,u)=>unit(cross(sub(point(t+.02,u),point(t-.02,u)),sub(point(t,u+.02),point(t,u-.02))));
 let mid=buf.vertex(foot,normal(0,0),rgb,.72,0,0),left=mid,right=mid;
 for(let j=1;j<n;j++){
  const t=.5-.5*cos(j*PI/n);
  const w=Math.pow(sin(t*PI),.61)*(1.12-.26*t);
  const band=1-.15*Math.exp(-((t-.62)**2)*51);
  const l=w*(.99+.086*sin(j*2.61+phase)),r=w*(.97+.086*cos(j*2.44-phase));
  const v=.81+.238*t,q=t+.014*cos(phase+j*1.1);
  const a=buf.vertex(point(q,-l),normal(q,-l),rgb,v*band,q,-l);
  const b=buf.vertex(point(t,0),normal(t,0),rgb,v*1.10,t,0);
  const c=buf.vertex(point(2*t-q,r),normal(2*t-q,r),rgb,v*band*1.06,2*t-q,r);
  if(j===1){buf.tri(mid,a,b);buf.tri(mid,b,c)}
  else{buf.face(left,a,b,mid);buf.face(mid,b,c,right)}
  left=a;mid=b;right=c;
 }
 const tip=buf.vertex(point(1,0),normal(1,0),rgb,1.06,1,0);
 buf.tri(left,tip,mid);buf.tri(mid,tip,right);
}

// Five rounded petals share a yellow throat. The fan bends outward
// at the lip. Unopened buds have a narrower, higher version of the cup.
function bloom(g,f,base,axis,r,angle,rgb,bud=false,small=false){
 const u=unit(cross(axis,abs(axis[2])>.90?[1,0,0]:[0,0,1])),v=cross(axis,u);
 const ray=a=>add(add([0,0,0],u,cos(a)),v,sin(a));
 const position=(a,d,h)=>add(add(base,axis,r*h),ray(a),r*d);
 const throat=add(base,axis,r*.24);
 const id=g.vertex(base,add([0,0,0],axis,-1),calyx,.65);
 const pin=f.vertex(add(throat,axis,r*(bud?.72:.116)),axis,bud?rgb:[249,187,42],1.06);
 const count=5;
 for(let i=0;i<count;i++){
  const a=angle+(i-.5)*tau/count;
  const n=unit(add(ray(a),axis,-.26));
  g.vertex(position(a,bud?.42:.265,.265),n,calyx);
  f.vertex(position(a,bud?.44:.248,bud?.36:.224),unit(add(axis,ray(a),.72)),bud?rgb:[240,163,30],bud?.84:.94);
 }
 for(let i=0;i<count;i++){
  const j=(i+1)%count;
  g.tri(id,id+j+1,id+i+1);
  f.tri(pin,pin+1+i,pin+1+j);
  if(bud)continue;
  const a=angle+i*tau/count;
  const reach=1+.085*cos(i*5.07+angle),curl=.32+.082*sin(i*2.39+angle);
  const center=f.vertex(position(a,.637*reach,.254),unit(add(axis,ray(a),-.058)),rgb,.97,.637,0);
  let edge=0,first;
  const rows=small?[[.255,-.63,.212],[.83,-.55,.45],[1.07,0,.37],[.83,.55,.45],[.255,.63,.212]]:
   [[.212,-.586,.207],[.583,-.628,.36],[.897,-.482,curl+.108],
    [1.033,-.242,curl+.116],[1.045,.027,curl+.063],[1.061,.254,curl+.121],
    [.864,.497,curl+.109],[.606,.627,.369],[.212,.586,.207]];
  for(const [d,da,h] of rows){
   const edgeTint=d<.3?mix(rgb,[207,94,51],.28):mix(rgb,[255,234,211],.08+.15*d);
   const norm=unit(add(add(axis,ray(a),.47-.657*d),ray(a+PI*.5),-.84*da));
   const current=f.vertex(position(a+da,d*reach,h),norm,edgeTint,d<.3?.75:1.018,d,da);
   if(edge)f.tri(center,edge,current);else first=current;
   edge=current;
  }
  f.tri(center,edge,first);
 }
}

function trailers(g,f,phase,next,n,fine){
 for(let j=0;j<n;j++){
  const a=phase+j*tau/n+.38*(next()-.5),side=radial(a+PI*.5,1,0);
  const swing=(next()-.5)*.083,drop=.15+.087*next();
  const trail=[
   radial(a,.155,.408),radial(a,.258,.502),
   radial(a,.326,.516),radial(a,.374,.486),
   add(radial(a,.383,.483-drop*.42),side,swing*.38),
   add(radial(a,.374,.483-drop),side,swing)
  ];
  shoot(g,trail,.0048,.0025,[80,109,53]);
  for(let i=0;i<5;i++){
   const sign=i%2?1:-1;
   const foot=i<2?mix(trail[3],trail[4],.19+.49*i):mix(trail[4],trail[5],.05+.34*(i-2));
   const ar=a+.83*sign,l=.051+.021*next();
   const axis=unit(radial(ar,.61,-.82)),across=radial(ar+PI*.5,1,0);
   blade(g,foot,axis,across,l,.46*l,.007,.002,leaf[(j+i)%5],ar,4);
  }
  if(fine&&j%2===0){
   const last=trail[trail.length-1];
   bloom(g,f,last,radial(a,.98,.199),.021,a,[244,217,177],false,true);
  }
 }
}

export function emitFlora(a,s,warm,flower,detail,phase,next){
 const g=surface(),f=surface(),hi=detail>=2;
 const palette=warm?ochre:coral;
 // Dense, overlapping mantle. Let the older leaves hang, but never
 // through the rim. The new, smaller leaves stand among the stalks.
 const layers=hi?[15,11,6]:[8,6];
 for(let band=0;band<layers.length;band++){
  const n=layers[band];
  for(let j=0;j<n;j++){
   const t=phase+band*1.72+tau*(j+.32*next())/n;
   const r=[.17,.105,.051][band]+.026*next(),top=.566+band*.045+.037*next();
   const reach=[.393,.287,.178][band]+.033*next();
   const fall=band===0?.056+.060*next():.014+.051*next();
   const arch=.024+.03*next()+band*.011;
   const turn=(next()-.5)*.47;
   const stem=radial(t,r,top);
   const foot=radial(t-turn,r*.56,.411);
   shoot(g,[foot,stem],.005,.0039);
   const colour=leaf[(j+round(4*next()))%leaf.length];
   const axis=radial(t+turn,1,0),side=radial(t+turn+PI*.5,1,0);
   const safe=min(fall,top+3.75*arch*.80*.20-.518);
   blade(g,stem,axis,side,reach-r,(.067+.022*next())*(1.-band*.2),arch,safe,colour,t,hi?8:5);
  }
 }
 if(detail)trailers(g,f,phase+.84,next,hi?6:3,hi);
 // Each crown is a loose umbel. Its stalk forks visibly below the petals.
 const clusters=hi?5:3;
 const variety=next();
 for(let m=0;m<clusters;m++){
  const main=m===0,q=phase+m*2.399963+.61*next();
  const r=main?.046:.19+.044*next();
  const z=(main?.766:.671)+.065*next();
  const hue=main?(warm?1:2):m===2?4:m===1?(variety<.54?0:1):m===4?1:3;
  const foot=radial(q,r*.42,.412);
  const fork=radial(q,r*.767,z-.116);
  shoot(g,[foot,fork],.0073,.0053);
  const count=hi?(main?7:5):4;
  for(let j=0;j<count;j++){
   const alpha=q+(j+.22*next())*tau/(count-1);
   const radius=j===0?.046+.01*next():.039+.013*next();
   const off=j===0?0:.067+.025*next();
   const at=add(radial(alpha,off,j===0?.046:next()*.034),radial(q,r,z));
   const tilt=add(radial(q,main?.16:.77,.86),radial(alpha,j===0?0:.74,0));
   const axis=unit(tilt);
   const tone=mix(palette[hue],palette[min(4,hue+1)],.65*next());
   shoot(g,[fork,at],.0038,.0028);
   bloom(g,f,at,axis,radius,q+j*2.71,tone,false,!hi);
  }
  if(!hi)continue;
  for(let j=0;j<2;j++){
   const a=q+2.04*j+.27*next(),at=add(radial(q,r,z),radial(a,.11,-.047+.061*next()));
   shoot(g,[fork,at],.0036,.0028);
   bloom(g,f,at,unit(sub(at,fork)),.028,a,palette[max(0,hue-1)],true);
  }
 }
 g.send(a,s,'gardenLeaf');
 f.send(a,s,'gardenPetal');
}

// Exposed chalk, fields of wind-bent grass and a newly cut slope.
// Local survey only. Coordinates are east, north, and metres above sea level.
import {shadeWindow} from './groves-shadow.js';
import {hayRows,cutGrass} from './groves-hay.js';
import {wakeVertex} from './grass-wake.js';
import * as T from '../../../work/node_modules/three/build/three.module.js';
const {sin,cos,PI,sqrt,hypot,min,max,abs,floor,ceil}=Math;
const tau=2*PI;
const ease=(a,b,t)=>{t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
function rand(seed){
 return ()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
}
const vertex=`
attribute vec4 dye;
attribute vec2 flow;
varying vec3 live;
varying vec3 loc;
varying float ore,coverage;
uniform vec3 sun;
uniform float sceneTime,twilight;
uniform vec3 groveDrift;
void main(){
 vec3 p=position;
 vec3 eye=eyePoint()-p;
 float d=length(eye);
 float w=flow.x;
 float wave=0.;
 float gleam=0.;
 float rim=0.;
 if(w>0.){
  float pulse=sceneTime*1.558+p.x*.391+p.y*.173;
  float gust=sin(1.22*sceneTime+p.x*.218+p.y*.116);
  float drift=sin(sceneTime*1.173+.227*p.x+.301*p.y+.712*gust);
  wave=max(0.,drift)*(.597+.403*gust);
  gleam=smoothstep(-.31,.856,.658*gust+.331*drift+.167*sin(pulse));
  float swing=.078+.154*wave;
  float breeze=.074*(sin(pulse)+.61*gust)+swing*(.588+.374*drift+.122*sin(3.237*sceneTime+.814*p.y));
  p.xy+=vec2(1.,.44)*breeze*w;
  p.z-=swing*.213*wave*w;
  p=grassWake(p,position.xy,max(0.,flow.y-3.*step(2.,flow.y)));
  rim=groveDrift.z*(1.-twilight)*pow(max(0.,-dot(eye/max(.1,d),sun)),3.);
 }
 // A fading stalk keeps the same curve, rooted at its surveyed height.
 float detail=step(2.,flow.y);
 coverage=1.-mix(smoothstep(31.,54.,d),smoothstep(12.,23.,d),detail);
 loc=p;
 live=dye.rgb*(1.+dye.w*(.25*wave+.31*rim));
 if(dye.w>.73)live=mix(live,vec3(.95,.876,.667),(.179+.667*gleam)*dye.w*(1.-.82*twilight));
 if(w>=0.)live*=mix(vec3(1.),vec3(.20,.25,.40),twilight);
 ore=-w;
 gl_Position=projectWorld(p);
}`;
const fragment=`
uniform vec3 sun;
uniform sampler2D groveRelief;
uniform sampler2D groveShadeMap;
uniform vec2 groveCentre;
uniform vec3 groveDrift;
${shadeWindow}
varying vec3 live;
varying vec3 loc;
varying float ore,coverage;
void main(){
 if(coverage<.004)discard;
 vec3 c=live;
 vec2 q=(loc.xy-groveCentre)/128.;
 float edge=max(abs(q.x),abs(q.y));
 if(edge<.5){
  vec2 leaf=texture2D(groveShadeMap,q+.5+groveDrift.xy).rg;
  c*=1.-groveWindow(loc.xy).x*mix(.193*leaf.y,leaf.x,groveDrift.z);
 }
 if(ore>.01){
  vec4 grit=texture2D(groveRelief,(loc.xy+loc.z*vec2(.87,1.22))*.92);
  vec4 land=texture2D(groveRelief,loc.xy*.233+loc.z*vec2(0.,.437));
  vec3 n=normalize(cross(dFdx(loc),dFdy(loc)));
  float lit=.506+.261*n.z+.492*max(0.,dot(n,sun));
  float mottle=.319+.451*grit.g+.464*grit.r+.446*land.b;
  c*=mottle*lit;
  c+=.046*live*smoothstep(.56,.72,grit.b);
 }
 gl_FragColor=vec4(c,coverage);
}`;
// Cross sections use a normal to the surveyed edge. Positive v is downhill.
function edge(x,y,a){
 const u=cos(a),v=sin(a);
 return (l,w)=>[x+u*l-v*w,y+v*l+u*w];
}
const shadowVertex=`
attribute float density;
varying float weight;
void main(){
 float d=length(eyePoint()-position);
 float fade=density<0.?smoothstep(12.,23.,d):smoothstep(17.,34.,d);
 weight=1.-abs(density)*(1.-fade);
 gl_Position=projectWorld(position);
}`;
const shadowFragment=`
varying float weight;
void main(){gl_FragColor=vec4(vec3(weight),1.);}
`;
function paint(z,aged){
 let points=new Float32Array(16384*3),tints=new Uint8Array(16384*4),weights=new Float32Array(16384*2);
 let size=0;
 const broad=[],small=[];
 let faces=broad;
 function detail(restricted){faces=restricted?small:broad}
 function grow(array){const v=new array.constructor(array.length*2);v.set(array);return v}
 const footprint=[],occlusion=[],indices=[];
 function shadow(x,y,w,b,a,amt){
  const n=occlusion.length,u=cos(a),v=sin(a);
  footprint.push(x,y,z(x,y)+.0019);occlusion.push(faces===small?-amt:amt);
  for(let j=0;j<6;j++){
   const l=w*cos(j*tau/6),r=b*sin(j*tau/6),X=x+l*u-r*v,Y=y+l*v+r*u;
   footprint.push(X,Y,z(X,Y)+.0019);occlusion.push(0);
   indices.push(n,n+j+1,n+(j+1)%6+1);
  }
 }
 function footing(){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(footprint,3));
  geo.setAttribute('density',new T.Float32BufferAttribute(occlusion,1));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
 }
 function point(x,y,z,h,c,light=1,wind=-1,gleam=0){
  const k=size++;
  if(k*3===points.length){points=grow(points);tints=grow(tints);weights=grow(weights)}
  points[k*3]=x;points[k*3+1]=y;points[k*3+2]=z+h;
  weights[k*2]=wind;weights[k*2+1]=faces===small?3+h:h;
  if(aged){
   // Higher ground. The cold undergrowth is still green. The pale edge
   // belongs to a few dry awns above the hollow where the wind turns.
   const d=gleam>.73;
   tints[k*4]=min(255,c[0]*light*(d?.879:.667));
   tints[k*4+1]=min(255,c[1]*light*.924);
   tints[k*4+2]=min(255,c[2]*light*1.042);
   gleam*=d?.811:.727;
  }else for(let j=0;j<3;j++)tints[k*4+j]=min(255,max(0,Math.round(c[j]*light)));
  tints[k*4+3]=gleam*255;
  return k;
 }
 function tri(a,b,c){faces.push(a,b,c)}
 function quad(a,b,c,d){faces.push(a,b,c,a,c,d)}
 function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(points.slice(0,size*3),3));
  g.setAttribute('dye',new T.BufferAttribute(tints.slice(0,size*4),4,true));
  g.setAttribute('flow',new T.BufferAttribute(weights.slice(0,size*2),2));
  g.setIndex(broad.concat(small));g.userData.distant=broad.length;g.computeBoundingSphere();
  return g;
 }
 return {point,tri,quad,finish,footing,shadow,detail};
}
// A quarter-metre stamp has the same sample centres as the existing ground
// map. A shift by one streaming cell does not change a single texel.
function soil(x,y,rx,ry){
 const x0=x-rx,y0=y-ry,n=rx*8,m=ry*8;
 const dust=new Uint8Array(n*m),shade=new Uint8Array(n*m),clear=new Uint8Array(n*m);
 function touch(x,y,u,v,a,dark,dry,crop){
  const ca=cos(a),sa=sin(a),r=max(u,v);
  const i0=max(0,floor((x-r-x0)*4)),i1=min(n-1,ceil((x+r-x0)*4));
  const j0=max(0,floor((y-r-y0)*4)),j1=min(m-1,ceil((y+r-y0)*4));
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const dx=x0+.25*i+.125-x,dy=y0+.25*j+.125-y;
   const l=(dx*ca+dy*sa)/u,w=(dy*ca-dx*sa)/v;
   const h=1-l*l-w*w;if(h<=0)continue;
   const k=i+j*n;
   shade[k]=max(shade[k],dark*h);dust[k]=max(dust[k],dry*h);clear[k]=max(clear[k],crop*h);
  }
 }
 function put(trails,contact,cx,cy){
  const x1=256+(x0-cx)*4,y1=256+(y0-cy)*4;
  if(x1+n<=0||x1>=512||y1+m<=0||y1>=512)return;
  for(let j=max(0,-y1);j<min(m,512-y1);j++){
   const end=min(n,512-x1);
   let i=max(0,-x1),k=i+j*n,t=i+x1+(y1+j)*512;
   for(;i<end;i++,k++,t++){
    if(dust[k]>trails[t])trails[t]=dust[k];
    if(shade[k]>contact[t])contact[t]=shade[k];
   }
  }
 }
 return {touch,put,x,y,rx,ry,clear,n,m,x0,y0};
}
const earth=[78,50,28],chalk=[141,125,98],flint=[32,29,24],grass=[60,63,23],oat=[106,77,31],straw=[158,121,56],silver=[176,157,101];
function chip(g,z,rnd,x,y,a,w,b,h,black){
 const f=edge(x,y,a);
 const base=black?flint:chalk;
 if(w>.048)g.shadow(x-h*.521,y-h*.196,w*1.31+h*.537,b*1.36+h*.387,a,.63);
 const n=5+floor(1.46*rnd());
 const tint=.68+.447*rnd(),start=tau*rnd();
 const lo=[],lip=[],top=[],ridge=.29+rnd()*.563;
 for(let j=0;j<n;j++){
  const phi=start+tau*(j+.318*rnd())/n;
  const radius=.689+.454*rnd(),u=cos(phi)*radius*w,v=sin(phi)*radius*b;
  const p=f(u,v),q=f(u*.766+.078*w,v*.769-.06*b);
  const d=.54+.251*cos(phi+a)+.16*rnd();
  lo.push(g.point(...p,z(...p),-.017,base,.43*tint));
  lip.push(g.point(...p,z(...p),h*(.31+.325*rnd()),base,d*tint));
  top.push(g.point(...q,z(...q),h*(ridge+.144*rnd()+.081*cos(phi)),base,tint*(.824+.213*rnd())));
 }
 const q=f(.121*w,-.154*b);
 const centre=g.point(...q,z(...q),h*.939,base,tint*(black?1.068:1.127));
 for(let j=0;j<n;j++){
  const i=(j+1)%n;
  g.quad(lo[j],lo[i],lip[i],lip[j]);g.quad(lip[j],lip[i],top[i],top[j]);g.tri(top[j],top[i],centre);
 }
}
// Each bent stem is rooted independently. A pale empty seed case and its
// forked awn stay on the deflected stem while the dry lower leaves rest.
function blade(g,z,rnd,x,y,a,h,w,lift=0){
 const c=[59,59,19],d=[106,92,33];
 const dry=rnd()<.46;
 const u=cos(a),v=sin(a),s=.71+rnd()*.443;
 const run=h*(.491+.83*rnd()),fray=rnd()-.5;
 const base=z(x,y)+lift;
 const p=(t,j,hue,gain)=>{
  const r=j*w+.41*t*t*fray*h;
  const X=x+u*run*t-v*r,Y=y+v*run*t+u*r;
  const zt=h*t*(1.779-t)+w*.68*(1-abs(j));
  const k=.29*t*t*h;
  const soil=lift>0.?z(X,Y):base;
  return g.point(X,Y,soil,zt-.023+base-soil,hue,gain*s,k);
 };
 const a1=p(0,-.53,c,.457),b1=p(0,.62,c,.536);
 const m=p(.42,-1,dry?d:c,.785),n=p(.454,1,dry?d:c,.917);
 const tip=p(1,.09,dry?straw:d,.891);
 g.quad(a1,m,n,b1);g.tri(m,tip,n);
}
function stalk(g,z,rnd,x,y,a,h,lean,width,caseSize,white,extra=false,aged=false){
 const d=edge(x,y,a),Z=z(x,y),turn=(rnd()-.5)*.31;
 const papery=white?silver:straw,mute=white?[85,82,32]:oat;
 const lit=.687+.361*rnd(),w=width;
 const joint=d(.39*lean,turn*h*.23),tip=d(lean,turn*h*.331);
 const knee=z(...joint)+h*(.633+.28*rnd()),top=z(...tip)+h;
 const e=sin(a+.63),f=cos(a+.63),W=h*h*.832+.037*h;
 const put=(p,z0,u,c,light,s,highlight=0)=>g.point(p[0]-e*u,p[1]+f*u,Z,z0-Z,c,lit*light,s,highlight);
 const v0=put([x,y],Z-.029,-w,mute,.348,0),v1=put([x,y],Z-.029,w,mute,.427,0);
 const v2=put(joint,knee,w*.61,mute,.751,W*.313),v3=put(joint,knee,-w*.61,mute,.59,W*.313);
 g.quad(v0,v1,v2,v3);
 const v4=put(tip,top,.21*w,papery,.713,W,.34),v5=put(tip,top,-.21*w,papery,.834,W,.34);
 g.quad(v3,v2,v4,v5);
 if(aged&&white&&h>.331){
  // A crease in the outer reed catches the reverse light when crossing.
  const back=(p,height,l,b,wash)=>g.point(p[0]+f*w*l,p[1]+e*w*l,Z,height-Z,mute,b*lit,wash);
  const q=back([x,y],Z-.029,.804,.433,0);
  const r=back(joint,knee,.524,.717,W*.313);
  const t=back(tip,top,.284,1.089,W);
  g.quad(q,r,v2,v1);g.quad(r,t,v4,v2);
 }
 if(extra){
  const r=rnd()>.5?-1:1;
  const p=d(lean*.613+h*.057,r*(.05+.041*rnd()));
  const q=d(lean*.684+h*.235,r*(.117+.147*rnd()));
  const mid=put(p,knee+.084,-r*w,mute,.883,W*.543);
  const rim=put(p,knee+.062,r*w,papery,.587,W*.527);
  const tip=put(q,knee-.148*h,0,papery,.714,W*.358);
  g.quad(v2,mid,rim,v3);g.tri(mid,rim,tip);
 }
 if(caseSize<=0)return;
 const L=caseSize*(1.22+.26*rnd()),flat=lean/(h+lean),sway=.26*(rnd()-.5);
 const lobes=aged&&sin(x*16.8+y*4.17)>.29?2:extra?4:3;
 const shine=white?(aged?.717+.274*abs(cos(y*5.117+x*7.41)):.97):.67;
 const bud=(t,u,v,gain)=>{
  const arc=t*(.874-.622*flat-.146*t);
  const q=d(lean+t*(.371+.72*flat)*L,turn*h*.331+L*(t*sway+u));
  return put(q,top+L*(arc+v),0,papery,gain,W*(1+.121*t),shine);
 };
 let prior=v4;
 for(let j=0;j<lobes;j++){
  const t=j/lobes,s=j%2?-1:1,scale=1-.48*t;
  const r=bud(t+.182,s*.096*scale,-.034,.886);
  const n=bud(t+.14,-s*.096*scale,.041,.623);
  const end=bud((j+1)/lobes,0,0,1.086);
  const awn=bud(t+.34,s*(.126+.082*rnd())*scale,.041+.083*rnd(),1.117);
  g.quad(prior,r,end,n);g.tri(prior,awn,r);
  if(extra){const grain=bud(t+.264,-s*(.11+.108*rnd())*scale,-.093*rnd(),1.13);g.tri(end,n,grain)}
  prior=end;
 }
}
// The white break is interrupted where livestock would pass through the
// saddle. Loose angular flakes continue downhill on the other side.
// One weathered urchin test breaking through the dark flint. The pore
// pairs follow a bowed radius over the shell, not a decal on the ground.
const findX=544.664,findY=1203.213;
function fossil(g,z,rnd){
 const x=findX,y=findY,R=.116,Z=z(x,y);
 const bone=[135,112,79],cavity=[47,36,28],matrix=[82,69,52];
 const m=45;
 const profile=(r,a)=>{
  const u=r*cos(a),v=r*sin(a);
  const f=1+.058*cos(5*a+.241)+.033*cos(9*a);
  const drop=.057*max(0,cos(5*a))*(1-.68*r);
  const w=sqrt(max(0.,1.-r*r))*(1.-drop);
  // About one third of the shell remains in the weathered matrix.
  return [x+R*f*(u*.934-.151*v-.374*w),y+R*f*(v*.814+.038*u+.366*w),R*(.841*w+.326*u-.312*v)-.033];
 };
 let last=null;
 const shell=(r,a,c,lift,brightness)=>{
  const [x,y,h]=profile(r,a);
  return g.point(x,y,Z,h+lift,c,brightness);
 };
 for(const r of [.003,.149,.271,.394,.52,.635,.771,.881,.97,1.03]){
  const ring=[];
  for(let j=0;j<m;j++){
   const k=j%9,a=j*tau/m;
   const c=k===0?bone:k===1||k===8?cavity:matrix;
   ring.push(shell(r,a,c,0,.814+.273*rnd()+.144*cos(a-.2)));
  }
  if(last)for(let j=0;j<m;j++){const i=(j+1)%m;g.quad(last[j],last[i],ring[i],ring[j])}
  last=ring;
 }
 for(let n=0;n<5;n++)for(const side of [-1,1]){
  const origin=n*tau/5;
  for(let j=0;j<8;j++){
   const r=.215+.079*j,a=origin+side*(.117+.101*sin(r*PI));
   const ring=[];
   for(let k=0;k<5;k++){
    const u=tau*k/5;
    ring.push(shell(r+.021*cos(u),a+.024*sin(u)/r,bone,.0019,1.35));
   }
   const mid=shell(r,a,cavity,.0021,.28);
   for(let k=0;k<5;k++)g.tri(mid,ring[k],ring[(k+1)%5]);
  }
 }
 g.shadow(x-.034,y-.017,.253,.203,.14,.787);
 chip(g,z,rnd,x+.11,y-.088,.64,.186,.093,.086,false);
 chip(g,z,rnd,x+.219,y-.052,1.04,.127,.072,.068,false);
 chip(g,z,rnd,x-.082,y-.094,-.058,.105,.047,.038,true);
 chip(g,z,rnd,x+.046,y+.107,1.021,.061,.052,.024,false);
 for(let t=0;t<8;t++){
  const a=rnd()*1.712-1.28;
  chip(g,z,rnd,x+(.131+.164*rnd())*cos(a),y+.209*sin(a),a,.023+rnd()*.037,.014+rnd()*.03,.012+.024*rnd(),t%5===2);
 }
}
const ledges=[
 [537.9,1195.36,.814,3.47,.118,1.6],
 [543.73,1201.16,.59,6.86,.181,2.1],
 [550.41,1204.53,.24,5.72,.123,1.2],
 [558.15,1208.09,.71,3.18,.092,.86],
 [561.96,1212.87,1.172,8.92,.197,2.36],
 [564.62,1219.23,1.36,2.81,.131,1.64],
 [567.77,1212.57,1.09,3.59,.094,1.39],
 [567.33,1199.67,1.467,5.46,.155,1.92],
 [564.57,1196.59,.38,2.15,.084,.83]
];
function* chalkCut(g,z,rnd,phone){
 g.detail(true);fossil(g,z,rand(713247));g.detail(false);
 for(const [x,y,a,L,H,m] of ledges){
  const f=edge(x,y,a),len=ceil(L/.223);
  const profile=rand(718991+floor(7283*x+3998*y));
  const wave=profile()*tau;
  let prev;
  for(let j=0;j<=len;j++){
   if(!(j%6))yield;
   g.detail(false);
   const u=j/len-.5,t=L*u,e=ease(.51,.277,abs(u));
   const w=(.37*cos(t*1.07+wave)+.114*sin(t*2.04+wave)+.165*profile())*min(1.,L*.19);
   const p=(v,l=0)=>f(t+l,w+v);
   const h=H*e*(.659+.213*sin(t*1.832)+.111*sin(4.82*t+.193)+.244*profile());
   const sun=.587+.33*profile()+.142*cos(t+wave);
   const row=[];
   function spot(v,h,col,light){
    const q=p(v);
    row.push(g.point(...q,z(...q),h-.014,col,light));
   }
   spot(.632*e,-.02,earth,.63);
   spot(.318*e,.15*h,earth,.756*sun);
   spot(.135*e,.315*h,earth,.507*sun);
   spot(.072*e,(.492+.214*profile())*h,chalk,.992*sun);
   spot(.028*e,.747*h,earth,.28*sun);
   spot((.081+.074*profile())*e,(.801+.054*profile())*h,earth,.423*sun);
   spot((.097+.115*profile())*e,(.915+.154*profile())*h,grass,.752*sun);
   spot(-.166*e,(.77+.194*profile())*h,grass,1.023*sun);
   spot(-(.38+.263*profile())*e,-.071,grass,.863);
   if(prev)for(let i=1;i<row.length;i++)g.quad(row[i-1],prev[i-1],prev[i],row[i]);
   prev=row;
   if(!j||j===len)continue;
   for(let k=0;k<(phone?2:3);k++){
    const l=(rnd()-.5)*.275,v=e*(.122+.87*m*rnd()**1.773);
    const r=(.024+.136*rnd()**1.43)*(.455+.584*e)*(1.-.24*v);
    const q=p(v,l);
    const lip=v<.344;
    if(hypot(q[0]-findX,q[1]-findY)<r+.223)continue;
    g.detail(r<.093||k>1);
    chip(g,z,rnd,...q,a+rnd()*.805-.402,r*(lip?1.59:1.04),r*(.56+.5*rnd()),
      min(.164,r*(lip?.723:.431+.36*rnd())),rnd()<.128);
   }
   g.detail(true);
   if(e>.4&&sin(5.32*t+wave)+.57*sin(1.329*t+1.26)>.46){
    const run=.37+rnd()*.628;
    for(let k=0;k<(phone?2:4);k++){
     const q=p(run+.621*rnd()**2,.06+.471*(rnd()-.44));
     if(hypot(q[0]-findX,q[1]-findY)<.128)continue;
     // Small worn pentagons, broadest across the blunt corner. Facets
     // round over into the dark edge where the chip meets the soil.
     const P=edge(...q,rnd()*tau),size=.021+.042*rnd()**1.37;
     const col=rnd()<.36?flint:chalk,shade=.704+.318*rnd();
     const corner=(u,v,h,c)=>{const point=P(u*size,v*size);return g.point(...point,z(...point),size*h,col,c*shade)};
     const ring=[[-1.12,-.19],[-.663,-.611],[.57,-.514],[.946,.213],[-.348,.561]];
     const lo=[],top=[];
     for(const [u,v] of ring){
      const r=.908+.211*rnd();
      lo.push(corner(u*r,v*r,-.144,.413));
      top.push(corner(u*.691*r,v*.771*r,.127+.161*rnd(),.769+.241*u+.123*rnd()));
     }
     g.tri(top[0],top[1],top[4]);g.tri(top[1],top[2],top[4]);g.tri(top[2],top[3],top[4]);
     for(let j=0;j<5;j++){const i=(j+1)%5;g.quad(lo[j],lo[i],top[i],top[j])}
     if(size>.041)g.shadow(...q,size*1.44,size*.974,a,.372);
    }
   }
   if(e>.25)g.shadow(...p(.317*e),.513,.329,a,.398);
   if(e>.25&&rnd()<.63){
    const x=.033+.086*rnd(),v=.122+rnd()*.065;
    const root=(l,r,h,ww,lit)=>{
     const q=p(v+r,l),Z=z(...q);
     return [g.point(...p(v+r,l-ww),Z,h,earth,lit),g.point(...p(v+r,l+ww),Z,h,earth,lit*1.27)];
    };
    let b=root(0,-.132,h*.83,.012,.466);
    for(const [l,r,H,w] of [[x*.57,.011,.718,.009],[x,.029,.441,.006],[x*1.49,.214,.024,.003]]){
     const c=root(l,r,h*H,w,.863);g.quad(...b,c[1],c[0]);
     if(H<.5&&rnd()<.57){const q=root(-l*.18,r+.021,h*H*.132,w*.24,.663);g.quad(...b,q[1],q[0])}
     b=c;
    }
   }
   for(let k=0;k<(phone?2:3);k++){
    g.detail(k!==0);
    const q=p(-.207-rnd()*.328,.22*(rnd()-.5));
    const tuft=p(.083-rnd()*.263,.148*(rnd()-.5));
    blade(g,z,rnd,...tuft,a+1.09+.786*rnd(),.17+.164*rnd(),.019,h*.755);
    blade(g,z,rnd,...tuft,a+.05+2.82*rnd(),.159+.133*rnd(),.018,h*.733);
    stalk(g,z,rnd,...q,a+1.26+rnd()*.82,(.176+rnd()*.33)*e,.152+.158*rnd(),.0067,rnd()<.42?.13:0,false);
   }
  }
 }
}
// Silver awns catch on the standing stem just beyond each flattened fold.
// An offset and a split distinguish the upwind side from the way home.
const kinks=[
 [248.75,970.59,.256,6.98,.83,.47],
 [255.48,972.31,.294,7.53,1.072,.612],
 [261.96,975.42,.661,7.24,1.381,.812],
 [267.87,979.35,.367,5.82,1.044,.593],
 [272.99,980.13,-.069,3.99,.627,.421],
 [261.41,972.78,.679,3.48,.415,.412],
 [273.87,978.736,.329,3.16,.431,.346]
];
const expanse=[
 [318.46,1032.63,.564,6.71,.95,.417],
 [325.65,1036.6,.417,8.87,1.21,.611],
 [334.07,1039.5,.188,7.6,1.5,.741],
 [335.4,1042.15,.283,4.49,.655,.471],
 [343.71,1043.5,.534,6.654,1.78,.893],
 [352.61,1049.58,.664,10.6,1.43,.551],
 [364.,1054.18,.222,7.87,.823,.578],
 [367.13,1053.37,.318,4.729,.62,.363]
];
// Two short swales east of the split tree. The pass has stripped these
// heads. Leave the low saddle between the groups open underfoot.
const dryPass=[
 [-99.36,1976.13,.517,6.596,1.128,.423],
 [-95.17,1978.27,.304,5.026,1.396,.701],
 [-92.41,1979.96,.617,3.337,.742,.415],
 [-94.83,1977.36,.063,4.231,.647,.361],
 [-86.61,1981.08,.497,4.42,.814,.432],
 [-83.33,1983.09,.571,4.718,1.263,.684],
 [-79.26,1984.62,.284,4.16,.676,.355]
];
function* lodged(bands,g,z,phone){
 const aged=bands===dryPass;
 for(const [x,y,a,L,m,H] of bands){
  const f=edge(x,y,a);
  const n=ceil(L*m*12);
  const salt=floor(81429*y+2317*x);
  for(let i=0;i<n;i++){
   if(!(i%48))yield;
   if(phone&&i%3===2)continue;
   const rnd=rand(salt+Math.imul(i,884917));
   g.detail(i%3!==0);
   const u=(rnd()-.5),l=u*L,v=2*rnd()-1;
   const drift=.216*sin(l*.82)+.33*cos(l*1.273+.842*y);
   const bulk=m*sqrt(max(0,1-u*u*4));
   const q=f(l,drift+bulk*v*.938);
   // A narrow trough of prone stalks between two uneven lips.
   const crest=ease(.09,.62,v)*(1-ease(.73,1.,v));
   const roots=.162+.829*crest+.184*max(0.,-v)+.082*sin(l*1.846+v);
   const bend=(.878-.562*crest)*(.749+.56*rnd())*H;
   const h=H*(.231+.788*min(1,bulk/m))*roots*(.768+.558*rnd());
   const aside=a+.47*(rnd()-.5)+drift-.221*v;
   const w=.0086+.00928*rnd();
   const stately=crest>.232||rnd()<.247;
   const lifted=stately?rnd()>.041:rnd()>.45;
   const scale=.912+.39*rnd();
   const length=(.087+.105*rnd())*scale;
   const P=aside-.12+.44*(rnd()-.5);
   stalk(g,z,rnd,...q,P,min(.976,h*scale),bend*scale,w,lifted?length:0,stately,!phone,aged);
   if(stately&&i%3===0){
    const t=aside-.32+.704*rnd();
    stalk(g,z,rnd,...q,t,min(.842,h*scale*.872+.059),bend*scale*1.23,w*.741,length*.918,true,false,aged);
   }
   if(i%2===0)g.shadow(...q,.299,.207,a,.316);
   const count=phone?2:3;
   for(let v=0;v<count;v++){
    const dir=P+(rnd()-.5)*2.21;
    const span=(.107+.318*rnd())*(.377+.669*min(1,bulk/m));
    blade(g,z,rnd,...q,dir,span,.012+.017*rnd());
   }
  }
 }
}
// Empty cups and paired bracts on the crowns that stood through the rain.
// A release follows one of the existing gusts at the precise mother stem.
const heads=[
 [-95.63,1978.57,.729],[-83.69,1983.29,.643],
 [257.43,973.5,.912],[262.83,976.47,.773],[269.56,979.81,.716],
 [324.28,1036.64,.865],[330.61,1038.97,.976],[340.93,1042.68,.822],[346.08,1045.2,1.015],[353.61,1049.83,.845]
];
const anchor=[51,52,16],cup=[44,19,7],husk=[104,57,17],floss=[226,217,168];
function* motherPlants(s,g,z,phone){
 const sources=[];
 for(const [X,Y,H] of heads){
  if(abs(X-s.x)>s.rx||abs(Y-s.y)>s.ry)continue;
  yield;
  const rnd=rand(floor(X*174329+Y*311257));
  const a=.399+.314*(rnd()-.5);
  for(let j=0;j<(phone?3:4);j++){
   const primary=j===0;
   g.detail(!primary);
   const x=X+(primary?0:1.413*(rnd()-.5)),y=Y+(primary?0:.731*(rnd()-.5));
   const h=H*(primary?1:.552+.37*rnd()),A=a+(rnd()-.5)*.637;
   const Z=z(x,y),f=edge(x,y,A),lean=primary?.223:.22+.29*rnd();
   const sway=h*h*.603;
   const colour=rnd()<.4?anchor:husk;
   const p=(l,w,u,c,br)=>g.point(...f(l,w),Z,u,c,br,sway*(u/h)**2);
   const t=.008+.004*rnd();
   let lo=[p(0,-t,-.03,colour,.344),p(t,t,-.03,colour,.532),p(-t,t,-.03,colour,.293)];
   for(const [k,u] of [[.37,.543],[.82,.78],[1,1]]){
    const b=t*(1-.601*k);
    const hi=[p(k*lean,-b,h*u,colour,.824),p(k*lean+b,b,h*u,colour,1.091),p(k*lean-b,b,h*u,colour,.687)];
    for(let w=0;w<3;w++){const q=(w+1)%3;g.quad(lo[w],lo[q],hi[q],hi[w])}
    if(u<1){
     const sign=u>.69?-1:1;
     const run=h*(.162+.158*rnd()),spin=rnd()*1.97;
     let base=[hi[0],hi[1],hi[2]];
     const leaf=(v,w,tone,light,drop=0)=>{
      const z=.239*v-.591*v*v;
      const waver=spin*.246*v*v;
      return p(k*lean+run*(v*(.617+waver)-w*.732),sign*run*(v*.767+w),
        h*u+run*(z-.627*abs(w)+drop),tone,light);
     };
     for(let j=1;j<=4;j++){
      const v=j*.25,b=.122*sin(v*PI)+.009;
      const left=leaf(v,-b,anchor,.77),rib=leaf(v,0,husk,.98),right=leaf(v,b,anchor,.51);
      g.quad(base[0],left,rib,base[1]);g.quad(base[1],rib,right,base[2]);
      if(j<4){
       g.tri(base[0],left,leaf(v+.069,-b*1.48,husk,.781,-.057));
       g.tri(base[2],right,leaf(v+.212,b*1.62,anchor,.639,.019));
      }
      base=[left,rib,right];
     }
    }
    lo=hi;
   }
   const r=primary?.059:.028+.018*rnd();
   const seed=s.bands!==dryPass&&(primary||j===2);
   const n=phone?8:12;
   function bud(w,q,t,c,br){
    return p(lean+r*w*cos(q),r*w*sin(q),h+t*r,c,br);
   }
   const c=bud(0,0,1.13,cup,.653);
   const bottom=bud(0,0,-.5,anchor,.44);
   for(let i=0;i<n;i++){
    const q=tau*i/n,a=tau*(i+1)/n,m=(a+q)*.5;
    const d=.79+.23*cos(q)+.168*rnd();
    const lo=bud(.635,q,-.038,cup,d*.778),lip=bud(.865,q,.682,husk,d);
    const next=bud(.635,a,-.038,cup,d*.779),top=bud(.865,a,.682,cup,d);
    const spine=bud(1.19,m,1.029+.43*rnd(),husk,d*1.17);
    g.tri(bottom,lo,next);g.quad(lo,lip,top,next);g.tri(lip,c,top);
    const tip=bud(.936,m,.318,husk,d*.713);
    g.tri(lip,spine,tip);g.tri(tip,spine,top);g.tri(lo,tip,next);
    g.tri(lo,bud(1.11,q,.671,anchor,.796),tip);
   }
   if(seed){
    const n=phone?35:62;
    for(let k=0;k<n;k++){
     const a=k*2.399+.343*rnd(),t=(k+.611)/n;
     if(cos(a)>.32&&t<.616)continue;
     const gain=.581+.347*rnd()+.114*t;
     const w=.038+.063*rnd(),outside=(1.6+.34*rnd())*sqrt(1.-t*t);
     const h0=.72+1.721*t;
     const low=bud(.36,a,.823,husk,gain);
     const base=bud(outside*.73,a-w,h0*.807,straw,gain);
     const end=bud(outside,a-w*.845,h0,floss,gain+.193);
     const side=bud(outside,a+w,h0+.098,floss,gain);
     const peak=bud(outside*1.123,a+w,h0+.19,floss,1.12);
     g.tri(low,base,side);g.tri(base,end,side);g.tri(end,peak,side);
     if(!phone)g.tri(base,end,bud(outside*1.171,a-.23,h0+.138,floss,gain));
    }
   }
   if(primary&&seed){
    const [x,y]=f(lean,0);
    sources.push({x,y,z:Z+h+r*1.886,sway:sway*(1+r*1.886/h)**2});
   }
   g.shadow(x,y,.411,.332,A,s.bands===dryPass?.359:.612);
   for(let k=0;k<(phone?4:6);k++)blade(g,z,rnd,x,y,k*2.399,.136+.153*rnd(),.015);
  }
 }
 return sources;
}
const fleckVertex=`
uniform float sceneTime,twilight;
attribute vec4 parent;
attribute vec4 rest;
attribute vec4 timeKeys;
attribute vec3 straw;
varying vec3 tint;
void main(){
 float delay=timeKeys.x;
 float duration=timeKeys.y;
 float phase=timeKeys.z;
 float tick=mod(sceneTime-delay,10.300304);
 float u=min(1.,tick/duration);
 float drift=u*u*(1.37-.37*u);
 float tilt=sin(sceneTime*4.5+phase);
 float flutter=cos(sceneTime*2.31+phase);
 float gust=sin(sceneTime*1.22+dot(parent.xy,vec2(.218,.116)));
 float pulse=sin(sceneTime*1.558+dot(parent.xy,vec2(.391,.173)));
 float wind=sin(sceneTime*1.173+.227*parent.x+.301*parent.y+.712*gust);
 float wave=max(0.,wind)*(.597+.403*gust);
 float swing=.078+.154*wave;
 float offset=parent.w*(.074*(pulse+.61*gust)+swing*(.588+.374*wind+.122*sin(3.237*sceneTime+.814*parent.y)));
 vec3 launch=parent.xyz+vec3(offset,.44*offset,-swing*.213*wave*parent.w);
 vec3 p=mix(launch,rest.xyz,drift);
 float lift=sin(3.14159*u);
 p.z+=lift*(timeKeys.w+.099*flutter);
 p.xy+=lift*vec2(-.117,.26)*tilt;
 float reach=length(eyePoint()-p);
 float show=smoothstep(0.,.116,tick)*(1.-smoothstep(duration-.231,duration,tick))*(1.-smoothstep(7.,17.,reach));
 vec3 vertex=position;
 vertex.xy=mat2(flutter,sin(sceneTime*2.31+phase),-sin(sceneTime*2.31+phase),flutter)*vertex.xy;
 vertex.x+=vertex.z*(.39+.57*tilt);
 vertex.z+=vertex.y*.37*tilt;
 p+=vertex*show*rest.w;
 tint=straw*(.784+.121*flutter)*mix(vec3(1.),vec3(.20,.25,.40),twilight);
 gl_Position=projectWorld(p);
}`;
const fleckFragment=`
varying vec3 tint;
void main(){gl_FragColor=vec4(tint,1.);}
`;
function driftSeeds(src,z,phone){
 const g=new T.InstancedBufferGeometry(),origins=[],targets=[],times=[];
 for(const q of src){
  const rnd=rand(floor(q.x*98319+q.y*8413));
  const t=(PI*.42-q.x*.218-q.y*.116)/1.22;
  for(let j=0;j<(phone?4:6);j++){
   const x=q.x+1.845+2.102*rnd(),y=q.y+.441*(x-q.x)+.852*(rnd()-.5);
   origins.push(q.x,q.y,q.z,q.sway);
   targets.push(x,y,z(x,y)+.034,.721+.315*rnd());
   times.push(t+j*.093+.08*rnd(),1.98+.943*rnd(),rnd()*tau,.289+.512*rnd());
  }
 }
 const p=[],c=[],index=[],rnd=rand(83137);
 function vertex(x,y,z,material){
  p.push(x,y,z);
  for(const u of material)c.push(u/255);
  return p.length/3-1;
 }
 const low=vertex(0,0,-.024,cup),high=vertex(0,0,.003,husk);
 for(let j=0;j<7;j++){
  const a=tau*j/7,d=.017+.009*rnd();
  const x=d*cos(a),y=d*sin(a);
  const l=vertex(x-.188*y,y+.188*x,.012,floss);
  const r=vertex(x+.188*y,y-.188*x,.016,floss);
  const base=vertex(.21*x,.21*y,-.01,husk);
  const tip=vertex(1.25*x,1.25*y,.019,floss);
  index.push(low,base,high,high,l,r,l,r,tip);
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('straw',new T.Float32BufferAttribute(c,3));
 g.setAttribute('parent',new T.InstancedBufferAttribute(new Float32Array(origins),4));
 g.setAttribute('rest',new T.InstancedBufferAttribute(new Float32Array(targets),4));
 g.setAttribute('timeKeys',new T.InstancedBufferAttribute(new Float32Array(times),4));
 g.setIndex(index);g.instanceCount=origins.length/4;
 return g;
}
function prepare(x,y,rx,ry,bands){
 const s=soil(x,y,rx,ry);
 s.bands=bands;
 const isCut=bands===ledges;
 for(const [a,b,theta,L,p,h] of bands){
  const f=edge(a,b,theta);
  const n=ceil(L*3.);
  for(let j=0;j<n;j++){
   const u=(j+.5)/n-.5,t=L*u,e=1.-u*u*4;
   if(bands===hayRows){
    const v=.151*sin(1.816*t+a)+.078*sin(2.447*t-b);
    s.touch(...f(t,v),.72,p*.96+.073,theta,117,117,154);
   }else if(isCut){
    const v=.431+.17*cos(t*1.46+b);
    s.touch(...f(t,v),.93,.649+e*h*.42,theta,198,187,248);
    if(e>.49)s.touch(...f(t,v+.58*h),.673,.613,theta,129,141,201);
   }else{
    const v=.216*sin(t*.82)+.33*cos(t*1.273+.842*b);
    s.touch(...f(t,v),1.08,p*sqrt(e)*1.331+.256,theta,bands===dryPass?95:121,84,152);
    s.touch(...f(t-.161,v+.366*p),.904,p*sqrt(e)*.562+.13,theta,bands===dryPass?108:139,78,167);
   }
  }
 }
 s.bounds=new T.Sphere(new T.Vector3(x,y,0),hypot(rx,ry)+1.);
 return s;
}
export function createSward({world,U,air,shader,group}){
 const phone=matchMedia('(pointer: coarse)').matches;
 const cut=prepare(552,1207,22,18,ledges),near=prepare(261,976,18,10,kinks);
 const low=prepare(343,1044,32,17,expanse),pass=prepare(-90,1980,16,9,dryPass);
 const rake=prepare(306,1478,24,9,hayRows);
 rake.touch(313.31,1479.84,.927,.423,.801,118,99,244);
 const sites=[cut,near,low,pass,rake];
 for(const s of sites)s.bounds.center.z=world.height(s.x,s.y);
 const old=world.worksoil;
 function trampled(x,y){
  if(y<near.y0||y>=pass.y+pass.ry||x<pass.x0||x>=cut.x+cut.rx)return false;
  const s=x<0?pass:y>=rake.y0?rake:x>=cut.x0?cut:x>=low.x0?low:near;
  if(x<s.x0||x>=s.x+s.rx||y<s.y0||y>=s.y+s.ry)return false;
  const k=floor((x-s.x0)*4)+floor((y-s.y0)*4)*s.n;
  return s.clear[k]>122;
 }
 world.worksoil={
  worn(x,y){return trampled(x,y)||!!old?.worn(x,y)},
  shade(a,b,x,y){old?.shade(a,b,x,y);for(const s of sites)s.put(a,b,x,y)}
 };
 const material=shader(U,air+wakeVertex+vertex,fragment);
 material.transparent=true;material.forceSinglePass=true;material.alphaToCoverage=true;
 const contact=shader(U,air+shadowVertex,shadowFragment);
 const fluff=shader(U,air+fleckVertex,fleckFragment);
 Object.assign(contact,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,
  polygonOffsetUnits:-1,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,
  blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,forceSinglePass:true});
 function* make(s){
  const rnd=rand(2674327+s.x),g=paint(world.height,s.bands===dryPass);
  if(s.bands===ledges)yield* chalkCut(g,world.height,rnd,phone);
  else if(s.bands===hayRows)yield* cutGrass(g,world.height,rnd,phone);
  else{
   yield* lodged(s.bands,g,world.height,phone);
   const plants=yield* motherPlants(s,g,world.height,phone);
   if(plants.length){
    const flight=driftSeeds(plants,world.height,phone);
    const seed=new T.Mesh(flight,fluff);
    seed.name='Sward flight / '+s.x;seed.visible=false;seed.renderOrder=9;seed.frustumCulled=false;
    s.seed=seed;s.parents=plants;group.add(seed);
   }
  }
  const mesh=new T.Mesh(g.finish(),material);
  mesh.name='Sward / '+s.x;mesh.visible=false;mesh.renderOrder=9.28;mesh.frustumCulled=false;
  const mark=new T.Mesh(g.footing(),contact);
  mark.name='Sward stain / '+s.x;mark.visible=false;mark.renderOrder=10;mark.frustumCulled=false;
  group.add(mesh,mark);s.mesh=mesh;s.mark=mark;
 }
 function release(s){
  s.pending=null;
  if(!s.mesh)return;
  if(s.seed){group.remove(s.seed);s.seed.geometry.dispose();s.seed=s.parents=null}
  group.remove(s.mesh,s.mark);s.mesh.geometry.dispose();s.mark.geometry.dispose();s.mesh=s.mark=null;
 }
 function show(fr,q,h,eye){
  if(h<0.)material.transparent=!U.sampleMask?.value;
  for(const s of sites){
   const r=eye.distanceToSquared(s.bounds.center),limit=s.bounds.radius;
   if(r>(limit+101)**2)release(s);
   const visible=h<0.&&r<(54+limit)**2&&fr.intersectsSphere(s.bounds);
   // Walkers have 34 metres of approach to build the mesh. Each step
   // advances one small group. A map jump completes a visible site now.
   if(h<0.&&!s.mesh&&r<(88+limit)**2){
    s.pending??=make(s);
    do{
     if(s.pending.next().done){s.pending=null;break}
    }while(visible)
   }
   if(s.mesh){
    s.mesh.visible=visible;s.mark.visible=visible&&r<(34+limit)**2;
    if(visible){
     const g=s.mesh.geometry;
     const full=r<(23+limit)**2;
     g.setDrawRange(0,full?g.index.count:g.userData.distant);
    }
   }
   if(s.seed)s.seed.visible=visible&&s.parents.some(p=>(eye.x-p.x)**2+(eye.y-p.y)**2<21*21);
  }
 }
 function dispose(){
  for(const s of sites)release(s);
  material.dispose();contact.dispose();fluff.dispose();
  world.worksoil=old;
 }
 return {show,dispose};
}

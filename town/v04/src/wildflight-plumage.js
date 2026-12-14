import * as T from '../../../work/node_modules/three/build/three.module.js';

// The model faces +Y. A unit is one half-span. The near and reflected
// views use the same solid bodies, folded feathers, toes and bill.
const {sin,cos,hypot,PI,abs,max,min,sqrt}=Math;
const tau=2*PI,sides=[-1,1];
const color=(rgb,v=1)=>rgb.map(c=>c*v);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const cross=(a,b,c,d)=>{
 const x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2],u=c[0]-d[0],v=c[1]-d[1],w=c[2]-d[2];
 const l=y*w-z*v,m=z*u-x*w,n=x*v-y*u,k=1/max(1e-8,hypot(l,m,n));
 return [k*l,k*m,k*n];
};
const cap=[.013,.032,.069],deep=[.009,.013,.023],slate=[.032,.048,.077],pearl=[.91,.903,.831],shade=[.53,.608,.669];
const plum=[.392,.076,.026],buff=[.747,.573,.374],gilt=[.904,.397,.052],ivory=[.951,.924,.809],eye=[.006,.006,.013];
export function sculpture(){
 const xyz=[],norm=[],paint=[],lining=[],rig=[],idx=[],second=[],twist=[];
 function point(p,n,c,under,part=0,dip=p,bend=n){
  xyz.push(...p);norm.push(...n);paint.push(...c);lining.push(...(under||c));
  rig.push(part);second.push(...dip);twist.push(...bend);
  return rig.length-1;
 }
 function quad(a,b,c,d){idx.push(a,b,c,a,c,d)}
 // Rings follow the centreline, including the return of the heron's
 // neck. Parallel profiles encode the second curve in its fishing strike.
 function loft(rows,dye,part=0,count=9,other=rows){
  // Interpolate the larger cross-sections before computing the normals.
  // Radius and centre travel together, preventing a hard joint in the S.
  const refine=count>=9;
  if(refine){
   const split=path=>{
    const all=[];
    for(let i=0;i<path.length-1;i++){
     const a=path[max(0,i-1)],b=path[i],c=path[i+1],d=path[min(path.length-1,i+2)];
     all.push(b,Array.from({length:5},(_,j)=>(9*((b[j]??b[3])+(c[j]??c[3]))-(a[j]??a[3])-(d[j]??d[3]))/16));
    }
    all.push(path[path.length-1]);
    return all;
   };
   const same=rows===other;
   rows=split(rows);other=same?rows:split(other);
  }
  const last=rows.length-1,start=rig.length;
  function shells(path){
   return path.map(([x,y,z,w,h=w],i)=>{
    const a=path[max(0,i-1)],b=path[min(last,i+1)];
    const u=b[1]-a[1],v=b[2]-a[2],k=1/max(.00001,hypot(u,v));
    return Array.from({length:count},(_,j)=>{
     const t=tau*j/count;
     return [x+w*cos(t),y-k*v*h*sin(t),z+k*u*h*sin(t)];
    });
   });
  }
  const rings=shells(rows),alt=other===rows?rings:shells(other);
  for(let i=0;i<=last;i++)for(let j=0;j<count;j++){
   const k=(j+1)%count,l=(j+count-1)%count;
   const normal=q=>cross(q[min(last,i+1)][j],q[max(i-1,0)][j],q[i][k],q[i][l]);
   const n=normal(rings),m=rings===alt?n:normal(alt);
   const c=typeof dye==='function'?dye(refine?Math.round(i/2):i,sin(j*tau/count),j):dye;
   const o=point(rings[i][j],n,c,null,part,alt[i][j],m);
   if(i)quad(o-count,start+(i-1)*count+k,start+i*count+k,o);
  }
 }
 function oval(p,r,c,part=0,n=7,target=p){
  const rings=([x,y,z])=>[-.999,-.672,0,.672,.999].map(t=>{
   const s=sqrt(1-t*t);
   return [x,y+r[1]*t,z,r[0]*s,r[2]*s];
  });
  loft(rings(p),c,part,n,rings(target));
 }
 function feather(rows,top,under,part,side=1){
  // The ridged centre catches a little light even seen edge-on. Each row
  // runs from the leading to the trailing edge, in the local feather plane.
  const K=rows[0].length;
  for(let i=0;i<rows.length;i++)for(let j=0;j<K;j++){
   const row=rows[i],p=row[j];
   let n=cross(row[min(K-1,j+1)],row[max(0,j-1)],rows[min(rows.length-1,i+1)][j],rows[max(0,i-1)][j]);
   if(n[2]<0)n=n.map(x=>-x);
   const a=typeof top==='function'?top(i,j):top,b=typeof under==='function'?under(i,j):under;
   const o=point([side*p[0],p[1],p[2]],[side*n[0],n[1],n[2]],a,b,part);
   if(i&&j)quad(o-K-1,o-K,o,o-1);
  }
 }
 function quill(side,part,a,b,w,arc,top,under,curve=0,spotted=false){
  const u=b[1]-a[1],v=a[0]-b[0],k=1/hypot(u,v);
  const knots=spotted?[0,.41,.694,.765,.842,.914,1]:[0,.41,.72,.936,1];
  const widths=spotted?[.66,1,.825,.753,.628,.468,.059]:[.66,1,.8,.46,.059];
  const rows=knots.map((t,i)=>{
   const p=mix(a,b,t),r=w*widths[i];
   return [-1,0,1].map(j=>[p[0]+u*k*j*r,p[1]+v*k*j*r-curve*t*(1-t)*4,
    p[2]+t*(1-t)*4*arc-.083*abs(j)*r]);
  });
  const spot=(i,j)=>spotted&&j===1&&(i===3||i===4);
  feather(rows,(i,j)=>spot(i,j)?[.562,.552,.51]:color(top,(j===1?1:.952)*(1.-.152*knots[i])),
   spotted?(i,j)=>spot(i,j)?buff:under:under,part,side);
 }
 function build(){
  const g=new T.InstancedBufferGeometry();
  for(const [key,data,k] of [['position',xyz,3],['normal',norm,3],['mantle',paint,3],['lining',lining,3],['joint',rig,1],['strike',second,3],['turn',twist,3]]){
   g.setAttribute(key,new T.Float32BufferAttribute(data,k));
  }
  g.setIndex(idx);g.instanceCount=0;return g;
 }
 return {point,loft,oval,feather,quill,quad,tri(a,b,c){idx.push(a,b,c)},build};
}

function wings(f,white){
 for(const side of sides){
  // Distinct camber at shoulder, elbow and wrist. Primary slots are cut
  // into the outer edge of the large wing, the swallow has a sickle tip.
  const sections=white?[
   [.046,.149,-.244,.023],[.133,.174,-.339,.038],[.234,.178,-.368,.042],
   [.333,.195,-.374,.045],[.472,.211,-.398,.039],[.549,.208,-.387,.028],[.652,.18,-.364,.018]
  ]:[
   [.048,.137,-.209,.037],[.152,.172,-.22,.052],[.271,.184,-.18,.05],
   [.419,.199,-.119,.038],[.548,.184,-.107,.032],[.702,.101,-.116,.021],
   [.842,-.006,-.15,.011],[.944,-.109,-.181,.002],[1,-.19,-.198,-.008]
  ];
  const plumes=[0,.091,.31,.53,.68,.83,1];
  const rows=sections.map(([x,a,b,z])=>plumes.map(t=>[
   x,a+(b-a)*t,z+(a-b)*(.289*t*(1.-t)-.057*t)
  ]));
  const coat=white?pearl:cap,underside=white?[.738,.805,.868]:[.29,.266,.239];
  const face=(i,j)=>color(white?coat:i>4||j>=4?slate:coat,[.905,1.054,1.026,.937,.841,.813,.732][j]);
  const back=(i,j)=>white?color(underside,[.88,.955,1,1,.931,.88,.79][j]):
   i<=3&&j<=2?[.476,.417,.337]:i<5&&j<4?underside:[.069,.077,.1];
  f.feather(rows,face,back,1,side);
  if(white){
   const fan=[[.821,.154],[.93,.076],[1.,-.018],[.996,-.117],[.946,-.222],[.866,-.307],[.764,-.372],[.662,-.426]];
   for(const [i,[x,y]] of fan.entries()){
    f.quill(side,1,[.505+.041*sin(i*.57),.157-.071*i,.043-.007*i],
     [x,y,-.007-.009*i],.072-.011*cos(i),.021, color(pearl,1.048-.017*i),color(shade,1.13-.016*i),.016);
   }
   for(let j=0;j<7;j++){
    const x=.107+.073*j;
    f.quill(side,1,[x+.041,-.129,.064-.002*j],[x,-.351-.061*sin(.46*j)-.012*j,-.01-.004*j],.055,.017,
     color(pearl,.974+.026*cos(4*j)),shade);
   }
  }else{
   for(let i=0;i<4;i++){
    f.quill(side,1,[.352+.064*i,.061,.073-.009*i],[.698+i*.083,-.131-.025*i,.001-i*.005],.04,.017,
     color(slate,.788+.093*i),j=>mix(underside,[.073,.081,.118],min(1,j*.44)));
   }
  }
 }
}
function swallow(f){
 const profile=[
  [0,-.328,.012,.006,.004],[0,-.226,.015,.052,.039],[0,-.107,.014,.076,.064],
  [0,-.003,.009,.096,.091],[0,.086,.011,.099,.096],[0,.138,.022,.078,.076],[0,.19,.04,.043,.046]
 ];
 f.loft(profile,(i,z)=>{
  if(z>.013)return i===1?[.054,.115,.157]:cap;
  if(i===5)return deep;
  return i<2?[.345,.32,.244]:z<-.45?buff:[.224,.174,.132];
 },0,12);
 f.loft([[0,.11,.04,.036,.037],[0,.144,.055,.074,.074],[0,.193,.057,.081,.074],
  [0,.241,.057,.059,.05],[0,.259,.047,.03,.026]],(i,z)=>z<-.31||i===3&&z>.32?plum:z<.21?deep:cap,3,12);
 f.loft([[0,.238,.047,.047,.02],[0,.267,.047,.031,.017],[0,.303,.042,.002,.002]],deep,3,7);
 for(const side of sides){
  f.oval([side*.073,.206,.067],[.014,.018,.017],eye,3,6);
  f.oval([side*.085,.21,.073],[.003,.004,.004],[.583,.692,.751],3,5);
  // The pale subterminal spots move with the individual tail feathers.
  const tips=[[.021,-.441],[.082,-.472],[.128,-.523],[.185,-.598],[.251,-.779]];
  for(const [j,[x,y]] of tips.entries()){
   const a=[.018*j,-.184,-.009+.003*j],b=[x,y,-.038+.006*j];
   f.quill(side,2,a,b,.048-.002*j,j===4?.021:.013,color(slate,.61+j*.062),[.042,.053,.071],0,j>0&&j<4);
   if(j===4){
    // A narrow, rounded shaft keeps the outer streamers continuous when
    // they turn edge-on. The pale spots are part of the vane itself.
    f.loft([0,.41,.72,.936,1].map(t=>{
     const [x,y,z]=mix(a,b,t);
     return [side*x,y,z+.084*t*(1-t),.013-.009*t,.009-.006*t];
    }),slate,7,5);
   }
  }
 }
 wings(f,false);
}
function egret(f,fishing){
 const pale=[.646,.726,.821],neck=[.937,.916,.852],feet=[.017,.023,.035];
 const part=fishing?5:3;
 f.loft([[0,-.326,.026,.009,.014],[0,-.227,.033,.062,.049],[0,-.128,.013,.094,.079],
  [0,.012,.004,.122,.112],[0,.112,.002,.116,.117],[0,.177,.011,.082,.084],[0,.2,.012,.04,.039]],
  (i,z)=>z<-.4?pale:color(pearl,.941+.093*z),0,12);
 for(const side of sides){
  for(let j=0;j<4;j++){
   f.quill(side,fishing?0:2,[.019*j,-.109,.051],[.019+.029*j,-.408+.011*j,.026-.008*j],.033,.009,
    color(pearl,1.-j*.03),shade);
  }
  if(fishing){
   // These toes disappear under the real water plane. The ankle and the
   // two short seams on the folded coverts remain legible from the bank.
   const x=side*.052,d=side*.059;
   f.loft([[x,-.078,-.033,.027],[x,-.091+d,-.147,.017],[x,-.131+d,-.266,.013],
    [x,-.132+d,-.288,.016],[x,-.12+d,-.304,.011],[x,-.071+d,-.631,.008]],feet,0,6);
   f.loft([[side*.036,-.375,.011,.002,.002],[side*.073,-.251,.031,.041,.04],
    [side*.081,-.151,.027,.047,.064],[side*.08,-.052,.032,.055,.092],[side*.075,.057,.04,.047,.083],
    [side*.059,.127,.029,.023,.032]],(i,z)=>color(pearl,.796+.163*z+.017*i),0,9);
   for(let j=0;j<6;j++){
    const X=side*(.109+.024*sin(.531*j)),z=.089-.018*j;
    f.loft([[X*.763,.061-.009*j,z,.002,.003],[X,-.05,z+.006,.007,.015],
     [X*.941,-.155,z-.003,.008,.014],[X*.756,-.235-.01*j,z-.014,.004,.01],[X*.652,-.302-.011*j,z-.026,.001,.001]],
     color(pearl,.977-.043*j),0,6);
   }
  }else{
   const x=side*.037;
   f.loft([[x,-.084,-.04,.027],[x,-.177,-.081,.017],[x,-.35,-.092,.012],[x,-.386,-.094,.014],
    [x,-.425,-.09,.009],[x,-.667,-.075,.009]],feet,0,6);
   for(let i=-1;i<=1;i++)f.loft([[x,-.651,-.076,.008],[x+.012*i,-.71,-.069,.0055],
    [x+.024*i,-.782+.016*abs(i),-.078+.017*i,.002]],feet,0,5);
  }
 }
 const perch=[[0,.107,.018,.074],[0,.181,.043,.078],[0,.224,.116,.061],[0,.212,.205,.052],
  [0,.149,.287,.043],[0,.128,.363,.038],[0,.151,.434,.034],[0,.221,.484,.036],[0,.275,.489,.038]];
 const dart=[[0,.107,.018,.074],[0,.204,.063,.074],[0,.302,.095,.062],[0,.399,.084,.05],
  [0,.474,.045,.043],[0,.531,-.024,.036],[0,.571,-.107,.032],[0,.606,-.189,.031],[0,.656,-.25,.034]];
 const tucked=[[0,.127,.002,.077],[0,.196,-.012,.072],[0,.252,.027,.054],[0,.249,.076,.047],
  [0,.185,.097,.041],[0,.178,.134,.038],[0,.209,.158,.035],[0,.26,.162,.04]];
 f.loft(fishing?perch:tucked,(i,z)=>color(neck,.885+.094*z+.01*i),part,12,fishing?dart:tucked);
 // The angle of the bill changes with the strike, with the eye kept close
 // to the long axis. Separate ochre and dark mandibular edges at the tip.
 function face([x,y,z,...r],dip){
  const q=dip?-1.09:fishing?-.125:-.037;
  return [x,(dip?.654:fishing?.266:.249)+y*cos(q)-z*sin(q),(dip?-.248:fishing?.488:.163)+y*sin(q)+z*cos(q),...r];
 }
 function head(rows,c,n){
  f.loft(rows.map(p=>face(p,false)),c,part,n,rows.map(p=>face(p,fishing)));
 }
 head([[0,-.079,.002,.004],[0,-.038,.006,.036,.041],[0,.006,.013,.048,.048],
  [0,.061,.011,.04,.037],[0,.095,.002,.026,.019]],neck,10);
 head([[0,.059,.002,.033,.028],[0,.111,.003,.024,.019],[0,.187,0,.013,.012],[0,.282,-.007,.0007,.001]],
  (i,z)=>i===3?slate:z<-.5?[.46,.193,.025]:z>.6?[.997,.615,.122]:gilt,8);
 for(const s of sides){
  const lens=(p,r,c,n)=>f.oval(face(p,false),r,c,part,n,face(p,fishing));
  lens([s*.036,.054,.017],[.008,.031,.015],[.715,.531,.104],6);
  lens([s*.044,.039,.022],[.006,.011,.011],[.983,.694,.115],7);
  lens([s*.049,.039,.022],[.004,.0069,.0069],eye,6);
  lens([s*.052,.042,.025],[.0015,.0017,.0017],ivory,5);
  head([[s*.018,-.107,.013,.001],[s*.023,-.064,.022,.005,.004],[s*.019,.008,.041,.008,.014]],pearl,5);
  head([[s*.024,.08,-.006,.001],[s*.018,.137,-.006,.002],[s*.002,.267,-.009,.0008]],plum,4);
 }
 if(!fishing)wings(f,true);
}

export function plumage(kind){
 const f=sculpture();
 if(kind==='swallow')swallow(f);
 else egret(f,kind==='fishing');
 return f.build();
}

// A shared material. The basis, wing and rudder describe an entire bird.
// The circulation, reflexes and illumination are identical in the mirror.
export const flightVertex=`
uniform vec3 sun,solar;
uniform float twilight;
uniform vec2 viewport;
attribute vec3 mantle,lining,strike,turn;
attribute float joint;
attribute vec4 origin,forward,sideAxis,wing,rudder;
// Thin vanes and bill tips can cover an MSAA sample without covering
// the pixel centre. Interpolate pigment inside the covered triangle.
centroid varying vec3 shade;
varying float height;
vec2 rot(vec2 p,float a){
 float c=cos(a),s=sin(a);
 return vec2(p.x*c-p.y*s,p.x*s+p.y*c);
}
void main(){
 vec3 p=position,n=normal;
 vec3 top=mantle,base=lining;
 float fine=0.;
 if(joint==1.){
  // The three pieces meet at the elbow and wrist. Smooth the normal over
  // both joints. Roll affects the left and right strokes independently.
  float side=sign(p.x),x=abs(p.x),d=max(0.,x-.064);
  vec3 r=vec3(min(d,.321),clamp(d-.321,0.,.276),max(0.,d-.597));
  vec3 angle=wing.xyz+side*rudder.z*vec3(.046,.102,.157);
  float sweep=wing.w*smoothstep(.29,.91,x);
  float a=mix(mix(angle.x,angle.y,smoothstep(.297,.471,x)),angle.z,smoothstep(.556,.795,x));
  vec2 arc=vec2(dot(cos(angle),r),dot(sin(angle),r));
  float twist=(.61*wing.w-.076*wing.x)*smoothstep(.29,.91,x);
  p.yz=rot(p.yz,twist);
  p.xz=vec2(side*(.064+arc.x*cos(sweep)),arc.y)+rot(vec2(0.,p.z),side*a);
  p.y-=x*sweep*.631;
  n.yz=rot(n.yz,twist);
  n.xz=rot(n.xz,side*a);
  n.xy=rot(n.xy,-side*sweep);
  fine=.24+.68*smoothstep(.2,.96,x);
 }else if(joint==2.||joint==7.){
  if(joint==7.){
   // Keep a narrow trace in the phone pass. Cap the correction in model
   // space so distant streamers can disappear with the rest of the tail.
   float halfPixel=length(eyePoint()-origin.xyz)/max(.01,viewport.y*projectionMatrix[1][1]*origin.w);
   float radius=.009-.006*smoothstep(.184,.779,-p.y);
   p+=n*clamp(1.16*halfPixel-radius,0.,.026);
  }
  p.x*=rudder.x;
  p.yz=rot(p.yz+vec2(.164,0.),rudder.y)-vec2(.164,0.);
  n.yz=rot(n.yz,rudder.y);
  fine=.51;
 }else if(joint==3.){
  // Right banking already lowers the right wing in the world basis.
  // Counter-rotate the raised head to keep the eyes near level.
  float t=rudder.z*.69*smoothstep(.082,.185,p.y);
  p.xz=rot(p.xz,t);
  n.xz=rot(n.xz,t);
 }else if(joint==5.){
  p=mix(p,strike,rudder.w);
  n=normalize(mix(n,turn,rudder.w));
  float lift=smoothstep(.076,.401,position.z);
  p.yz+=lift*wing.yx;
  float yaw=-wing.z*smoothstep(.049,.243,position.z);
  p.xy=rot(p.xy,yaw);
  n.xy=rot(n.xy,yaw);
 }
 vec3 up=cross(sideAxis.xyz,forward.xyz);
 mat3 basis=mat3(sideAxis.xyz,forward.xyz,up);
 vec3 at=origin.xyz+origin.w*(basis*p);
 vec3 view=normalize(eyePoint()-at);
 n=basis*n;
 vec3 dye=top;
 if(fine>0.&&dot(n,view)<0.){dye=base;n=-n;}
 float exposure=dot(n,sun);
 float rim=1.-abs(dot(n,view));
 float backLight=max(0.,dot(-view,sun));
 vec3 sky=vec3(.423,.501,.607)*(.967+.317*n.z);
 vec3 earth=vec3(.119,.095,.05)*max(0.,-n.z);
 vec3 light=sky+earth+solar*(.059+.881*max(0.,exposure)+.264*fine*max(-exposure,0.));
 // Cooler occlusion beneath the coverts, with a warm transmitted edge.
 float mantleShade=smoothstep(.39,.75,dye.b)*(1.-smoothstep(-.56,.57,n.z));
 light*=mix(vec3(1.),vec3(.493,.616,.735),mantleShade);
 // The underside and the shoulder fall away in backlight. A thin edge
 // of the outer web still transmits the warm light over bright water.
 float web=smoothstep(.16,.62,fine);
 float pale=smoothstep(.35,.74,dye.b);
 light*=1.-pale*(.136+.135*web)*backLight*(1.-max(exposure,0.));
 vec3 gloss=vec3(.034,.052,.076)*smoothstep(.18,.99,n.z)*max(0.,1.-3.*dye.r);
 // The common finishing pass already applies the blue night grade.
 vec3 body=dye*light+gloss*(1.-.62*twilight)+solar*(.115+.184*fine)*rim*rim*backLight*backLight*sqrt(dye.r);
 shade=mix(body,vec3(.853,.898,.985),haze(at));
 height=at.z-mirrorHeight;
 gl_Position=projectWorld(at);
}`;
export const flightFragment=`
uniform float mirrorHeight,restMask;
centroid varying vec3 shade;
varying float height;
void main(){
 // The post pass treats these as animated surfaces even in a still view.
 float live=restMask>.5?-8.:0.;
 if(mirrorHeight>=0.){
  if(height<0.)discard;
  live=height/max(.035,height+cameraPosition.z-mirrorHeight);
 }
 gl_FragColor=vec4(shade,live);
}`;

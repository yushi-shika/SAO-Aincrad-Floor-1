import * as T from '../../../work/node_modules/three/build/three.module.js';
import {roofLight} from './rooftops-surface.js';

// Ornament locations and dimensions come from the upper envelope of the
// original mesh. Only the prototypes are stored as vertices. Each little
// shed, cap, or fruit tree adds a transform to its own instanced draw.
function builder(){
 const xyz=[],surface=[];
 function triangle(a,b,c,t){
  xyz.push(...a,...b,...c);
  for(let i=0;i<3;i++)surface.push(...t);
 }
 function quad(a,b,c,d,t){triangle(a,b,c,t);triangle(a,c,d,t)}
 function block(l,r,s,n,b,t,side,cap=side){
  const a=[l,s,b],u=[r,s,b],v=[r,n,b],w=[l,n,b];
  const A=[l,s,t],U=[r,s,t],V=[r,n,t],W=[l,n,t];
  quad(a,u,U,A,side);quad(u,v,V,U,side);quad(v,w,W,V,side);quad(w,a,A,W,side);
  quad(A,U,V,W,cap);
 }
 function ring(x,y,z,r,steps=6,twist=.32){
  return Array.from({length:steps},(_,i)=>{
   const a=i*2*Math.PI/steps+twist;
   return [x+r*Math.cos(a),y+r*Math.sin(a),z];
  });
 }
 function band(lo,hi,col){
  for(let i=0;i<lo.length;i++){const j=(i+1)%lo.length;quad(lo[i],lo[j],hi[j],hi[i],col)}
 }
 function lid(row,top,col){
  for(let i=0;i<row.length;i++)triangle(row[i],row[(i+1)%row.length],top,col);
 }
 return {xyz,surface,triangle,quad,block,ring,band,lid};
}
const limestone=[.57,.468,.313,6],oak=[.158,.078,.037,4],fir=[.106,.061,.032,4];
const lead=[.104,.167,.179,3],soot=[.015,.011,.009,0];
function pot(){
 const g=builder(),a=g.ring(0,0,-.033,.27),b=g.ring(0,0,.34,.199);
 const c=g.ring(0,0,.394,.259),d=g.ring(0,0,.423,.152);
 g.band(a,b,[.321,.115,.063,6]);
 g.band(b,c,[.222,.064,.037,0]);
 g.band(c,d,[.436,.216,.124,0]);
 g.lid(d,[0,0,.352],soot);
 return g;
}
function dormer(){
 const g=builder(),a=[-.748,0,-.24],b=[.748,0,-.24],u=[.748,0,1.15],v=[-.748,0,1.15],p=[0,0,1.737];
 const cheeks=[.347,.24,.168,6],pane=[.014,.041,.056,2];
 g.quad(a,b,u,v,cheeks);g.triangle(v,u,p,limestone);
 g.triangle(a,v,[-.748,-1.456,1.15],oak);g.triangle(u,b,[.748,-1.456,1.15],oak);
 for(const sign of [-1,1]){
  const r=[sign*.917,.132,1.083],q=[0,.132,1.86];
  g.quad(r,q,[0,-1.98,1.86],[sign*.917,-1.98,1.083],lead);
  g.quad([r[0],.119,r[2]],[0,.119,1.86],[0,.119,1.716],[sign*.917,.119,.96],fir);
  g.quad([sign*.62,.025,.018],[sign*.51,.025,.018],[sign*.51,.025,1.137],[sign*.62,.025,1.137],oak);
 }
 g.quad([-.45,.013,.226],[.45,.013,.226],[.45,.013,1.03],[-.45,.013,1.03],pane);
 g.quad([-.043,.027,.212],[.043,.027,.212],[.043,.027,1.038],[-.043,.027,1.038],limestone);
 g.quad([-.46,.027,.718],[.46,.027,.718],[.46,.027,.79],[-.46,.027,.79],limestone);
 g.block(-.607,.607,.0,.129,.108,.224,limestone);
 return g;
}
function orchard(){
 const g=builder(),bark=[.095,.069,.038,0];
 g.band(g.ring(0,0,-.04,.073,5),g.ring(.033,.044,.64,.044,5),bark);
 const lobe=(x,y,z,r,h,i)=>{
  const a=g.ring(x,y,z-.36*h,r*.877,6,i*2.91),b=g.ring(x+.058,y-.027,z+.39*h,r,6,i*2.91+.312);
  const low=[.037,.081,.026,1],mid=[.084,.164,.042,1],tip=[.163,.241,.058,1];
  for(let j=0;j<6;j++){
   b[j][2]+=.034*Math.cos(7.1*j+i);
   a[j][0]+=.132*Math.sin(2.35*j+i);
  }
  g.lid(a,[x,y,z-.91*h],low);g.band(a,b,mid);g.lid(b,[x+.113,y,z+h],tip);
 };
 lobe(.126,-.028,.735,.616,.32,1);
 lobe(-.463,.153,.543,.503,.259,2);
 lobe(.328,.372,.564,.46,.301,3);
 lobe(.068,-.495,.592,.472,.208,4);
 return g;
}
function raisedGarden(){
 const g=builder(),leaf=[.079,.134,.032,1],soil=[.12,.083,.054,0];
 const clay=[.271,.161,.101,0];
 g.block(-1,1,-1,1,-.071,.35,clay,soil);
 for(let i=-1;i<=1;i++){
  const y=i*.604;
  g.quad([-.897,y-.237,.364],[.897,y-.237,.364],[.897,y,.603],[-.897,y,.603],leaf);
  g.quad([-.897,y+.237,.364],[.897,y+.237,.364],[.897,y,.603],[-.897,y,.603],leaf);
 }
 return g;
}
function pergola(){
 const g=builder();
 for(const x of [-.864,.864])for(const y of [-.78,.78])g.block(x-.053,x+.053,y-.061,y+.061,-.05,2.33,oak);
 const leaf=[.127,.152,.043,1];
 for(const y of [-.78,0,.78])g.block(-.98,.98,y-.062,y+.062,2.23,2.415,oak);
 for(let i=-3;i<=3;i++){
  const x=i*.282;
  const col=i%2?leaf:[.21,.224,.053,1];
  g.quad([x-.109,-.96,2.395],[x+.115,-.96,2.395],[x+.115,.96,2.493],[x-.109,.96,2.493],col);
 }
 return g;
}
// Close work stays entirely below the two measured roof planes. A canted
// drip edge, overlapping lead aprons, pegs and a little quatrefoil vent
// give the opening a reveal without changing the clearance or footprint.
function atticTrim(){
 const g=builder(),copper=[.209,.287,.246,5],gold=[.494,.276,.096,5];
 const deep=[.049,.031,.017,4],rim=[.36,.173,.071,4],chalk=[.415,.302,.179,6];
 const frame=[.189,.092,.041,4],rough=[.053,.066,.064,5];
 const faceRing=(x,z,a,b,y,n,color)=>{
  const p=(i,r)=>[x+Math.cos(i*2*Math.PI/n)*r,y,z+Math.sin(i*2*Math.PI/n)*r];
  for(let i=0;i<n;i++){
   if(a===0)g.triangle(p(i,b),p(i+1,b),[x,y,z],color);
   else g.quad(p(i,a),p(i,b),p(i+1,b),p(i+1,a),color);
  }
 };
 for(const sign of [-1,1]){
  const rect=(a,b,y,l,h,col)=>g.block(Math.min(sign*a,sign*b),Math.max(sign*a,sign*b),.006,y,l,h,col);
  rect(.43,.552,.098,.2,1.087,frame);
  rect(.412,.449,.063,.22,1.061,rim);
  rect(.538,.56,.104,.225,1.117,chalk);
  rect(.594,.698,.059,.074,1.078,oak);
  rect(.676,.705,.071,.03,1.101,rim);
  rect(.209,.221,.047,.224,1.035,deep);
  for(const z of [.313,.916]){
   faceRing(.638*sign,z,.0,.035,.064,8,deep);
   faceRing(.638*sign,z,.0,.019,.067,8,gold);
  }
  const p=(x,y,dz)=>[sign*x,y,1.86-x*.777/.917+dz];
  g.quad(p(.917,.132,0),p(.917,-1.98,0),p(.917,-1.98,-.097),p(.917,.132,-.097),copper);
  g.quad(p(.917,.132,-.093),p(.917,-1.98,-.093),p(.709,-1.98,-.093),p(.709,.132,-.093),deep);
  g.quad(p(0,.128,-.093),p(.895,.128,-.093),p(.895,-.1,-.093),p(0,-.1,-.093),fir);
  g.quad(p(0,.126,-.047),p(.91,.126,-.047),p(.91,.126,-.074),p(0,.126,-.074),gold);
  g.quad([sign*.749,.0,.05],[sign*.749,-1.312,1.15],[sign*.749,-1.44,1.223],[sign*.749,.0,1.223],oak);
  g.quad([sign*.749,.0,-.11],[sign*.749,-1.465,1.201],[sign*.749,-1.224,1.224],[sign*.749,.0,.19],rough);
  for(const x of [.112,.729])faceRing(sign*x,1.86-x*.777/.917-.089,.0,.019,.129,7,gold);
 }
 g.block(-.557,.557,.007,.086,1.025,1.119,frame);
 g.block(-.636,.636,.008,.128,1.097,1.167,oak);
 g.block(-.592,.592,.005,.111,1.167,1.203,rim);
 g.block(-.041,.041,.025,.078,.234,1.031,frame);
 g.block(-.43,.43,.027,.081,.717,.776,frame);
 g.block(-.42,.42,.016,.045,.464,.478,deep);
 g.block(-.551,.551,.008,.1,.197,.246,frame);
 g.block(-.612,.612,.031,.131,.103,.127,deep);
 g.block(-.579,.579,.061,.131,.151,.178,copper);
 g.quad([-.77,.131,-.115],[.77,.131,-.115],[.77,.013,.038],[-.77,.013,.038],rough);
 faceRing(0,1.375,0,.164,.019,20,deep);
 faceRing(0,1.375,.126,.167,.028,20,oak);
 faceRing(0,1.375,.125,.137,.032,20,gold);
 for(let i=0;i<4;i++)faceRing(.062*Math.cos(i*Math.PI/2),1.375+.062*Math.sin(i*Math.PI/2),.039,.052,.033,9,chalk);
 faceRing(0,1.375,0,.029,.034,8,gold);
 return g;
}
const vertex=`
attribute vec4 anchor,axes,stock;
varying highp vec3 wp;
flat out vec4 pat;
varying vec2 tone;
varying vec3 lining;
void main(){
 lining=position;
 vec2 p=position.xy*axes.zw;
 wp=anchor.xyz+vec3(p.x*axes.x-p.y*axes.y,p.x*axes.y+p.y*axes.x,position.z*anchor.w);
 pat=stock;tone=fract(anchor.xy*vec2(.1531,.01917));
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}
`;
const fragment=roofLight+`
flat in vec4 pat;
varying vec2 tone;
varying vec3 lining;
void main(){
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
 float grit=texture(wearTex,wp*.453).r;
 vec3 col=pat.rgb;
 float age=1.;
 vec3 extra=vec3(0.);
 vec3 v=normalize(cameraPosition-wp);
 float nearView=1.-smoothstep(21.,52.,length(cameraPosition-wp));
 if(pat.w==1.){
  col*=mix(vec3(.617,.75,.887),vec3(1.23,1.01,.846),tone.x);
  float grain=texture(wearTex,wp*.115).r;
  col*=.28+.298*grain+.739*grit;
  col=mix(col,vec3(.044,.067,.038),.32);
  if(length(cameraPosition-wp)<144.&&grit<.251)discard;
  n=normalize(n+vec3(.0,.0,.698));
  age=1.-.235*smoothstep(.31,.67,tone.y);
 }else if(pat.w==2.){
  // Reflection changes with eye direction. The close panes are divided
  // by lead came, with a slightly different tilt to each piece of glass.
  vec2 grid=vec2(lining.x+lining.z,lining.x-lining.z)*5.42;
  vec2 line=abs(fract(grid)-.5),aa=clamp(fwidth(grid)*.48,.001,.43);
  vec2 frame=smoothstep(vec2(.017)-aa,vec2(.017)+aa,line);
  float clear=mix(1.,frame.x*frame.y,nearView);
  float tilt=hash2(floor(grid+.5))-.5;
  vec3 view=reflect(-v,normalize(n+vec3(.009*tilt,.004*grit,.087*tilt)));
  vec3 sky=skyRadiance(view,3.45);
  float edge=max(abs(lining.x)/.462,abs(lining.z-.62)/.419);
  age=.48+.34*(1.-smoothstep(.63,1.,edge));
  col=mix(vec3(.04,.027,.012),col*(.59+grit),clear);
  float horizon=smoothstep(-.66,.16,view.z);
  extra+=sky*(.044+.165*horizon+.026*tilt)*clear*age;
  if(tone.x>.72)extra+=vec3(2.61,.893,.225)*twilight*clear;
 }else if(pat.w==3.){
  vec2 q=vec2(lining.y,abs(lining.x));
  vec2 tiles=q*vec2(3.84,6.37);
  vec2 aa=clamp(fwidth(tiles)*.65,.001,1.);
  tiles.x+=.5*mod(floor(tiles.y),2.);
  vec2 sheet=fract(tiles);
  float joint=pen(sheet.y-.012,.104,aa.y);
  float cut=pen(sheet.x-.024,.056,aa.x);
  float detailWeight=1.-smoothstep(.48,1.,max(aa.x,aa.y));
  float piece=hash2(floor(tiles)+tone.xy);
  float patina=texture(wearTex,vec3(q*vec2(2.38,.47),.73)).r;
  vec2 tex=q*vec2(.75,.91);
  float stone=matValue(75,2).x;
  vec3 grain=pigmentValue(stone,tex,dFdx(tex),dFdy(tex)).rgb;
  col*=.64+.48*grain;
  col*=.73+.32*patina+.151*grit+detailWeight*(.23*(piece-.5)-.346*joint-.248*cut-.093*sheet.y);
  float spine=1.-smoothstep(.074,.082,q.y);
  float bond=pen(abs(q.y)-.068,.013,max(.001,fwidth(q.y)));
  float seam=pen(fract(4.1*q.x)-.045,.061,max(.001,aa.x));
  vec3 zinc=mix(vec3(.078,.117,.112),vec3(.28,.296,.245),patina);
  col=mix(col,zinc*(.81+.14*grit+.46*bond-.31*seam),spine);
  col*=.75+.25*smoothstep(-1.95,-1.22,q.x);
  extra+=vec3(.038,.047,.051)*pow(1.-sat(dot(n,v)),3.);
 }else if(pat.w==4.||pat.w==6.){
  vec3 direction=pat.w==4.?vec3(.47,1.38,2.11):vec3(1.74);
  float ageMark=texture(wearTex,wp*direction).r;
  float pores=texture(wearTex,wp*5.66).r;
  col*=.648+.463*ageMark+.22*pores;
  if(pat.w==4.)col*=.84+.19*smoothstep(.18,.69,ageMark);
 }else if(pat.w==5.){
  col*=.66+.56*grit;
  if(lining.z<.06){
   float aa=max(.0002,fwidth(lining.x));
   float fold=pen(abs(lining.x)-.66,.013,aa)+pen(abs(lining.x)-.336,.009,aa);
   float nail=length(vec2(abs(lining.x)-.665,lining.y-.084));
   float forge=texture(wearTex,wp*vec3(.41,2.91,.671)).r;
   col*=.366+.641*forge+.341*grit+.71*fold;
   col=mix(col,vec3(.287,.184,.082),1.-smoothstep(.011-aa,.011+aa,nail));
  }
  extra+=vec3(.041,.031,.021)*max(dot(n,sun),0.);
 }
 float lit=sunMask(wp,n);
 vec3 rgb=col*skyLamp(n,age,lit)*(.81+.259*tone.y+.17*grit);
 rgb+=extra;
 gl_FragColor=vec4(aerial(rgb),.99);
}
`;

function prototype(scene,material,model,poses,name,radius,limit,near=0){
 const g=new T.InstancedBufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(model.xyz,3));
 g.setAttribute('stock',new T.Float32BufferAttribute(model.surface,4));
 const data=new T.InstancedInterleavedBuffer(new Float32Array(poses.length*8),8).setUsage(T.DynamicDrawUsage);
 g.setAttribute('anchor',new T.InterleavedBufferAttribute(data,4,0));
 g.setAttribute('axes',new T.InterleavedBufferAttribute(data,4,4));
 const mesh=new T.Mesh(g,material);
 mesh.name=name;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;mesh.visible=false;
 scene.add(mesh);
 const sphere=new T.Sphere(new T.Vector3(),radius),last=[];
 return (fr,eye,visible,quality)=>{
  mesh.visible=false;
  const distance=quality?limit:limit*.69;
  if(!visible||eye.z>distance+36)return;
  let count=0,dirty=false;
  for(const a of poses){
   sphere.center.fromArray(a);
   const d=sphere.center.distanceToSquared(eye);
   if(d>distance*distance||d<near*near||!fr.intersectsSphere(sphere))continue;
   if(last[count]!==a){dirty=true;data.array.set(a,8*count);last[count]=a}
   count++;
  }
  if(dirty){data.clearUpdateRanges();data.addUpdateRange(0,count*8);data.needsUpdate=true}
  mesh.visible=count>0;g.instanceCount=count;
 };
}
export function ornaments(field){
 const pots=[],dormers=[],trees=[],gardens=[],trellis=[],avenue=[],historic=[];
 for(const h of field.houses){
  const {profile:p,x,y,a,c,s}=h;
  if(!p)continue;
  const f=x*.0335+y*.0631,m=f-Math.floor(f);
  const place=(u,v,z)=>[x+c*u*a[8]-s*v*a[9],y+s*u*a[8]+c*v*a[9],a[2]+z*a[10]];
  for(const [u,v,z] of p.stacks){
   const size=.83+.39*m;
   pots.push([...place(u,v,z),size,c,s,a[8]*size,a[9]*size]);
  }
  if(m<.191)continue;
  const tall=p.z<0,n=Math.abs(p.z)>2.69&&m>.46?2:1;
  const cross=(tall?3.46:3.03)+.24*m,side=m>.7?1:-1;
  const pitch=p.pitch;
  for(let i=0;i<n;i++){
   const along=n===2?(i?1.8:-1.8):0;
   const u=tall?cross*side:along,v=tall?along:cross*side;
   // Keep the return cheeks and flashing clear of the existing flues.
   if(p.stacks.some(([a,b])=>Math.abs(u-a)<(tall?2.56:1.42)&&Math.abs(v-b)<(tall?1.42:2.56)))continue;
   const sx=tall?a[9]:a[8],sy=tall?a[8]:a[9];
   const hgt=Math.min(1.04,1.244*pitch)*a[10];
   const deep=hgt/(a[10]*pitch);
   dormers.push([...place(u,v,p.crest-cross*pitch),hgt,side*(tall?s:c),side*(tall?-c:s),sx*(.824+.26*m),sy*deep]);
  }
 }
 for(const {x,y,c,s,tree,size,span,rise,type,broad} of field.plots){
  if(tree){
   const k=type>.68?.641:1;
   trees.push([x,y,-.053,rise*(2-k),c,s,k*size,k*size]);
  }
  const a=[x,y,-.062,.86+type*.42,c,s,span,size];
  if(!tree&&broad&&type>.36)trellis.push(a);
  else if(!tree||type>.15)gardens.push(a);
 }
 for(const {x,y,z,c,s,size,h,avenue:street} of field.trees){
  (street?avenue:historic).push([x,y,z,h*.946,c,s,size,size*.945]);
 }
 return {pots,dormers,trees,gardens,trellis,avenue,historic};
}
// The slope above a dormer is linear on each side. Querying its actual
// two roof planes keeps take-off, hovering and landing independent of LOD.
export function atticIndex(dormers){
 const cells=new Map(),cell=x=>Math.floor(x/12),key=(i,j)=>i*128+j;
 for(const a of dormers){
  const r=Math.max(a[6],a[7])*2.27;
  for(let i=cell(a[0]-r);i<=cell(a[0]+r);i++)for(let j=cell(a[1]-r);j<=cell(a[1]+r);j++){
   let list=cells.get(key(i,j));
   if(!list)cells.set(key(i,j),list=[]);
   list.push(a);
  }
 }
 return (x,y)=>{
  let best=-Infinity;
  const list=cells.get(key(cell(x),cell(y)));
  if(!list)return best;
  for(const a of list){
   const dx=x-a[0],dy=y-a[1],c=a[4],s=a[5],sq=c*c+s*s;
   const u=Math.abs(c*dx+s*dy)/(a[6]*sq),v=(c*dy-s*dx)/(a[7]*sq);
   if(u>.91701||v< -1.98001||v>.13201)continue;
   best=Math.max(best,a[2]+a[3]*(1.86-.777*u/.917));
  }
  return best;
 };
}
export function addOrnaments(scene,U,field){
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 material.name='Dormers, pots and gardens';
 const {pots,dormers,trees,gardens,trellis,avenue,historic}=ornaments(field);
 const add=(...args)=>prototype(scene,material,...args);
 const parts=[add(pot(),pots,'Chimney pots',1.14,166),add(dormer(),dormers,'Attic lights',3.76,311),
  add(atticTrim(),dormers,'Attic joinery',3.76,52),
  add(orchard(),trees,'Fruit courts',15.52,1160),add(raisedGarden(),gardens,'Kitchen gardens',5.81,391),
  add(pergola(),trellis,'Grape arbours',7.32,526),
  add(orchard(),avenue,'Avenue trees',23,1440,319),add(orchard(),historic,'Piazza trees',23,1410,191)];
 return {height:atticIndex(dormers),show(...args){for(const display of parts)display(...args)}};
}


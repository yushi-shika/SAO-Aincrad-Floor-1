// The crop rows, front gate, fence shadows and collision segments all
// derive from the same small survey. Empty headlands let a visitor turn
// between rows. The strips follow the actual hill beneath each plant.
import * as T from '../../../work/node_modules/three/build/three.module.js';
import {spur,cane,leaves,repair} from './groves-vines.js';
import {sailPatch,turningStrip} from './groves-straw.js';
import {cropTuft,ripeHeads,grapeClusters,cropStalkVertex as stalkVertex,cropStalkFragment as stalkFragment} from './groves-crop-detail.js';
const {sin,cos,min,max,abs,ceil,floor,sqrt,hypot,PI}=Math;
const tau=PI*2;
const timberVertex=`
 attribute vec4 dye;
 uniform vec3 sun,solar;
 uniform float twilight;
 varying vec3 where,hue;
 varying float mist,grainType;
 void main(){
  where=position;
  vec3 sky=vec3(.464,.523,.602)*(.925+.31*normal.z)*mix(vec3(1.),vec3(.36,.42,.62),twilight);
  hue=dye.rgb*(sky+solar*(.048+.71*max(0.,dot(normal,sun))))*groveShadow(where);
  grainType=dye.a;
  mist=haze(where);
  gl_Position=projectWorld(where);
 }
`;
const timberFragment=`
 varying vec3 where,hue;
 varying float mist,grainType;
 uniform highp sampler3D wearTex;
 uniform sampler2D groveRelief;
 void main(){
  vec4 grain=texture2D(groveRelief,vec2((where.x+where.y)*1.241,where.z*.552));
  float fleck=texture(wearTex,where*.72).r;
  float fibre=.327+.92*grain.r+.46*fleck+.33*(grain.a-.5);
  if(grainType>.5){
   // Smooth out the woven lines below one screen pixel.
   vec2 loom=vec2(where.x+where.y*.73,where.z);
   vec2 thread=loom*(grainType>1.5?vec2(298.,102.):vec2(419.,386.));
   vec2 weave=cos(thread)*(1.-smoothstep(vec2(.96),vec2(3.14),fwidth(thread)));
   fibre=.711+.231*fleck+.326*grain.g+dot(weave,vec2(.082,.064));
   if(grainType>1.5)fibre+=.16*(grain.a-.42);
  }
  gl_FragColor=vec4(mix(hue*fibre,vec3(.853,.898,.985),mist),.996);
 }
`;
export function fieldwork({group,U,world,air,shader},plots,{random,template,stream,V,radial,groveShade}){
 const material=shader(U,air+groveShade+timberVertex,timberFragment);
 const crop=shader(U,air+groveShade+stalkVertex,stalkFragment);
 const pearl=shader(U,air+groveShade+stalkVertex,stalkFragment,{EARS:1});
 for(const m of [crop,pearl]){
  m.forceSinglePass=true;m.alphaToCoverage=true;
 }
 function cover(t){return t<=0?0:t>=1?1:t*t*(3.-2.*t)}
 const axes=Array.from({length:4},()=>new T.Vector4());
 const extents=Array.from({length:4},()=>new T.Vector4());
 U.plotAxes={value:axes};U.plotExtents={value:extents};
 const plants=stream(group,cropTuft({template,random,radial}),crop,8400,'Barley, flax and vine');
 const ears=stream(group,ripeHeads({template,random,radial}),pearl,1450,'Ripe ears and flax bells');
 const grapes=stream(group,grapeClusters({V,template,random,radial,spur}),pearl,560,'Grape bunches');
 const cordons=stream(group,cane({V,template}),pearl,1240,'Gnarled vine stocks');
 const sprigs=stream(group,leaves({V,template,random,radial}),pearl,240,'Lobed grape leaves');
 const brown=[.183,.099,.044],oak=[.258,.155,.064],end=[.357,.219,.127];
 const iron=[.053,.044,.038],hemp=[.298,.217,.143,1],gold=[.584,.381,.104,2];
 const sack=[.492,.362,.198,1];
 const parcels=plots.map(([x,y,c,s,l,w,k],id)=>{
  let rnd=random(87654+id*479);
  const points=[],normals=[],hues=[],indices=[],walls=[],stumps=[],crop=[];
  const vine=k===2,ties=[];
  let injury,repaired=-1;
  function point(u,v,dz=0){
   const a=x+c*u-s*v,b=y+s*u+c*v;
   return V(a,b,world.height(a,b)+dz);
  }
  function put(p,n,col,f){
   points.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);
   hues.push(col[0]*f,col[1]*f,col[2]*f,col[3]||0);
  }
  function beam(a,b,r0,r1,col,facets=5,cap=0,dye=1,closed=false){
   const axis=b.clone().sub(a).normalize();
   const rt=V(0,abs(axis.z)>.79?1:0,abs(axis.z)>.79?0:1).cross(axis).normalize();
   const up=axis.clone().cross(rt);
   const base=points.length/3;
   for(let i=0;i<facets;i++){
    const t=tau*i/facets+.347;
    const n=rt.clone().multiplyScalar(cos(t)).addScaledVector(up,sin(t));
    const f=dye*(.89+.193*rnd());
    put(a.clone().addScaledVector(n,r0),n,col,f*.766);
    put(b.clone().addScaledVector(n,r1),n,col,f);
    const u=base+i*2,v=base+(i+1)%facets*2;
    indices.push(u,v,v+1,u,v+1,u+1);
   }
   if(cap){
    const j=points.length/3;
    put(b.clone().addScaledVector(axis,cap),axis,col,dye*1.31);
    for(let i=0;i<facets;i++)indices.push(base+i*2+1,base+(i+1)%facets*2+1,j);
   }
   if(closed){
    const j=points.length/3;
    put(a,axis.clone().negate(),col,dye*.75);
    for(let i=0;i<facets;i++)indices.push(base+(i+1)%facets*2,base+i*2,j);
   }
  }
  function bound(a,b,r){
   const u=b.x-a.x,v=b.y-a.y;
   walls.push([a.x,a.y,u,v,1/max(.00001,u*u+v*v),r]);
  }
  function fence(u,v,du,dv,poleGap,trellis=false){
   const count=ceil(hypot(du,dv)/poleGap);
   const scale=trellis?.596:1.;
   let last=null;
   for(let i=0;i<=count;i++){
    const t=i/count,z=(trellis?1.361:.918)+.068*rnd();
    const start=point(u+du*t,v+dv*t,-.106);
    const a=start.clone().add(V(.05*rnd()-.025,.05*rnd()-.025,z+.106));
    const mend=trellis&&id===18&&i===0&&abs(u+2.05)<.025;
    const shoulder=mend?start.clone().lerp(a,(1.119+.106)/(z+.106)):a;
    beam(start,shoulder,.093*scale,.076*scale,trellis?brown:oak,5,mend?.012:.049);
    if(trellis){
     const pole={start,a,z,mend,shoulder};
     ties.push(pole);
     if(mend)injury=pole;
    }
    stumps.push([start.x,start.y,z,scale]);
    if(!trellis&&(i===0||i===count)){
     beam(a.clone().add(V(0,0,-.126)),a.clone().add(V(0,0,-.071)),.086,.084,iron,6);
     beam(a,a.clone().add(V(0,0,.044)),.078,.054,end,6,.024);
    }
    if(last){
     for(const h of (trellis?[.55,1.128]:[.321,.718])){
      const off=trellis?V(c*.024,s*.024,h+.106):V(-s*.046*scale,c*.046*scale,h+.107);
      const p=start.clone().add(off),b=last.clone().add(off);
      const r=trellis?.013:.049+(h>.58?.009:0);
      beam(p,b,r,r,trellis?hemp:brown,trellis?3:5);
      if(!trellis&&h>.58&&i%4===1){
       beam(p.clone().add(V(0,0,-.391)),b,.04,.045,brown,4);
      }
     }
    }
    last=start;
   }
   bound(point(u,v),point(u+du,v+dv),trellis?.144:.12);
  }
  for(const sign of [-1,1]){
   fence(sign*1.786,-w-.23,sign*(l-1.785),0,2.441);
   fence(sign*(l+.05),-w-.15,0,4.71+1.53*rnd(),2.239);
   // Open corners and a rear turning strip preserve access.
   if(!vine)fence(sign*l,w,-sign*(l*.48),0,2.778);
  }
  if(vine){
   for(let u=-l+1.15;u<=l-.52;u+=2.3){
    if(abs(u)<1.45)continue;
    fence(u,-w+1.77,0,2*w-3.54,3.745,true);
   }
  }
  function sheaf(u,v,z,scale){
   const foot=point(u,v,z);
   const at=(angle,r,h)=>foot.clone().add(radial(angle,r*scale,h*scale));
   for(let j=0;j<12;j++){
    const a=j*tau/12,seed=.89+.183*rnd();
    const knot=at(a,.131,.481);
    const rise=.832+.112*rnd();
    beam(at(a,.269,-.118),knot,.082*scale,.048*scale,gold,4,0,seed);
    beam(knot,at(a+.24,.19,rise),.056*scale,.063*scale,gold,4,.115,seed);
    for(const side of [-1,1]){
     const az=a+.12*side;
     const tip=at(az+.211,.191+.12*rnd(),rise+.08+.126*rnd());
     beam(at(az,.152,.561),tip,.017,.01,gold,3,.072,seed*(1.07+.266*rnd()));
    }
   }
   beam(at(0,0,.439),at(0,0,.513),.214*scale,.204*scale,hemp,9);
   beam(at(0,0,.459),at(0,0,.48),.225*scale,.224*scale,brown,9);
   for(const i of [-1,1])
    beam(at(-1.44,.209,.491),at(-1.44+i*.53,.266,.318+.071*i),.019,.012,hemp,4);
  }
  if(k===0){
   const side=id&1?1:-1;
   const u=side*3.35,v=-w+1.08;
   sheaf(u,v,0,1.078);
   sheaf(u+.599*side,v+.226,0,.933);
   sheaf(u+.235*side,v+.667,0,.934);
   const straw=point(u,v);
   bound(straw,point(u+.56*side,v+.441),.398);
   stumps.push([straw.x,straw.y,1.,3.71]);
   const a=-side*(l-2.53),b=-w+2.91;
   const foot=point(a,b,-.105),top=foot.clone().add(V(s*.049,c*.067,2.193));
   const offset=(u,v,h)=>foot.clone().add(V(u*c-v*s,u*s+v*c,h));
   const dye=id&1?[.209,.105,.039,1]:[.062,.143,.188,1];
   const cloth=id&1?[.392,.051,.029,1]:[.519,.232,.036,1];
   beam(foot,top,.068,.041,brown);
   beam(offset(-.832,0,1.628),offset(.848,0,1.57),.038,.039,oak,5,.022);
   beam(offset(0,0,.952),offset(0,0,1.711),.362,.241,dye,10,.091,1,true);
   beam(offset(0,0,1.14),offset(0,0,1.249),.349,.331,hemp,9);
   for(const sign of [-1,1]){
    beam(offset(sign*.144,0,1.614),offset(sign*.701,.031,1.563),.184,.113,dye,8,.021,1,true);
    beam(offset(sign*.602,.021,1.579),offset(sign*.68,.024,1.567),.14,.135,hemp,7,.014);
    for(let i=0;i<13;i++)
     beam(offset(sign*.687,0,1.582),offset(sign*(.787+.189*rnd()),.223*rnd()-.11,1.47+.251*rnd()),.017,.009,gold,3,.023);
   }
   // A stitched linen face, scarf knot and cuffs, and the field's own
   // ears tucked into the hat band face the turning strip at the gate.
   beam(offset(0,0,1.681),offset(.024,0,1.983),.141,.191,sack,10,.129);
   beam(offset(0,0,1.642),offset(0,0,1.711),.291,.282,cloth,8,.061,1,true);
   beam(offset(0,-.237,1.719),offset(.068,-.296,1.681),.063,.046,cloth,6,.015);
   beam(offset(.048,-.282,1.68),offset(.163,-.251,1.449),.064,.038,cloth,5,.042);
   beam(offset(.035,-.287,1.68),offset(.017,-.312,1.369),.051,.068,cloth,5,.052);
   for(const side of [-1,1]){
    const x=.016+side*.064;
    beam(offset(x,-.117,1.903),offset(x,-.174,1.903),.019,.018,iron,7,.005);
    beam(offset(x+.004,-.169,1.91),offset(x+.004,-.179,1.91),.005,.005,end,4,.002);
   }
   beam(offset(.016,-.125,1.862),offset(.021,-.214,1.842),.022,.006,oak,5,.012);
   // Stitch onto the sloping facets of the linen sack.
   function stitch(i){
    const j=(-PI*.5+.177*i-.347)*10/tau,q=j-floor(j),a=.347+floor(j)*tau/10;
    const x=(1.-q)*cos(a)+q*cos(a+tau/10),y=(1.-q)*sin(a)+q*sin(a+tau/10);
    const z=1.798+.00464*i*i,t=(z-1.681+.01117*x)/(.302-.003961*x);
    const r=.1425+.05*t;
    return offset(.024*t+.99686*r*x,r*y,z);
   }
   for(let i=-2;i<=2;i++)beam(stitch(i-.337),stitch(i+.343),.0034,.0037,iron,4,.001);
   for(const t of [1.035,1.326,1.455]){
    const y=-.36+.164*(t-.952);
    beam(offset(-.036,y+.061,t),offset(-.036,y,t),.023,.016,end,6,.008);
   }
   beam(offset(0,0,2.039),offset(0,0,2.096),.397,.323,gold,14,.021,1,true);
   beam(offset(0,0,2.058),offset(.056,0,2.26),.238,.165,gold,12,.045);
   beam(offset(.008,0,2.099),offset(.023,0,2.157),.248,.216,dye,12,.008,1,true);
   for(let i=0;i<3;i++){
    const toe=offset(-.221,-.127,2.11),tip=offset(-.243-.076*i,-.139,2.365-.041*i);
    beam(toe,tip,.011,.005,gold,3);
    beam(tip,offset(-.254-.103*i,-.147,2.439-.055*i),id===17?.006:.017,id===17?.004:.009,gold,5,id===17?.003:.036);
   }
   if(id===17){
    const saved=rnd;
    rnd=random(352211);
    sailPatch({V,offset,beam,put,indices,points,rnd});
    rnd=saved;
   }
   bound(foot,foot,.221);stumps.push([foot.x,foot.y,2.12,1.71]);
  }
  // A tuft is stable across every quality level. On the vine parcels
  // a lane between the trellises is actually open at eye level.
  const step=vine?2.3:.541;
  for(let u=-l+(vine?1.15:.295);u<=l-(vine?.52:.247);u+=step){
   if(abs(u)<(vine?1.45:.937))continue;
   const margin=vine?1.89:.55;
   for(let v=-w+margin;v<w-margin;v+=vine?.741:.778){
    if(!k&&abs(u)<4.37&&v<-w+2.14)continue;
    const p=point(u+.086*(rnd()-.5),v+.16*(rnd()-.5),vine?.317:-.012);
    const h=vine?.843+.226*rnd():k===0?.778+.24*rnd():.516+.19*rnd();
    const a=Math.atan2(s,c)+.412*(rnd()-.5);
    const cut=id===17?turningStrip(p.x-x,p.y-y,c,s):1.;
    crop.push(p.x,p.y,p.z,a,h*cut,vine?.624:.519,k+.04+.928*rnd());
   }
  }
  // The tie work has its own seed so it cannot perturb the crop stations.
  if(vine){
   rnd=random(90217+id*181);
   for(const pole of ties){
    if(pole.mend)continue;
    for(const h of [.55,1.128]){
     const at=pole.start.clone().lerp(pole.a,(h+.106)/(pole.z+.106));
     beam(at.clone().add(V(0,0,-.021)),at.clone().add(V(0,0,.021)),.056,.055,hemp,5);
    }
   }
   if(injury){
    let j=0,near=Infinity;
    for(let i=0;i<crop.length;i+=7){
     const d=(crop[i]-injury.start.x)**2+(crop[i+1]-injury.start.y)**2;
     if(d<near){near=d;j=i}
    }
    repaired=j;
    const [px,py,pz,a,h,w0]=crop.slice(j,j+6);
    const neck=spur(V,1).multiply(V(w0,w0,h)).applyAxisAngle(V(0,0,1),a).add(V(px,py,pz));
    repair({V,beam,put,indices,points,injury,c,s,neck});
   }
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geom.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geom.setAttribute('dye',new T.Float32BufferAttribute(hues,4));
  geom.setIndex(indices);
  const obj=new T.Mesh(geom,material);
  obj.matrixAutoUpdate=false;obj.visible=false;obj.frustumCulled=false;obj.renderOrder=8;
  obj.name=['Barley sheaves and straw guardian','Flax gate','Trellis and ties'][k]+' '+id;
  group.add(obj);
  const sphere=new T.Sphere(point(0,0,1.),hypot(l,w)+4.33);
  return {x,y,c,s,l,w,k,obj,sphere,walls,stumps,repaired,crop:new Float32Array(crop)};
 });
 const order=[];
 let lastX=NaN,lastY=NaN;
 function select(x,y){
  if(x===lastX&&y===lastY)return;
  lastX=x;lastY=y;order.length=0;
  for(const p of parcels){
   p.dist=(x-p.x)**2+(y-p.y)**2;
   if(p.dist<225**2)order.push(p);
  }
  order.sort((a,b)=>a.dist-b.dist);
  for(let i=0;i<4;i++){
   const p=order[i];
   if(p){
    axes[i].set(p.x,p.y,p.c,p.s);
    extents[i].set(p.l,p.w,p.k,1);
   }else extents[i].w=0;
  }
 }
 return {
  near(x,y){
   let list;
   for(const p of parcels){
    if(abs(x-p.x)>p.l+p.w+9||abs(y-p.y)>p.l+p.w+9)continue;
    if(!list)list=[];list.push(p);
   }
   return list;
  },
  contains(list,x,y,r){
   for(const p of list){
    const dx=x-p.x,dy=y-p.y;
    if(abs(dx*p.c+dy*p.s)<p.l+r&&abs(dy*p.c-dx*p.s)<p.w+r)return true;
   }
   return false;
  },
  blocked(x,y,r){
   for(const p of parcels){
    const extent=p.l+p.w+2+r;
    if(abs(x-p.x)>extent||abs(y-p.y)>extent)continue;
    for(const [ax,ay,dx,dy,d,w] of p.walls){
     const u=x-ax,v=y-ay;
     const t=min(1,max(0,(u*dx+v*dy)*d));
     if((u-t*dx)**2+(v-t*dy)**2<(r+w)**2)return true;
    }
   }
   return false;
  },
  shadeAt(ellipse,x0,y0,co,si,flat){
   select(x0,y0);
   for(const p of order){
    if(p.dist>144**2)break;
    for(const [x,y,h,w] of p.stumps){
     const a=h*.49*flat;
     ellipse(x-x0-co*a,y-y0-si*a,a+.052,.114*w,122,false);
     ellipse(x-x0,y-y0,.36*w,.321*w,126,false);
    }
    if(p.k===2)for(let i=0;i<p.crop.length;i+=7){
     const x=p.crop[i]-x0,y=p.crop[i+1]-y0,h=p.crop[i+4];
     if(abs(x)>71.||abs(y)>71.)continue;
     const reach=(.254+.61*h)*flat;
     ellipse(x,y,.398,.342,138,false);
     ellipse(x-co*reach,y-si*reach,.77*h*flat,.316+.19*h,94,true);
    }
    for(const [x,y,dx,dy,den,w] of p.walls){
     const count=ceil(2.71/sqrt(den)),len=(w>.13?.955:.585)*flat;
     for(let t=0;t<count;t++){
      ellipse(x-x0+dx*t/count-co*len,y-y0+dy*t/count-si*len,.31,.315,w>.13?79:65,false);
     }
    }
   }
  },
  show(fr,eye,quality,reflected,phone){
   // Use slant range for the field as well as the individual stems: a
   // flyover can otherwise remove the entire crop at the parcel radius.
   crop.transparent=pearl.transparent=!U.sampleMask?.value;
   const reach=reflected?77:quality===0?74:phone?92:126;
   for(const p of parcels){
    p.obj.visible=(p.x-eye.x)**2+(p.y-eye.y)**2<396**2&&fr.intersectsSphere(p.sphere);
    if(!p.obj.visible||p.sphere.center.distanceToSquared(eye)>(reach+p.sphere.radius)**2)continue;
    const a=p.crop;
    for(let j=0;j<a.length;j+=7){
     const d2=(a[j]-eye.x)**2+(a[j+1]-eye.y)**2+(a[j+2]-eye.z)**2;
     if(d2>reach*reach)continue;
     const d=sqrt(d2),fade=cover((reach-d)/24.);
     // The single recently tied vine was also cut back to reveal the fix.
     const harvest=a[j+6]+(j===p.repaired?1.:0.);
     plants.add(a[j],a[j+1],a[j+2],a[j+3],a[j+4],a[j+5],harvest,fade);
     if(p.k===2&&d2<(phone?39**2:54**2)){
      cordons.add(a[j],a[j+1],a[j+2],a[j+3],a[j+4],a[j+5],a[j+6],
        cover(((phone?39:54)-d)/11.));
      if(!reflected&&d2<(phone?77:161)){
       sprigs.add(a[j],a[j+1],a[j+2],a[j+3],a[j+4],a[j+5],a[j+6],
         cover((sqrt(phone?77:161)-d)/6.));
      }
     }
     const fine=p.k===2?(phone?54:98):(phone?106:193);
     if(reflected||d2>fine)continue;
     const near=p.k===2?grapes:ears;
     near.add(a[j],a[j+1],a[j+2],a[j+3],a[j+4],a[j+5],a[j+6],cover((sqrt(fine)-d)/5.7));
    }
   }
   plants.flush();ears.flush();grapes.flush();cordons.flush();sprigs.flush();
  }
 };
}

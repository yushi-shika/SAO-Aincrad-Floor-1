import * as T from '../../../work/node_modules/three/build/three.module.js';
import {prng,bedHeight} from './karst-survey.js';
const {cos,sin,min,max,abs,hypot,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const tau=2*PI;
export function quarry(far=false){
 const xyz=[],rock=[],local=[],faces=[];
 // Mineral attributes are local to the bed. Every corner survives the switch
 // to the close model. It is the weathered cross-section that gains detail.
 function vertex(x,y,z,tone,light,green,bed,kind=0,u=0,v=0){
  xyz.push(x,y,z);rock.push(tone,light,green,bed);if(!far)local.push(kind,u,v);
  return xyz.length/3-1;
 }
 function join(a,b,n,split){
  for(let k=0;k<n;k++){
   const j=(k+1)%n;
   if(split&&split(a+k,a+j,b+j,b+k,k,j))continue;
   faces.push(a+k,a+j,b+j,a+k,b+j,b+k);
  }
 }
 function fan(ring,n,centre){
  for(let k=0;k<n;k++)faces.push(centre,ring+k,ring+(k+1)%n);
 }
 function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('bedrock',new T.Float32BufferAttribute(rock,4));
  if(!far)g.setAttribute('trace',new T.Float32BufferAttribute(local,3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
 }
 return {xyz,local,faces,vertex,join,fan,finish};
}

// A few flat stones left by a previous walker on a low, sound bed.
// The offsets keep the centre of each stone above the supporting top.
function cairn(g,p,z,rand,span){
 const size=min(.313,span*.458),count=4+(rand()>.47?1:0);
 let cx=p.x,cy=p.y,alt=z-.012;
 let phase=rand()*tau;
 for(let j=0;j<count;j++){
  // Broken wedges of different lithology laid across each other. A small
  // central patch stays level where the following piece actually bears.
  phase+=.61+1.86*rand();
  const rx=size*(1-.62*j/(count-1))*(.89+rand()*.23),ry=rx*(.57+.24*rand());
  const height=rx*((j===count-1?.615:.394)+.296*rand());
  const tint=(j===count-1?1.156:.772)+.313*rand();
  const gem=rand(),n=6+Math.floor(4*rand()),cs=cos(phase),sn=sin(phase);
  const pts=[];
  for(let i=0;i<n;i++){
   const a=tau*(i+.38*rand())/n,x=rx*cos(a)*(.804+.276*rand()),y=ry*sin(a)*(.782+.335*rand());
   pts.push([x*cs-y*sn,y*cs+x*sn,.19+.261*(1+cos(a))+.216*rand()]);
  }
  const first=g.xyz.length/3;
  for(let row=0;row<4;row++)for(const [u,v,w] of pts){
   const f=row===0?.54+.22*rand():row===1?1:row===2?.725+.189*rand():.47;
   const level=[0,w,.933-(1-w)*.234*rand(),1][row];
   g.vertex(cx+u*f,cy+v*f,alt+height*level,tint,[.33,.883,.972,.793][row],.03,gem,3,level,gem);
  }
  for(let k=0;k<3;k++)g.join(first+k*n,first+(k+1)*n,n);
  // Close the underside too. Some tips extend beyond the stone below.
  const base=g.vertex(cx,cy,alt,tint,.236,.03,gem,3,0,gem);
  for(let i=0;i<n;i++)g.faces.push(base,first+(i+1)%n,first+i);
  g.fan(first+n*3,n,g.vertex(cx,cy,alt+height,tint,.69,.03,gem,3,1,gem));
  alt+=height-.008;
  cx+=rx*(rand()-.5)*.239;cy+=ry*(rand()-.5)*.275;
 }
}

// Low, curling leaves emerge through the moss where the larger fronds
// meet the stone. The cushion itself follows the face in the rock shader.
function tuft(g,x,y,z,bearing,size,rand){
 const n=6+Math.floor(4*rand());
 for(let j=0;j<n;j++){
  const a=bearing+(j/n-.5)*4.78+rand()*.46,c=cos(a),s=sin(a);
  const h=(.018+.12*size)*(.71+.66*rand()),w=h*(.071+.079*rand());
  const k=g.vertex(x,y,z,.21,.47,1,0,6,0,0),shade=.37+.52*rand();
  g.vertex(x+c*h*.47-s*w,y+s*h*.47+c*w,z+.52*h,shade,.821,1,0,6,.56,-1);
  g.vertex(x+c*h*.53+s*w,y+s*h*.53-c*w,z+.54*h,shade,.799,1,0,6,.56,1);
  g.vertex(x+c*h*.56,y+s*h*.56,z+.68*h,shade,1,1,0,6,.56,0);
  g.vertex(x+c*h,y+s*h,z+(.288+rand()*.56)*h,shade,.899,1,0,6,1,0);
  g.faces.push(k,k+2,k+3,k,k+3,k+1,k+1,k+3,k+4,k+2,k+4,k+3);
 }
}

// Arching hart's-tongue fronds and young spleenworts root in the damp
// recesses of a bedding plane. The fold, tip and paired leaflets are geometry.
function rosette(g,x,y,z,bearing,size,rand,feathery){
 const count=feathery?4:7,steps=feathery?7:10;
 for(let i=0;i<count;i++){
  const angle=bearing+(i-(count-1)*.5)*3.42/count+(rand()-.5)*.49,c=cos(angle),s=sin(angle);
  const h=feathery?min(.23,size*(.421+.232*rand())):size*(.57+.61*rand());
  const span=h*(.48+.493*rand()),stem=feathery?-1:0;
  const hue=rand(),width=h*(feathery?.0068:.063),bow=.41+.759*rand(),turn=rand()-.5;
  let prev;
  for(let k=0;k<=steps;k++){
   const t=k/steps,d=span*(.58*t+.42*t*t),drift=turn*h*t*t*.416;
   const u=x+c*d-s*drift,v=y+s*d+c*drift;
   const a=z+h*(1.58*t-bow*t*t-.107*t**5);
   const w=width*(.018+Math.pow(max(0,sin(PI*t)),.624))*(1+.125*sin(27*t+angle));
   const b=.46+.48*t,roll=.43*sin(t*13.+angle)+turn*t;
   const idx=g.vertex(u-s*w,v+c*w,a+(.316+roll)*w,hue,b,1,stem,4,t,-1);
   g.vertex(u,v,a,hue,b+.12,1,stem,4,t,0);
   g.vertex(u+s*w,v-c*w,a+(.319-roll)*w,hue,b,1,stem,4,t,1);
   if(k)g.faces.push(prev,prev+1,idx,prev+1,idx+1,idx,prev+1,prev+2,idx+1,prev+2,idx+2,idx+1);
   prev=idx;
   if(!feathery||k<1||k>6)continue;
   for(const side of [-1,1]){
    // Rounded pinnae bend away from a dark wiry rachis. Offset the
    // two rows a little instead of mirroring each leaf across it.
    const len=h*(.049+.071*sin(PI*t)),sweep=.185+.17*side;
    function leaf(out,along,z,edge){
     const f=along+sweep*out;
     return g.vertex(u+len*(c*f-side*s*out),v+len*(s*f+side*c*out),
      a+len*(z+f*.35),hue,.87+.153*out,1,0,4,t,edge);
    }
    const p=leaf(.41,-.32,.13,-1);
    leaf(.88,-.282,.21,-1);leaf(1.04,.057,.26,0);
    leaf(.772,.354,.21,1);leaf(.315,.278,.117,1);leaf(.56,0,.254,0);
    g.faces.push(idx+1,p,p+5,p,p+1,p+5,p+1,p+2,p+5,
     p+2,p+3,p+5,p+3,p+4,p+5,p+4,idx+1,p+5);
   }
  }
 }
}

// A little creeping stem in an open joint. Each 3–4 cm flower turns up
// towards the light. Eight folded white petals surround the golden centre.
function avens(g,x,y,z,bearing,rand){
 const n=2+Math.floor(3*rand());
 for(let i=0;i<n;i++){
  const a=bearing+i*2.26+rand()*.52,c=cos(a),s=sin(a);
  const reach=.041+rand()*.107,height=.074+.094*rand(),r=.0154+.0046*rand();
  const tx=x+c*reach,ty=y+s*reach,tz=z+height;
  let off;
  for(let j=0;j<3;j++){
   const k=g.xyz.length/3,t=j*.5,f=j===1?.812:t;
   for(let u=0;u<3;u++){
    const az=a+tau*u/3;
    g.vertex(x+c*reach*f+.0015*cos(az),y+s*reach*f+.0015*sin(az),z+height*t,.35,.82,0,0,4,t,1);
   }
   if(j)g.join(off,k,3);
   off=k;
  }
  const tip=g.vertex(tx,ty,tz+r*.41,.78,1.,0,0,5,0,0),disk=tip+1;
  for(let k=0;k<8;k++){
   const b=a+k*PI*.25,u=.334*r*cos(b),v=.334*r*sin(b);
   g.vertex(tx+u,ty+v,tz+r*.117+.461*(c*u+s*v),.86,1.,0,0,5,0,0);
  }
  g.fan(disk,8,tip);
  for(let k=0;k<8;k++){
   const b=a+k*PI*.25,cs=cos(b),sn=sin(b),h=.332+rand()*.253;
   function petal(d,w,high){
    const u=r*(d*cs-w*sn),v=r*(d*sn+w*cs);
    return g.vertex(tx+u,ty+v,tz+r*high+.461*(c*u+s*v),.83,1.,0,0,5,d,w);
   }
   const p=petal(.08,0,.09);
   petal(.722,-.287,.243);petal(.733,.281,.281);petal(1.,0,h);petal(.633,.014,.16);
   g.faces.push(p,p+1,p+4,p,p+4,p+2,p+4,p+1,p+3,p+4,p+3,p+2);
  }
 }
}
// Frost-shattered flakes rest on the sloping toe of a recessive bed.
// Interpolate over the same two triangles as the supporting rock. Every
// basal point sinks into that surface inside the existing collision outline.
function spall(g,a,b,c,d,u,v,along,scale,rand,tone,layer){
 const size=along*scale,w=(.17+.138*rand())*scale,limit=(.038+.047*rand())*scale;
 const pos=g.xyz,first=pos.length/3,colour=tone*(.694+.348*rand());
 function point(s,t,dz,shade,row){
  const sample=k=>s>t?pos[a*3+k]*(1-s)+pos[b*3+k]*(s-t)+pos[c*3+k]*t
                        :pos[a*3+k]*(1-t)+pos[c*3+k]*s+pos[d*3+k]*(t-s);
  const x=sample(0),y=sample(1),z=sample(2)+dz;
  return g.vertex(x,y,z,colour,shade,.11,layer(x,y,z),.5,row,dz);
 }
 const rim=[];
 for(let i=0;i<6;i++){
  const angle=(i+.36*rand())*tau/6;
  const x=size*cos(angle)*(.718+.281*rand()),y=w*sin(angle);
  rim.push([x,y]);point(u+x,v+y,-.009,.37,0);
 }
 // Projected area divided by the longest diagonal bounds the chip
 // thickness. Narrow sloping wedges should never stand on end.
 let area=0,diameter=.001;
 for(let i=0;i<6;i++){
  const a=(first+i)*3,b=(first+(i+1)%6)*3,c=(first+(i+3)%6)*3;
  area+=pos[a]*pos[b+1]-pos[b]*pos[a+1];
  diameter=max(diameter,hypot(pos[a]-pos[c],pos[a+1]-pos[c+1]));
 }
 const h=min(limit,.324*abs(area)/diameter);
 for(const [x,y] of rim)point(u+x*.719,v+y*.667,h*(.356+.562*rand()),.946,1);
 g.join(first,first+6,6);
 g.fan(first+6,6,point(u,v,h,1.04,1));
}

function clint(g,q,p,fine,plants,slot){
 const rand=prng(p.seed),feature=q.feature===p?q.accent:'';
 const {x,y,top,foot,ring}=p,n=ring.length,firstPlant=fine?plants.length:0;
 const h=top-foot,tone=.844+.249*rand(),tx=(rand()-.5)*.159,ty=(rand()-.5)*.151;
 const dipX=feature?(feature==='stack'?0:q.dx*.37):q.dx+tx+p.rakeX;
 const dipY=feature?(feature==='stack'?0:q.dy*.37):q.dy+ty+p.rakeY;
 const high=h>1.67,blind=rand()>.515;
 const patina=.054+.319*rand()+(q.x>740&&q.y>1250&&q.y<2070?.145:0);
 const rim=.073+.141*rand(),undercut=.064+rand()*.247,lean=(rand()-.5)*.367;
 const overhang=rand()<.57,split=p.seed%37,fall=.35+.39*rand();
 const mode=feature==='coral'?1:feature==='cups'?2:feature==='stack'?-1:0;
 function layer(u,v,z){
  if(!fine)return slot;
  const raw=(z-p.datum-(u-x)*q.dx-(v-y)*q.dy)/q.bed;
  const pair=2*Math.floor(.5*raw),r=raw-pair,split=1+q.alternation;
  return pair+(r<split?r/split:1+(r-split)/(2-split));
 }
 const points=[],carve=prng(p.seed^0x394c2732);
 const chips=.19+.81*carve(),fold=tau*carve();
 let span=Infinity;
 for(let i=0;i<n;i++){
  const [u,v,ground]=ring[i],a=u-x,b=v-y,angle=Math.atan2(b,a),r=hypot(a,b);
  const rise=ground+p.lift;
  // A detached lip loses material towards one oblique fracture. The
  // opposite flank can keep the complete bed and a much steeper face.
  const scar=max(0,cos(angle+split)-.38),rounding=1+sin(2*angle+p.seed%13);
  const wear=.103*rand()+.056*rounding+.174*scar;
  const failure=max(0,sin(angle+fold));
  const loss=(.152+.914*fall)*scar+.184*rounding*rand()+.61*chips*failure**5;
  const cap=max(rise+.118,top+dipX*a+dipY*b+(.48-rand())*min(.196,h*.321)
                -min(1.345,h*.751)*loss*(feature?.38:1.));
  const lip=min((cap-rise)*.58,.047+h*(.035+.16*scar)+rand()*.183);
  const recede=.973-wear-rim*(.76+.54*cos(angle+q.az))+lean*sin(angle+split);
  const edge=max(feature?.581:.348,min(.918,recede));
  const moist=patina+.183*(1-cos(angle-.21))+.145*rand();
  const prev=ring[(i+n-1)%n],next=ring[(i+1)%n];
  const cross=(u-prev[0])*(next[1]-v)-(v-prev[1])*(next[0]-u);
  const shade=cross<0?.50+.246*rand():.851+rand()*.175;
  const breakage=.06+1.01*max(0,cos(angle+split+.31))+.257*rand();
  points.push({a,b,r,rise,cap,lip,angle,edge,moist,shade,wear,breakage,scar});
  span=min(span,r*edge);
 }
 // Weather a narrow point down towards its two neighbours without
 // flattening broad ledges or the shattered, scalloped edge of a joint.
 for(let i=0;i<n;i++){
  const t=points[i],a=points[(i+n-1)%n],b=points[(i+1)%n];
  const lost=.65*max(0,t.cap-max(a.cap,b.cap)-.107);
  t.cap=max(t.rise+.114,t.cap-lost);
  t.lip=min(t.lip,(t.cap-t.rise)*.574);
 }
 if(!feature){
  const relaxed=points.map((t,i)=>{
   const a=points[(i+n-1)%n],b=points[(i+1)%n];
   return max(t.rise+.114,mix(t.cap,.5*(a.cap+b.cap),.32));
  });
  for(let i=0;i<n;i++){
   points[i].cap=relaxed[i];
   points[i].lip=min(points[i].lip,(points[i].cap-points[i].rise)*.574);
  }
 }
 // Fit a planar weathered bedding table to the rim so non-feature crowns
 // never pinch into conical tent peaks or folded radial fan triangles.
 let cap0=top,capX=dipX,capY=dipY;
 if(!feature){
  let sx=0,sy=0,sz=0,sxx=0,sxy=0,syy=0,sxz=0,syz=0;
  for(const t of points){
   const u=t.a*t.edge,v=t.b*t.edge,z0=t.cap;
   sx+=u;sy+=v;sz+=z0;sxx+=u*u;sxy+=u*v;syy+=v*v;sxz+=u*z0;syz+=v*z0;
  }
  const m00=n,m01=sx,m02=sy,m11=sxx,m12=sxy,m22=syy;
  const det=m00*(m11*m22-m12*m12)-m01*(m01*m22-m12*m02)+m02*(m01*m12-m11*m02);
  if(abs(det)>1e-6){
   const c0=(sz*(m11*m22-m12*m12)-m01*(sxz*m22-m12*syz)+m02*(sxz*m12-m11*syz))/det;
   const c1=(m00*(sxz*m22-m12*syz)-sz*(m01*m22-m12*m02)+m02*(m01*syz-sxz*m02))/det;
   const c2=(m00*(m11*syz-sxz*m12)-m01*(m01*syz-sxz*m02)+sz*(m01*m12-m11*m02))/det;
   const tilt=hypot(c1,c2),clampTilt=tilt>.38?.38/tilt:1;
   capX=c1*clampTilt;capY=c2*clampTilt;
   cap0=max(p.foot+.14,min(top,c0));
  }else cap0=max(p.foot+.14,min(top,sz/n));
  // Ensure the fitted plane clears every rim rise so the top cap stays truly planar.
  let clear=0;
  for(const t of points){
   const pf=min(.97,t.edge+.045),f=t.edge*.568;
   clear=max(clear,t.rise+.10-(cap0+capX*t.a*f+capY*t.b*f),t.rise+.10-(cap0+capX*t.a*pf+capY*t.b*pf));
  }
  cap0+=clear;
 }
 function stone(t,profile,elevation,occlusion,moss,mark=0){
  const u=x+t.a*profile,v=y+t.b*profile;
  return g.vertex(u,v,elevation,tone,occlusion*t.shade,moss,layer(u,v,elevation),mark,u-x,v-y);
 }
 const first=g.xyz.length/3;
 for(const t of points)stone(t,1,t.rise+p.skirt-p.lift,fine?.36:.232,t.moist+.366);
 if(!fine){
  for(const t of points){
   const pf=min(.97,t.edge+.045);
   const z=cap0+capX*t.a*pf+capY*t.b*pf;
   stone(t,pf,z,.93,t.moist*.83);
  }
  const apexZ=cap0;
  g.join(first,first+n,n);
  g.fan(first+n,n,g.vertex(x,y,apexZ,tone,1.,.19,layer(x,y,apexZ)));
  return;
 }
 for(const t of points)stone(t,1,t.rise,.72,t.moist+.313);
 g.join(first,first+n,n);
 let last=first+n;
 // Recessive beds share an elevation across neighbouring clints. Some
 // fracture to a thin shelf, others weather nearly flush along the same seam.
 const joints=[];
 if(h>.82){
  for(let i=Math.floor((foot+.218-p.datum)/q.bed);;i++){
   const level=bedHeight(q,p.datum,i);
   if(level>=top-.28)break;
   if(level<foot+.218||blind&&rand()<.76||rand()<.234)continue;
   joints.push(level);
  }
 }
 // A fracture across a broad angular face leaves an uneven hollow with
 // one long edge. Its two ends lie *inside* the source quad. This makes
 // a scar without changing the walkable perimeter or introducing seams.
 function flake(a,b,c,d,i,j){
  const A=g.xyz,I=a*3,J=b*3,K=c*3,L=d*3;
  const height=min(A[L+2]-A[I+2],A[K+2]-A[J+2]);
  if(height<.292||carve()>.692)return false;
  const width=hypot(A[I]-A[J],A[I+1]-A[J+1]);
  if(width<.582)return false;
  const t=points[i],u=points[j],bias=.263+.462*carve();
  const depth=min(.216,width*.188,height*.317)*(.52+.48*carve());
  function knot(p,h,strength){
   const sample=k=>mix(mix(A[I+k],A[J+k],p),mix(A[L+k],A[K+k],p),h);
   const a=sample(0)-x,b=sample(1)-y,z=sample(2);
   const s=max(.667,1.-strength*depth/max(.017,hypot(a,b)));
   const px=x+a*s,py=y+b*s;
   return g.vertex(px,py,z,tone,.924-.281*strength,mix(t.moist,u.moist,p)+.185*strength,layer(px,py,z));
  }
  const e=knot(bias,.043+.243*carve(),.25+.74*carve());
  const f=knot(bias-.24+.48*carve(),.684+.283*carve(),.49+.51*carve());
  g.faces.push(a,b,e,b,c,f,b,f,e,c,d,f,d,a,e,d,e,f);
  return true;
 }
 const addRing=(fn,weathered=false)=>{
  const k=g.xyz.length/3;
  for(let i=0;i<n;i++)fn(points[i],i);
  g.join(last,k,n,weathered?flake:null);last=k;
 };
 const frost=prng(p.seed^0x645be342);
 if(h>1.31&&!feature&&frost()<.44){
  const bearing=q.kind==='bay'||q.kind==='cleft'?Math.atan2(q.y-y,q.x-x)+frost()-.5:fold;
  let best=.15,hit=-1,length;
  for(let i=0;i<n;i++){
   const t=points[i],u=points[(i+1)%n];
   const span=hypot(t.a-u.a,t.b-u.b);
   if(span<.68||abs(t.rise-u.rise)>span*.317||min(t.r,u.r)<.927)continue;
   const score=cos(Math.atan2(t.b+u.b,t.a+u.a)-bearing)*(.44+.48*frost())*min(span,1.29);
   if(score>best){best=score;hit=i;length=span}
  }
  if(hit>=0){
   const j=(hit+1)%n;
   addRing((t,i)=>{
    const inner=i===hit||i===j;
    const width=min(t.r*.241,inner?.207+.172*frost():.012+.038*frost());
    t.base=t.rise+min((t.cap-t.lip-t.rise)*.25,.011+width*(.242+.263*frost()));
    stone(t,1-width/t.r,t.base,inner?.79:.639,t.moist+.067);
   });
   // One shattered plate with a few tiny splinters very close by. Long
   // empty stretches of the same ledge carry no loose material at all.
   const u=.31+.38*frost(),v=.345+.311*frost(),along=min(.174,.162/length);
   const count=3+Math.floor(4*frost());
   for(let k=0;k<count;k++){
    const size=k===0?1:k===1?.64:.185+.241*frost();
    const s=k===0?u:u+along*(frost()>.53?1:-1)*(.5+1.197*frost());
    const t=k===0?v:.21+.58*frost();
    spall(g,first+n+hit,first+n+j,last+j,last+hit,max(.16,min(.84,s)),t,along,size,frost,tone,layer);
   }
  }
 }
 if(high&&!joints.length&&rand()<.84)joints.push(foot+h*(.25+.48*rand()));
 let count=0;
 for(const level of joints){
  const depth=(level-foot)/h,erode=(.39+.61*rand())*undercut;
  const w=min(.135,(level-foot)*.31,(top-level)*.24,.16*q.bed);
  const side=.047+.15*rand(),bias=rand()*tau;
  for(const t of points){
   const f=t.base??t.rise,b=t.cap-t.lip;
   const warp=.081*sin(t.angle*3+bias)+.045*(rand()-.5);
   const wanted=level+t.a*q.dx+t.b*q.dy+warp;
   const z=mix(f+(b-f)*depth,min(b-.016,max(f+.016,wanted)),.78);
   const gap=.018+.97*max(0,cos(t.angle+bias))+.14*rand();
   const line=max(.462,min(.99,mix(.979,t.edge+.132,depth)-side*t.breakage+warp));
   t.cut=max(z,t.after??f);
   t.half=min(w*(.104+1.24*gap),(b-t.cut)*.37,(t.cut-(t.after??f))*.53,(b-f)*q.bed/h*.115);
   t.after=t.cut+t.half+.001;
   t.lower=line;t.pocket=max(.315,line-erode*gap);
   t.upper=max(t.pocket+.004,min(.988,line+(overhang?.126:-.169)*gap));
   t.open=gap;
  }
  addRing(t=>stone(t,t.lower,t.cut-t.half,.919,t.moist+.243*t.open),true);
  addRing(t=>stone(t,t.pocket,t.cut,.89-.625*t.open,t.moist+.175));
  addRing(t=>stone(t,t.upper,t.cut+t.half,.891-.131*t.open,t.moist-.035));
  if(count++===0&&!feature&&plants.length<12&&rand()<.87){
   const t=points[Math.floor(rand()*n)];
   if(t.moist>.339&&t.cut>t.rise+.13){
    // Root exactly on the lower rim, including under an overhang.
    const d=t.lower;
    plants.push([x+t.a*d,y+t.b*d,t.cut-t.half,t.angle,.257+.208*rand(),rand()>.61]);
   }
  }
 }
 if(!joints.length){
  addRing(t=>stone(t,min(.994,.868+.12*sin(split+t.angle*3)+.054*rand()),
   mix(t.base??t.rise,t.cap-t.lip,.27+.26*rand()),.826,t.moist+.201),true);
 }
 addRing(t=>stone(t,min(.977,t.edge+.072+.186*t.scar+.139*rand()),t.cap-t.lip,.947,t.moist+.048),true);
 addRing(t=>stone(t,min(.971,t.edge+.068*rand()),t.cap-t.lip*(.14+.22*rand()),1.018,t.moist+.081,mode));
 addRing(t=>stone(t,t.edge,t.cap,1.037,t.moist+.044,mode));
 // Preserve a small, sound top under the cairn. The other rare treatment
 // is an eroded rain pan with its own sloping rim and a dark damp floor.
 addRing(t=>{
  const f=t.edge*.568;
  rand(); // preserve PRNG sequence for downstream cairns & plants
  const z=cap0+(capX*t.a+capY*t.b)*f;
  stone(t,f,z,1.006,t.moist*.59,mode);
 });
 const cup=feature==='cups',bowl=min(.413,.466*span),depth=min(.058,.161*bowl);
 if(cup){
  // Dissolution rounds a depression independently of the host joints.
  // All radii fit inside the sound plateau even on strongly chipped beds.
  for(const t of points){
   t.pan=bowl*(.879+.084*cos(2*t.angle+q.az)+.048*sin(3*t.angle+fold))/t.r;
  }
  addRing(t=>stone(t,t.pan,top+.003+(dipX*t.a+dipY*t.b)*t.pan,.98,.426,mode));
  addRing(t=>stone(t,t.pan*.863,top-.151*depth+(dipX*t.a+dipY*t.b)*t.pan*.58,.96,.493,2.061));
  addRing(t=>stone(t,t.pan*.712,top-.439*depth,.849,.472,2.154));
  addRing(t=>stone(t,t.pan*.578,top-.882*depth,.74,.329,2.286));
  addRing(t=>stone(t,t.pan*.518,top-depth,.68,.124,2.5));
 }
 const capZ=cup?top-depth:feature?top:cap0;
 g.fan(last,n,g.vertex(x,y,capZ,tone,cup?.71:1,.16,layer(x,y,capZ),cup?2.5:mode));
 if(feature==='stack')cairn(g,p,top,rand,span);
 if(!feature&&plants.length===firstPlant&&plants.length<18&&rand()<.573){
  const j=Math.floor(n*rand());
  let t=points[j];
  for(let off=1;off<4&&t.shade>.81;off++){
   const u=points[(j+off)%n];
   if(u.shade<.764&&u.cap>u.rise+.23)t=u;
  }
  const f=t.edge;
  plants.push([x+t.a*f,y+t.b*f,t.cap,t.angle,.177+.206*rand(),rand()>.612,t.moist]);
 }
 if(plants.length>firstPlant){
  // The unused mineral mark carries the nearest root in local metres.
  // The negative tag keeps this separate from fossils and rain pans.
  const [u,v,z]=plants[firstPlant];
  for(let k=first*3;k<g.local.length;k+=3){
   if(g.local[k]===.5)continue;
   g.local[k]=u-q.x-64;g.local[k+1]=v-q.y;g.local[k+2]=z-q.z;
  }
 }
}
export function silhouette(g,q,slot=0){
 for(const p of q.blocks)clint(g,q,p,false,null,slot);
}
export function sculpt(q,phone){
 const g=quarry(),plants=[];
 for(const p of q.blocks)clint(g,q,p,true,plants);
 const count=g.faces.length;
 for(let i=0;i<plants.length;i++){
  const [x,y,z,a,h,pinnae,moist]=plants[i];
  // Identical plants on both settings, just fewer secondary stems on mobile.
  if(phone&&i%3===2)continue;
  const local=prng(q.seed^Math.imul(i+7,16777619));
  const bloom=moist<.642&&local()<.33;
  rosette(g,x,y,z,a,bloom?.126:h,local,pinnae&&!bloom);
  if(bloom)avens(g,x,y,z,a,local);
  if(!phone)tuft(g,x,y,z,a,h,local);
 }
 const geometry=g.finish();
 return {geometry,count};
}

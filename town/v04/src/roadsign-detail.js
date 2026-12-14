// Joinery of the road posts. Everything is measured in the post's own frame:
// u runs along the boards, v through them and h up from the surveyed ground.
// The outline stays inside the original collision envelope of roadsigns.js.
// This module must stay importable without a document or a GL context.
const {cos,sin,PI,hypot,abs,sqrt,round}=Math;
export const kinds={post:0,plank:1,face:2,end:3,iron:4,brass:5,stone:6,plate:7};
export const pitch=.461,crown=2.626;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=hypot(a[0],a[1],a[2]);return [a[0]/l,a[1]/l,a[2]/l]};
const along=(p,...terms)=>{
 const q=[p[0],p[1],p[2]];
 for(let i=0;i<terms.length;i+=2)for(let j=0;j<3;j++)q[j]+=terms[i][j]*terms[i+1];
 return q;
};

// Three nested index lists. A nearer tier only adds fittings to the one
// before it, so no triangle is replaced or drawn twice when it appears.
export function joiner(){
 const P=[],N=[],C=[],M=[],UV=[],index=[[],[],[]];
 let tier=0,seed=0;
 function vertex(p,n,m,o,i){
  const id=P.length/3;
  P.push(p[0],p[1],p[2]);N.push(n[0],n[1],n[2]);
  C.push(m.c[0],m.c[1],m.c[2],m.kind);
  M.push(o.ao?.[i]??o.shade??1,o.stain?.[i]??0,seed);
  const t=o.uv?.[i];UV.push(t?t[0]:0,t?t[1]:0);
  return id;
 }
 // A flat polygon. Its normal is turned away from `from` or along `towards`.
 function poly(points,m,o){
  let nx=0,ny=0,nz=0,cx=0,cy=0,cz=0;
  const n=points.length;
  for(let i=0;i<n;i++){
   const a=points[i],b=points[(i+1)%n];
   nx+=(a[1]-b[1])*(a[2]+b[2]);ny+=(a[2]-b[2])*(a[0]+b[0]);nz+=(a[0]-b[0])*(a[1]+b[1]);
   cx+=a[0];cy+=a[1];cz+=a[2];
  }
  const l=hypot(nx,ny,nz);
  if(!(l>1e-12))throw Error('Road post joinery');
  nx/=l;ny/=l;nz/=l;
  const out=o.towards??[cx/n-o.from[0],cy/n-o.from[1],cz/n-o.from[2]];
  const flip=nx*out[0]+ny*out[1]+nz*out[2]<0;
  if(flip){nx=-nx;ny=-ny;nz=-nz}
  const ids=points.map((p,i)=>vertex(p,[nx,ny,nz],m,o,i)),list=index[tier];
  for(let i=1;i<n-1;i++)flip?list.push(ids[0],ids[i+1],ids[i]):list.push(ids[0],ids[i],ids[i+1]);
 }
 // A rounded patch with its own normals.
 function smooth(points,normals,m,o={}){
  const ids=points.map((p,i)=>vertex(p,normals[i],m,o,i)),list=index[tier];
  const flat=cross(sub(points[1],points[0]),sub(points[2],points[0]));
  const flip=flat[0]*normals[0][0]+flat[1]*normals[0][1]+flat[2]*normals[0][2]<0;
  for(let i=1;i<points.length-1;i++)flip?list.push(ids[0],ids[i+1],ids[i]):list.push(ids[0],ids[i],ids[i+1]);
 }
 function emit(x,y,z,a,b){
  const n=P.length/3;
  const position=new Float32Array(n*3),normal=new Int8Array(n*3),dye=new Uint8Array(n*4),trait=new Uint8Array(n*4);
  for(let i=0;i<n;i++){
   const u=P[3*i],v=P[3*i+1];
   position[3*i]=x+a*u+b*v;position[3*i+1]=y-b*u+a*v;position[3*i+2]=z+P[3*i+2];
   const nu=N[3*i],nv=N[3*i+1];
   normal[3*i]=round(127*(a*nu+b*nv));normal[3*i+1]=round(127*(a*nv-b*nu));normal[3*i+2]=round(127*N[3*i+2]);
   // Pigments are stored as square roots so the dark irons keep their steps.
   for(let j=0;j<3;j++)dye[4*i+j]=round(255*sqrt(C[4*i+j]));
   dye[4*i+3]=C[4*i+3];
   for(let j=0;j<3;j++)trait[4*i+j]=round(255*M[3*i+j]);
  }
  return {position,normal,dye,trait,uv:new Float32Array(UV),index,count:n};
 }
 return {poly,smooth,emit,tier:t=>{tier=t},seed:s=>{seed=s-Math.floor(s)}};
}

const octagon=(hu,hv,c,h)=>[[-hu+c,-hv,h],[hu-c,-hv,h],[hu,-hv+c,h],[hu,hv-c,h],[hu-c,hv,h],[-hu+c,hv,h],[-hu,hv-c,h],[-hu,-hv+c,h]];
// Rows are [height, half u, half v, corner cut, shade]. No two rows share a height.
function lathe(k,m,rows){
 for(let r=1;r<rows.length;r++){
  const [h0,u0,v0,c0,s0=1]=rows[r-1],[h1,u1,v1,c1,s1=1]=rows[r];
  const A=octagon(u0,v0,c0,h0),B=octagon(u1,v1,c1,h1),from=[0,0,(h0+h1)/2];
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   k.poly([A[i],A[j],B[j],B[i]],m,{from,ao:[s0,s0,s1,s1]});
  }
 }
}
function box(k,lo,hi,m,o={},skip=''){
 const [a,b,c]=lo,[d,e,f]=hi;
 const sides=[
  ['u-',[[a,b,c],[a,e,c],[a,e,f],[a,b,f]],[-1,0,0]],['u+',[[d,b,c],[d,e,c],[d,e,f],[d,b,f]],[1,0,0]],
  ['v-',[[a,b,c],[d,b,c],[d,b,f],[a,b,f]],[0,-1,0]],['v+',[[a,e,c],[d,e,c],[d,e,f],[a,e,f]],[0,1,0]],
  ['h-',[[a,b,c],[d,b,c],[d,e,c],[a,e,c]],[0,0,-1]],['h+',[[a,b,f],[d,b,f],[d,e,f],[a,e,f]],[0,0,1]]
 ];
 for(const [id,points,towards] of sides)if(!skip.includes(id))k.poly(points,m,{...o,towards});
}
// A forged head or washer standing on a surface. With `top` it is a flat boss.
function stud(k,p,n,r,rise,m,sides=4,twist=0,top=0,o={}){
 const t1=unit(abs(n[2])>.9?cross(n,[1,0,0]):cross(n,[0,0,1])),t2=cross(n,t1);
 const ring=(rad,off)=>Array.from({length:sides},(_,i)=>{
  const a=twist+2*PI*i/sides;
  return along(p,t1,rad*cos(a),t2,rad*sin(a),n,off);
 });
 const base=ring(r,0),from=along(p,n,-r);
 if(top){
  const lid=ring(top,rise);
  for(let i=0;i<sides;i++){const j=(i+1)%sides;k.poly([base[i],base[j],lid[j],lid[i]],m,{...o,from})}
  k.poly(lid,m,{...o,towards:n});
 }else{
  const apex=along(p,n,rise);
  for(let i=0;i<sides;i++)k.poly([base[i],base[(i+1)%sides],apex],m,{...o,from});
 }
}
// A flat bar bent in the u-h plane.
function strap(k,path,half,thick,m){
 const rings=path.map(([u,h],i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
  const l=hypot(b[0]-a[0],b[1]-a[1]),nu=-(b[1]-a[1])/l*thick/2,nh=(b[0]-a[0])/l*thick/2;
  return [[u-nu,-half,h-nh],[u+nu,-half,h+nh],[u+nu,half,h+nh],[u-nu,half,h-nh]];
 });
 for(let i=1;i<rings.length;i++){
  const A=rings[i-1],B=rings[i],from=[(path[i-1][0]+path[i][0])/2,0,(path[i-1][1]+path[i][1])/2];
  for(let j=0;j<4;j++){const n=(j+1)%4;k.poly([A[j],A[n],B[n],B[j]],m,{from})}
 }
 const last=path.length-1;
 k.poly(rings[0],m,{towards:[path[0][0]-path[1][0],0,path[0][1]-path[1][1]]});
 k.poly(rings[last],m,{towards:[path[last][0]-path[last-1][0],0,path[last][1]-path[last-1][1]]});
}
function ball(k,c,r,m,around=10,rows=6){
 const at=(i,j)=>{
  const t=PI*j/rows,a=2*PI*i/around,n=[sin(t)*cos(a),sin(t)*sin(a),cos(t)];
  return [along(c,n,r),n];
 };
 for(let j=0;j<rows;j++)for(let i=0;i<around;i++){
  const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];
  const use=j===0?[q[0],q[2],q[3]]:j===rows-1?[q[0],q[1],q[3]]:q;
  k.smooth(use.map(a=>a[0]),use.map(a=>a[1]),m,{shade:j>rows-3?.7:1});
 }
}

const timber=[.254,.117,.044],pale=[.378,.207,.086];
const wood={c:timber,kind:kinds.post},plank={c:timber,kind:kinds.plank},weather={c:pale,kind:kinds.plank};
const grainEnd={c:timber,kind:kinds.end},capEnd={c:pale,kind:kinds.end},sheet={c:[1,1,1],kind:kinds.face};
const iron={c:[.058,.049,.041],kind:kinds.iron},bright={c:[.1,.092,.083],kind:kinds.iron},brass={c:[.613,.344,.096],kind:kinds.brass};
const engraved={c:[.613,.344,.096],kind:kinds.plate},stone={c:[.329,.288,.227],kind:kinds.stone};
// The original taper of the 2.76 m post.
const halfU=h=>.093-.018*(h-.31)/2.76,halfV=h=>.0975-.0175*(h-.31)/2.76;
export const cell=(id,x,y)=>[((id%2)*512+x)/1024,((id>>1)*90+y)/1024];

function plinth(k){
 const f=h=>.25-Math.max(0,h+.112)/.42*.045;
 k.seed(.13);
 // The foot continues below the turf so a sloping verge cannot expose it.
 lathe(k,stone,[
  [-.34,.25,.25,.03,.6],[-.112,.25,.25,.03,.6],[.02,f(.02),f(.02),.03,.72],[.118,f(.118),f(.118),.03],
  [.126,f(.126)-.009,f(.126)-.009,.03,.55],[.134,f(.134),f(.134),.03],[.3,f(.3),f(.3),.03,.7]
 ]);
 k.seed(.57);
 lathe(k,stone,[
  [.3,f(.3),f(.3),.03,.7],[.303,.212,.212,.03,.7],[.316,.225,.225,.032],[.352,.225,.225,.032],
  [.373,.205,.205,.03],[.392,.118,.118,.02,.74]
 ]);
 k.poly(octagon(.118,.118,.02,.392),stone,{towards:[0,0,1],shade:.62});
}
// Rows are [height, chamfer, inset, shade, stain]. A chamfer dies into the
// square timber with a short lamb's tongue wherever a band or board sits.
function shaft(k,rows){
 const S=[[-1,-1],[1,-1],[1,1],[-1,1]],D=[[1,0],[0,1],[-1,0],[0,-1]];
 const station=([h,c,inset=0])=>{
  const hu=halfU(h)-inset,hv=halfV(h)-inset;
  return S.map(([su,sv],j)=>{
   const x=su*hu,y=sv*hv,d=D[j],e=D[(j+3)%4];
   return {corner:[x,y,h],a:[x-c*e[0],y-c*e[1],h],b:[x+c*d[0],y+c*d[1],h]};
  });
 };
 for(let r=1;r<rows.length;r++){
  const A=station(rows[r-1]),B=station(rows[r]),ca=rows[r-1][1],cb=rows[r][1];
  const from=[0,0,(rows[r-1][0]+rows[r][0])/2];
  const s0=rows[r-1][3]??1,s1=rows[r][3]??1,t0=rows[r-1][4]??0,t1=rows[r][4]??0;
  for(let j=0;j<4;j++){
   const n=(j+1)%4;
   k.poly([A[j].b,A[n].a,B[n].a,B[j].b],wood,{from,ao:[s0,s0,s1,s1],stain:[t0,t0,t1,t1]});
   if(ca&&cb)k.poly([A[j].a,A[j].b,B[j].b,B[j].a],wood,{from,ao:[s0,s0,s1,s1],stain:[t0,t0,t1,t1]});
   else if(ca)k.poly([A[j].a,A[j].b,B[j].corner],wood,{from,ao:[s0,s0,s1],stain:[t0,t0,t1]});
   else if(cb)k.poly([A[j].corner,B[j].b,B[j].a],wood,{from,ao:[s0,s1,s1],stain:[t0,t1,t1]});
  }
 }
}
function band(k,centre,half,proud,m=iron){
 const u=halfU(centre),v=halfV(centre);
 lathe(k,m,[
  [centre-half,u+.0015,v+.0015,.003,.7],[centre-half+.004,u+proud,v+proud,.005],
  [centre+half-.004,u+proud,v+proud,.005],[centre+half,u+.0015,v+.0015,.003,.8]
 ]);
}
// Rose-headed nails, two to each face of a band.
function bandNails(k,centre,proud,spread,seed){
 const u=halfU(centre)+proud,v=halfV(centre)+proud;
 let i=0;
 for(const [n,t] of [[[0,-1,0],[1,0,0]],[[1,0,0],[0,1,0]],[[0,1,0],[1,0,0]],[[-1,0,0],[0,1,0]]])for(const s of [-1,1]){
  const p=[n[0]*u+t[0]*s*spread,n[1]*v+t[1]*s*spread,centre+.004*sin(7*i+seed)];
  stud(k,p,n,.0085,.0055,iron,4,.6+1.7*i+seed,0);i++;
 }
}
function head(k,boards){
 k.tier(0);k.seed(.31);
 const u=halfU(3.03),v=halfV(3.03);
 lathe(k,brass,[
  [3.02,u+.003,v+.003,.004,.7],[3.029,.11,.112,.006],[3.04,.119,.121,.007],
  [3.064,.119,.121,.007],[3.07,.123,.125,.007],[3.0765,.123,.125,.007,.75]
 ]);
 k.seed(.83);
 k.poly([[-.155,-.155,3.0765],[.155,-.155,3.0765],[.155,.155,3.0765],[-.155,.155,3.0765]],iron,{towards:[0,0,-1],shade:.55});
 const eave=[[3.0765,.155,.72],[3.088,.157,1],[3.095,.15,1],[3.232,.03,1],[3.2495,.017,.7]];
 for(let r=1;r<eave.length;r++){
  const [h0,a,s0]=eave[r-1],[h1,b,s1]=eave[r];
  const A=[[-a,-a,h0],[a,-a,h0],[a,a,h0],[-a,a,h0]],B=[[-b,-b,h1],[b,-b,h1],[b,b,h1],[-b,b,h1]];
  for(let i=0;i<4;i++){const j=(i+1)%4;k.poly([A[i],A[j],B[j],B[i]],r>3?brass:iron,{from:[0,0,(h0+h1)/2],ao:[s0,s0,s1,s1]})}
 }
 k.seed(.44);
 ball(k,[0,0,3.2855],.0345,brass);
 // Rolled hips over the four seams of the cap.
 k.tier(1);k.seed(.91);
 for(const [su,sv] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
  const lo=[.15,3.095],hi=[.03,3.232],w=.013,lift=.0075;
  const side=(r,h,du,dv)=>[su*(r-du),sv*(r-dv),h];
  const ridge=(r,h)=>[su*(r+.0035),sv*(r+.0035),h+lift];
  const a=[side(lo[0],lo[1],0,w),ridge(lo[0],lo[1]),side(lo[0],lo[1],w,0)];
  const b=[side(hi[0],hi[1],0,w*.6),ridge(hi[0],hi[1]),side(hi[0],hi[1],w*.6,0)];
  const from=[su*.05,sv*.05,3.12];
  k.poly([a[0],a[1],b[1],b[0]],iron,{from});
  k.poly([a[1],a[2],b[2],b[1]],iron,{from});
  k.poly(a,iron,{towards:[su,sv,-.4]});
 }
 return boards;
}
function board(k,H,front,back,order){
 const L=1.081,D=.1175,hh=.1955,bv=.007,inner=D-.042,l=L-bv,t=hh-bv,r=D-bv;
 k.tier(0);
 for(const s of [-1,1]){
  const id=s<0?front:back;
  k.seed(.17+.23*order+(s<0?0:.41));
  const uv=([u,dh])=>cell(id,2+(s<0?u+L:L-u)/(2*L)*508,2+(hh-dh)/(2*hh)*86);
  const at=([u,dh,d])=>[u,s*d,H+dh];
  const quad=(points,ao)=>k.poly(points.map(at),sheet,{from:[0,0,H],uv:points.map(uv),ao});
  quad([[-l,-t,D],[l,-t,D],[l,t,D],[-l,t,D]],[.93,.93,.8,.8]);
  quad([[-L,-hh,r],[L,-hh,r],[l,-t,D],[-l,-t,D]],[.8,.8,.93,.93]);
  quad([[-l,t,D],[l,t,D],[L,hh,r],[-L,hh,r]],[.8,.8,.6,.6]);
  quad([[-L,-hh,r],[-l,-t,D],[-l,t,D],[-L,hh,r]],[.85,.93,.8,.7]);
  quad([[l,-t,D],[L,-hh,r],[L,hh,r],[l,t,D]],[.93,.85,.7,.8]);
  // The two face planks show their own end grain around a set-back filler.
  for(const e of [-1,1])k.poly([[e*L,s*r,H-hh],[e*L,s*inner,H-hh],[e*L,s*inner,H+hh],[e*L,s*r,H+hh]],grainEnd,{towards:[e,0,0],ao:[.9,.8,.7,.8]});
 }
 for(const e of [-1,1]){
  const x=e*(L-.007);
  k.seed(.63+.19*order+(e<0?0:.29));
  k.poly([[x,-inner,H-hh],[x,inner,H-hh],[x,inner,H+hh],[x,-inner,H+hh]],grainEnd,{towards:[e,0,0],ao:[.8,.8,.62,.62]});
  for(const s of [-1,1])k.poly([[x,s*inner,H-hh],[e*L,s*inner,H-hh],[e*L,s*inner,H+hh],[x,s*inner,H+hh]],plank,{towards:[0,-s,0],shade:.6});
 }
 // Weather cap with eased arrises, and the flat iron under the planks.
 k.seed(.39+.27*order);
 const profile=[[-.127,.188],[-.127,.207],[-.112,.216],[.112,.216],[.127,.207],[.127,.188]];
 for(let i=0;i<6;i++){
  const a=profile[i],b=profile[(i+1)%6];
  k.poly([[-1.095,a[0],H+a[1]],[1.095,a[0],H+a[1]],[1.095,b[0],H+b[1]],[-1.095,b[0],H+b[1]]],weather,{from:[0,0,H+.202],shade:i===5?.6:1});
 }
 for(const e of [-1,1])k.poly(profile.map(([v,h])=>[e*1.095,v,H+h]),capEnd,{towards:[e,0,0]});
 k.seed(.71+.13*order);
 box(k,[-L,-.1235,H-.2175],[L,.1235,H-.1885],iron,{shade:.85});

 k.tier(1);
 // Square washers under the four coach bolts of each face.
 const bolts=[];
 for(const s of [-1,1])for(const su of [-1,1])for(const sh of [-1,1]){
  const p=[su*.9959,s*D,H+sh*.1046],twist=.5+2.1*bolts.length+order;
  bolts.push([p,[0,s,0],twist]);
  k.seed(.05*bolts.length+.2*order);
  stud(k,p,[0,s,0],.0245,.003,iron,4,PI/4+.16*sin(twist*3),.023);
 }
 // The under-iron turns up each end as a pointed strap.
 for(const e of [-1,1]){
  const x=e*(L+.004),xi=e*(L-.007),w=.026,h0=H-.1885,h1=H+.062,h2=H+.104;
  k.seed(.47+.11*order+(e<0?0:.5));
  k.poly([[x,-w,h0],[x,w,h0],[x,w,h1],[x,0,h2],[x,-w,h1]],iron,{towards:[e,0,0]});
  for(const s of [-1,1]){
   k.poly([[xi,s*w,h0],[x,s*w,h0],[x,s*w,h1],[xi,s*w,h1]],iron,{towards:[0,s,0],shade:.75});
   k.poly([[xi,s*w,h1],[x,s*w,h1],[x,0,h2],[xi,0,h2]],iron,{towards:[0,s,.6],shade:.8});
  }
 }
 k.tier(2);
 for(const [p,n,twist] of bolts){
  k.seed(twist*.137);
  stud(k,along(p,n,.003),n,.0118,.0075,bright,6,twist,.0062);
 }
 for(const e of [-1,1])for(const dh of [-.105,.028]){
  k.seed(.3+dh+order*.21);
  stud(k,[e*(L+.004),0,H+dh],[e,0,0],.0085,.0055,iron,4,.4+e+9*dh,0);
 }
}
// A wrought scroll in the angle between post and lowest board.
function brace(k,e,under){
 const R=.33,top=under-.006,foot=top-R-.085,u0=halfU(foot)+.007,path=[[e*u0,foot],[e*u0,top-R-.04]];
 for(let i=0;i<=10;i++){
  const t=PI/2*i/10;
  path.push([e*(u0+R-R*cos(t)),top-R+R*sin(t)]);
 }
 const centre=[e*(u0+R),top-.052];
 for(let i=1;i<=13;i++){
  const f=i/13,t=f*PI*1.62,r=.052-.034*f;
  path.push([centre[0]+e*r*sin(t),centre[1]+r*cos(t)]);
 }
 k.tier(1);k.seed(.22+.3*(e+1));
 strap(k,path,.015,.011,iron);
 k.tier(2);
 stud(k,[e*(u0+.0055),0,foot+.024],[e,0,0],.0085,.0055,bright,4,.9+e,0);
 stud(k,[e*(u0+R-.02),0,top-.0055],[0,0,-1],.0085,.0055,bright,4,.3+e,0);
}
// A staple and ring for tying up a pack animal.
function tether(k,height){
 const u=halfU(height),R=.043,wire=.0062,centre=[u+.0125,0,height-R-.004];
 k.tier(1);k.seed(.58);
 const around=14,section=6;
 const at=(i,j)=>{
  const a=2*PI*i/around,b=2*PI*j/section,n=[cos(b),sin(b)*sin(a),sin(b)*cos(a)];
  return [along([centre[0],centre[1]+R*sin(a),centre[2]+R*cos(a)],n,wire),n];
 };
 for(let i=0;i<around;i++)for(let j=0;j<section;j++){
  const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)];
  k.smooth(q.map(a=>a[0]),q.map(a=>a[1]),iron);
 }
 // The staple's two legs are driven either side of the ring.
 strap(k,[[u-.002,height-.016],[u+.021,height-.016],[u+.027,height-.004],[u+.021,height+.008],[u-.002,height+.008]],.0055,.007,iron);
 k.tier(2);
 stud(k,[u,0,height+.03],[1,0,0],.0085,.0055,bright,4,.8,0);
}
// A scribed brass waymark pinned to both faces at chest height.
function waymark(k,id,height){
 const R=.054,depth=.0035;
 for(const s of [-1,1]){
  const v=s*(halfV(height)+depth),inner=s*(halfV(height)-.002),points=[],uv=[];
  for(let i=0;i<8;i++){
   const a=PI/8+PI/4*i,du=R*cos(a),dh=R*sin(a);
   points.push([du,v,height+dh]);
   uv.push(cell(id,45+(s<0?1:-1)*du/.05*43,45-dh/.05*43));
  }
  k.tier(1);k.seed(.66+(s<0?0:.2));
  k.poly(points,engraved,{towards:[0,s,0],uv});
  for(let i=0;i<8;i++){
   const a=points[i],b=points[(i+1)%8];
   k.poly([a,b,[b[0],inner,b[2]],[a[0],inner,a[2]]],brass,{from:[0,v,height],shade:.7});
  }
  k.tier(2);
  for(const [du,dh] of [[1,1],[-1,1],[-1,-1],[1,-1]])stud(k,[du*.0385,v,height+dh*.0385],[0,s,0],.0042,.003,brass,6,du+2*dh,.002);
 }
}
// boards: [[front cell, back cell], ...] from the top board down.
export function waypost(boards,mark){
 const k=joiner(),count=boards.length,under=crown-(count-1)*pitch-.2175;
 k.tier(0);
 plinth(k);
 k.seed(.29);
 shaft(k,[
  [.37,0,0,.6,.55],[.565,0,0,.75,.1],[.592,.017,0,1,0],[.868,.017,0,.9,.5],[.895,0,0,.7,.9],
  [.972,0,0,.72,0],[1.004,0],[1.01,0,.0045,.6],[1.016,0],[1.03,0],[1.036,0,.0045,.6],[1.042,0],[1.068,0],
  [1.098,.019],[under-.09,.019,0,.92,.45],[under-.058,0,0,.72,.8],[under+.004,0,0,.5,.9],[3.03,0,0,.6]
 ]);
 // The stone socket, a shoe of two hoops, the waist hoop and the neck hoop.
 k.seed(.53);band(k,.397,.0275,.0075);
 k.seed(.77);band(k,.517,.0275,.0075);
 k.seed(.11);band(k,.936,.03,.0075);
 k.seed(.35);band(k,2.942,.03,.0075);
 head(k,count);
 for(let i=0;i<count;i++)board(k,crown-i*pitch,boards[i][0],boards[i][1],i);
 k.tier(1);
 // Four tangs tie the two hoops of the shoe together.
 let face=0;
 for(const [n,t] of [[[0,-1,0],[1,0,0]],[[1,0,0],[0,1,0]],[[0,1,0],[1,0,0]],[[-1,0,0],[0,1,0]]]){
  const w=.021,d=n[0]?halfU(.457):halfV(.457),lo=d+.001,hi=d+.0052;
  const p=(s,depth,h)=>[n[0]*depth+t[0]*s*w,n[1]*depth+t[1]*s*w,h];
  k.seed(.4+.13*face++);
  k.poly([p(-1,hi,.4215),p(1,hi,.4215),p(1,hi,.4925),p(-1,hi,.4925)],iron,{towards:n,ao:[.8,.8,.8,.8]});
  for(const s of [-1,1])k.poly([p(s,lo,.4215),p(s,hi,.4215),p(s,hi,.4925),p(s,lo,.4925)],iron,{towards:[t[0]*s,t[1]*s,0],shade:.7});
 }
 brace(k,-1,under);brace(k,1,under);
 tether(k,.79);
 waymark(k,mark,1.3);
 k.tier(2);
 k.seed(.5);
 bandNails(k,.397,.0075,.04,.2);bandNails(k,.517,.0075,.04,1.4);
 bandNails(k,.936,.0075,.036,2.7);bandNails(k,2.942,.0075,.03,3.9);
 return k;
}

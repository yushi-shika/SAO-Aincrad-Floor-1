// Hand-bound wheat sheaves, stood together as a stook in the granary yard.
//
// A sheaf is a bundle of straight stalks pinched by one twisted straw band.
// Straight stalks under a twist make a hyperboloid, so the waist is round and
// both skirts are ruled along the real stalk direction. The surface is built
// from irregular wisps (ridge and groove) that follow those rulings, the fibre
// chart runs along each wisp, and the head is a low mop of bearded ears rather
// than a cone. The four sheaves of a stook lean until their heads meet and are
// given four different builds, so no two neighbours are scaled copies.
//
// Only the head (above the last fixed row of the body) is marked for
// harvestWind. Every vertex shared with the fixed body stays below the hinge.
const {PI,sin,cos,sqrt,hypot,atan2,min,max,abs,floor,round,exp,imul}=Math;
const TAU=PI*2;

function rngFor(seed){
 let s=(seed|0)||1;
 return ()=>((s=imul(1664525,s)+1013904223)>>>0)/4294967296;
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=1/(hypot(a[0],a[1],a[2])||1);return [a[0]*l,a[1]*l,a[2]*l]};
const along=(p,d,t)=>[p[0]+d[0]*t,p[1]+d[1]*t,p[2]+d[2]*t];
const mix3=(p,a,s,b,t)=>[p[0]+a[0]*s+b[0]*t,p[1]+a[1]*s+b[1]*t,p[2]+a[2]*s+b[2]*t];
const sstep=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const hexToRgb=h=>{const v=parseInt(h.slice(1),16);return [(v>>16)&255,(v>>8)&255,v&255]};

// Damp butt, weathered culm, sun-bleached upper straw. Ears are a deeper gold.
const STRAW=['#5d4722','#7d6130','#a2803f','#bf9c50','#d3b465','#e1c87f','#ead698'].map(hexToRgb);
const EAR=['#6f4f20','#8d682a','#ab8235','#c49a43','#d6af55','#e3c370','#edd58c'].map(hexToRgb);
const BAND=[['rope','#9b7741'],['rope','#84622f'],['rope','#6d4f26']];
const GLOOM=['rope','#463519'];
function tone(ramp,t){
 const u=max(0,min(1,t))*(ramp.length-1),i=min(ramp.length-2,floor(u)),g=u-i,a=ramp[i],b=ramp[i+1];
 const c=j=>round(a[j]+(b[j]-a[j])*g).toString(16).padStart(2,'0');
 return ['rope','#'+c(0)+c(1)+c(2)];
}

// building-surface-uv.js turns any near-rectangular rope quad into a panel,
// and a narrow panel is drawn as plied cord. Stalks must never take that
// path, so a quad that could pass the same test is sent as two triangles.
function charts(a,b,c,d){
 const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=d[0]-a[0],by=d[1]-a[1],bz=d[2]-a[2];
 const u=ax*ax+ay*ay+az*az,v=bx*bx+by*by+bz*bz,short=min(u,v);
 if(short<.000012||max(u,v)<.0005)return false;
 const ex=c[0]-d[0]-ax,ey=c[1]-d[1]-ay,ez=c[2]-d[2]-az,dot=ax*bx+ay*by+az*bz;
 return ex*ex+ey*ey+ez*ez<=1.7*min(.000221,.057*short)&&dot*dot<=1.7*.038*u*v;
}
// A skew quad is split along the diagonal that folds it least, so a splayed
// butt or a twisted wisp never turns one of its halves inside out.
function fold(a,b,c,d){
 const n=cross(sub(b,a),sub(c,a)),o=cross(sub(c,a),sub(d,a));
 return (n[0]*o[0]+n[1]*o[1]+n[2]*o[2])/(hypot(n[0],n[1],n[2])*hypot(o[0],o[1],o[2])||1);
}
function quad(f,a,b,c,d,m,ua,ub,uc,ud){
 if(fold(b,c,d,a)>fold(a,b,c,d)+.05)[a,b,c,d,ua,ub,uc,ud]=[b,c,d,a,ub,uc,ud,ua];
 if(charts(a,b,c,d)){
  f.face([a,b,c],m,ua&&[ua,ub,uc]);f.face([a,c,d],m,ua&&[ua,uc,ud]);
 }else f.face([a,b,c,d],m,ua&&[ua,ub,uc,ud]);
}

// Four builds. Each stook receives all four, in an order of its own.
// h height, tie band height, rb butt, rw waist, rh head, droop of the ears,
// slump of the whole head to one side, tw twist in radians from butt to ear.
const BUILDS=[
 {h:1.00,tie:.560,rb:1.00,rw:1.00,rh:1.04,droop:.80,slump:.000,tw:.46},
 {h:.965,tie:.505,rb:1.05,rw:1.05,rh:1.14,droop:1.30,slump:.018,tw:.30},
 {h:.985,tie:.530,rb:.97,rw:1.00,rh:1.00,droop:1.10,slump:.072,tw:.62},
 {h:1.045,tie:.585,rb:.90,rw:.90,rh:.87,droop:.62,slump:.008,tw:.86}
];

// The measured form of one sheaf. Both the drawing and the offline survey
// in worldgen/straw-finish read the same functions.
export function sheafPlan(k,x,y,b,s=1){
 const f=k.frame(x,y,b),wp=k.point(x,y,b),cp=k.point(0,0,0);
 const seed=(imul(round(wp[0]*97),374761393)^imul(round(wp[1]*97),668265263)^imul(round(s*1000),1442695041))>>>0;
 const stook=(imul(round(cp[0]*13),73856093)^imul(round(cp[1]*13),19349663))>>>0;
 // One of the 24 orders of the four builds, chosen by where the stook stands.
 let order=[0,1,2,3],pick=(imul(stook^stook>>>15,2246822519)>>>8)%24;
 const build=[4,3,2,1].map(n=>{const i=pick%n;pick=(pick-i)/n;return order.splice(i,1)[0]})[(x>0?1:0)+(y>0?2:0)],B=BUILDS[build];
 const rand=rngFor(seed);
 // One crop, so the heights stay within a hand of each other. The placement
 // scale mostly decides how much straw went into the bundle.
 const t=s-1.064,hs=1+.45*t,gs=1+.5*t;
 const g0=f.g(0,0);
 const H=(1.11+.07*rand())*hs*B.h;
 const tieU=B.tie+.03*(rand()-.5);
 const Rb=(.232+.03*rand())*gs*B.rb,Rw=(.105+.014*rand())*gs*B.rw,Rh=(.185+.03*rand())*gs*B.rh;
 const tw=(rand()<.5?-1:1)*B.tw*(.8+.4*rand());
 const e=.84+.16*rand(),ea=rand()*TAU,cE=cos(ea),sE=sin(ea);
 const dist=hypot(x,y),apart=dist>1e-6;
 const inX=apart?-x/dist:1,inY=apart?-y/dist:0;
 // Lean until the head reaches the ring where four heads touch.
 const Lm=apart?max(0,min(.3*H,(dist-max(.16,1.32*Rh))*(.96+.08*rand()))):0;
 const quirk=(rand()-.5)*.07,sd=rand()<.5?-1:1,sl=B.slump*H*(.7+.6*rand());
 const Lx=inX*Lm-inY*quirk,Ly=inY*Lm+inX*quirk;
 const Sx=-sd*inY*sl*.9-inX*sl*.35,Sy=sd*inX*sl*.9-inY*sl*.35;
 const Hz=sqrt(max(.64*H*H,H*H-Lm*Lm-sl*sl));
 const uS=.95,cLo=(Rb/Rw)**2-1,cHi=(Rh/Rw)**2-1;
 const axis=u=>{const bl=u*(.86+.14*u),c=u*u*u;return [Lx*bl+Sx*c,Ly*bl+Sy*c]};
 const slope=u=>[Lx*(.86+.28*u)+3*Sx*u*u,Ly*(.86+.28*u)+3*Sy*u*u];
 // Radius of the bundle. u runs along the stalks, 0 at the cut butt.
 function R(u){
  u=min(u,uS);
  if(u<=tieU){const v=(tieU-u)/tieU;return Rw*sqrt(1+cLo*v*v)+Rb*.07*sstep(.13,0,u)}
  const w=(u-tieU)/(uS-tieU);
  return Rw*sqrt(1+cHi*w*w)+Rh*.09*sstep(.8,uS,u);
 }
 // A point of the ring at u. The butt lies on the turf and the rings tip
 // with the lean, so the head faces into the stook.
 function P(u,a,r){
  const ca=cos(a-ea),sa=e*sin(a-ea),ox=r*(ca*cE-sa*sE),oy=r*(ca*sE+sa*cE);
  const uc=max(0,u),A=axis(uc),S=slope(uc),px=A[0]+ox,py=A[1]+oy;
  let pz=g0+Hz*u-sstep(.04,.42,uc)*(ox*S[0]+oy*S[1])/Hz;
  const gw=max(0,1-uc/.22);
  if(gw>0)pz+=gw*gw*(f.g(px,py)-g0);
  return [px,py,pz];
 }
 function basis(u,a){
  const er=unit(sub(P(u,a,.2),P(u,a,.1))),S=slope(max(0,u)),et=unit([S[0],S[1],Hz]);
  return {er,et,es:cross(et,er)};
 }
 // The cap is a dome. Ears are seated on its faceted mesh, a little under.
 const capU=q=>.078*(1-q**1.7);
 const seat=q=>(q>.5?.108*(1-q):.054+.024*(1-2*q))-.008;
 return {f,seed,build,B,s,gs,g0,H,Hz,tieU,Rb,Rw,Rh,tw,uS,Lm,sl,inX,inY,
  outA:atan2(-inY,-inX),inA:atan2(inY,inX),axis,slope,R,P,basis,capU,seat,
  top:()=>{const A=axis(1);return f.point(A[0],A[1],g0+Hz)},foot:()=>f.point(0,0,g0)};
}

// A cord of plied straw. The chart is written directly, so the ply is
// continuous along the cord whether or not the face is a true rectangle.
function cord(f,pts,radii,n,m,ply,capped){
 let last,side,arc=0;
 for(let j=0;j<pts.length;j++){
  const p=pts[j],d=unit(sub(pts[min(pts.length-1,j+1)],pts[max(0,j-1)]));
  if(!side)side=abs(d[2])>.82?[1,0,0]:[0,0,1];
  const u=unit(cross(side,d)),v=cross(d,u),r=radii[j],ring=[];
  side=v;
  for(let i=0;i<n;i++){const a=TAU*i/n;ring.push(mix3(p,u,r*cos(a),v,r*sin(a)))}
  if(last){
   const step=hypot(...sub(p,pts[j-1])),w0=512+4*ply+radii[j-1]*sin(PI/n),w1=512+4*ply+r*sin(PI/n);
   for(let i=0;i<n;i++){
    const t=(i+1)%n;
    f.face([last[i],last[t],ring[t],ring[i]],m,[[arc,-w0],[arc,w0],[arc+step,w1],[arc+step,-w1]]);
   }
   arc+=step;
  }
  if(capped&&(j===0||j===pts.length-1))f.face(ring,m);
  last=ring;
 }
}

export function wheatSheaf(k,x,y,b,s=1,log){
 if(!k.mark)return; // collision survey: the caller owns the block
 const pl=sheafPlan(k,x,y,b,s);
 if(k.detail<2)coarse(pl,k.detail);
 else fine(pl,log);
}

// Beyond 46 m a sheaf is under forty pixels tall. Keep the pinched waist,
// the band and the broad amber head, in the same place as the full form.
function coarse(pl,d){
 const {f,Hz,tieU,uS,R,P,inA}=pl,rand=rngFor(pl.seed^0x51ed270b);
 const n=d?8:5,a0=rand()*TAU,lobe=rand()*TAU;
 const us=d?[-.028/Hz,tieU,.87,uS]:[-.028/Hz,tieU,uS];
 const out=d?[0,0,.03,.045]:[0,0,.04];
 const rings=us.map((u,r)=>{
  const row=[];
  for(let i=0;i<n;i++){
   const a=a0+TAU*i/n+pl.tw*(u-tieU);
   row.push(P(u,a,R(u)*(1+.05*cos(2*a+lobe))+out[r]));
  }
  return row;
 });
 for(let r=0;r<us.length-1;r++)for(let i=0;i<n;i++){
  const j=(i+1)%n,a=a0+TAU*(i+.5)/n,head=r===us.length-2&&d>0;
  const shade=(rand()-.5)*.1-.08*max(0,cos(a-inA));
  const m=head?tone(EAR,.4+shade):tone(STRAW,(d?[.49,.69]:[.45,.6])[r]+shade);
  quad(f,rings[r][i],rings[r][j],rings[r+1][j],rings[r+1][i],m);
 }
 const A=pl.axis(1),crown=[A[0],A[1],pl.g0+Hz*(uS+.115)],rim=rings.at(-1);
 for(let i=0;i<n;i++)f.face([rim[i],rim[(i+1)%n],crown],tone(EAR,(d?.34:.3)+.2*rand()));
 if(!d)return;
 for(let i=0;i<n;i++){
  const a=a0+TAU*i/n,c=a0+TAU*(i+1)/n,r=R(tieU)+.016;
  quad(f,P(tieU-.02,a,r),P(tieU-.02,c,r),P(tieU+.02,c,r),P(tieU+.02,a,r),BAND[i&1]);
 }
 // Nodding ears break the rim at the distance where the full head fades in.
 for(let i=0;i<8;i++){
  const a=TAU*(i+.6*rand())/8,{er,es,et}=pl.basis(.9,a),root=P(.9,a,R(.9)-.01);
  const tip=mix3(along(root,er,.1+.04*rand()),et,.05,[0,0,-1],.03+.04*rand());
  f.face([along(root,es,-.022),along(root,es,.022),tip],tone(EAR,.55+.2*rand()));
 }
}

function fine(pl,log){
 const {f,gs,H,Hz,tieU,Rb,Rh,tw,uS,R,P,basis,capU,seat,outA,inA,B}=pl;
 const rand=rngFor(pl.seed^0x9e3779b9);
 const note=name=>log?.push({name,at:f.mark()});
 const Z=[0,0,1];

 // ---- wisps: 18 ridges and the grooves between them -------------------
 const NR=18,M=NR*2;
 const ang=new Float64Array(M),amp=new Float64Array(M),drift=new Float64Array(M),hue=new Float64Array(NR);
 const a0=rand()*TAU;
 for(let i=0;i<NR;i++){
  ang[2*i]=a0+TAU*(i+.56*(rand()-.5))/NR;amp[2*i]=-.02+.09*rand();
  drift[2*i]=(rand()-.5)*.22;hue[i]=(rand()-.5)*.2;
 }
 for(let i=0;i<NR;i++){
  const A=ang[2*i],C=ang[(2*i+2)%M]+(i===NR-1?TAU:0);
  ang[2*i+1]=A+(C-A)*(.5+.3*(rand()-.5));amp[2*i+1]=-(.05+.12*rand());
  drift[2*i+1]=.5*(drift[2*i]+drift[(2*i+2)%M]);
 }
 // The band crushes the wisps together, so the grooves close at the waist.
 const press=u=>1-.55*exp(-(((u-tieU)/.09)**2));
 const va=(j,u)=>ang[j]+(tw+drift[j])*(u-tieU);
 const vr=(j,u)=>R(u)*(1+amp[j]*press(u));
 // Surface radius at any bearing, for seating ears and loose stalks.
 function skin(u,a){
  const first=va(0,u);
  const turn=((a-first)%TAU+TAU)%TAU;
  for(let j=0;j<M;j++){
   const lo=va(j,u)-first,hi=j===M-1?TAU:va(j+1,u)-first;
   if(turn>=lo&&turn<=hi){const g=(turn-lo)/max(1e-6,hi-lo);return vr(j,u)*(1-g)+vr((j+1)%M,u)*g}
  }
  return R(u);
 }
 // Seven rows. Only the butt and the waist are level. The others are
 // staggered wisp by wisp, so no change of tone runs round the sheaf.
 // Two ridges in five end short of the turf and splay.
 const lift=new Float64Array(M),kick=new Float64Array(M);
 for(let j=0;j<M;j+=2)if(rand()<.38){lift[j]=.012+.03*rand();kick[j]=.02+.05*rand()}
 const U=[],V=[];
 for(let r=0;r<7;r++){
  const us=new Float64Array(M),row=[];
  for(let j=0;j<M;j++){
   const sg=j&1?-1:1;
   const u=r===0?(lift[j]||-.028/Hz):r===1?.075+.12*rand()+sg*.012:
    r===2?tieU*(.52+.2*rand())-sg*.014:r===3?tieU:
    r===4?tieU+(uS-tieU)*(.44+.16*rand())+sg*.012:r===5?.865+.028*rand()-sg*.01:uS+.03*(rand()-.5);
   us[j]=u;
   row.push(P(u,va(j,u),vr(j,u)+(r===0?kick[j]:r===6&&!(j&1)?Rh*.1*rand():0)));
  }
  U.push(us);V.push(row);
 }
 const w0=.031*gs,yPhase=rand()*3,tint=(rand()-.5)*.08,flip=rand()<.5?-1:1;
 function bodyTone(r,j){
  const k=(j+1)%M,um=.25*(U[r][j]+U[r][k]+U[r+1][j]+U[r+1][k]),a=.5*(va(j,um)+(k?va(k,um):va(0,um)+TAU));
  const i=((j+1)>>1)%NR,left=j&1,groove=amp[left?j:k];
  const shade=hue[i]+(left?.035:-.035)*flip+.5*groove+.05*cos(a-outA)-.09*max(0,cos(a-inA))*sstep(.25,.8,um)+tint+(rand()-.5)*.05;
  if(r===5)return tone(EAR,.4+shade+.14*rand());
  // The butt is only a little damper than the culm, and each wisp ends that
  // tone at its own height. The band and the baked light shade the waist.
  if(um<tieU)return tone(STRAW,.45+.11*sstep(.02,.3,um)+shade);
  return tone(STRAW,.6+.22*(um-tieU)/(uS-tieU)+shade);
 }
 function band(r){
  for(let j=0;j<M;j++){
   const k=(j+1)%M,lo=V[r],hi=V[r+1],x0=j*w0,x1=(j+1)*w0;
   quad(f,lo[j],lo[k],hi[k],hi[j],bodyTone(r,j),
    [x0,yPhase+U[r][j]*H],[x1,yPhase+U[r][k]*H],[x1,yPhase+U[r+1][k]*H],[x0,yPhase+U[r+1][j]*H]);
  }
 }
 // A stalk seen as a ribbon with slanted cut ends.
 function stalk(a,b,wa,wb,n,m,X){
  const d=unit(sub(b,a)),L=hypot(...sub(b,a));
  quad(f,mix3(a,n,-wa,d,-wa),mix3(a,n,wa,d,wa),mix3(b,n,wb,d,wb),mix3(b,n,-wb,d,-wb),m,
   [X-wa,-wa],[X+wa,wa],[X+wb,L+wb],[X-wb,L-wb]);
 }
 // A bearded ear: a three-sided spindle of kites, or a two-sided tent where
 // only the top is ever seen. The fibre chart is turned across the ear, so
 // the grain breaks it into spikelets.
 function ear(base,dir,len,rad,droop,t,wings,side){
  let u1=cross(dir,Z);
  u1=hypot(...u1)<.2?unit(side):unit(u1);
  const u2=cross(u1,dir);
  const mid=mix3(base,dir,len*.36,Z,-droop*len*.12),tip=mix3(base,dir,len,Z,-droop*len);
  log?.push({root:f.point(...base),tip:f.point(...tip)});
  const ph=rand()*7,yy=rand()*5,x1=ph+len*1.08,x2=ph+len*3;
  if(wings===3){
   const m0=along(mid,u2,rad*.85),m1=mix3(mid,u1,-rad*.87,u2,-rad*.5),m2=mix3(mid,u1,rad*.87,u2,-rad*.5);
   quad(f,m0,tip,m1,base,tone(EAR,t+.13),[x1,yy+rad],[x2,yy],[x1,yy-rad],[ph,yy]);
   quad(f,m1,tip,m2,base,tone(EAR,t-.24),[x1,yy+rad],[x2,yy],[x1,yy-rad],[ph,yy]);
   quad(f,m2,tip,m0,base,tone(EAR,t),[x1,yy+rad],[x2,yy],[x1,yy-rad],[ph,yy]);
  }else{
   // The ridge of the tent is turned to the outside of the head.
   const ml=mix3(mid,u1,-rad,u2,rad*.25),mr=mix3(mid,u1,rad,u2,rad*.25),sp=along(mid,u2,-rad*.7);
   quad(f,ml,tip,sp,base,tone(EAR,t+.1),[x1,yy+rad],[x2,yy],[x1,yy],[ph,yy]);
   quad(f,sp,tip,mr,base,tone(EAR,t-.1),[x1,yy],[x2,yy],[x1,yy-rad],[ph,yy]);
  }
  return {mid,tip,u1};
 }

 // ---- fixed part ------------------------------------------------------
 note('plug');
 // Dark heart behind the splayed butts.
 for(let i=0;i<8;i++){
  const a=TAU*i/8,c=TAU*(i+1)/8;
  quad(f,P(-.03/Hz,a,.76*Rb),P(-.03/Hz,c,.76*Rb),P(.085,c,.6*Rb),P(.085,a,.6*Rb),GLOOM);
 }
 note('body');
 for(let r=0;r<4;r++)band(r);
 note('loose');
 // Loose stalks bridge the hollow of the waist and stand off the wisps.
 for(let i=0;i<7;i++){
  const a=TAU*(i+.7*rand())/7,stand=i<5;
  const p0=P(stand?-.02/Hz:.015+.03*rand(),a,skin(0,a)*(1.04+(stand?.05*rand():.1+.12*rand()))+.012);
  const a1=a+tw*tieU+(rand()-.5)*.6,p1=P(tieU-.016,a1,skin(tieU,a1)+.005);
  const am=.5*(a+a1);
  stalk(p0,p1,.0045,.0032,[-sin(am),cos(am),0],tone(STRAW,.34+.3*rand()+tint),i*.37+rand());
 }
 note('fringe');
 // Short broken straws lean out of the butt and hide where it meets the turf.
 for(let i=0;i<9;i++){
  const a=TAU*(i+.8*rand())/9,u0=.035+.075*rand(),a1=a+(rand()-.5)*.5;
  const p0=P(u0,a,skin(u0,a)-.004),p1=P(-.012/Hz,a1,skin(0,a1)*(1.1+.26*rand())+.01),am=.5*(a+a1);
  stalk(p1,p0,.004,.003,[-sin(am),cos(am),0],tone(STRAW,.3+.3*rand()+tint),30+i*.33+rand());
 }
 note('band');
 // One straw band, wound once and a little over itself, then twisted and
 // tucked on the open side of the stook.
 const ply=floor(rand()*120),aK=outA+(rand()-.5)*1.3,turns=1.1,th=.014,wb=(.03+.008*rand())*sqrt(gs);
 const ripple=rand()*TAU;
 let endRadius=0;
 {
  const NB=13;
  let prev,pc,arc=0;
  for(let i=0;i<=NB;i++){
   const tt=i/NB,a=aK+TAU*turns*tt,u=tieU+(tt-.5)*.016;
   const ride=th*sstep(.83,.95,tt),rin=R(tieU)*1.035+ride+.002*sin(5*a+ripple);
   const c=P(u,a,rin+th*.5),{er,et}=basis(u,a),hw=.5*wb*(1+.16*sin(i*2.3+ripple));
   const ring=[mix3(c,et,-hw,er,-th*.5),mix3(c,et,-hw,er,th*.5),mix3(c,et,hw,er,th*.5),mix3(c,et,hw,er,-th*.5)];
   if(prev){
    const step=hypot(...sub(c,pc));
    for(let q=0;q<3;q++){
     const w=512+4*ply+(q===1?hw:th*.5);
     f.face([prev[q],prev[q+1],ring[q+1],ring[q]],BAND[[2,0,1][q]],[[arc,-w],[arc,w],[arc+step,w],[arc+step,-w]]);
    }
    arc+=step;
   }
   if(i===0||i===NB)f.face(ring,BAND[2]);
   prev=ring;pc=c;endRadius=rin+th;
  }
  const aE=aK+TAU*turns,at=(du,da,dr)=>P(tieU+du,aE+da,endRadius+dr);
  cord(f,[at(.014,-.12,.004),at(.005,.03,.024),at(-.018,.15,.01)],[.0115,.0125,.0105],4,BAND[1],ply,true);
  const hang=(du,da,dr)=>P(tieU+du,aE+da,skin(tieU+du,aE+da)+dr);
  cord(f,[at(-.018,.15,.01),hang(-.062,.2,.03),hang(-.118,.27,.02)],[.008,.0058,.003],3,BAND[0],ply);
  cord(f,[at(.014,-.12,.004),hang(.05,-.22,.036),hang(.09,-.3,.062)],[.008,.0055,.003],3,BAND[2],ply);
 }
 note('litter');
 // Straw shed where the sheaf was set down.
 for(let i=0;i<7;i++){
  const a=outA+(i-3)*.8+(rand()-.5)*.5,r0=Rb*(1.02+.5*rand()),lie=a+PI*.5*(i%2?1:-1)*(.35+.65*rand());
  const len=.14+.12*rand(),x0=r0*cos(a),y0=r0*sin(a),x1=x0+len*cos(lie),y1=y0+len*sin(lie);
  const xm=.5*(x0+x1),ym=.5*(y0+y1),nx=-sin(lie)*.005,ny=cos(lie)*.005,gm=f.g(xm,ym)+.014;
  quad(f,[x0,y0,f.g(x0,y0)+.008],[xm+nx,ym+ny,gm],[x1,y1,f.g(x1,y1)+.008],[xm-nx,ym-ny,gm],tone(STRAW,.16+.34*rand()));
 }

 // ---- the head, which the breeze moves --------------------------------
 const start=f.mark();
 note('head');
 band(4);band(5);
 note('cap');
 // A low mound of shadowed grain under the ears.
 const rim=V[6],C=[];
 for(let i=0;i<NR;i++){
  const q=.5*(.85+.3*rand()),u=uS+capU(q)+.02*(rand()-.5);
  C.push(P(u,va(2*i,uS)+(rand()-.5)*.2,q*R(uS)));
 }
 const peak=P(uS+capU(0),rand()*TAU,.03*rand());
 for(let i=0;i<NR;i++){
  const j=2*i,k=(i+1)%NR,dark=.1+.22*rand()-.07*max(0,cos(va(j,uS)-inA));
  quad(f,rim[(j+M-1)%M],rim[j],rim[j+1],C[i],tone(EAR,dark+.06));
  f.face([rim[j+1],C[k],C[i]],tone(EAR,dark));
 }
 for(let i=0;i<NR;i+=2)quad(f,peak,C[i],C[i+1],C[(i+2)%NR],tone(EAR,.12+.22*rand()));
 note('strays');
 // A few stalks that missed the cut of the others and carry their ear high.
 for(let i=0;i<7;i++){
  const a=TAU*(i+.7*rand())/7,p0=P(tieU+.014,a,skin(tieU,a)+.005);
  const u1=.9+.2*rand(),a1=a+tw*(u1-tieU)+(rand()-.5)*.5;
  const p1=P(u1,a1,skin(min(u1,uS),a1)*(1.05+.1*rand())+.014),am=.5*(a+a1);
  stalk(p0,p1,.004,.003,[-sin(am),cos(am),0],tone(STRAW,.6+.3*rand()+tint),9+i*.41+rand());
  if(i<4){
   const {er}=basis(uS,a1),d=unit(mix3(sub(p1,p0),er,.5*hypot(...sub(p1,p0)),Z,0));
   ear(p1,d,.1+.025*rand(),.0115,.3*B.droop,.5+.3*rand(),2,er);
  }
 }
 note('ears');
 const awnAt=[];
 // Rim: ears that have slipped outward and hang over the neck.
 for(let i=0;i<24;i++){
  const a=TAU*(i+.7*(rand()-.5))/24,u=.875+.06*rand(),{er,et,es}=basis(u,a);
  const root=P(u,a,skin(u,a)-.008),swing=(rand()-.5)*.6;
  const t=.38+.42*rand()-.1*max(0,cos(a-inA));
  if(i%3===1){
   // A nodder: a bare length of stalk, then the ear hanging from its end.
   const el=.6+.35*rand(),sd=mix3([0,0,0],er,cos(el),et,sin(el)),neck=along(root,sd,.07+.035*rand());
   stalk(root,neck,.0034,.0026,es,tone(STRAW,.62+.25*rand()),20+i*.29);
   const dn=-(.45+.5*rand())*B.droop,dir=unit(mix3(mix3([0,0,0],er,cos(dn),et,sin(dn)),es,swing*.5,Z,0));
   const made=ear(neck,dir,.105+.03*rand(),.0115+.003*rand(),.22,t,3,es);
   awnAt.push([made,dir]);
  }else{
   const el=.12+.6*rand()-.28*(B.droop-1),dir=unit(mix3(mix3([0,0,0],er,cos(el),et,sin(el)),es,swing,Z,0));
   const made=ear(along(root,dir,-.012),dir,.105+.03*rand(),.0115+.003*rand(),(.25+.35*rand())*B.droop,t,3,es);
   if(i%3===0)awnAt.push([made,dir]);
  }
 }
 // Shoulder: the bulk of the head, pointing up and out.
 for(let i=0;i<26;i++){
  const a=TAU*(i+.8*(rand()-.5))/26,q=.62+.38*rand(),u=uS+seat(q),{er,et,es}=basis(u,a);
  const el=.65+.45*rand(),dir=unit(mix3(mix3([0,0,0],er,cos(el),et,sin(el)),es,(rand()-.5)*.5,Z,0));
  const root=along(P(u,a,.94*q*skin(uS,a)),dir,-.024);
  ear(root,dir,.1+.03*rand(),.0115+.003*rand(),.15*B.droop,.42+.42*rand()-.1*max(0,cos(a-inA)),3,es);
 }
 // Crown: upright ears seen from above at eye height.
 for(let i=0;i<24;i++){
  const a=rand()*TAU,q=.62*sqrt(rand()),u=uS+seat(q),{er,et,es}=basis(u,a);
  const el=1.15+.38*rand(),dir=unit(mix3(mix3([0,0,0],er,cos(el),et,sin(el)),es,(rand()-.5)*.3,Z,0));
  ear(along(P(u,a,q*skin(uS,a)),dir,-.016),dir,.095+.03*rand(),.012+.003*rand(),.05,.46+.42*rand(),2,er);
 }
 note('awns');
 // The longest beards, where they show against the yard.
 for(const [{mid,tip,u1},dir] of awnAt){
  const body=sub(tip,mid),u2=cross(u1,dir);
  for(const side of [-1,1]){
   // The two beards leave the ear at different heights and in different planes.
   const root=along(mid,body,side<0?.18+.14*rand():.46+.14*rand()),len=.05+.025*rand();
   const end=mix3(mix3(root,dir,len*.85,u1,side*len*(.25+.25*rand())),u2,len*(side*.16+.14+.1*rand()),Z,0);
   f.face([along(root,u1,-.0016),along(root,u1,.0016),end],tone(STRAW,.82+.18*rand()));
  }
 }
 note('end');
 // The hinge sits just above the highest vertex shared with the fixed body.
 let hinge=-1e9;
 for(const p of V[4])hinge=max(hinge,p[2]);
 const A=pl.axis(.78);
 f.mark({kind:'bed',start,end:f.mark(),pivot:f.point(A[0],A[1],hinge-.035)});
}

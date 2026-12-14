// Cut grass on the rise between the caravan's fold and the dovecote.
// The pass widens at the headland. A row is dragged into short lengths
// to dry. The cut stems remain rooted in the lee of the standing grass.
const {sin,cos,abs,max,min,sqrt,ceil,PI}=Math;
const tau=2*PI;
const easy=(a,b,t)=>{t=max(0,min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
function sweep(x){
 const u=319.-x;
 return 1477.63+2.64*sin(.103*u-.11)+.37*sin(.379*u);
}
export function mowed(x,y,hummock,veins){
 if(x<=275.||x>=337.||y<=1465.||y>=1492.)return 0.;
 const u=319.-x;
 const span=3.87+1.044*cos(u*.147)+.37*sin(.728*u)+.274*hummock;
 const d=abs(y-sweep(x)+.191*sin(1.338*u)+.273*veins);
 return (1.-easy(span-.91,span+1.46,d))*easy(275.,287.,x)*easy(337.,323.,x);
}
export const hayRows=[
 [322.32,1479.393,-.392,4.623,.353,.136],
 [317.97,1480.54,-.146,3.613,.424,.173],
 [314.22,1481.16,-.408,4.03,.561,.197],
 [309.75,1481.82,-.024,2.612,.363,.135],
 [303.22,1482.04,-.177,5.32,.492,.19],
 [298.99,1482.28,.265,3.843,.346,.126],
 [292.76,1480.46,.337,4.61,.28,.135],
 [309.22,1476.819,.055,3.61,.38,.132],
 [295.21,1477.63,.295,3.42,.257,.113]
];
const leaf=[55,52,18],shaft=[135,87,30],grain=[203,156,73],fibre=[171,131,59],pale=[197,176,109];
const line=(x,y,a)=>{
 const u=cos(a),v=sin(a);
 return (l,w)=>[x+u*l-v*w,y+v*l+u*w];
};
// Shallow arcs record successive bites. Only a few cut ends catch the sun.
function* stubble(g,z,rnd,phone){
 for(let x=287.;x<326.;x+=1.341+.957*rnd()){
  yield;
  const a=.139+.24*rnd(),c=sweep(x),p=line(x,c,a);
  const side=rnd()<.731?1:-1,w=1.17+rnd()*.959;
  const d=(rnd()-.5)*2.118;
  for(let j=0;j<24;j++){
   const s=(j+rnd())/24-.5;
   const [X,Y]=p(.947*s*s+.367*sin(s*3.73)+.244*rnd(),d+w*2.*s);
   if(mowed(X,Y,0,0)<.69)continue;
   const n=4;
   for(let k=0;k<n;k++){
    g.detail(j%4!==1||k>1);
    const angle=a+1.32+side*.62+rnd()*.833,t=.134*(rnd()-.5);
    const f=line(X+t,Y+.156*(rnd()-.5),angle);
    const lo=f(0,-.021),hi=f(.033+.097*rnd(),.007);
    const h=.052+.077*rnd(),b=.74+.279*rnd(),w=.0065+.006*rnd();
    if(phone&&k>1)continue;
    const l=g.point(lo[0]-w,lo[1],z(...lo),-.021,leaf,.65,0);
    const r=g.point(lo[0]+w,lo[1]+w,z(...lo),-.017,shaft,.621,0);
    const m=g.point(...hi,z(...hi),h,k?fibre:pale,b,.004);
    g.tri(l,m,r);
    if(!k){
     const n=g.point(hi[0]+.019,hi[1]+.006,z(...hi),h-.014,fibre,1.173,.004);
     g.tri(m,n,r);
    }
   }
  }
 }
}
// Flattened stems are anchored at both ends. Their raised midribs
// make a soft, broken edge even when viewed along the length of the row.
function* windrows(g,z,rnd,phone){
 for(const [x,y,a,L,W,H] of hayRows){
  const f=line(x,y,a),n=ceil(L*32);
  for(let i=0;i<n;i++){
   if(!(i%48))yield;
   const u=rnd()-.5,t=L*u,lip=sqrt(max(0,1.-u*u*4));
   const reach=W*lip,v=(.419+1.271*rnd())*reach*(rnd()-.5);
   const arc=.151*sin(1.816*t+x)+.078*sin(2.447*t-y);
   const q=f(t,v+arc);
   const tip=.13+.713*rnd();
   const p=line(q[0],q[1],a+tip+v*.418);
   const h=H*lip*(.518+.623*rnd())*(1.-.54*abs(v)/W);
   const l=.342+.617*rnd(),b=.0061+.0098*rnd();
   const col=rnd()<.38?shaft:rnd()<.37?grain:fibre;
   const gain=.552+.442*rnd();
   if(phone&&i%3===2)continue;
   g.detail(i%4!==0&&i%4!==1);
   const edge=(d,w,ht,c,light)=>{
    const r=p(d*l,w*b+.125*d*d);
    return g.point(...r,z(...r),ht,c,gain*light,ht*.157,.19);
   };
   const lo=edge(-.59,-1,.008,shaft,.511),hi=edge(-.59,1,.004,leaf,.67);
   const r=edge(-.137,1.31,h*.804,col,.79),s=edge(-.171,-1.22,h*.88,col,.957);
   const t1=edge(.353,.917,h,col,1.164),t2=edge(.347,-.829,.863*h,col,.961);
   const tip1=edge(.686,.043,.021+h*.244,grain,.92);
   g.quad(lo,hi,r,s);g.quad(s,r,t1,t2);g.tri(t1,tip1,t2);
   if(i%3===0){
    const awn=edge(.523,1.96,h*.757,pale,1.056);
    const husk=edge(.499,-1.533,h*.668,grain,.889);
    g.tri(t1,awn,tip1);g.tri(t2,tip1,husk);
   }
   if(i%5===0)g.shadow(...q,.324,.208,a,.28);
  }
 }
}

// One finished handful lies across the ends of two rows. A braided green
// rush turns three times, passes through the knot, then frays into the cut grass.
function handful(g,z,rnd,phone){
 const x=313.31,y=1479.84,a=.801;
 const p=line(x,y,a);
 const n=phone?45:76;
 function point(x,y,h,c,b,w=0){
  const q=p(x,y);
  return g.point(...q,z(...q),h,c,b,w,.058);
 }
 g.detail(false);
 g.shadow(x,y,.764,.301,a,.584);
 g.shadow(...p(.37,0),.382,.293,a,.347);
 g.shadow(...p(-.426,0),.318,.173,a,.418);
 for(let i=0;i<n;i++){
  g.detail(i%3===2);
  const r=.63+.32*rnd(),theta=i*2.399+.22*rnd();
  const u=cos(theta),v=sin(theta);
  const light=.51+.397*rnd(),end=.42+.322*rnd(),cut=.535+.138*rnd();
  const tint=rnd()<.42?fibre:shaft,twist=.16*(rnd()-.5);
  const bent=i%7===1||i%11===5;
  let l,r0;
  for(const [s,radius,h,tone,br] of [
    [-cut,.143,.111,grain,.827],[-.253,.113,.125,tint,.783],
    [0,.092,.151,shaft,.923],[.237,.126,.172,tint,.972],[end*.724,.197,.175,tint,.927],
    [end,.263,.147,grain,.981]]){
   const Y=radius*u*r+s*twist+(bent?.38*s*s*u:0.),Z=h+radius*v*r*(s>.3?.69:.856)-(bent?.17*s*s:0.);
   const w=(s>.23?.014:.012)*(phone?1.53:1.)*(bent?.59:1.);
   const left=point(s,Y-w*v,Z+w*u,tone,light*br*(1.+v*.24));
   const right=point(s,Y+w*v,Z-w*u,tone,light*br*(.937+v*.263));
   if(l!=null)g.quad(l,r0,right,left);
   if(s===end){
    const tip=point(s+.113,Y+.047*u,Z-.056,grain,light*1.18,.015);
    g.tri(left,right,tip);
    if(i%3===1){
     // The gathered ends carry a few intact ears with alternating spikelets.
     for(let j=0;j<4;j++){
      const t=j*.037,side=(j%2?.029:-.029)*(1.-t);
      const root=point(s+t-.067,Y+.231*t*u,Z+.013-.174*t,tint,light*.762);
      const edge=point(s+t-.027,Y+.274*t*u+side,Z+.021-.164*t,grain,light*.91,.004);
      const glume=point(s+t+.016,Y+.29*t*u+.51*side,Z+.013-.17*t,pale,light*1.1,.009);
      const awn=point(s+t+.086,Y+.59*t*u+1.71*side,Z+.031-.342*t,pale,light*1.22,.014);
      g.tri(root,edge,glume);g.tri(edge,awn,glume);
     }
    }
   }
   if(s===-cut&&!(i%3)){
    const tip=point(s-.017,Y*.89,Z+.013,pale,light*1.16);
    g.tri(left,right,tip);
   }
   l=left;r0=right;
  }
 }
 const hemp=[15,20,9],reed=[34,48,18];
 g.detail(false);
 for(const offset of [-.064,-.021,.033]){
  const N=phone?11:18;
  let l,r;
  for(let i=0;i<=N;i++){
   const theta=i*tau/N;
   const y=.111*cos(theta),ht=.152+.097*sin(theta);
   const u=offset+.024*cos(theta+.48);
   const a=point(u-.018,y,ht,hemp,.72+.312*sin(theta*7.));
   const b=point(u+.014,y,ht,reed,.941+.261*sin(theta*7.+1.76));
   if(i)g.quad(l,r,b,a);
   l=a;r=b;
  }
 }
 for(const s of [-1,1]){
  let l,r;
  for(const [u,y,h,span] of [[0,.04,.241,.03],[.064,.037,.278,.022],[.121,.073,.227,.021],[.197,.172,.028,.012],[.286,.204,.008,.003]]){
   const a=point(u*s,y-span,h,hemp,.825);
   const b=point(u*s,y+span,h+.011,reed,1.14);
   if(l!=null)g.quad(l,r,b,a);
   l=a;r=b;
  }
 }
}
export function* cutGrass(g,z,rnd,phone){
 yield* stubble(g,z,rnd,phone);
 yield* windrows(g,z,rnd,phone);
 yield;
 handful(g,z,rnd,phone);
}

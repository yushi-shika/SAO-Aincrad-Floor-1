// Long beds of ivy grow out of the lime joints, trail over the coping
// and hang clear of the recessed course before finding the wall again.
const {min,max,floor,sin,cos,PI}=Math;
const greens=['#445934','#637439','#4c6836','#889441','#637d36','#829644','#98a44a','#aa873e','#5c7734'].map(c=>['leaves',c]);
const stem=['oak','#5a492d'],tip=['leaves','#849047'];
const velvets=['#4e592b','#727633','#88883d','#797f34'].map(c=>['moss',c]);
function roll(n){const v=sin(115.482*n+2.614)*2457.16;return v-floor(v)}
export function boulderMoss(k,seed,u,v,z,width){
 const near=k.detail===2,n=near?11:4;
 for(let i=0;i<n;i++){
  const s=seed+i*19;
  const r=(.043+.094*roll(s+155))*(near?1:1.49)*min(1,width*3.97);
  const x=u+(.98*roll(s+141)-.49)*width;
  const h=z+.041*(roll(s+77)-.34)-.085*roll(9+s)**4;
  const y=v+.059*(roll(s+973)-.11);
  k.ellipsoid(x,y,h,r,r*.53,r*(.189+roll(s)*.32),velvets[floor(4*roll(s+41))],near?6:4,near?3:2);
  if(near&&i%2){
   for(let j=0;j<4;j++){
    const a=roll(s+j+117)*2*PI;
    const c=x+.54*r*sin(a),q=y+.43*r*cos(a);
    k.face([[c-.019,q,h],[c+.019,q+.005,h+.017],[c+.054*sin(a),q+.053*cos(a),h+r*(.26+.56*roll(s+j))]],tip);
   }
  }
 }
}
// Each blade is folded about its midrib, with two side lobes. The
// occasional new leaf is russet and the older leaves fall towards olive.
function blade(k,[x,y,z],u,s,l,summer){
 const lean=s*(.369+roll(u+1)*1.193),dx=sin(lean),dz=-cos(lean);
 const tilt=.09+roll(u+3)*.818,twist=(roll(u+2)-.5)*.785;
 const point=(ax,ay,f)=>[x+l*(dx*ax-dz*ay),y+l*(tilt*ax+twist*ay+f),z+l*(dz*ax+dx*ay)];
 const a=[x,y,z],d=point(.978,.018,-.056);
 const index=roll(u+224)>.975?7:min(6,floor(roll(u+11)*4+summer*2));
 const c=greens[index];
 if(k.detail<2){
  if(k.detail===1)k.face([a,point(.296,-.486,.16),d,point(.365,.482,-.087)],c);
  else{
   k.face([a,point(.277,-.496,.16),d],c);
   k.face([a,d,point(.363,.474,-.13)],index<6?greens[index+1]:c);
  }
  return;
 }
 const b=point(.364,0,.126);
 for(const sign of [-1,1]){
  const e=point(.151,.332*sign,.019),g=point(.505,.512*sign,-.032);
  const j=point(.546,.218*sign,.036);
  const shade=sign>0&&index<6?greens[index+1]:c;
  k.face([a,e,g,b],shade);
  k.face([b,g,j],shade);
  k.face([b,j,d],shade);
 }
}
// Crossed strips are enough for stems under 2 cm wide. Closed cylinders
// on each leaf would hide most of their faces in the next segment.
function twig(k,a,b,w){
 const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1;
 const u=w*dz/len,v=-w*dx/len;
 const edge=(p,s)=>[p[0]+u*s,p[1],p[2]+v*s];
 const side=(p,s)=>[p[0],p[1]+s*w,p[2]];
 k.face([edge(a,-1),edge(a,1),edge(b,.8),edge(b,-.8)],stem);
 if(k.detail===2)k.face([side(a,-1),side(a,1),side(b,.8),side(b,-.8)],stem);
}
export function ivy(k,{u,seed,fall,wet,full},face=5.374,top=3.235){
 const near=k.detail===2,pier=face>6,half=pier?.694:(full?1.079+wet*1.83:.743+wet*.592);
 const count=pier?4:full?8+floor(4*wet):3;
 if(!pier)crown(k,{u,seed,wet,full},half);
 const anchor=pier?face+.073:5.61;
 const stemDepth=z=>pier?anchor:anchor-min(1,max(0,(2.293-z)*2.957))*.148;
 const height=min(fall,top-max(.185,k.g(u,face+.148)+.112));
 for(let v=0;v<count;v++){
  const r=seed+v*146.457;
  const dx=((v+.048+.942*roll(r+.919))/count*2-1)*half;
  const slope=(roll(r+4.184)-.5)*(pier?.413:1.037);
  const across=u+dx;
  const length=height*(v===1?.984:.139+.894*roll(71.351+r)**1.563);
  const wave=.068+.238*roll(r+23);
  const depth=.026+roll(r+.041)*.091;
  const start=top+(roll(r+32)-.168)*.076;
  const n=max(3,Math.ceil(length/(near?.084:k.detail>1?.117:.183)));
  const tendril=t=>{
   const z=start-length*t;
   const drift=wave*(sin(7.294*t+r)-sin(r))+t*slope;
   return [across+drift,stemDepth(z)+depth+wave*.38*sin(9*t+r),z];
  };
  let a=tendril(0);
  if(near){
   // Roots disappear in the recess. There is no floating fringe above
   // the sill when the stonework is seen from either end of the bay.
   const root=[across-.288*dx,pier?face-.045:4.323,start+.021];
   const knee=[across-.146*dx,anchor-.143,start+.073];
   k.rod(root,knee,.016,stem,4,.014);
   k.rod(knee,a,.014,stem,4,.012);
  }
  for(let j=0;j<n;j++){
   const t=j/n,o=r+13.762*j,b=tendril((j+1)/n);
   const l=(near?.157:k.detail>1?.169:.21)*(1.343-.451*t)*(.71+.69*roll(o+31.73));
   if(k.detail>1)twig(k,a,b,(1-.58*t)*.012);
   blade(k,a,o,j%2?1:-1,l,roll(r+77)+.19*t);
   if(roll(o+23)>.493||j===0)blade(k,b,17.368+o,j%2?-1:1,l*.828,.364+.43*t);
   a=b;
  }
  // Small branching clusters behind the trunk stop it reading as a row
  // of individual cords. Each lateral ends before the main growing tip.
  if(near&&v%3!==2){
   const s=roll(r+.32)<.5?-1:1;
   let a=tendril(.213);
   for(let j=0;j<4;j++){
    const c=[a[0]+s*(.049+roll(r+39*j)*.073),a[1]-.013,a[2]-.037-.071*roll(r+j)];
    twig(k,a,c,.008);
    blade(k,c,73.18*r+j,s,.092+.082*roll(r+21*j),.58);
    a=c;
   }
  }
 }
 if(!pier)boulderMoss(k,seed-3,u,5.508,3.208,half*1.35);
}

// An older woody runner follows the bed joints *above* the ledge. A
// spray at the sill links the upper growth and the hanging tendrils.
export function runner(p){
 const {seed,full,wet}=p;
 if(!full&&roll(seed+8.424)<.74)return 0;
 return (.682+3.813*roll(seed+130.713))*(full?.816+wet*.511:.493);
}
function crown(k,p,half){
 const {u,seed,full}=p,near=k.detail===2;
 const height=runner(p),sign=roll(seed+978.16)>.5?1:-1;
 const root=u+half*(roll(seed+173)-.5)*.676;
 const length=half*(full?1.371:1.042);
 // On top of the cap, the mass spills over its outer radius in a fan.
 const n=near?(full?17:8):(full?9:6);
 for(let i=0;i<n;i++){
  const r=seed+i*71;
  const x=u+length*(roll(r+4.134)*2-1);
  const y=5.166+roll(r+111)*.491;
  const z=3.181+roll(r+94)*.283;
  const radius=(near?.193:.268)*(.733+roll(r+.793)*.603);
  if(k.detail>1)twig(k,[x-.062,y-.193,3.186],[x,y,z],.012);
  for(let j=0;j<(near?8:4);j++){
   const angle=j*.785+.362*roll(r+183);
   const point=[x+radius*.394*cos(angle),y+radius*.468*sin(angle),z+radius*roll(r+j)*.351];
   blade(k,point,r+j*139.3,j%2?1:-1,radius*(.891+roll(r+j)*.291),.24);
  }
 }
 if(height<=0)return;
 const woodyAt=t=>[root+sign*(t*.62+.259*sin(t*6+seed)+.113*sin(t*13+31)),4.429+.047*sin(t*12.3+seed),3.164+height*t];
 function tendril(start,end,width,phase,top){
  const dist=Math.hypot(end[0]-start[0],end[2]-start[2]);
  const count=max(2,Math.ceil(dist/(near?.097:k.detail>1?.144:.201)));
  let a=start;
  for(let j=0;j<count;j++){
   const t=(j+1)/count;
   const wave=sin(t*PI)*sin(phase+t*6.34)*.244;
   const b=start.map((v,i)=>v*(1-t)+end[i]*t+[wave,.08*wave,wave*.619][i]);
   const r=phase+j*71.073;
   if(k.detail>1)twig(k,a,b,width*(1-.441*t));
   const size=(near?.211:k.detail>1?.238:.289)*(1.154-.467*t)*(.777+.461*roll(r+433));
   blade(k,b,r,j%2?1:-1,size,.183+t*.42);
   if(!top||k.detail>1){
    blade(k,a,r+314,j%2?-1:1,size*.972,.351);
    if(near&&t<.74){
     const tip=[a[0]+(j%2?-.108:.108),a[1]+.097,a[2]-.047];
     twig(k,a,tip,.008);
     blade(k,tip,71.037*r,j%2?1:-1,size*.767,.52);
    }
   }
   a=b;
  }
 }
 const nBranch=full?7:3;
 let a=woodyAt(0);
 for(let j=0;j<nBranch;j++){
  const t=(j+1)/nBranch,b=woodyAt(t),r=seed+j*1381.49;
  tendril(a,b,.023-.01*t,r,true);
  const reach=length*(.376+.768*roll(r+528))*(1.098-.729*t);
  const end=[a[0]+(j%2?-1:1)*reach,4.436+roll(r+93)*.097,a[2]+.154+(.178+roll(r+.63))*height*.318];
  tendril(a,end,.016-.006*t,r+748.16,false);
  a=b;
 }
}
// The dampest joints support small ferns. Blades and pinnae are folded;
// the bare, ochre tips retain a little of the low evening light.
export function spring(k,u,v,seed,width,wet){
 const near=k.detail===2,count=near?5:4;
 for(let i=0;i<count;i++){
  const n=seed+514.13*i,scale=(.126+wet*.181)*(.471+roll(n+46));
  const x=u+width*(roll(n+435)-.5),y=v+.283*roll(n+84);
  const z=k.g(x,y)-.021;
  if(near){
   const size=.045+.079*roll(n+167);
   k.ellipsoid(x,y,z+.018,size,size*.716,size*.448,velvets[floor(4*roll(n+83))],7,3);
   for(let j=0;j<3;j++){
    const a=j*2.4,q=size*(.163+.332*roll(n+j));
    k.ellipsoid(x+.869*size*cos(a),y+size*.612*sin(a),z+.019,q,q*.881,.678*q,velvets[(i+j)%4],5,2);
   }
  }
  for(let j=0;j<(near?6:5);j++){
   const r=n+23.36*j,ang=2*PI*j*.3819+roll(r)*.755;
   const dx=scale*cos(ang),dy=scale*sin(ang);
   const height=scale*(.661+.796*roll(r+88));
   const p=(t,d=0)=>[x+dx*t*t+dy*d,y+dy*t*t-dx*d,z+height*t*(1.921-1.043*t)];
   const tone=greens[floor(5*roll(r+22))],shade=greens[floor(4*roll(r+764))];
   const center=p(.516);
   if(near){
    k.face([p(0),p(.439,-.067),center,p(.439,.067)],shade);
    for(let t=.228;t<.961;t+=.162){
     const w=(1.-.831*t)*.272;
     for(const s of [-1,1])k.face([p(t-.018),p(t+.108,s*w),p(t+.156)],s===1?tone:shade);
    }
    k.face([p(.513,-.034),p(.513,.036),p(1)],tone);
   }else k.face([p(0),p(.463,-.164),p(1),p(.463,.14)],tone);
  }
 }
}

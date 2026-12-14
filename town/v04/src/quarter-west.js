import {fountainSpouts} from './fountain-outlets.js';
import {stockhorse,headTo,leadRing} from './stockhorse.js';
// The west road. Local façades face -Y. Structural dimensions, door heads,
// window reveals and thresholds stay in metres even inside a turned frame.
import {buildLogs,buildLumber} from './lumber-stack.js';
import {cloisterIvy} from './cloister-ivy.js';
const {abs,cos,sin,PI,hypot,ceil,min,max,floor,atan2}=Math;
const half=PI/2, tau=2*PI, hands=[-1,1];
const pitch=['wood','#523726'],dark=['walnut','#39281f'],soot=['iron','#302f2e'];
const flax=['linen','#ead9b2'],oxblood=['wood','#8d3926'],blue=['wood','#336569'];
const pine=['wood','#425b46'],honey=['wood','#ac7040'],wash=['plaster','#e0ca9f'];
const ochre=['plaster','#c88850'],smoke=['slate','#4a5658'],azure=['verdigris','#35707b'];
const shade=['basalt','#302b28'],hewn=['limestone','#b09a7e'],ash=['basalt','#73695c'];
const courses=[hewn,['limestone','#a4917d'],['limestone','#bcaa8e'],['sandstone','#ab8e70']];
const foliage=[['leaves','#496034'],['leaves','#687c3a'],['leaves','#324d32'],['leaves','#839544']];
const petals=['#e4bc5d','#e28a6a','#b64542','#eee1b8'];
const boards=['cedar','oak',honey,['wood','#946039'],['wood','#b6824e']];
// Stable small variations, independent of the order in which LODs are built.
const noise=i=>{const f=sin(76.39*i+3.817)*4626.19;return f-floor(f)};
const pick=(list,i)=>list[floor(noise(i)*list.length)];
const place=(k,x,y,turn=0)=>k.frame(x,y,k.g(x,y),turn);
const lerp=(a,b,t)=>a.map((p,i)=>p+(b[i]-p)*t);
function patch(k,a,b,c,d,mat){
 k.face([a,b,c],mat);k.face([a,c,d],mat);
}
function panel(k,x,y,z,w,h,mat){
 k.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],mat);
}
// Faceted strips with a true rim. Also used for the arches, wheel tyres,
// medallions and the small roundels in each gable.
function arc(k,x,y,z,r,band,depth,mat,n,lo=0,hi=tau){
 const p=(a,u,v)=>[x+u*cos(a),v,z+u*sin(a)];
 for(let i=0;i<n;i++){
  const a=lo+(hi-lo)*i/n,b=lo+(hi-lo)*(i+1)/n;
  const A=p(a,r,y),B=p(b,r,y),C=p(b,r-band,y),D=p(a,r-band,y);
  k.face([A,B,C,D],mat);
  if(depth>0){
   const E=p(a,r,y+depth),F=p(b,r,y+depth),G=p(b,r-band,y+depth),H=p(a,r-band,y+depth);
   k.face([A,E,F,B],mat);k.face([D,C,G,H],mat);k.face([E,H,G,F],mat);
  }
 }
}
function disc(k,x,y,z,r,mat,n=12,lo=0,hi=tau){
 const p=t=>[x+r*cos(t),y,z+r*sin(t)];
 for(let j=0;j<n;j++)k.face([[x,y,z],p(lo+(hi-lo)*j/n),p(lo+(hi-lo)*(j+1)/n)],mat);
}
// Tapered, polygonal stone or metal work. The separate bands share rings,
// so a distant flèche keeps its exact profile without a stack of end caps.
function lathe(k,x,y,rings,n,turn=0,ribs=null){
 const p=([z,r],i)=>[x+r*sin(i*tau/n+turn),y+r*cos(i*tau/n+turn),z];
 for(let j=1;j<rings.length;j++){
  const a=rings[j-1],b=rings[j];
  for(let i=0;i<n;i++){
   const A=p(a,i),B=p(a,i+1),C=p(b,i+1),D=p(b,i);
   k.face(b[1]?[A,D,C,B]:[A,D,B],b[2]);
   if(ribs&&k.detail===2&&b[2]===ribs[0])k.beam(A,D,ribs[1],ribs[1],ribs[2]);
  }
 }
}
function pennon(k,x,y,z,h,col,turn=0){
 const f=k.frame(x,y,z,turn);
 f.post(0,0,-.16,h+.16,.045,'brass',6,.026);
 if(k.detail)f.ellipsoid(0,0,h,.09,.09,.13,'gold',6,3);
 const q=(t,s)=>[.025+t*1.83,sin(t*8)*.14+t*.14,h-.19-.6*s+.085*sin(t*7)-.08*t];
 const n=k.detail===2?9:3;
 for(let i=0;i<n;i++){
  const a=i/n,b=(i+1)/n;
  for(const s of [0,1]){
   const mid=t=>q(t-.23*t**5,.5);
   patch(f,q(a,s),q(b,s),mid(b),mid(a),i===0&&k.detail===2?flax:col);
  }
 }
}
function pinnacle(k,x,y,z,scale=1){
 k.post(x,y,z,.8*scale,.083*scale,'brass',6,.018*scale);
 if(k.detail)k.ellipsoid(x,y,z+.32*scale,.145*scale,.145*scale,.17*scale,'gold',8,4);
}
function lamp(k,x,y,z,s=1){
 if(!k.detail)return;
 const f=k.frame(x,y,z);
 if(k.detail===1){
  f.box(0,0,-.2*s,.26*s,.26*s,.39*s,'amber');return;
 }
 lathe(f,0,0,[[-.33*s,.028*s],[-.2*s,.18*s,soot],[-.155*s,.149*s,'brass'],[.166*s,.207*s,'amber'],
  [.202*s,.242*s,'brass'],[.34*s,.048*s,soot],[.39*s,0,'brass']],6);
 for(let i=0;i<6;i++){
  const t=i*PI/3;
  f.beam([.146*s*cos(t),.146*s*sin(t),-.17*s],[.204*s*cos(t),.204*s*sin(t),.19*s],.023*s,.023*s,soot);
 }
}
function wallLamp(k,x,h){
 if(!k.detail)return;
 k.box(x,-.105,h-.22,.135,.15,.45,soot);
 k.box(x,-.305,h+.38,.06,.58,.066,'iron');
 k.post(x,-.53,h+.283,.132,.029,'iron',6);
 if(k.detail===2){
  k.beam([x,-.13,h-.08],[x,-.41,h+.37],.042,.042,'iron');
  k.rod([x,-.12,h],[x,-.23,h],.071,'brass',8);
 }
 lamp(k,x,-.53,h,.85);
}
function drape(k,a,b,r,sag,mat,n=9){
 let p=a;
 for(let i=1;i<=n;i++){
  const t=i/n,q=lerp(a,b,t);q[2]-=4*t*(1-t)*sag;
  k.rod(p,q,r,mat,5);p=q;
 }
}
function foot(k,x,y,h,w=.22,col='oak',solid=true){
 const z=k.g(x,y),size=w+.18;
 if(solid)k.block(x,y,size,size);
 k.box(x,y,z-.18,w,w,h-z+.18,col);
 if(k.detail){
  k.box(x,y,z-.19,size,size,.52,ash);
  if(k.detail===2){
   k.box(x,y,z+.28,size+.045,size+.045,.097,hewn);
   k.box(x,y,z+.392,w+.04,w+.04,.072,soot);
   k.box(x,y,h-.26,w+.116,w+.116,.132,pitch);
  }
 }
}
function sill(k,x,y,z,w,d,h,mat=hewn){
 const low=min(...hands.flatMap(i=>hands.map(j=>k.g(x+i*w/2,y+j*d/2))),k.g(x,y))-.23;
 k.box(x,y,low,w,d,max(.12,z+h-low),mat);
}
function fence(k,x,y,t,length,n,h=1.03,paint=pitch){
 const f=k.frame(x,y,0,t);
 f.block(0,0,length+.24,.275);
 let prev;
 for(let i=0;i<=n;i++){
  const a=length*(i/n-.5),g=f.g(a,0);
  if(!k.detail)panel(f,a,0,g-.14,.19,h+.254,paint);
  if(k.detail){
   f.box(a,0,g-.17,.182,.181,h+.28,paint);
   if(k.detail===2){
    f.box(a,0,g+h+.026,.212,.212,.071,soot);
    f.post(a,0,g+h+.098,.128,.14,honey,4,.03);
   }
  }
  if(i){
   for(const e of k.detail?[.43,.9]:[.9]){
    if(!k.detail)f.face([[prev[0],0,prev[1]+e*h],[a,0,g+e*h],[a,0,g+e*h+.135],[prev[0],0,prev[1]+e*h+.135]],paint);
    else f.beam([prev[0],0,prev[1]+e*h],[a,0,g+e*h],.114,.138,paint);
   }
   if(k.detail===2&&i%2)f.beam([prev[0],0,prev[1]+.36*h],[a,0,g+.94*h],.077,.12,'cedar');
  }
  prev=[a,g];
 }
}

// A pointed leaf with a midrib catches warm light on one blade and cool
// skylight on the other. Flowers use short flared cups rather than spheres.
function sprig(k,x,y,z,h,spread,seed,bloom=null,n=9){
 if(k.detail<2)return;
 const dx=spread*(noise(seed+41)-.5)*.74,dy=spread*(noise(seed-21)-.5)*.74;
 const top=[x+dx,y+dy,z+h];
 k.beam([x,y,z],top,.011,.012,pine);
 for(let i=0;i<n;i++){
  const t=i/n,a=seed+i*2.398,S=sin(a),C=cos(a),s=spread*(1-.55*t)*(.67+.5*noise(5*i+seed));
  const X=x+dx*t,Y=y+dy*t,Z=z+h*t,p=[X,Y,Z],r=[X+C*s,Y+S*s,Z+(.2+t*.44)*s];
  const m=pick(foliage,i+seed*.7);
  for(const sign of hands)k.face([p,r,[X+s*(C*.49-.205*sign*S),Y+s*(S*.49+.205*sign*C),Z+.14*t*s]],m);
 }
 if(!bloom)return;
 const r=spread*(.23+.11*noise(seed));
 const petal=a=>[top[0]+r*cos(a),top[1]+r*sin(a),top[2]+r*.5];
 for(let i=0;i<5;i++){
  const a=i*tau/5+seed;
  k.face([top,petal(a-.58),[top[0]+r*1.22*cos(a),top[1]+r*1.22*sin(a),top[2]+.98*r]],bloom);
  k.face([top,[top[0]+r*1.22*cos(a),top[1]+r*1.22*sin(a),top[2]+.98*r],petal(a+.58)],bloom);
 }
}
function spray(k,x,y,z,w,seed,tints=petals,n=9){
 if(!k.detail)return;
 k.ellipsoid(x,y,z+.069,w*.48,.168,.16,pick(foliage,seed),6,3);
 if(k.detail===2)for(let i=0;i<n;i++){
  const s=i*5.126+seed,h=.09+.27*noise(s-.7);
  sprig(k,x+w*(noise(s)-.5),y+.26*(noise(s+1)-.5),z,h,.175,s,pick(tints,s*.3),6);
 }
}
function ivy(k,x,y,z,h,seed=7){
 cloisterIvy(k,x,y,z,h,seed);
}
function planter(k,x,y,z,w,seed){
 if(!k.detail)return;
 k.box(x,y,z,w,.32,.207,'cedar');
 if(k.detail===2){
  k.box(x,y,z+.177,w+.052,.375,.056,'oak');
  for(const s of hands)k.box(x+s*w*.39,y,z-.14,.059,.35,.394,soot);
 }
 spray(k,x,y,z+.22,w-.06,seed);
}
function pot(k,x,y,s=1,mat='clay',flowers=false){
 const z=k.g(x,y)-.05;
 k.circle(x,y,s*.35);
 if(!k.detail)return;
 const f=k.frame(x,y,z);
 if(k.detail===1)f.post(0,0,0,s*.67,s*.26,mat,6,s*.34);
 else{
  lathe(f,0,0,[[0,s*.23],[.16*s,.31*s,mat],[.46*s,.365*s,mat],[.54*s,.337*s,'teal'],
   [.63*s,.254*s,mat],[.69*s,.299*s,mat],[.743*s,.303*s,mat],[.743*s,.255*s,mat],
   [.64*s,.223*s,shade],[.63*s,0,dark]],10);
  if(flowers)spray(f,0,0,.669*s,.5*s,x+y);
 }
}
// Elliptical fanlight and masonry archivolt, laid out in a facade plane.
// Each voussoir has a deep intrados, a narrow joint, and a distinct face.
function arch(k,x,y,z,r,b,depth,n=11,stone=true){
 if(k.detail===1){arc(k,x,y,z,r+b,b,0,stone?hewn:honey,n,0,PI);return}
 for(let i=0;i<n;i++){
  const a=PI*i/n+.004,c=PI*(i+1)/n-.004,key=i*2===n-1;
  const R=r+b*(key?1.48:1),Y=y-(key?.038:.018*noise(i));
  const v=(t,l,d)=>[x+l*cos(t),d,z+l*sin(t)];
  const A=v(a,r,Y),B=v(c,r,Y),C=v(c,R,Y),D=v(a,R,Y);
  const E=v(a,r,y+depth),F=v(c,r,y+depth),G=v(c,R,y+depth),H=v(a,R,y+depth);
  const m=stone?(key?'limestone':courses[(i*3)%4]):(key?'brass':pitch);
  k.face([A,D,C,B],m);k.face([A,B,F,E],m);k.face([D,H,G,C],m);
  k.face([A,E,H,D],m);k.face([B,C,G,F],m);
 }
}
function portal(k,x,y,z,width=1.48,col=pitch,stone=false,h=1.91){
 const f=k.frame(x,y,z),r=width/2,b=stone?.237:.155;
 panel(f,0,-.03,0,width,h,col);
 disc(f,0,-.033,h,r,'glass',k.detail===2?16:8,0,PI);
 arch(f,0,-.206,h,r,b,.209,11,stone);
 for(const sign of hands){
  f.box((r+b/2)*sign,-.087,0,b,.21,h,stone?hewn:pitch);
  if(k.detail===2){
   f.box((r+b/2)*sign,-.123,h-.14,b+.12,.285,.14,stone?'limestone':'oak');
   f.box((r+b/2)*sign,-.125,0,b+.072,.28,.29,ash);
   f.box(sign*(r-.025),-.072,0,.047,.057,h,soot);
   for(const t of [.3,h-.26]){
    f.box(sign*r*.596,-.09,t,r*.813,.043,.073,'iron');
    f.rod([sign*r*.24,-.123,t+.04],[sign*r*.24,-.164,t+.04],.08,'iron',4);
    for(const u of [.24,.62,.9])f.rod([sign*r*u,-.11,t+.031],[sign*r*u,-.143,t+.031],.021,'brass',6);
   }
   f.rod([sign*.151,-.102,1.062],[sign*.151,-.184,1.062],.076,'brass',6);
   arc(f,sign*.151,-.185,.998,.088,.021,.02,'brass',10);
  }
 }
 if(k.detail!==2)return;
 f.box(0,-.112,h-.046,width+.12,.223,.103,honey);
 f.box(0,-.096,0,.076,.071,h,dark);
 for(let i=0;i<10;i++){
  const a=(i+.5)*width/10-r;
  panel(f,a,-.049,0,width/10-.011,h-.045,i%3?col:'oak');
 }
 for(let i=1;i<8;i++){
  const t=PI*i/8;
  f.beam([0,-.084,h],[r*cos(t),-.084,h+r*sin(t)],.03,.035,'brass');
 }
 arc(f,0,-.097,h,r*.49,.047,.036,'brass',12,0,PI);
}
// A recessed sash. The timber crossings have different depths so that thin
// diagonal lights don't shimmer as the viewer walks parallel to the wall.
function sash(k,x,y,z,w,h,paint,shutters=true,flowers=false){
 const f=k.frame(x,y,z),r=w*.5;
 panel(f,0,-.016,-.035,w+.112,h+.119,dark);
 panel(f,0,-.026,0,w,h,'glass');
 if(k.detail===1){
  if(shutters)for(const s of hands)panel(f,(r+.222)*s,-.052,.02,.342,h,paint);
  f.box(0,-.09,-.11,w+.29,.246,.114,hewn);
 }else{
  for(const s of hands){
   f.box(s*(r+.032),-.074,-.041,.088,.124,h+.119,'oak');
   if(shutters){
    const q=f.frame((r+.085)*s,-.082,.027,s*.235);
    q.box(.17*s,0,0,.342,.061,h-.034,paint);
    for(const v of [.113,h-.214]){
     q.box(.17*s,-.05,v,.344,.053,.07,pitch);
     q.box(.068*s,-.083,v+.012,.189,.02,.046,'iron');
    }
    for(let j=1;j<=2;j++)q.box(.112*s*j,-.042,.012,.018,.019,h-.055,honey);
   }
  }
  f.box(0,-.133,-.125,w+.353,.328,.125,hewn);
  f.box(0,-.079,h-.015,w+.24,.174,.135,pitch);
  f.box(0,-.13,h+.114,w+.336,.28,.054,'cedar');
  f.box(0,-.06,0,.062,.065,h,'oak');
  f.box(0,-.069,h*.585,w,.068,.059,'oak');
  for(const s of hands){
   const u=w*.247*s;
   f.box(u,-.044,0,.018,.019,h*.57,'brass');
   f.box(u,-.043,h*.29,w*.483,.018,.021,'brass');
   const a=w*.238,c=h*.19;
   for(const i of hands)for(const j of hands)f.beam([u+i*a,-.053,h*.79],[u,-.053,h*.79+c*j],.02,.019,'brass');
  }
 }
 if(flowers)planter(f,0,-.142,-.257,w+.09,x+z);
}

// A steep main pitch, small kicked eaves, optional half hips. The ridge and
// rake follow the cut of the rafters, on sheds as well as on full houses.
function roof(k,w,d,z,rise,cover,hip=0,e=.56){
 const a=w/2,b=d/2+e,L=a+e,cut=hip?.71:1;
 const B=hip?b-hip:b;
 const sections=[[L,b,z-.168],[a-.1,b,z+.23],[cut===1?0:a*(1-cut),b,z+rise*cut]];
 if(hip)sections.push([0,B,z+rise]);
 function corner(j,s,t,lower=0){const [u,v,h]=sections[j];return [u*s,v*t,h-lower]}
 for(const s of hands){
  for(let j=1;j<sections.length;j++){
   for(const h of [0,.155]){
    const A=corner(j-1,s,-1,h),D=corner(j-1,s,1,h),C=corner(j,s,1,h),P=corner(j,s,-1,h);
    k.face([A,D,C,P],h?pitch:cover);
   }
   for(const t of hands){
    const p=corner(j-1,s,t),q=corner(j,s,t);
    k.face([p,q,corner(j,s,t,.155),corner(j-1,s,t,.155)],pitch);
    if(k.detail){
     k.beam(p,q,.17,.183,'oak');
     if(k.detail===2){
      const edge=P=>[P[0],P[1]+t*.086,P[2]-.076];
      k.beam(edge(p),edge(q),.072,.074,honey);
     }
    }
   }
   if(k.detail===2){
    const steps=ceil((sections[j][2]-sections[j-1][2])/.275);
    for(let l=0;l<steps;l++){
     const t=l/steps,v=lerp(sections[j-1],sections[j],t),u=lerp(sections[j-1],sections[j],min(1,t+.055/steps));
     k.face([[s*v[0],-v[1],v[2]+.018],[s*v[0],v[1],v[2]+.018],[s*u[0],u[1],u[2]+.013],[s*u[0],-u[1],u[2]+.013]],pitch);
    }
   }
  }
  k.box(L*s,0,z-.35,.133,2*b,.198,pitch);
  if(hip){
   for(const h of [0,.155])k.face([corner(2,-1,s,h),corner(2,1,s,h),corner(3,1,s,h)],h?pitch:cover);
  }
  if(k.detail){
   k.box(L*s,0,z-.192,.163,2*b+.09,.062,honey);
   if(k.detail===2){
    const count=ceil(d/.55);
    for(let j=0;j<=count;j++){
     const y=d*(j/count-.5);
     k.beam([s*(a-.06),y,z-.044],[s*(L-.064),y,z-.382],.127,.134,'oak');
    }
   }
  }
 }
 k.box(0,0,z+rise-.082,.263,2*B+.21,.192,cover);
 if(k.detail)for(const s of hands){
  k.rod([0,s*(B-.24),z+rise+.047],[0,s*(B+.206),z+rise+.047],.137,'copper',8,.154);
  if(k.detail===2)k.post(0,s*(B+.073),z+rise+.09,.27,.071,'brass',6,.026);
 }
}
function gable(k,w,z,h,wall,trim,hip=0,opening=true){
 const a=w/2,c=hip?.71:1;
 if(hip){
  k.face([[-a,0,z],[a,0,z],[a*(1-c),0,z+h*c],[-a*(1-c),0,z+h*c]],wall);
  const H=min(.56/hip,1),u=a*(1-c),v=u*(1-H),Z=z+h*(c+(1-c)*H);
  if(v>.001)k.face([[-u,0,z+h*c],[u,0,z+h*c],[v,0,Z],[-v,0,Z]],wall);
  else k.face([[-u,0,z+h*c],[u,0,z+h*c],[0,0,Z]],wall);
 }
 else k.face([[-a,0,z],[a,0,z],[0,0,z+h]],wall);
 if(!k.detail)return;
 k.box(0,-.033,z-.133,w+.21,.22,.245,pitch);
 for(const s of hands){
  k.beam([a*s,-.057,z],[a*(1-c)*s,-.057,z+h*c],.154,.16,'oak');
  k.beam([a*.78*s,-.061,z+.083],[a*.329*s,-.061,z+h*.462],.125,.135,'oak');
  if(k.detail===2)for(let i=1;i<7;i++){
   const t=i*.127;
   if(t<.27&&opening)continue;
   const top=min(1-t,c)*h-.082;
   if(top>.14)k.box(s*t*a,-.026,z+.06,.063,.085,top-.055,'cedar');
  }
 }
 if(!opening){
  k.box(0,-.09,z,.201,.174,h*c,pitch);
  return;
 }
 const r=min(.49,.197*h),zc=z+.365*h;
 disc(k,0,-.104,zc,r,'glass',12);
 arc(k,0,-.163,zc,r+.117,.135,k.detail===2?.146:0,trim,12);
 if(k.detail===2){
  for(let j=0;j<4;j++){
   const x=cos(j*PI/4)*r,p=sin(j*PI/4)*r;
   k.beam([-x,-.155,zc-p],[x,-.155,zc+p],.041,.047,'brass');
  }
  disc(k,0,-.196,zc,r*.236,'gold',8);
  k.box(0,-.105,z+.128,w*.54,.162,.066,trim);
 }
}
function chimney(k,x,y,z,h,mat='brick'){
 k.box(x,y,z,.642,.7,h,mat);
 k.box(x,y,z+h-.179,.841,.83,.192,hewn);
 if(!k.detail)return;
 k.box(x,y,z+h-.5,.758,.781,.091,hewn);
 for(const s of hands){
  k.post(x+.193*s,y,z+h,.414,.159,'clay',8,.13);
  if(k.detail===2){
   k.post(x+.193*s,y,z+h+.345,.091,.166,'brick',8);
   k.post(x+.193*s,y,z+h+.436,.012,.104,shade,8);
  }
 }
 if(k.detail===2)for(let j=0;j<8;j++)
  k.box(x+((j%2)-.5)*.41,y-.355,z+h-.753-j*.224,.223,.033,.132,j%3?'brick':hewn);
}
function canopy(k,w,z,d,drop,col,striped=false){
 const n=striped?9:1;
 const p=(i,t)=>[w*(i/n-.5),-.027-t*d,z-drop*t-.17*sin(t*PI)];
 const rows=k.detail===2?5:2;
 for(let i=0;i<n;i++){
  const mat=i%2?flax:col;
  for(let j=0;j<rows;j++)k.face([p(i,j/rows),p(i+1,j/rows),p(i+1,(j+1)/rows),p(i,(j+1)/rows)],mat);
  if(k.detail){
   const x=w*((i+.5)/n-.5);
   panel(k,x,-.027-d,z-drop-.157,w/n,.157,mat);
   if(striped)disc(k,x,-.027-d,z-drop-.157,w/n*.5,mat,6,PI,tau);
  }
 }
 if(!k.detail)return;
 for(const s of hands){
  const x=s*(w/2-.12);
  k.beam([x,0,z-.16],[x,-d,z-drop-.089],.095,.094,'oak');
  k.beam([x,0,z-drop-.83],[x,-d*.89,z-drop-.06],.092,.092,'oak');
 }
 k.box(0,-d+.029,z-drop-.128,w+.166,.122,.099,pitch);
}
function balcony(k,w,z,d,paint,flowers=true){
 k.box(0,-d/2,z-.215,w,d,.212,pitch);
 const n=ceil(w/1.82);
 for(let i=0;i<=n;i++){
  const a=(w-.172)*(i/n-.5);
  k.box(a,-d+.048,z-.104,.111,.132,1.112,paint);
  if(k.detail){
   k.beam([a,-.076,z-.88],[a,-d+.143,z-.2],.139,.185,'oak');
   k.box(a,-d/2,z-.255,.163,d+.122,.147,'oak');
   if(k.detail===2){
    k.post(a,-d+.048,z+.99,.147,.101,'brass',6,.019);
    k.rod([a,-d-.09,z-.179],[a,-d-.004,z-.179],.044,'brass',6);
   }
   if(i&&flowers&&i%2===1)planter(k,a-(w-.172)/n*.5,-d-.135,z+.533,min(1.2,w/n-.25),i*1.3);
  }
 }
 for(const s of hands)k.box(s*(w/2-.084),-d/2,z+.938,.129,d,.117,'oak');
 k.box(0,-d+.038,z+.933,w+.043,.18,.121,'oak');
 if(!k.detail)return;
 k.box(0,-d+.062,z+.15,w,.111,.104,paint);
 if(k.detail===2){
  const count=n*7;
  for(let i=1;i<count;i++){
   const x=(w-.172)*(i/count-.5);
   if(i%7===0)continue;
   k.box(x,-d+.057,z+.17,.079,.089,.777,paint);
   if(i%2)k.box(x,-d+.057,z+.396,.121,.118,.184,honey);
  }
  for(const s of hands)for(let i=1;i<=5;i++)
   k.box(s*(w/2-.084),-i*d/6,z,.073,.064,.962,paint);
  if(flowers)ivy(k,w/2-.14,-d-.09,z+.921,1.793);
 }
}

function dormer(k,w,height,rise,paint,mat){
 const depth=2.281,h=height;
 k.box(0,depth/2,-.129,w,depth,h+.129,'cedar');
 const f=k.frame(0,depth/2,0);
 roof(f,w,depth,h,rise,mat,0,.271);
 gable(k,w,h,rise,wash,paint,0,false);
 if(k.detail){
  sash(k,0,-.041,.162,min(w*.493,.911),h-.316,paint,w>1.993);
  for(const s of hands)k.box(w*.458*s,-.06,.041,.105,.124,h,pitch);
 }
}

// Closed workshop or residence. The stone footing follows the lowest
// corner, the threshold the entrance, and each wall gets its own bays.
function house(k,w,d,{cover='roof',paint=blue,wall=wash,lower='plaster',rise=3,hip=0,
 floors=2,gallery=false,chim=1,entry=0,flower=true,across=false,hood=true}={}){
 const z=k.g(entry,-d/2)+.045,story=3.14,jet=floors===2?.179:0,eave=z+story*floors-.04;
 const W=w+2*jet,D=d+2*jet;
 k.block(0,0,w+.31,d+.31);
 sill(k,0,0,z,w+.204,d+.204,.516,ash);
 k.box(0,0,z+.5,w,d,story-.5,lower);
 k.box(0,0,z+.463,w+.244,d+.244,.128,hewn);
 if(jet){
  k.box(0,0,z+story,W,D,story-.023,wall);
  k.box(0,0,z+story-.149,W+.105,D+.105,.259,pitch);
 }
 const r=across?k.frame(0,0,0,half):k;
 roof(r,across?D:W,across?W:D,eave,rise,cover,hip);
 for(const s of hands){
  const g=r.frame(0,(across?W:D)*s/2,0,s>0?PI:0);
  gable(g,across?D:W,eave,rise,wall,paint,hip);
 }
 if(chim)chimney(r,chim*(across?D:W)*.244,(across?W:D)*.221,eave+.35,rise+.162);
 if(gallery)balcony(k.frame(0,-D/2,0),W-.46,z+story+.087,1.06,paint,flower);
 if(hood&&!gallery)canopy(k.frame(entry,-d/2,0),2.51,z+2.98,.838,.338,cover);
 if(!k.detail)return {z,eave};
 for(let j=0;j<4;j++){
  const front=j===0,span=j%2?d:w,depth=j%2?w:d;
  const side=k.frame(0,0,z,j*half);
  const count=front?3:max(2,floor(span/2.34));
  for(let l=0;l<floors;l++){
   const U=span+jet*2*l,step=U/count;
   const u=side.frame(0,-depth/2-l*jet,story*l);
   u.box(0,-.044,story-.193,U+.13,.169,.183,pitch);
   if(k.detail===2){
    u.box(0,-.095,story-.239,U+.157,.172,.055,honey);
    if(l)u.box(0,-.107,.543,U+.133,.117,.101,paint);
    if(!l){
     const n=ceil(span/.72);
     for(let i=0;i<n;i++){
      const a=span*((i+.5)/n-.5);
      u.box(a,-.072,.078,span/n-.018,.096+.03*noise(i),.333,pick(courses,i+j*7));
     }
    }
   }
   for(let i=0;i<=count;i++){
    const x=(i/count-.5)*U;
    u.box(x,-.031,l?0:.52,.159,.159,story-(l?.09:.61),pitch);
    if(k.detail===2){
     if(i<count)u.beam([x,-.043,story-.796],[x+step*.284,-.043,story-.16],.116,.133,'oak');
     if(i>0)u.beam([x,-.043,story-.796],[x-step*.284,-.043,story-.16],.116,.133,'oak');
     if(!l&&jet){
      u.box(x,-.144,story-.28,.197,.421,.184,'oak');
      u.beam([x,-.07,story-.579],[x,-.304,story-.249],.151,.146,'oak');
     }
     if(l&&i<count){
      for(const dir of hands)u.beam([x+step*(dir<0?.04:.96),-.056,.111],[x+step*.5,-.056,.555],.102,.089,pitch);
     }
    }
    if(i===count)continue;
    const a=x+step/2;
    if(front&&i===1&&(!l||gallery)){
     // The door reveal sits beyond the water table and its drip course.
     const v=u.frame(l?a:entry,l?-.035:-.153,l?.096:-.055);
     portal(v,0,0,0,min(1.52,step*.622),paint,false,l?1.81:1.882);
     if(!l)wallLamp(v,-1.023,2.315);
    }else{
     const wide=step>1.81,blossom=flower&&front&&(!gallery||!l)&&i===0;
     sash(u,a,0,l?.832:.968,min(wide?1.067:.784,step*.523),l?1.484:1.334,paint,
      step>1.995&&(front||l||j===3),blossom);
    }
   }
  }
 }
 if(flower)ivy(k,-w/2+.05,-d/2-.18,z+story+.358,2.66);
 return {z,eave};
}
// Open trusses. Only the posts are solids. The visitor can pass through
// all unoccupied bays without stepping up onto an artificial deck.
function shed(k,w,d,h,rise,cover,n,hip=0,paint=pitch,loft=false){
 for(let i=0;i<=n;i++){
  const y=d*(i/n-.5);
  for(const s of hands){
   const x=s*w/2;
   foot(k,x,y,h,.252,paint);
   if(k.detail){
    k.beam([x,y,h-.956],[x*.68,y,h-.121],.145,.176,'oak');
    if(i<n)k.beam([x,y,h-.946],[x,y+.875,h-.164],.14,.153,'oak');
    if(i)k.beam([x,y,h-.946],[x,y-.875,h-.164],.14,.153,'oak');
    if(k.detail===2)k.box(x,y,h-.844,.269,.275,.066,'iron');
   }
  }
  k.box(0,y,h-.243,w+.49,.252,.266,pitch);
  if(k.detail){
   const z=h+rise*(hip&&(i===0||i===n)?.695:1);
   k.box(0,y,h-.074,.153,.177,z-h+.087,'oak');
   for(const s of hands)k.beam([s*w*.327,y,h-.053],[0,y,h+rise*.68],.146,.166,'oak');
  }
 }
 for(const s of hands){
  k.box(s*w/2,0,h-.221,.273,d+.698,.235,'oak');
  if(loft)gable(k.frame(0,(d/2+.135)*s,0,s>0?PI:0),w,h,rise,'cedar',paint,hip,false);
 }
 roof(k,w,d,h,rise,cover,hip,.661);
}
function bench(k,x,y,t,w=2.45){
 const f=place(k,x,y,t);
 f.block(0,0,w,.67);
 // The seat is a three-board deck. Preserve its support plane at all
 // distances, including the middle board beneath a seated visitor.
 f.box(0,0,.421,w,.55,k.detail===2?.095:.119,'oak');
 if(k.detail===2)f.box(0,0,.516,w-.015,.184,.024,honey);
 for(const s of hands){
  const a=.393*w*s;
  f.box(a,0,f.g(a,0)-.156,.149,.458,.645,pitch);
  f.beam([a,.151,.281],[a,.353,1.065],.11,.12,pitch);
 }
 f.box(0,.287,.713,w,.112,.21,'cedar');
 if(k.detail===2){
  for(const s of hands){
   f.box(0,s*.168,.516,w-.015,.144,.024,honey);
   f.rod([s*.393*w,.193,.83],[s*.393*w,.26,.83],.032,'brass',6);
  }
  f.box(0,.343,.996,w+.04,.116,.09,'oak');
 }
}
function track(k,a,b,width,seed=1){
 if(k.detail!==2)return;
 const l=hypot(b[0]-a[0],b[1]-a[1]),n=ceil(l/.55),m=ceil(width/.55);
 const f=k.frame(a[0],a[1],0,atan2(b[0]-a[0],b[1]-a[1]));
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const u=seed+i*14.61+j;
  if(noise(u)<.24)continue;
  const x=width*((j+.35+noise(u+72)*.31)/m-.5),y=(i+.25+noise(u+81)*.44)*l/n;
  const r=(.39+.56*noise(u-1))*.24;
  if(f.road(x,y)<3.43)continue;
  const p=t=>[x+r*cos(t),y+r*.83*sin(t)];
  const v=t=>{const q=p(t);return [...q,f.g(...q)+.017]};
  const center=[x,y,f.g(x,y)+.034];
  for(let q=0;q<6;q++)f.face([center,v(u+q*tau/6),v(u+(q+1)*tau/6)],pick(courses,u));
 }
}

// The inlet lies above the high-water mark. A fitted lugger on a pair of
// launching baulks faces downhill. The open shed holds a second bare hull.
function skiff(k,rigged=false){
 const L=rigged?3.45:2.86,beam=rigged?1.07:.888;
 const depth=rigged?.963:.787,N=k.detail===2?16:8;
 const bands=k.detail===2?[[0,0],[.12,.5],[.31,.783],[.52,.914],[.69,.973],[.85,1],[.939,1],[1,1]]
  :[[0,0],[.46,.89],[.85,1],[1,1]];
 const side=(t,[h,w],s,inside=0)=>{
  const r=beam*(1-.136*t-.904*t*t+.135*t**3);
  return [s*w*(r-inside),L*t*(.945+.055*h),.468+depth*(h+.295*t*t+.137*t**5+inside*.91)];
 };
 const rim=(t,s)=>side(t,[1,1],s);
 k.block(0,0,beam*2+.19,L*2+.095);
 for(const y of [-.55*L,.47*L]){
  sill(k,0,y,0,2.21,.21,.283,pitch);
  for(const s of hands){
   k.box(s*.519,y,.283,.22,.223,.317,'oak');
   if(k.detail)k.beam([s*1.013,y,.252],[s*.764,y,.977],.122,.195,honey);
  }
 }
 k.box(0,0,.264,.184,L*1.158,.303,pitch);
 for(let i=0;i<N;i++){
  const t=2*i/N-1,u=t+2/N;
  if(k.detail)k.beam(side(t,[0,0],1),side(u,[0,0],1),.145,.164,pitch);
  for(const s of hands){
   for(let j=1;j<bands.length;j++){
    const a=bands[j-1],b=bands[j],m=a[0]>=.93?flax:a[0]>=.85?(rigged?oxblood:blue):a[0]>.38?(rigged?blue:'cedar'):pitch;
    patch(k,side(t,a,s),side(u,a,s),side(u,b,s),side(t,b,s),m);
    if(k.detail===2&&j>1){
     patch(k,side(t,a,s,.048),side(u,a,s,.048),side(u,b,s,.048),side(t,b,s,.048),j%2?'cedar':honey);
     if(j%2===0)k.beam(side(t,a,s,-.014),side(u,a,s,-.014),.029,.032,'oak');
    }
   }
   if(k.detail){
    k.beam(rim(t,s),rim(u,s),.113,.087,honey);
    if(k.detail===2&&i%2===0){
     const q=side(t,[.27,.66],s,.056),r=side(t,[.6,.907],s,.095);
     k.beam(q,r,.071,.073,pitch);k.beam(r,side(t,[1,.925],s),.072,.075,pitch);
    }
   }
  }
 }
 for(const t of hands){
  for(const s of hands)for(let j=1;j<bands.length;j++){
   const keel=side(t,[0,0],1),p=side(t,bands[j],s);
   if(j>1)k.face([keel,side(t,bands[j-1],s),p],pitch);
  }
  k.face([side(t,[0,0],1),rim(t,1),rim(t,-1)],pitch);
  k.beam(side(t,[0,0],1),[0,t*(L+.063),rim(t,1)[2]+.245],.15,.147,'oak');
 }
 if(k.detail){
  k.box(0,0,.527,beam*1.158,L*1.326,.171,'cedar');
  for(const t of [-.58,-.056,.534])k.box(0,t*L,1.023,abs(rim(t,1)[0])*1.74,.371,.089,honey);
  if(k.detail===2)for(const s of hands){
   k.rod([s*.39,-1.34,1.153],[s*.512,1.61,1.162],.033,'oak',7);
   k.box(s*.526,1.784,1.141,.166,.676,.042,'cedar',.04*s);
  }
 }
 if(!rigged)return;
 const mast=1.263,top=7.04;
 k.post(0,mast,.668,top-.668,.103,honey,9,.052);
 const A=[0,-2.503,2.258],B=[0,1.229,2.013],C=[0,1.863,6.341],D=[0,-1.766,5.254];
 k.rod([0,-2.806,2.288],[0,1.53,1.992],.071,'oak',7);
 k.rod([0,-1.963,5.205],[0,2.071,6.418],.064,'oak',7);
 const sail=(u,v)=>{
  const p=lerp(lerp(A,B,u),lerp(D,C,u),v);
  p[0]=-.103-(.48+.038*sin(u*36))*sin(PI*u)*sin(PI*v);
  return p;
 };
 const m=k.detail===2?11:3,n=9;
 const cloth=['linen','#f0dfbb'];
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){
  const u=i/m,v=j/n,U=(i+1)/m,V=(j+1)/n;
  const color=(v>.08&&v<.19)?'teal':j===0?'red':i%2?flax:cloth;
  patch(k,sail(u,v),sail(U,v),sail(U,V),sail(u,V),color);
  if(k.detail===2&&i%2===0)k.beam(sail(u,v),sail(u,V),.017,.018,'rope');
 }
 pennon(k,0,mast,top-.42,.603,'red',half-.21);
 if(k.detail){
  for(const point of [D,C,A,rim(.08,1),rim(.1,-1),rim(1,1)])k.rod([0,mast,top-.18],point,.024,'rope',5);
  for(const s of hands){
   k.rod([0,mast,1.805],rim(-.856,s),.021,'rope',5);
   k.post(0,mast,2.156+s*.129,.07,.119,soot,8);
  }
 }
}
function net(k,x,y,t,w){
 const f=place(k,x,y,t);
 f.block(0,0,w+.21,.39);
 for(const s of hands)foot(f,s*w/2,0,2.47,.143,'cedar',false);
 if(!k.detail)return;
 const p=(u,v)=>[w*(u-.5),-.105+.092*sin(u*7)*(1-v),2.263-.266*4*u*(1-u)-v*(1.5+.147*sin(8*u))];
 drape(f,p(0,0),p(1,0),.036,.266,'rope');
 for(let i=1;i<15;i++){
  const [a,b,c]=p(i/15,0);
  f.ellipsoid(a,b,c-.043,.085,.079,.117,i%3?'clay':flax,6,3);
 }
 if(k.detail!==2)return;
 const n=20,m=6;
 for(let i=0;i<n;i++)for(let j=0;j<m;j++){
  const a=p(i/n,j/m),b=p((i+1)/n,(j+1)/m),c=p((i+1)/n,j/m),d=p(i/n,(j+1)/m);
  for(const [u,v] of [[a,b],[c,d]])patch(f,u,v,[v[0]+.019,v[1],v[2]],[u[0]+.019,u[1],u[2]],'rope');
 }
}
function cupola(k,z,r,cover){
 const f=k.frame(0,0,z);
 f.post(0,0,-.83,.98,r,pitch,8);
 f.post(0,0,.139,.163,r+.119,'copper',8);
 for(let i=0;i<8;i++)f.box(.855*r*cos(i*PI/4),.855*r*sin(i*PI/4),.23,.109,.118,.926,'oak');
 lathe(f,0,0,[[1.085,r*1.222],[1.21,r*1.245,'brass'],[1.43,r*.79,cover],[2.154,r*.294,cover],[2.536,.046,cover]],8,0,[cover,.045,'brass']);
 pinnacle(f,0,0,2.462,.882);
 if(f.detail){
  lamp(f,0,0,.634,1.66);
  f.post(0,0,.958,.198,.049,'iron',6);
 }
}
// Boat-yard joinery. These ornaments are modelled from both sides so that
// they also read on the way back up the bank.
function riverVane(k){
 if(!k.detail)return;
 k.rod([-.944,0,0],[.948,0,0],.03,'brass',6);
 k.face([[-1.11,0,0],[-.838,0,.109],[-.839,0,-.111]],'gold');
 const outline=[[-.643,0],[-.431,.153],[-.06,.204],[.196,.122],[.384,0],[.194,-.104],[-.173,-.179],[-.453,-.122]];
 for(let i=0;i<outline.length;i++){
  const [x,z]=outline[i],[u,w]=outline[(i+1)%outline.length];
  for(const s of hands)k.face([[-.143,s*.088,0],[x,0,z],[u,0,w]],i%2?'gold':'brass');
 }
 k.face([[.186,0,0],[.682,0,.256],[.682,0,-.252]],'copper');
 k.face([[-.321,0,.114],[.169,0,.364],[.121,0,.102]],'brass');
 k.face([[-.154,0,-.057],[.226,0,-.239],[.152,0,-.056]],'copper');
 if(k.detail===2)for(const s of hands)k.ellipsoid(-.438,s*.054,.041,.048,.031,.045,azure,7,3);
}
function crossedOars(k){
 if(!k.detail)return;
 for(const sign of hands){
  const t=sign*.09;
  k.rod([-sign*1.477,t,-.431],[sign*1.194,t,.386],.042,honey,7,.056);
  const X=sign*.839;
  k.face([[X,t,.267],[1.072*sign,t,.481],[1.625*sign,t,.632],[1.677*sign,t,.408],[1.111*sign,t,.194]],honey);
  if(k.detail===2){
   k.rod([sign*.65,t,.219],[sign*.806,t,.265],.061,'brass',6);
   for(const s of hands)k.face([[1.377*sign,t+s*.009,.556],[1.483*sign,t+s*.009,.587],
    [1.547*sign,t+s*.009,.366],[1.432*sign,t+s*.009,.328]],blue);
  }
 }
 k.rod([0,-.178,0],[0,.29,0],.186,pitch,9);
 k.rod([0,-.219,0],[0,-.163,0],.132,'brass',9,.126);
}
function lineLocker(k){
 if(k.detail!==2)return;
 // Three loops on a projecting belaying pin and a pair of painted corks.
 k.rod([0,.06,.195],[0,-.372,.219],.048,honey,7);
 for(let j=0;j<3;j++)arc(k,.014*j,-.14-j*.045,-.107-j*.025,.367+.02*j,.042,.042,'rope',18);
 for(const s of hands){
  const x=s*.174,z=-.768+.121*s;
  k.rod([0,-.127,.119],[x,-.145,z],.017,'rope',5);
  lathe(k,x,-.145,[[z-.154,.017],[z-.057,.098,blue],[z+.035,.113,flax],[z+.139,.091,oxblood],[z+.193,.018,'rope']],8);
 }
}
function inlet(k){
 const home=place(k,-11.02,-3.64,-1.217);
 const {eave}=house(home,6.49,6.03,{rise:3.003,paint:blue,cover:smoke,wall:['lime','#ddcfb2'],lower:['plaster','#bea780'],gallery:true,chim:-1});
 cupola(home.frame(0,-1.178,0),eave+3.086,.697,azure);
 const loft=place(k,-8.982,8.731,-.204);
 shed(loft,6.01,8.25,3.427,2.347,['shingle','#76594c'],2,1.542,blue,true);
 skiff(loft,false);
 for(const s of hands){
  loft.block(s*3.003,2.14,.188,4.036);
  for(let i=1;i<6;i++)if(k.detail)loft.box(s*3.003,2.14,i*.253-.211,.139,3.927,.237,i%2?'oak':'cedar');
  if(k.detail===2){
   loft.rod([0,s*1.23,3.42],[0,s*1.23,2.49],.037,'rope',6);
   loft.rod([-.071,s*1.23,2.411],[.071,s*1.23,2.411],.198,'oak',9);
   for(const u of hands)loft.rod([.032*u,s*1.23,2.313],[u*.86,s*1.23,1.146],.032,'rope',5);
  }
 }
 lamp(loft,2.285,-4.108,2.759,1.33);
 skiff(place(k,10.643,2.32,-.698),true);
 net(k,8.762,-5.327,1.23,4.36);
 lineLocker(place(k,8.762,-5.327,1.23).frame(-2.091,0,1.474));
 crossedOars(loft.frame(0,-4.526,4.155));
 riverVane(home.frame(0,-1.178,eave+6.222,.426));
 pot(k,6.913,-4.896,1.16,'clay');
 pot(k,7.601,-5.574,.803,blue);
 bench(k,-4.993,12.58,2.237,2.52);
 fence(k,-8.477,-10.964,-.423,4.29,2);
 fence(k,12.568,8.807,.92,4.633,2);
 track(k,[-3.76,-2.26],[-8.16,-4.497],1.916);
 track(k,[-3.522,3.432],[-6.369,5.36],1.87,32);
}

// Hoops sit on the taper of the staves. The same profile makes the large
// roadside tun and the little casks waiting in the delivery cart.
function cask(k,r,h,sideways=false,open=false,seed=0){
 const n=k.detail===2?14:8;
 if(!k.detail){
  if(sideways)k.rod([0,0,0],[0,h,0],r,'oak',8);
  else k.post(0,0,0,h,r,'cedar',7);
  return;
 }
 const point=(i,t,q=0)=>{
  const a=i*tau/n,R=r*(.848+.152*4*t*(1-t))+q;
  return sideways?[R*cos(a),h*t,R*sin(a)]:[R*cos(a),R*sin(a),t*h];
 };
 const stave=(i,t,u,offset,m)=>{
  k.face([point(i,t,offset),point(i+1,t,offset),point(i+1,u,offset),point(i,u,offset)],m);
 };
 const rows=k.detail===2?[0,.19,.5,.81,1]:[0,.5,1];
 for(let i=0;i<n;i++){
  const m=pick(boards,i+seed);
  for(let j=1;j<rows.length;j++){
   const a=rows[j-1],b=rows[j];
   stave(i,a,b,0,m);
   if(k.detail===2){
    const line=sideways?.026:.045;
    k.face([point(i,a,.004),point(i+line,a,.004),point(i+line,b,.004),point(i,b,.004)],pitch);
   }
  }
  for(const t of k.detail===2?[.045,.274,.687,.913]:[.096,.862])stave(i,t,t+.057,.013,soot);
  if(open){
   stave(i,.424,1,-.041,dark);
   k.face([point(i,1),point(i+1,1),point(i+1,1,-.041),point(i,1,-.041)],honey);
  }
 }
 for(const t of sideways?[0,1]:[open?.424:1]){
  const ring=Array.from({length:n},(_,i)=>point(i,t));
  k.face(ring,open?shade:'oak');
  if(sideways&&k.detail===2){
   const y=t*h+(t?.016:-.016);
   arc(k,0,y,0,r*.847,r*.097,0,pitch,n);
   for(let j=-3;j<=3;j++){
    const x=r*.205*j,d=Math.sqrt((r*.75)**2-x*x);
    panel(k,x,y,0-d,r*.014,2*d,dark);
   }
  }
 }
 if(!sideways&&!open&&k.detail===2)k.post(r*.365,0,h,.023,r*.138,'walnut',6);
}
function upright(k,x,y,s=1,open=false){
 const r=.429*s;
 k.circle(x,y,r+.02);
 cask(k.frame(x,y,k.g(x,y)-.043),r,1.11*s,false,open,x+y);
}
function tun(k,x,y,r,h,tap=false){
 const z=.33+r;
 k.block(x,y-(tap?.147:0),h*.012+r*2,h+(tap?.381:.07));
 const f=k.frame(x,y,0);
 for(const s of hands){
  const v=s*h*.325;
  sill(f,0,v,0,r*1.98,.276,.357,ash);
  if(k.detail)for(const d of hands)f.beam([d*r*.42,v,.283],[d*r*.92,v,r*.628+.331],.28,.234,pitch);
 }
 cask(f.frame(0,-h/2,z),r,h,true,false,x+.67);
 if(!k.detail||!tap)return;
 const a=f.frame(0,-h/2,z);
 arc(a,0,-.038,0,r*.78,.054,0,'brass',20);
 a.rod([0,-.037,-r*.518],[0,-.179,-r*.518],.125,'brass',8,.071);
 if(k.detail===2){
  a.rod([0,-.132,-r*.518],[0,-.343,-r*.518],.056,'brass',7);
  a.post(0,-.329,-r*.518-.115,.161,.045,'brass',7);
  a.post(0,-.229,-r*.518,.149,.022,'iron',6);
  a.box(0,-.229,-r*.518+.135,.178,.062,.04,'oak');
  for(let i=0;i<16;i++)a.rod([r*.8*cos(i*PI/8),-.042,r*.8*sin(i*PI/8)],[r*.8*cos(i*PI/8),-.072,r*.8*sin(i*PI/8)],.034,'iron',6);
  for(const s of hands)for(let i=0;i<4;i++){
   const p=i*.117;
   const X=(.14+p)*s,Z=.05+p*1.41;
   const col=i%2?'brass':'gold';
   a.face([[X,-.039,Z],[X+.098*s,-.039,Z+.06],[X+.07*s,-.039,Z+.198]],col);
   a.face([[X,-.039,Z],[X-.073*s,-.039,Z+.128],[X+.052*s,-.039,Z+.225]],col);
  }
 }
}
function wheel(k,r,spokes,deep=.142,col='oak'){
 const n=k.detail===2?spokes*2:spokes;
 if(!k.detail){arc(k,0,0,0,r,r*.15,0,col,n);return}
 if(k.detail===1){
  arc(k,0,0,0,r,r*.136,0,col,n);
  for(let i=0;i<spokes;i++){
   const a=tau*i/spokes;
   k.face([[0,0,0],[r*.954*cos(a-.074),0,r*.954*sin(a-.074)],[r*.954*cos(a+.074),0,r*.954*sin(a+.074)]],honey);
  }
  k.rod([0,-deep*.91,0],[0,deep*.91,0],r*.193,pitch,6);
  return;
 }
 arc(k,0,-deep*.5,0,r,r*.108,deep,col,n);
 if(k.detail===2){
  arc(k,0,-deep*.58,0,r+.019,.031,deep*1.16,soot,n);
  arc(k,0,-deep*.592,0,r*.914,.021,0,'brass',n);
 }
 for(let i=0;i<spokes;i++){
  const a=tau*i/spokes;
  k.beam([0,0,0],[r*.95*cos(a),0,r*.95*sin(a)],r*.085,deep*.68,honey);
 }
 k.rod([0,-deep*.98,0],[0,deep*.87,0],r*.19,pitch,8);
 if(k.detail===2)k.rod([0,-deep*1.18,0],[0,-deep*.94,0],r*.117,'brass',8);
}
function cart(k,coach=false){
 const w=1.563,L=coach?2.88:2.179,bed=.824;
 k.block(0,0,2.165,L+.42);
 k.block(0,-L/2-.92,1.311,1.84);
 const rows=coach?[-.879,.92]:[.25];
 for(const y of rows){
  const r=coach&&y<0?.535:.693;
  for(const s of hands){
   const x=.975*s;
   wheel(k.frame(x,y,k.g(x,y)+r-.042,-s*half),r,12,.133,coach?oxblood:'oak');
   if(k.detail)k.box(.699*s,y,r-.123,.215,.269,bed-r+.16,pitch);
  }
  k.rod([-.998,y,r-.043],[.998,y,r-.043],.079,'iron',7);
 }
 k.box(0,0,bed-.16,w,L,.158,pitch);
 for(const s of hands){
  k.beam([.597*s,L*.371,bed-.194],[.586*s,-L/2-1.864,.375],.103,.128,'oak');
  if(k.detail){
   for(let j=0;j<3;j++)k.box(.737*s,0,bed+.17*j,.084,L,.145,coach?oxblood:boards[j]);
   for(const t of hands)k.box(s*.788,t*(L*.5-.079),bed-.204,.109,.126,.866,pitch);
   k.box(0,s*(L/2-.04),bed,w-.082,.074,.407,coach?oxblood:'cedar');
  }else k.box(s*.74,0,bed,.091,L,.503,'cedar');
 }
 if(!coach){
  for(const s of hands){
   const x=s*.587,y=-L*.5-1.329,z=k.g(x,y)-.076;
   k.box(x,y,z,.092,.103,.471-z,pitch);
   if(k.detail)k.box(x,y,.34,.145,.155,.079,soot);
  }
  cask(k.frame(-.338,-.437,bed),.353,.986,false,false,7);
  cask(k.frame(.354,-.438,bed),.335,.895,false,false,44);
  cask(k.frame(0,.114,bed+.456),.476,.89,true);
  return;
 }
 k.box(0,-.809,1.271,w+.058,.373,.162,'walnut');
 k.box(0,-.654,1.377,w-.103,.132,.377,pitch);
 k.box(0,.699,1.294,w-.113,.547,.206,['red','#6e3028']);
 for(const s of hands){
  for(const v of [.094,1.337])k.box(.761*s,v,1.214,.088,.107,1.089,'oak');
  if(k.detail)lamp(k,.801*s,-.763,1.469,.711);
 }
 const p=(i,y)=>[.871*cos(i*PI/10),y,2.171+.481*sin(i*PI/10)];
 for(let j=0;j<10;j++)k.face([p(j,-.153),p(j,1.518),p(j+1,1.518),p(j+1,-.153)],j%2?['linen','#72382e']:'red');
 if(k.detail)for(const v of [-.154,1.519])for(let i=0;i<10;i++)k.beam(p(i,v),p(i+1,v),.045,.044,'brass');
 panel(k,0,1.366,1.25,1.54,.972,oxblood);
}
function cooper(k){
 // The spur to the lake leaves on the left, between the loaded cart
 // and the inn. A striped steam shed opens towards both roads.
 const inn=place(k,-11.024,10.735,-.307);
 const {eave}=house(inn,6.774,5.635,{rise:3.273,cover:['roof','#94492f'],wall:ochre,paint:pine,lower:wash,across:true,hip:1.681,hood:false,chim:-1});
 dormer(inn.frame(0,-2.874,eave+.16),2.145,1.255,1.041,oxblood,smoke);
 canopy(inn.frame(0,-2.897,0),5.58,3.029,1.268,.467,'green',true);
 const shop=place(k,12.558,2.291,1.394);
 shed(shop,6.081,10.231,3.668,3.427,['roof','#974333'],3,1.682,pitch,true);
 for(const s of hands)shop.block(s*3.058,2.558,.203,5.11);
 tun(shop,.027,-2.173,1.181,2.32,true);
 tun(shop,-1.387,2.261,.924,1.867,true);
 tun(shop,1.087,2.377,1.037,1.915,false);
 if(k.detail){
  // The circular loft hatch takes its shape from the head of a cask.
  const f=shop.frame(0,-5.262,4.791);
  disc(f,0,-.167,0,.797,'oak',20);
  arc(f,0,-.247,0,.836,.137,.132,'iron',20);
  arc(f,0,-.27,0,.773,.03,0,'brass',20);
  for(const s of hands)f.box(0,-.204,s*.308,1.374,.058,.083,'brass');
  if(k.detail===2)for(let j=-3;j<=3;j++){
   const a=j*.177,h=Math.sqrt(.705**2-a*a);panel(f,a,-.18,-h,.019,2*h,pitch);
  }
  for(const s of hands){
   for(let i=0;i<6;i++)shop.box(s*3.058,2.558,i*.208-.048,.12,5.027,.185,pick(boards,i+3));
   lamp(shop,2.318*s,-5.142,2.964,1.039);
   if(k.detail===2)shop.post(2.318*s,-5.142,3.296,.262,.025,'iron',6);
  }
 }
 const kiln=place(k,12.972,9.471,1.136);
 kiln.block(0,0,3.36,3.052);
 sill(kiln,0,0,0,3.37,3.025,.46,ash);
 kiln.box(0,0,.432,3.08,2.805,1.646,'brick');
 kiln.box(0,0,2.041,3.306,3.052,.176,hewn);
 kiln.post(0,0,2.194,1.527,1.579,'brick',8,.778);
 kiln.post(0,0,3.705,.185,.845,hewn,8,.798);
 kiln.post(0,0,3.866,3.041,.702,'brick',8,.509);
 kiln.post(0,0,6.856,.277,.654,pitch,8,.633);
 if(k.detail){
  for(const s of hands){
   const q=kiln.frame(0,s*1.419,.478,s===1?PI:0);
   panel(q,0,0,0,1.452,.633,shade);disc(q,0,0,.633,.726,shade,12,0,PI);
   arch(q,0,-.136,.633,.726,.134,.185);
   for(let i=-4;i<=4;i++)q.box(i*.154,-.058,0,.04,.047,.611+Math.sqrt(.521-(i*.154)**2),soot);
  }
  kiln.post(0,0,7.134,.069,.546,'iron',8);
  kiln.post(0,0,7.182,.041,.426,shade,8);
  for(const z of [4.368,5.529,6.614])kiln.post(0,0,z,.122,.744-(z-3.86)*.066,'iron',8);
 }
 // A fan of seasoned oak staves leans against the steaming hood.
 const stack=kiln.frame(0,-1.676,0);
 stack.block(-.973,-.413,1.204,.914);
 for(let i=0;i<8;i++){
  const x=-1.42+i*.135;
  stack.beam([x,-.663,stack.g(x,-.663)-.024],[x+.124,.281,2.01+.174*noise(i)],.118,.104,pick(boards,i));
 }
 const bench=place(k,10.626,-6.082,.263);
 bench.block(0,0,4.628,1.511);
 if(k.detail===2){
  for(let i=0;i<4;i++)bench.box(0,((i+.5)/4-.5)*1.451,.81,4.636,1.451/4-.006,.193,i===1?honey:'oak');
  bench.box(0,0,.81,4.62,1.42,.184,pitch);
  for(const s of hands){
   bench.box(s*2.255,0,.775,.076,1.456,.23,pitch);
   for(const v of [-.54,-.18,.18,.54])bench.rod([s*2.29,v,.91],[s*2.308,v,.91],.017,soot,6);
  }
 }else bench.box(0,0,.81,4.636,1.451,.193,'oak');
 for(const x of [-1.85,0,1.85]){
  for(const y of [-.522,.522]){
   const g=bench.g(x,y),padTop=g+.17;
   if(!k.detail){bench.box(x,y,g-.16,.16,.16,.84-g+.16,pitch);continue}
   bench.box(x,y,g-.18,.27,.27,padTop-g+.18,ash);
   bench.box(x,y,padTop-.025,.3,.3,.075,hewn);
   bench.box(x,y,padTop+.04,.16,.16,.84-padTop-.04,pitch);
   bench.box(x,y,padTop+.046,.192,.192,.074,soot);
   if(k.detail===2)for(const t of hands){
    bench.box(x,y+t*.088,padTop+.05,.046,.016,.115,soot);
    bench.rod([x,y+t*.08,padTop+.135],[x,y+t*.104,padTop+.135],.013,'brass',6);
   }
  }
  if(k.detail){
   bench.box(x,0,.705,.17,1.24,.11,pitch);
   bench.box(x,0,.35,.11,1.14,.09,dark);
   if(x!==0)for(const y of [-.522,.522]){
    const s=x<0?-1:1;
    bench.beam([x,y,.46],[x-s*.39,y,.74],.082,.082,dark);
   }
  }
 }
 if(k.detail){
  for(const y of [-.522,.522])bench.box(0,y,.7,3.86,.085,.115,dark);
  bench.box(0,0,.358,4.02,.1,.078,pitch);
  if(k.detail===2)for(const s of hands)bench.beam([s*1.965,0,.315],[s*1.972,0,.475],.034,.028,honey);
 }
 for(let i=0;i<3;i++)cask(bench.frame(-1.457+i*.91,0,1.001),.375,.887,false,i===1,i*17);
 if(k.detail){
  // Slotted oak hoop rack bolted to the benchtop: twin cradle rails seat the bottom curve,
  // braced side standards with mid-height keeper pegs hold all four hoops upright.
  const hx=1.58,hr=.48,hz=1.503,hd=.086,rackZ=1.002;
  const slots=[-.385,-.227,-.067,.093,.253];
  bench.box(hx,-.07,rackZ,.62,.78,.026,'oak');
  for(const sy of [-.42,.28])bench.box(hx,sy,rackZ,1.14,.085,.052,pitch);
  for(const s of hands){
   bench.box(hx+s*.255,-.07,rackZ,.085,.78,.086,honey);
   for(const sy of [-.42,.28])bench.box(hx+s*.525,sy,rackZ,.068,.068,.62,pitch);
   bench.box(hx+s*.525,-.07,1.462,.064,.78,.076,pitch);
   bench.beam([hx+s*.525,-.42,1.045],[hx+s*.525,-.16,1.47],.052,.052,dark);
   bench.beam([hx+s*.525,.28,1.045],[hx+s*.525,.02,1.47],.052,.052,dark);
  }
  bench.box(hx,.28,1.55,1.12,.064,.07,pitch);
  if(k.detail===2){
   for(const dy of slots){
    for(const s of hands){
     bench.box(hx+s*.255,dy,1.082,.082,.038,.086,honey);
     bench.rod([hx+s*.525,dy,hz],[hx+s*.432,dy,hz],.017,honey,6);
    }
   }
   for(const s of hands)for(const sy of [-.42,.28]){
    bench.box(hx+s*.525,sy,rackZ,.108,.104,.022,soot);
    bench.post(hx+s*.562,sy,rackZ+.018,.014,.014,'iron',6);
   }
   // Cooper's hooping mallet and oak wedge resting in the clear front work zone.
   bench.rod([.855,-.58,1.02],[.875,-.34,1.047],.017,honey,7);
   bench.rod([.815,-.34,1.047],[.935,-.34,1.047],.044,'oak',10);
   bench.beam([.85,-.22,1.018],[.93,-.13,1.018],.048,.03,honey);
  }
  for(let i=0;i<4;i++){
   const hy=-.35+i*.16,mat=i===0?'copper':'iron';
   const q=bench.frame(hx,hy,hz);
   arc(q,0,0,0,hr,.044,hd,mat,k.detail===2?28:12);
   if(k.detail===2){
    const ang=1.12,ca=cos(ang),sa=sin(ang);
    for(const v of [.024,.062])q.rod([(hr-.018)*ca,v,(hr-.018)*sa],[(hr+.012)*ca,v,(hr+.012)*sa],.011,i===0?'brass':soot,6);
   }
  }
 }
 upright(k,6.063,-5.128,.918);upright(k,6.215,-6.109,1.12,true);
 upright(k,7.167,-6.697,.854);upright(k,7.482,8.611,1.121);
 cart(place(k,-8.006,-6.636,-.109));
 fence(k,-12.65,-9.558,.221,5.495,3);
 pot(k,-6.723,7.25,1.07,'clay',true);pot(k,-7.582,7.319,.759,'clay');
 track(k,[3.484,1.216],[7.925,2.692],2.47,2);
 track(k,[-6.812,4.323],[-9.923,7.64],2.23,9);
}

// The relay's horses. Cross sections follow the shoulder, poll, jaw and
// muzzle. Each profile gives centre Y,Z and the two transverse radii, with
// a tilt in YZ for the plane of the throat or cheek.
function horse(k,coat,mane,socks=false,rest=false){
 k.block(0,.017,.809,2.003);k.block(0,-1.257,.471,.756);
 const tone=Array.isArray(mane)?mane[1]:mane;
 // The yard's own arguments tell the three apart: the grey dozing at the
 // rail on a slack hind leg, the blazed chestnut and the brown in the boxes.
 // The grey's lead ring is held where the tether already starts.
 stockhorse(k,rest?{coat:coat[1],mane:tone,points:'#70665a',stockings:.5,mealy:.12,skin:'#3a3230',seed:31,
  pose:{rest:3,still:true,feet:[[.05,0],[-.04,0],[.03,.012],[0,0]],tail:.25,
   ...headTo([-.0035,1.429,1.59-k.point(0,0,0)[2]],.8,leadRing),ears:[{back:.3,splay:.25},{back:.12}]}}:
  socks?{coat:coat[1],mane:tone,points:'#4a2a20',socks:[.21,0,.3,.26],blaze:.36,mealy:.3,seed:11,
   pose:{poll:[.05,1.01,2.05],pitch:.94,yaw:.2,feet:[[.03,0],[-.05,0],[0,0],[.06,0]],tail:.4}}:
  {coat:coat[1],mane:tone,points:'#231a17',stockings:.85,mealy:.42,pale:'#b08a62',seed:23,
   pose:{poll:[-.06,.99,1.97],pitch:1.04,yaw:-.26,feet:[[-.04,0],[.05,0],[.05,0],[-.03,0]],tail:-.6,
    ears:[{back:.3},{back:.05,turn:.2}]}});
}
function trough(k,w){
 k.block(0,0,w,.964);
 for(const s of hands)sill(k,s*w*.366,0,0,.384,.903,.32,ash);
 k.box(0,0,.216,w,.894,.369,hewn);
 for(const s of hands){
  k.box(s*(w/2-.074),0,.51,.148,.927,.305,hewn);
  k.box(0,s*.398,.525,w,.139,.271,hewn);
 }
 k.box(0,0,.566,w-.295,.704,.132,'water');
}

function relay(k){
 // Keep the oblique fork to the south-east, including its existing guidepost,
 // clear. The covered stalls open north of that spur.
 const inn=place(k,-14.63,3.22,-1.413),wine=['wood','#883b30'];
 const {eave,z}=house(inn,10.56,7.318,{rise:3.424,cover:smoke,lower:['plaster','#d19c6c'],wall:wash,paint:wine,
  across:true,hip:1.617,gallery:true,chim:1});
 dormer(inn.frame(0,-3.703,eave+.237),3.283,1.844,1.752,wine,smoke);
 for(const s of hands){
  const x=4.689*s;
  foot(inn,x,-4.733,z+3.115,.214,pitch);
  if(k.detail){
   inn.beam([x,-4.736,z+2.029],[x-s*.994,-4.736,z+3.01],.134,.152,honey);
   inn.beam([x,-4.736,z+2.029],[x,-3.729,z+3.01],.134,.152,honey);
  }
 }
 pennon(inn,-2.558,0,eave+3.32,2.603,'red',.28);
 const stable=place(k,13.372,6.724,1.205);
 shed(stable.frame(0,0,0,half),6.44,10.8,3.484,2.98,['roof','#934632'],3,1.471,dark,true);
 stable.block(0,3.236,10.887,.199);
 stable.block(0,-3.183,10.85,.176);
 const thick=k.detail===2;
 for(let i=0;i<4;i++){
  const x=-5.4+i*3.6;
  stable.block(x,0,.224,6.482);
  stable.box(x,0,-.162,.129,6.448,1.357,'cedar');
  if(k.detail){
   stable.box(x,0,1.187,.156,6.544,.114,pitch);
   for(let j=0;j<3;j++)stable.box(x,0,1.427+j*.27,.101,6.384,.127,'oak');
  }
  if(i===3)break;
  const a=x+1.8;
  stable.box(a,3.236,-.242,3.505,.107,2.261,'cedar');
  stable.box(a,-3.188,-.101,3.494,.118,1.349,pitch);
  if(k.detail){
   const front=stable.frame(a,-3.279,0);
   front.box(0,0,1.169,3.481,.147,.129,honey);
   for(const s of hands)front.beam([s*1.513,-.073,.146],[0,-.073,1.172],.097,.125,'cedar');
   if(thick){
    for(let j=0;j<14;j++){
     const x=(j-6.5)*.239;
     front.box(x,.01,0,.228,.064,1.164,pick(boards,j+i));
     stable.box(a+x,3.291,-.111,.231,.05,2.16,pick(boards,j+3*i));
    }
    for(const s of hands){
     front.box(s*1.363,-.096,.333,.418,.043,.068,soot);
     front.box(s*1.363,-.096,1.031,.418,.043,.068,soot);
    }
    front.box(.772,-.095,1.246,.233,.184,.072,soot);
   }
   stable.box(a,3.237,1.984,3.492,.18,.157,pitch);
  }
 }
 horse(stable.frame(-3.446,-2.003,stable.g(-3.446,-2.003),-.127),['wood','#8e4931'],dark,true);
 // Empty central bay with a projecting hay manger.
 const manger=stable.frame(.163,-3.607,0);
 manger.block(0,0,2.218,.806);
 manger.box(0,0,.591,2.146,.728,.437,'oak');
 if(k.detail){
  manger.ellipsoid(0,0,1.056,1.009,.371,.293,['rope','#c39c55'],8,4);
  for(let j=0;j<10;j++){
   const x=(j-4.5)*.21;
   manger.beam([x,-.325,.436],[x,-.504,1.051],.077,.074,'cedar');
   if(thick)for(let i=0;i<5;i++){
    const Y=noise(j*i+1)*.452-.313;
    manger.face([[x,Y,1.047],[x+.078,Y,1.069],[x+noise(i+3*j)*.283-.177,Y-.129,1.211+.252*noise(i*16+j)]],i%2?'rope':'#dabc70');
   }
  }
  manger.box(0,-.446,1.024,2.294,.124,.077,pitch);
 }
 horse(stable.frame(3.689,-1.714,stable.g(3.689,-1.714),.243),['walnut','#553328'],'#322421');
 const crest=stable.frame(0,-3.469,3.518);
 dormer(crest,2.946,1.57,1.356,oxblood,smoke);
 for(const s of hands){
  lamp(stable,s*2.522,-3.253,2.86,.966);
  if(k.detail===2)stable.post(s*2.522,-3.253,3.164,.194,.022,'iron',6);
 }
 const hitch=place(k,-5.845,-5.503,-1.54);
 fence(hitch,0,0,0,3.126,1,1.182);
 horse(place(k,-7.456,-5.164,-1.217),['lime','#b8a891'],['walnut','#49372c'],true,true);
 if(k.detail){
  const lead=['rope','#6e553b'];
  drape(k,[-6.116,-5.662,1.59],[-5.917,-5.821,1.088],.0105,.145,lead,6);
  // Hitch wrap around the top rail at the tie point so the rope never pokes through the far face.
  const loop=[[-5.920,-5.821,1.140],[-5.790,-5.825,1.140],[-5.790,-5.825,.986],[-5.920,-5.821,.986]];
  for(let j=0;j<4;j++)k.rod(loop[j],loop[(j+1)%4],.0105,lead,5);
 }
 trough(place(k,-5.889,-1.792,-1.46),3.097);
 cart(place(k,-8.638,-10.854,-.326),true);
 fence(k,-13.628,-14.93,-1.276,6.983,3,1.162);
 bench(k,-8.923,10.037,-1.267,2.73);
 pot(k,-9.334,7.786,1.17,'clay',true);
 upright(k,7.967,6.969,1.187,true);
 track(k,[-3.576,3.172],[-10.745,2.618],2.511);
 track(k,[3.874,2.933],[9.693,5.099],2.412);
}

// Forest workshops. The cut faces stay pale against the bark and carry
// off-centre growth rings where a visitor can see the end grain.
function timber(k,L,r,seed,hero=false){
 const n=k.detail===2?11:7;
 const A=[0,-L/2,0],B=[0,L/2,0];
 const mat=pick([pitch,'oak',['wood','#73503b'],['walnut','#69432d']],seed);
 k.rod(A,B,r,mat,n,r*.939);
 if(!k.detail)return;
 for(const s of hands){
  const y=L*.5*s+.008*s,R=s<0?r:r*.939;
  disc(k,0,y,0,R*.861,['wood','#d3a572'],n);
  if(k.detail===2){
   for(let j=1;j<=(hero?4:2);j++){
    const rad=R*(hero?.187:.313)*j;
    arc(k,.043*R,y+.005*s,-.058*R,rad,R*.027,0,honey,n);
   }
   for(let j=0;j<3;j++){
    const t=j*tau*.333+seed*.774;
    k.face([[R*.45*cos(t),y+s*.008,R*.45*sin(t)],[R*.891*cos(t),y+s*.008,R*.891*sin(t)],[R*.88*cos(t+.067),y+s*.008,R*.88*sin(t+.067)]],pitch);
   }
  }
 }
 if(k.detail===2&&hero)for(let i=0;i<18;i++){
  const t=i*tau/18,x=r*cos(t),z=r*sin(t),y=(noise(i*1.3)-.5)*L*.467;
  k.face([[x,y-L*.231,z],[x*.992,y+L*.206,z*.992],[x*1.018+.027*sin(t),y,z*1.018-.027*cos(t)]],i%2?'oak':dark);
 }
}
function logs(k,L,count,r,rows){
 buildLogs(k,L,count,r,rows);
}
function lumber(k,L,width,levels){
 buildLumber(k,L,width,levels);
}
// Sawyer's yard. A fork and a short tally cut follow a tree all the way
// from the hoist to the seasoners, and turn up in the carpenter's gable.
const millBlue=['wood','#345e55'],millBlueEdge=['wood','#558e78'];
const millPale=['wood','#e5bd80'],millRed=['wood','#a95532'];
const millHeart=['wood','#c58754'],millIron=['iron','#82918f'];
function forkMark(k,x,y,z,w,col=millBlue){
 const P=(u,v)=>[x+w*u,y,z+w*v];
 for(const s of hands)k.face([P(-.075*s,-.18),P(.33*s,.27),P(.5*s,.27),P(.083*s,-.18)],col);
 panel(k,x,y,z-.43*w,w*.16,w*.32,col);
 panel(k,x+w*.425,y,z-.41*w,w*.126,w*.29,col);
}
// The cut is open as far as the saw. Bark, pith, the irregular annual
// rings and even the two cut cheeks terminate at the same plane.
function yardLog(k,L,r,seed,kerf=false){
 if(!k.detail){timber(k,L,r,seed);return}
 const near=k.detail===2,N=near?14:5;
 const notch=kerf?-.265:-L/2, ends=[-L/2,L/2];
 for(const side of hands){
  const g=y=>!kerf?0:y>notch?0:.009+.011*(notch-y)/(notch+L/2);
  const P=(a,y,t=1,extra=0)=>{
   const v=a*PI/N-half,R=(r*(1-.044*(.5+y/L))+extra)*(1+.014*sin(v*3+seed)+.01*side*cos(v*6+seed)*cos(v)),
    spread=sin(v*2+.2*seed)*.023+cos(v*5+seed)*.013,
    q=t+spread*t*(1-t);
   return [side*(g(y)+q*(R*cos(v)-g(y)*min(1,cos(v)*8))),y,q*R*sin(v)+(.035*r*cos(seed))*(1-t)];
  };
  for(let i=0;i<N;i++){
   const over=i>=N*.38&&i<N*.85;
   const col=pick(over?[pitch,'oak',['wood','#855039'],['wood','#714933']]:[dark,pitch,['wood','#573624']],i*3.12+side+seed);
   for(const [a,b] of kerf?[[-L/2,notch],[notch,L/2]]:[ends]){
    const Q=j=>{const p=P(j,a);if(a===notch&&kerf&&(j===0||j===N))p[0]-=.009*side;return p};
    patch(k,Q(i),P(i,b),P(i+1,b),Q(i+1),col);
    if(!near)continue;
    const y=a+(b-a)*(.12+.593*noise(i*1.89+seed)),z=min(b,y+(.13+noise(i+side*.37)*.375)*(b-a));
    k.face([P(i+.41,y,1,.006),P(i+.62,y+.28*(z-y),1,.021),P(i+.47,z,1,.003)],i%3?'oak':dark);
    if(over)k.face([P(i+.03,a+.015,1,.002),P(i+.39,a+.055,1,.009),P(i+.13,y,1,.005)],i%4===0?honey:dark);
   }
   for(const y of ends){
    const Q=(j,t)=>P(j,y,t);
    if(!near){k.face([Q(0,0),Q(i,1),Q(i+1,1)],millPale);continue}
    const bands=[.147,.265,.374,.51,.636,.741,.827,.906,1];
    let prev=0;
    for(let j=0;j<bands.length;j++){
     const t=bands[j],skin=j===bands.length-1,sap=t>=.74;
     const m=skin?col:sap?millPale:j===0?millHeart:j%2?['wood','#dba065']:['wood','#d7985f'];
     const edge=skin?t:t-.014;
     if(!j)k.face([Q(0,0),Q(i,edge),Q(i+1,edge)],m);
     else k.face([Q(i,prev),Q(i,edge),Q(i+1,edge),Q(i+1,prev)],m);
     if(!skin){
      k.face([Q(i,edge),Q(i,t),Q(i+1,t),Q(i+1,edge)],j%3===0?pitch:honey);
     }
     prev=t;
    }
   }
  }
  if(kerf){
   const x0=P(0,notch,1),x1=P(N,notch,1);
   // The steel plate continues into the uncut round at the leading tooth.
   patch(k,P(0,-L/2),x0,x1,P(N,-L/2),pitch);
   k.face([x0,[0,notch,x0[2]],[0,notch,x1[2]],x1],millHeart);
   for(const j of [0,N]){
    const p=P(j,notch);
    k.face([p,[0,notch,p[2]],P(j?N-1:1,notch)],pitch);
   }
  }
  if(near)for(const y of ends){
   for(let j=0;j<2;j++){
    const a=(.13+j*.417+.223*noise(seed*2+j*3.1+side))*N;
    const Q=(u,t)=>{const p=P(u,y,t);p[1]+=.004*Math.sign(y);return p};
    k.face([Q(a,.323+.238*noise(a)),Q(a,.893),Q(a+.022*N,.911)],pitch);
   }
  }
 }
 if(near)for(const side of hands){
  const h=kerf?.413*r:sin(seed+side)*.267*r;
  forkMark(k,h,side*(L/2+.008),.164*r,(kerf?.473:.573)*r,kerf?millRed:millBlue);
 }
}

// Thin, swept fans: the lip of the trough and the cuttings follow the
// actual slope. Nothing stands proud in the passages between the posts.
function shavingsHeap(k,x,y,w,d,seed){
 const f=k.frame(x,y,0,seed*.713),n=k.detail===2?19:9;
 const G=(x,y,h)=>[x,y,f.g(x,y)+h];
 const P=(j,t=1,h=.015)=>{
  const a=tau*(j%n)/n,q=t*(.71+.26*noise((j%n)*.42+seed));
  return G(w*cos(a)*q,d*sin(a)*q,h);
 };
 for(let i=0;i<n;i++){
  const a=P(i,.47,.088),b=P(i+1,.47,.088),col=i%4?['sandstone','#bc8b49']:['plaster','#c99c5b'];
  f.face([a,b,G(0,0,.131)],col);
  patch(f,a,P(i),P(i+1),b,i%3?['sandstone','#b98243']:['plaster','#c8955b']);
 }
 if(k.detail!==2)return;
 for(let i=0;i<84;i++){
  const a=tau*noise(3.8*i+seed*.51),r=.321+.853*noise(i*1.3+seed);
  const u=w*r*cos(a),v=d*r*sin(a),t=sin(i*6.39),c=cos(i*6.39),L=.031+.109*noise(i*.123),z=max(.018,.153-.154*r);
  f.face([G(u,v,z),G(u-.026*t,v+.026*c,z+.012),G(u+L*c,v+L*t,z+.009)],pick([millPale,honey,millHeart,'cedar','rope'],i+seed));
 }
}
function sawSash(f){
 yardLog(f.frame(0,.142,1.54),5.673,.432,58,true);
 if(!f.detail)return;
 for(const h of [1.006,3.308])f.box(0,-.253,h,1.743,.213,h>2?.159:.087,'oak');
 for(const s of hands){
  f.box(.671*s,-.253,1.031,.115,.177,2.357,millBlue);
  f.box(.782*s,-.253,1.968,.102,.223,1.72,'iron');
  f.box(.921*s,-.053,4.062,.212,.463,.151,'oak');
  for(const t of [-1.894,1.669]){
   f.beam([s*.642,t,1.061],[s*.388,t,1.49],.151,.151,'oak');
   f.box(s*.724,t,.99,.434,.391,.089,soot);
  }
 }
 f.box(0,-.262,1.072,.009,.221,2.263,millIron);
 for(const s of hands)shavingsHeap(f,1.027*s,-.531,.817,1.038,s*7);
 if(f.detail<2)return;
 // One edge of the steel takes the light. The notch is just wide enough
 // for its set, with a wooden wedge in the trailing end to hold it apart.
 for(const s of hands){
  const x=s*.0048;
  f.face([[x,-.179,1.092],[x,-.151,1.092],[x,-.151,3.289],[x,-.179,3.289]],'#d1d3bb');
  f.box(s*.666,-.264,2.105,.139,.209,.174,'brass');
  f.box(s*.657,-.269,3.288,.128,.219,.186,soot);
  f.box(s*.926,-.212,3.837,.222,.346,.211,millBlue);
  f.box(s*.928,-.221,4.254,.231,.403,.245,soot);
  for(const h of [2.188,3.378])f.rod([s*.661,-.401,h],[s*.661,-.133,h],.04,'brass',6);
  for(const t of [-1.894,1.669]){
   f.box(.832*s,t,1.105,.118,.342,.142,millBlue);
   f.post(s*.831,t,1.239,.033,.041,'brass',6);
   f.beam([s*.522,t,1.343],[s*.417,t,1.526],.172,.164,soot);
   f.beam([s*.415,t,1.506],[s*.339,t,1.602],.073,.084,'iron');
   f.rod([.463*s,t-.104,1.425],[.463*s,t+.104,1.425],.047,'brass',7);
  }
  for(let j=0;j<6;j++){
   const t=-2.66+j*1.031;
   f.box(.812*s,t,.805,.026,.099,.129,soot);
   f.rod([.817*s,t,.877],[.849*s,t,.877],.028,millIron,6);
  }
 }
 for(let i=0;i<23;i++){
  const h=1.959+i*.057;
  for(const s of hands)f.face([[s*.0045,-.153,h+.047],[s*.0045,-.153,h],[s*.008,-.122,h-.009]],'iron');
 }
 f.box(0,-.27,3.097,.057,.218,.219,soot);
 f.rod([-.058,-.282,3.219],[.058,-.282,3.219],.039,'brass',7);
 f.box(0,-2.364,1.883,.036,.191,.208,millPale);
 f.box(0,-2.364,2.072,.056,.197,.038,millRed);
 for(let j=0;j<10;j++){
  const t=.092+j*.256,h=1.544+.432*(1-.044*(.5+(t-.142)/5.673))*(1+.014*sin(3*half+58));
  f.face([[-.011,t,h],[.013,t,h],[.004,t+.143,h-.0005]],flax);
 }
}
// The belt and eccentric live outside the saw guides. Two parallel runs
// follow the pitch circles, clear of the log, its dogs and the footpath.
function sawDrive(k,x,h){
 const a=2.321,b=4.37,y=-1.724,R=.498,r=.371;
 const phi=atan2(b-h,a-x),theta=Math.acos((R-r)/hypot(b-h,a-x));
 k.rod([x,y-.17,h],[x,y+.17,h],R,'oak',12);
 k.rod([a,y-.18,b],[a,y+.18,b],r,'oak',12);
 k.rod([a,y-.203,b],[a,.769,b],.103,soot,8);
 for(const s of hands){
  const t=phi+theta*s,c=cos(t),d=sin(t);
  const A=[x+R*c,y,h+R*d],B=[a+r*c,y,b+r*d];
  k.beam(A,B,.235,.044,dark);
  if(k.detail===2){
   k.beam([A[0],y-.121,A[2]],[B[0],y-.121,B[2]],.024,.039,['wood','#aa7d4e']);
  }
  k.box(a,-.361+s*.921,4.178,.387,.233,.228,pitch);
 }
 k.beam([a-.157,.184,b-.146],[a-.041,.184,3.381],.143,.114,honey);
 if(k.detail!==2)return;
 for(const [X,Z,w] of [[a,b,r],[x,h,R]]){
  arc(k,X,y-.196,Z,w,.045,.037,soot,16);
  arc(k,X,y-.202,Z,w-.076,.038,0,honey,16);
  k.rod([X,y-.234,Z],[X,y-.146,Z],w*.424,millBlue,8);
  k.rod([X,y-.267,Z],[X,y-.214,Z],.072,'brass',6);
 }
 k.rod([a,.048,b],[a,.131,b],.261,'iron',11);
 k.rod([a-.157,.091,b-.146],[a-.157,.274,b-.146],.057,'brass',7);
 k.rod([a-.041,.085,3.381],[a-.041,.279,3.381],.053,'brass',7);
 for(let i=0;i<7;i++)k.rod([x,-2.923+i*.122,h],[x,-2.81+i*.122,h],.236,'rope',8);
}

// Purlins run through the trusses. The hipped ends keep real slits of sky
// below the weather boards. All bracing clears the belt and loaded cart.
function millLoft(k){
 for(const s of hands){
  k.box(0,s*4.176,4.552,13.651,.144,.137,millBlue);
  k.box(0,s*.794,8.164,7.964,.165,.164,millBlue);
  k.box(0,s*1.483,6.627,13.066,.231,.251,'oak');
  k.box(0,s*2.566,5.599,13.217,.229,.247,pitch);
  const end=k.frame(s*6.12,0,0,-s*half);
  end.box(0,0,6.343,4.303,.231,.148,millBlue);
  if(!k.detail)continue;
  end.box(0,0,5.318,6.335,.179,.108,pitch);
  for(const d of hands){
   end.beam([0,-.136,5.342],[d*1.747,-.136,6.359],.131,.099,honey);
   end.beam([d*2.723,0,5.03],[d*1.483,0,6.751],.185,.176,'oak');
   end.box(d*1.363,-.055,5.006,.174,.217,1.328,pitch);
  }
  const n=k.detail===2?6:3;
  for(let i=0;i<n;i++){
   const t=i/n;
   end.box(0,-.03,6.489+t*.822,4.007-1.877*t,.121,.645/n,i%2?'cedar':honey);
  }
  end.box(0,-.084,7.315,2.184,.152,.109,millBlue);
  for(let j=0;j<4;j++){
   const x=4.08*j-6.12;
   k.box(x,s*3.533,4.398,.333,.342,.19,millBlue);
   k.beam([x,s*3.398,5.072],[x,s*.982,7.329],.18,.164,'oak');
   if(k.detail===2){
    k.box(x,s*3.55,4.569,.37,.382,.146,'oak');
    k.box(x,s*3.833,4.802,.149,.197,.158,honey);
    k.box(x,s*3.876,4.75,.039,.061,.246,pitch);
    k.rod([x,s*3.681,4.481],[x,s*3.74,4.481],.043,'brass',6);
    k.rod([x,s*3.423,4.493],[x,s*3.32,4.493],.04,'brass',6);
    k.box(x,s*3.535,k.g(x,s*3.535)+.461,.262,.265,.193,millBlue);
   }
  }
  if(k.detail!==2)continue;
  k.box(0,s*4.219,4.646,13.72,.111,.046,['copper','#af6f3c']);
  k.box(0,s*4.216,4.532,13.574,.101,.044,millBlueEdge);
  for(let j=0;j<22;j++){
   const x=(j-10.5)*.574;
   k.beam([x,s*3.436,5.009],[x,s*1.02,7.321],.095,.159,pick([pitch,'oak',['wood','#745137']],j));
   if(j>1&&j<20)k.beam([x,s*1.078,7.289],[x,0,8.413],.099,.127,'oak');
  }
  for(const x of [-6.31,-4.174,-2.04,0,2.04,4.174,6.31]){
   k.box(x,s*4.261,4.521,.084,.06,.226,['verdigris','#4d6255']);
   k.rod([x,s*4.287,4.603],[x,s*4.295,4.603],.022,'brass',5);
  }
  for(const x of [-3.841,-1.952,0,1.952,3.841]){
   k.box(x,s*.898,8.309,.126,.152,.758,pitch);
   k.box(x,s*.929,8.277,.212,.157,.134,honey);
   k.beam([x,s*.923,8.89],[x,s*1.159,9.075],.086,.099,'oak');
  }
  end.box(0,-.144,6.27,4.253,.128,.073,honey);
  end.box(0,-.223,5.624,.562,.09,.857,millBlue);
  forkMark(end,0,-.275,6.062,.443,millPale);
  for(const d of hands){
   end.rod([d*1.379,-.221,6.365],[d*1.379,-.105,6.365],.057,'brass',7);
   end.rod([d*.195,-.284,5.707],[d*.195,-.235,5.707],.024,'brass',6);
   end.beam([d*.396,-.264,5.896],[d*1.418,-.264,6.434],.058,.047,millBlueEdge);
  }
 }
 if(k.detail!==2)return;
 // A block over the outfeed, reeved and belayed on the rear post. Its
 // lower cheek hangs well above the open bay and catches the side light.
 const u=k.frame(4.882,0,0,half);
 u.box(0,0,4.916,7.069,.251,.199,pitch);
 for(const s of hands){
  u.beam([s*3.452,0,5.065],[s*1.486,0,6.681],.17,.201,honey);
  u.rod([.341+s*.167,0,4.91],[.341+s*.167,0,3.016],.021,'rope',6);
  u.box(.341,s*.111,2.816,.408,.081,.422,'oak');
  u.rod([.341,s*.109,3.01],[.341,s*.18,3.01],.061,'brass',7);
  u.box(.341,s*.137,2.702,.077,.041,.318,soot);
 }
 u.rod([.341,-.085,3.016],[.341,.085,3.016],.148,millBlue,9);
 u.box(.341,0,4.859,.519,.317,.218,soot);
 arc(u,.326,-.054,2.597,.163,.047,.086,'iron',13,2.43,7.837);
 drape(k,[4.882,-.479,4.832],[6.103,3.428,3.613],.022,.61,'rope',8);
 const p=k.frame(6.123,3.535,0,0);
 p.box(0,-.201,2.768,.074,.216,.297,honey);
 p.rod([0,-.098,3.604],[0,-.271,2.943],.022,'rope',5);
 for(let j=0;j<4;j++)arc(p,0,-.248-j*.029,2.596-j*.041,.339,.031,.028,'rope',15);
}
// A worn try square and a half-fitted tenon sit beside the plane. The
// chalked fork is the same batch mark visible on the round at the gate.
function joinerTools(f){
 if(!f.detail)return;
 const q=f.frame(.397,.209,1.083,.059);
 q.box(-1.268,0,-.101,.263,.175,.073,millPale);
 q.box(-1.532,0,-.131,.281,.332,.14,honey);
 f.box(0,.39,.48,3.143,.112,.189,millBlue);
 shavingsHeap(f,-.73,-.572,.682,.52,2);
 if(f.detail<2)return;
 const t=f.frame(-1.051,-.131,.949,-.192);
 t.box(-.172,0,0,.091,.431,.057,pitch);
 t.box(.165,.155,.017,.616,.082,.013,millIron);
 for(const s of hands)t.post(-.175,.156*s,.055,.008,.014,'brass',7);
 for(let i=0;i<12;i++)t.box(-.051+i*.042,.129,.03,.004,i%3?.019:.041,.002,soot);
 for(const x of [-1.078,-.836,-.477]){
  q.box(x,.001,.001,.008,.328,.004,flax);
  q.box(x,-.172,-.129,.009,.006,.132,flax);
 }
 for(const s of hands)q.box(-.708,.001,.002,.012,.123,.004,millRed,.762*s);
 q.box(.055,-.173,-.106,.492,.008,.032,millPale);
 forkMark(q,-.207,-.177,-.064,.137,pitch);
 // Flaring forged holdfast with a leather pad against the timber.
 f.post(1.357,-.319,.703,.475,.023,soot,7);
 f.beam([1.357,-.319,1.142],[1.357,.093,1.192],.046,.047,'iron');
 f.beam([1.357,.093,1.192],[1.357,.171,1.096],.046,.053,soot);
 f.box(1.357,.171,1.083,.099,.112,.018,millRed);
 for(const s of hands)f.box(.017,.235*s,.694,3.602,.031,.083,'oak');
 f.box(.01,-.541,.67,3.486,.017,.038,millBlue);
 f.box(.047,0,.368,2.93,.749,.041,'oak');
 for(let i=0;i<4;i++)f.box(.548,.005,.411+i*.076,1.416+i*.22,.247,.076,pick(boards,i),.051*sin(i));
}

// Thick boards, with all the spacer courses directly over the bearers.
// A spare set of planks and stones keeps the unfinished top layers down.
function sawStack(k,L,w,layers){
 k.block(0,0,w+.18,L+.25);
 const bearers=[-.483,-.161,.161,.483],near=k.detail===2;
 for(const t of bearers){
  sill(k,0,t*L,0,w+.169,.232,near?.171:.289,pitch);
  if(near)k.box(0,t*L,.162,w+.196,.247,.127,'oak');
 }
 const top=.289+layers*.144;
 if(!k.detail){k.box(0,0,.282,w,L,layers*.144,'cedar');return}
 const n=near?4:1;
 for(let j=0;j<layers;j++){
  const h=.289+j*.144;
  for(let i=0;i<n;i++){
   const v=(i+.5)/n-.5,seed=j*12.131+i*.394+L,
    x=w*v+.011*(noise(seed)-.5),y=.157*(noise(seed-3)-.5),
    width=w/n-.025,d=L+.124*noise(seed-8);
   k.box(x,y,h,width,d,.106,pick(boards,seed));
   if(!near)continue;
   for(const s of hands){
    const u=y+s*(d/2+.003);
    const end=pick([millPale,millHeart,['wood','#db9f69']],seed+3.997*s);
    panel(k,x,u,h+.003,width-.006,.099,end);
    if((i+j)%3===0){
     k.face([[x-.05,u+s*.003,h+.067],[x-.014,u+s*.003,h+.104],[x+.014,u+s*.003,h+.102]],pitch);
     if(j%2)forkMark(k,x+.089,u+s*.006,h+.047,.111,millBlue);
    }
   }
  }
  if(near)for(const t of bearers)k.box(0,t*L,h+.106,w+.061,.068,.038,pitch);
 }
 if(!near)k.box(0,0,top-.038,w,.912*L,.038,pitch);
 for(const s of hands)k.box(s*(w*.25+.004),0,top,w*.5+.023,L+.288,.092,pick(boards,s*L));
 for(const s of hands){
  const y=s*L*.334;
  k.box(0,y,top+.092,w+.143,.182,.112,pitch);
  if(!near)continue;
  for(const t of hands){
   const x=t*w*(.288+.045*noise(t+.53*s));
   k.ellipsoid(x,y,top+.252,.186,.142,.102,pick(courses,y*t),7,3,x*.39);
   k.box(t*(w*.5+.016),y,top-.186,.031,.089,.39,'iron');
   k.box(t*(w*.5+.031),y,top-.233,.021,.141,.071,soot);
  }
 }
 if(!near)return;
 const b=k.frame(0,0,top+.092);
 // Tarred offcut of canvas on the fresh stack. Its folds tuck beneath
 // the far bearer. The nearer top layer remains open for inspection.
 if(layers===7){
  const Q=(i,s)=>[s*w*.503,L*(-.231-i*.034),.014+.008*sin(i*2)];
  for(let j=0;j<8;j++){
   const col=j===1||j===3?flax:['teal','#496664'];
   patch(b,Q(j,-1),Q(j,1),Q(j+1,1),Q(j+1,-1),col);
   for(const s of hands){
    const D=i=>[s*(w*.5+.044+.016*sin(i)),L*(-.236-i*.033),-.356-.035*sin(i+s)];
    patch(b,Q(j,s),Q(j+1,s),D(j+1),D(j),col);
   }
  }
 }
}
function markedRounds(f){
 logs(f,5.626,4,.287,3);
 if(f.detail!==2)return;
 for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
  const a=i*13.1+j*27.4,r=.287,x=(i*2-3+j)*r,y=.192*(noise(a)-.5),z=.265+r+j*r*1.739;
  for(const s of hands){
   const Y=y+s*(2.835+.169*noise(a+.4));
   if((i+j)%2===0)forkMark(f,x+.038*s,Y,z+.033,.179,s===1?millBlue:millRed);
   else for(let p=0;p<=j;p++)panel(f,x+.053*(p-.5*j),Y,z+.059,.016,.106,flax);
  }
 }
 for(const s of hands){
  for(const t of hands){
   const x=s*1.189,y=t*1.8,h=f.g(x,y)+1.558;
   f.box(x,y,h,.143,.16,.072,soot);
   f.box(x,y,h-.16,.129,.156,.088,millBlue);
   f.rod([x,y-.083,h-.114],[x,y+.083,h-.114],.029,'brass',6);
   f.beam([s*1.162,y,.336],[s*1.036,y,.449],.145,.118,honey);
  }
 }
}
function craneDetails(k){
 if(!k.detail)return;
 for(const s of hands){
  const f=k.frame(0,s*3.166,0,s===1?PI:0);
  f.box(0,-.149,4.743,1.598,.083,.144,millBlue);
  f.box(0,0,5.534,.479,.425,.128,millBlue);
  if(k.detail!==2)continue;
  for(const t of hands){
   f.box(.361*t,0,5.323,.184,.343,.346,soot);
   f.box(1.475*t,0,.625,.149,.256,.224,'iron');
   f.rod([1.475*t,-.154,.732],[1.475*t,.141,.732],.041,'brass',6);
   f.rod([.361*t,-.199,5.448],[.361*t,.197,5.448],.055,'brass',6);
  }
  const y=s*1.773;
  k.box(0,y,5.612,.423,.166,.379,'iron');
  k.box(0,y,5.592,.462,.581,.153,'oak');
  k.rod([-.251,y,5.689],[.251,y,5.689],.061,'brass',6);
 }
}

// The wheel over the joiner's door uses the same pegged spokes as the
// treadwheel opposite. The two steep gables are visible through the mill.
function sawGable(f){
 const z=4.632;
 for(const s of hands){
  f.beam([s*3.338,-.542,3.144],[0,-.542,7.141],.138,.194,millBlue);
  f.beam([s*1.726,-.125,3.237],[s*.559,-.125,z-.483],.139,.176,'oak');
 }
 if(!f.detail)return;
 arc(f,0,-.18,z,.826,.135,.092,pitch,16);
 for(const s of hands){
  f.box(s*.869,-.113,3.211,.143,.167,2.671,pitch);
  f.beam([s*.871,-.104,5.315],[0,-.104,6.595],.121,.187,'oak');
 }
 f.box(0,-.125,5.53,1.96,.23,.128,millBlue);
 f.box(0,-.101,3.692,1.99,.185,.122,'oak');
 if(f.detail!==2)return;
 arc(f,0,-.205,z,.791,.04,0,honey,16);
 arc(f,0,-.198,z,.861,.035,.07,millBlueEdge,16);
 arc(f,0,-.179,z,.487,.032,.051,'brass',16);
 for(let i=0;i<8;i++){
  const a=i*PI/4;
  f.beam([cos(a)*.589,-.166,z+sin(a)*.589],[cos(a)*.802,-.166,z+sin(a)*.802],.073,.06,'oak');
  f.rod([cos(a)*.728,-.208,z+sin(a)*.728],[cos(a)*.728,-.245,z+sin(a)*.728],.039,'brass',6);
 }
 for(let j=-3;j<=3;j++){
  const x=j*.174;
  f.box(x,-.036,5.638,.154,.077,1.168-abs(x)*1.372,j%2?['wood','#956341']:['wood','#a87245']);
 }
 for(const s of hands){
  f.beam([s*3.338,-.623,3.182],[0,-.623,7.18],.054,.05,millPale);
  f.beam([s*3.289,-.626,3.217],[s*3.979,-.626,2.774],.067,.051,honey);
  f.beam([s*3.281,-.547,3.178],[s*3.979,-.547,2.756],.133,.128,millBlue);
  f.box(s*2.394,-.138,3.187,.116,.331,.128,pitch);
  f.beam([s*.909,-.142,3.537],[s*.909,-.356,3.808],.097,.118,honey);
  f.box(s*.908,-.222,3.689,.124,.382,.126,millBlue);
  for(let j=1;j<=5;j++){
   const x=s*j*.576,H=7.137-abs(x)*1.2;
   f.box(x,-.246,H-.079,.137,.533,.138,'oak');
   f.rod([x,-.596,H],[x,-.677,H],.037,'brass',6);
  }
 }
 f.box(0,-.22,3.805,2.183,.449,.058,millBlueEdge);
 f.box(0,-.442,3.741,2.231,.052,.099,millBlue);
 f.box(0,-.447,3.733,2.168,.054,.027,honey);
 f.box(0,-.551,6.875,.121,.168,.483,pitch);
 f.rod([0,-.679,6.994],[0,-.559,6.994],.065,'brass',7);
}
function sawShutters(f,id){
 const h=1.334;
 for(const s of hands){
  const a=.153+.335*noise(id*.263+s*.73);
  const u=f.frame(s*.609,-.074,.008,s*a);
  if(u.detail===1){panel(u,s*.211,-.052,0,.414,h,millBlue);continue}
  u.box(s*.205,0,0,.412,.064,h,millBlue);
  for(const v of [.033,.64,1.261])u.box(s*.208,-.049,v,.438,.056,.066,'oak');
  for(const x of [.035,.372])u.box(s*x,-.042,.054,.057,.037,1.252,millBlueEdge);
  for(let j=0;j<5;j++)u.box(s*.203,-.068,.745+.107*j,.272,.061,.055,millBlueEdge);
  u.beam([s*.077,-.071,.124],[s*.331,-.071,.628],.047,.038,pine);
  for(const z of [.133,1.196]){
   u.box(s*.097,-.079,z,.284,.039,.039,soot);
   u.rod([s*.258,-.089,z+.021],[s*.258,-.116,z+.021],.024,'brass',5);
  }
 }
 if(f.detail===2)for(const s of hands){
  f.box(.45*s,-.171,-.226,.108,.211,.106,pitch);
  f.box(.45*s,-.128,1.49,.109,.291,.12,'oak');
 }
}
function sawHome(k,z){
 for(let j=0;j<4;j++){
  const span=j%2?6.996:6.823;
  const f=k.frame(0,0,z,j*half).frame(0,j%2?-3.4115:-3.498,0);
  if(j%2===0)sawGable(f);
  else f.box(0,-.567,2.726,8.227,.119,.122,millBlue);
  if(!k.detail)continue;
  if(j===1||j===2)for(const s of hands)sawShutters(f.frame(s*span/4,0,.968),j+s*.913);
  if(j%2){
   for(const x of [-3.432,0,3.432]){
    f.box(x,-.274,2.631,.164,.613,.132,pitch);
    f.beam([x,-.097,2.305],[x,-.497,2.693],.125,.123,'oak');
    if(k.detail===2){
     f.box(x,-.153,2.274,.194,.145,.112,millBlue);
     f.rod([x,-.617,2.693],[x,-.552,2.693],.036,'brass',6);
    }
   }
   if(k.detail===2){
    f.box(0,-.601,2.752,8.252,.077,.045,['copper','#ab7441']);
    for(let i=0;i<7;i++)f.box((i-3)*1.271,-.609,2.705,.067,.077,.174,['verdigris','#486658']);
   }
  }
  if(j===0){
   f.box(0,-.877,2.504,2.737,.134,.158,millBlue);
   f.box(0,-.907,2.486,2.772,.105,.045,honey);
   if(k.detail!==2)continue;
   for(let i=-4;i<=4;i++)f.box(i*.299,-.733,2.531,.077,.385,.093,'oak');
   for(const s of hands){
    f.box(s*1.173,-.925,2.469,.091,.071,.212,['verdigris','#465453']);
    f.rod([s*1.173,-.979,2.577],[s*1.173,-.946,2.577],.031,'brass',6);
   }
   forkMark(f,0,-.953,2.589,.183,millPale);
  }
  if(j===2&&k.detail===2){
   // One shallow shade still unrolled, a pair of cords under the lintel.
   const r=f.frame(-span*.25,0,2.342);
   r.rod([-.662,-.276,.182],[.662,-.276,.182],.071,honey,8);
   for(const s of hands){
    r.rod([.541*s,-.254,.184],[.541*s,-.277,-.311],.011,'rope',5);
    r.rod([.638*s,-.276,.182],[.709*s,-.276,.182],.081,millBlue,6);
   }
   for(let i=0;i<5;i++)r.box(0,-.236,.098-i*.088,1.221,.067,.069,i%2?honey:'cedar');
   r.box(0,-.25,-.324,1.283,.094,.081,millBlue);
  }
  if(j===1&&k.detail===2){
   // A wall rack, tucked behind the fence. Two notched blanks are waiting
   // for matching tenons, like the one still held on the bench.
   for(const s of hands){
    f.box(s*.533,-.153,.634,.055,.294,.073,soot);
    f.box(s*.533,-.286,.631,.05,.049,.346,soot);
    f.rod([s*.533,-.327,.942],[s*.533,-.306,.942],.021,'brass',6);
   }
   f.box(0,-.176,.705,1.804,.102,.092,'oak');
   f.box(-.038,-.176,.797,1.961,.114,.111,'cedar');
   f.box(-.038,-.176,.907,1.597,.111,.083,millPale);
   f.box(.831,-.176,.921,.164,.058,.045,honey);
  }
 }
}
function treadwheel(k,R){
 // Tread boards run between two iron-strapped oak wheels, with opposing
 // braces at the shaft.
 const steps=k.detail===2?32:16;
 if(!k.detail){
  arc(k,0,-.474,0,R,.334,0,'oak',16);
  for(let i=0;i<4;i++)k.beam([-R*cos(i*PI/4),-.445,-R*sin(i*PI/4)],[R*cos(i*PI/4),-.445,R*sin(i*PI/4)],.152,.184,'oak');
  return;
 }
 for(const s of hands){
  const y=s*.483;
  arc(k,0,y-.078,0,R,.226,.156,'oak',steps);
  for(let j=0;j<8;j++){
   const a=j*PI/4,sinA=sin(a),cosA=cos(a),end=[cosA*(R-.106),y,sinA*(R-.106)];
   k.beam([0,y,0],end,.169,.224,pitch);
   if(k.detail===2){
    const u=[cosA*R*.69,y,sinA*R*.69];
    for(const t of hands){
     const b=a+t*.246;
     k.beam(u,[(R-.155)*cos(b),y,(R-.155)*sin(b)],.118,.119,honey);
    }
    k.rod([end[0],y-.117,end[2]],[end[0],y+.117,end[2]],.059,'brass',7);
   }
  }
  k.rod([0,y-.243,0],[0,y+.243,0],.383,'oak',10);
  if(k.detail===2){
   arc(k,0,y-.107,0,R-.042,.078,.212,soot,steps);
   arc(k,0,y-.116,0,R-.143,.024,0,'brass',steps);
   k.rod([0,y-.26,0],[0,y+.26,0],.277,'iron',10);
  }
 }
 for(let i=0;i<steps;i++){
  const p=j=>[cos(j*tau/steps)*(R-.149),0,sin(j*tau/steps)*(R-.149)];
  k.beam(p(i),p(i+.982),.978,.163,pick(boards,i+1));
 }
}
function trestleFrame(k,w,h){
 for(const s of hands){
  const x=s*w/2;
  const low=k.g(x,0);
  k.beam([x,0,low-.151],[s*.189,0,h+.212],.286,.282,pitch);
  k.box(x,0,low-.195,.549,.549,.477,ash);
 }
 k.box(0,0,h-.339,1.246,.476,.211,'oak');
 if(k.detail){
  k.box(0,0,h+.187,.938,.492,.181,pitch);
  for(const s of hands){
   k.box(s*.378,0,h-.22,.17,.487,.523,soot);
   if(k.detail===2)k.rod([s*.378,-.268,h],[s*.378,.269,h],.081,'brass',7);
  }
 }
}
// A low bench in the mill's open bay. End-grain plugs, the screw and
// curled shavings are small discoveries on the walk behind the wheel.
function joinersBench(k){
 k.block(0,-.082,3.714,1.368);
 for(const s of hands){
  for(const t of hands){
   const x=1.428*s,y=.345*t,z=k.g(x,y);
   k.box(x,y,z-.128,.17,.161,.924-z,pitch);
  }
  if(k.detail)k.box(s*1.428,0,.315,.148,.793,.153,'oak');
 }
 k.box(0,0,.765,3.619,.957,.182,honey);
 if(!k.detail)return;
 k.box(0,0,.303,3.147,.179,.132,pitch);
 k.box(0,-.471,.644,3.544,.138,.271,'oak');
 k.box(.397,.209,.947,2.291,.341,.136,'cedar',.059);
 k.box(-1.08,-.609,.604,.632,.174,.307,'oak');
 k.rod([-1.08,-.749,.746],[-1.08,-.452,.746],.081,soot,8);
 if(k.detail===2){
  k.rod([-.901,-.704,.531],[-1.261,-.704,.96],.022,'iron',6);
  for(const s of hands)k.ellipsoid(-1.08+s*.18,-.704,.746-s*.215,.053,.048,.051,'brass',6,3);
  for(let i=0;i<14;i++){
   const x=(i-6.5)*.247;
   k.post(x,-.322,.946,.015,.033,pitch,7);
   k.rod([x,-.543,.815],[x,-.556,.815],.027,soot,6);
  }
  // Plane body and its arched grip.
  k.box(.626,.197,1.081,.432,.137,.084,pitch,.055);
  k.box(.741,.187,1.153,.081,.093,.07,soot);
  arc(k,.544,.155,1.153,.091,.025,.072,honey,10,0,PI);
  for(let i=0;i<18;i++){
   const u=-.774+2.365*noise(i*.516),v=-.157+.173*(noise(i+16)-.5);
   const f=k.frame(u,v,.948,tau*noise(i*4));
   const R=.035+.03*noise(i+.55);
   const p=(t,s)=>[(1-.517*t)*R*cos(7.4*t),s*.023+.042*t,R+(1-.517*t)*R*sin(7.4*t)];
   for(let j=0;j<9;j++)f.face([p(j/9,-1),p(j/9,1),p((j+1)/9,1),p((j+1)/9,-1)],i%2?'rope':'#d29e68');
  }
 }
}
function sawmill(k){
 const siding=['shingle','#6a675c'];
 const bench=place(k,-4.381,-.319,half);
 joinersBench(bench);
 joinerTools(bench);
 shed(k.frame(0,0,0,half),7.07,12.24,5.035,3.543,siding,3,1.68,pitch);
 millLoft(k);
 // A raised vented ridge conceals a timber line shaft.
 const vent=k.frame(0,0,8.059,half);
 vent.box(0,0,-.244,1.52,7.879,1.296,'cedar');
 roof(vent,1.676,7.902,.996,.941,smoke,0,.32);
 for(const s of hands){
  gable(vent.frame(0,s*3.951,0,s>0?PI:0),1.676,.996,.941,pitch,honey,0,false);
  if(k.detail){
   vent.box(s*.768,0,.207,.059,7.597,.698,shade);
   for(let i=0;i<4;i++)vent.box(s*.842,0,.261+i*.154,.113,7.606,.064,honey);
  }
 }
 // The log carriage runs at one fixed height on individually bedded sills.
 const frame=k.frame(2.534,-.361,0,half);
 frame.block(0,0,2.389,6.844);
 for(const t of [-2.54,0,2.54])sill(frame,0,t,0,2.311,.312,.668,ash);
 for(const s of hands){
  frame.box(.721*s,0,.65,.254,6.798,.234,'oak');
  frame.box(.721*s,0,.884,.178,6.832,.103,'iron');
  frame.box(.921*s,-.213,.591,.194,.3,3.614,pitch);
 }
 frame.box(0,frame.detail?.152:-.213,4.091,2.319,.149,.176,'oak');
 for(const t of [-1.894,1.669])frame.box(0,t,.963,2.13,.333,.154,'cedar');
 sawSash(frame);
 // The large wheel is outside the bays. Its outer bearing has a stone foot.
 const r=2.36,x=-1.083,h=2.532;
 k.block(x,-4.823,4.887,1.617);
 k.block(x,-5.831,3.767,.477);
 k.block(x,.364,3.436,.539);
 trestleFrame(k.frame(x,-5.831,0),3.17,h);
 trestleFrame(k.frame(x,.364,0),2.887,h);
 k.rod([x,-6.004,h],[x,.81,h],.206,pitch,10);
 treadwheel(k.frame(x,-4.872,h),r);
 if(k.detail){
  k.rod([x,-6.154,h],[x,-5.934,h],.263,'iron',10,.197);
  k.rod([x,-6.187,h],[x,-6.082,h],.12,'brass',8);
  sawDrive(k,x,h);
  for(const s of hands)lamp(k,5.534*s,-3.539,4.475,1.192);
 }
}

function derrick(k){
 // A chained log held over a pair of heavy skids.
 const h=5.661;
 craneDetails(k);
 k.block(0,0,1.14,5.326);
 for(const s of hands){
  const y=s*3.166;
  k.block(0,y,3.826,.692);
  const f=k.frame(0,y,0);
  for(const t of hands){
   const x=t*1.644,z=f.g(x,0);
   f.box(x,0,z-.151,.519,.557,.551,ash);
   f.beam([x,0,z+.247],[t*.344,0,h+.234],.227,.284,pitch);
   if(f.detail){
    f.box(x,0,z+.353,.459,.508,.109,hewn);
    f.box(.407*t,0,h-.069,.361,.408,.117,soot);
   }
  }
  f.box(0,0,4.737,1.592,.254,.178,'oak');
  f.box(0,0,h-.262,1.331,.266,.261,'oak');
  f.box(0,0,.62,3.143,.22,.198,honey);
  if(k.detail){
   f.beam([0,0,4.778],[0,s*.921,h+.082],.156,.208,'oak');
   for(const x of [-.5,.5])f.rod([x,-.158,4.817],[x,.159,4.817],.053,'brass',6);
  }
 }
 k.box(0,0,h-.065,.375,8.33,.282,pitch);
 yardLog(k.frame(0,0,1.379),5.227,.421,3);
 for(const s of hands){
  const y=s*1.773;
  const f=k.frame(0,y,0);
  k.block(0,y,2.313,.38);
  sill(f,0,0,0,2.314,.367,.355,'oak');
  f.rod([0,0,5.72],[0,0,2.553],.043,'rope',6);
  for(const t of hands){
   f.rod([.022*t,0,2.728],[.421*t,0,1.518],.035,'rope',6);
   if(k.detail){
    f.rod([.421*t,0,1.518],[.341*t,0,1.093],.039,'rope',6);
    f.rod([.341*t,0,1.093],[0,0,.923],.039,'rope',6);
   }
  }
  if(k.detail){
   f.rod([-.143,0,2.743],[.143,0,2.743],.232,'oak',10);
   f.rod([-.169,0,2.743],[.169,0,2.743],.083,'brass',7);
   for(const t of hands)f.rod([0,.216*t,5.786],[0,.215*t,2.754],.029,'rope',6);
  }
 }
}
function sawyer(k){
 sawmill(place(k,-14.182,3.561,-1.291));
 const home=place(k,12.727,9.042,1.039);
 const base=house(home,6.823,6.996,{floors:1,rise:4.198,cover:['shingle','#755344'],wall:['plaster','#cab077'],lower:['plaster','#bf9258'],paint:pine,chim:-1,hood:true});
 sawHome(home,base.z);
 derrick(place(k,10.654,-4.463,.471));
 markedRounds(place(k,-13.244,-9.417,-.698));
 sawStack(place(k,5.913,-10.187,-.261),5.715,1.726,7);
 sawStack(place(k,13.796,-5.342,.434),5.286,1.662,9);
 fence(k,7.531,11.808,1.34,5.044,2);
 pot(k,8.216,8.033,1.14,'clay',true);
 track(k,[-3.814,.298],[-8.942,3.622],2.165);
 track(k,[3.715,4.199],[10.212,7.363],1.88,42);
}

// Chapel. The tracery uses the same copper, honey glass and deep blues
// as the civic hall, in a smaller twelve-petal woodland rose.
const chalk=['limestone','#ddc9a8'],wallstone=['sandstone','#bba689'];
const wineGlass=['glass','#bc4133'],lakeGlass=['glass','#269499'],lapis=['glass','#2d518c'];
const foliageRoof=['verdigris','#305e64'];
function rose(k,z,r,n=12){
 if(!k.detail)return;
 const f=k.frame(0,-.039,z);
 disc(f,0,0,0,r,lapis,2*n);
 const close=k.detail===2,N=close?3*n:2*n;
 arc(f,0,-.177,0,r*1.168,.201*r,close?.18:0,chalk,N);
 arc(f,0,-.202,0,r*1.011,.062*r,close?.085:0,'brass',N);
 if(close){
  arc(f,0,-.207,0,r*1.145,.038*r,.052,wallstone,N);
  arc(f,0,-.109,0,r*.715,r*.041,.094,soot,N);
  arc(f,0,-.097,0,r*.362,r*.033,.09,'brass',N);
 }
 const p=(t,d,depth)=>[r*d*sin(t),-depth,r*d*cos(t)];
 for(let i=0;i<n;i++){
  const a=i*tau/n,b=PI/n,s=i%2;
  f.face([p(a,.131,.039),p(a-b*.758,.495,.039),p(a,.704,.039),p(a+b*.758,.495,.039)],s?lakeGlass:wineGlass);
  if(close){
   f.beam(p(a+b,.164,.091),p(a+b,.965,.091),.041,.047,'brass');
   for(const t of hands){
    f.beam(p(a,.663,.074),p(a+t*b*.758,.495,.074),.034,.035,soot);
    f.beam(p(a,.176,.074),p(a+t*b*.758,.495,.074),.035,.036,'brass');
   }
   const [x,,h]=p(a,.831,0);
   disc(f,x,-.036,h,r*.117,s?wineGlass:lakeGlass,10);
   arc(f,x,-.093,h,r*.12,r*.025,.048,'brass',10);
   for(const j of [0,1])f.face([p(a,.214,.081),p(a+(j?1:-1)*b*.263,.454,.081),p(a,.587,.081)],s?'#93c1aa':'#deb454');
   const [X,,Z]=p(a,1.077,0);
   f.rod([X,-.195,Z],[X,-.29,Z],r*.061,'brass',6,r*.028);
  }else f.beam(p(a+b,.176,.079),p(a+b,.958,.079),.045,.045,'brass');
 }
 disc(f,0,-.133,0,.241*r,'brass',n);
 disc(f,0,-.142,0,.189*r,foliageRoof,n);
 if(close){
  for(let i=0;i<n;i++){
   const a=i*tau/n;
   f.face([p(a-.24,.061,.16),p(a,.184,.16),p(a+.24,.061,.16)],'gold');
  }
  f.ellipsoid(0,-.159,0,.089*r,.092*r,.089*r,'brass',8,4);
 }
}
function lancet(k,w,h,small=false){
 if(!k.detail)return;
 const r=w/2,shoulder=h-r,b=small?.113:.172;
 panel(k,0,-.028,0,w,shoulder,lapis);
 disc(k,0,-.029,shoulder,r,lakeGlass,k.detail===2?12:6,0,PI);
 arch(k,0,-.157,shoulder,r,b,.184,small?7:9);
 k.box(0,-.113,-.141,w+b*2+.133,.288,.159,chalk);
 for(const s of hands)k.box(s*(r+b*.5),-.064,0,b,.19,shoulder,hewn);
 if(k.detail!==2)return;
 k.box(0,-.089,0,.062,.094,shoulder,'brass');
 k.box(0,-.109,shoulder-.066,w+.169,.106,.077,hewn);
 for(const s of hands){
  const x=r*.495*s;
  panel(k,x,-.038,.034,r*.91,shoulder-.104,s<0?lakeGlass:wineGlass);
  k.box(s*(r+.003),-.145,0,.046,.044,shoulder,chalk);
  k.box(s*(r+b*.5),-.134,shoulder-.135,b+.095,.252,.146,chalk);
  for(let i=0;i<3;i++){
   const z=shoulder*(i+.5)/3,d=shoulder*.141;
   for(const t of hands)for(const q of hands)
    k.beam([x,-.08,z+t*d],[x+r*.435*q,-.08,z],.027,.026,'brass');
   disc(k,x,-.062,z,r*.116,i%2?'#ceb675':'#82aaa3',6);
  }
 }
 arc(k,0,-.156,shoulder,r,.039,.076,'brass',12,0,PI);
 disc(k,0,-.062,shoulder+.421*r,r*.328,wineGlass,10);
 arc(k,0,-.109,shoulder+.421*r,r*.356,r*.064,0,'brass',10);
}
function buttress(k,h,w=.499){
 k.block(0,-.276,w+.17,.778);
 const g=k.g(0,-.25)-.184;
 k.box(0,-.244,g,w+.157,.721,.952-g,hewn);
 k.box(0,-.203,.92,w,.589,h-.921,wallstone);
 k.box(0,-.246,.872,w+.222,.744,.203,chalk);
 if(k.detail){
  for(const z of [h*.51,h-.284]){
   k.box(0,-.214,z,w+.137,.706,.179,chalk);
   k.box(0,-.233,z+.147,w+.082,.688,.068,hewn);
  }
  k.beam([0,-.559,h-.06],[0,.053,h+.553],w+.134,.196,smoke);
  if(k.detail===2){
   k.box(0,-.486,1.154,w*.552,.083,h-1.546,chalk);
   for(let j=0;j<4;j++)k.box(0,-.543,1.796+j*.634,w*.269,.052,.145,j%2?hewn:foliageRoof);
  }
 }
}
function bell(k){
 const n=k.detail===2?16:8;
 lathe(k,0,0,[[0,.546],[.096,.581,'brass'],[.139,.537,'gold'],[.296,.426,'brass'],
  [.713,.335,'brass'],[.822,.306,'gold'],[.934,.114,'brass'],[.978,.063,'iron']],n);
 k.post(0,0,-.184,.802,.051,'iron',6);
 k.ellipsoid(0,0,-.172,.132,.132,.142,'iron',7,3);
}
function bellTower(k){
 const w=2.94,h=8.809;
 k.block(0,0,w+.485,w+.485);
 sill(k,0,0,0,w+.246,w+.246,1.066,ash);
 k.box(0,0,1.031,w,w,h-.985,wallstone);
 for(const z of [1.009,h-.372,h-.147])k.box(0,0,z,w+.454,w+.454,.199,z===h-.372?hewn:chalk);
 for(const s of hands)for(const t of hands){
  const a=w*.415*s,b=w*.415*t;
  k.box(a,b,h,.38,.38,2.472,chalk);
  if(k.detail){
   k.box(w*.471*s,w*.471*t,1.177,.293,.293,h-1.33,hewn);
   k.box(a,b,h,.534,.534,.319,hewn);
   k.box(a,b,h+1.279,.519,.519,.186,hewn);
   if(k.detail===2)for(let j=0;j<16;j++){
    const z=1.408+j*.412;
    k.box(w*.476*s,w*.476*t,z,j%2?.384:.315,j%2?.315:.384,.387,pick(courses,j));
   }
  }
 }
 for(let i=0;i<4;i++){
  const f=k.frame(0,0,0,i*half).frame(0,-w*.5,0);
  if(k.detail){
   const spring=h+1.449,r=1.047,n=k.detail===2?14:8;
   arc(f,0,-.059,spring,r+.198,.217,.385,hewn,n,0,PI);
   for(let j=0;j<n;j++){
    const a=j*PI/n,b=(j+1)*PI/n;
    const A=[r*cos(a),0,spring+r*sin(a)],B=[r*cos(b),0,spring+r*sin(b)];
    f.face([A,B,[B[0],0,h+2.57],[A[0],0,h+2.57]],chalk);
   }
   if(i!==2)lancet(f.frame(0,0,h-3.619),.721,2.019,true);
   if(i<2){
    const niche=f.frame(0,0,1.531);
    panel(niche,0,-.036,0,1.036,1.104,shade);
    disc(niche,0,-.037,1.104,.518,shade,10,0,PI);
    arch(niche,0,-.146,1.104,.518,.125,.153,9);
    niche.box(0,-.116,-.165,1.536,.363,.184,chalk);
    for(const s of hands)niche.box(.577*s,-.058,0,.137,.18,1.104,hewn);
    if(k.detail===2){
     rose(niche,.996,.367,8);
     for(let j=0;j<5;j++){
      const x=(j-2)*.163,H=.197+.195*noise(j+.042);
      niche.post(x,-.186,.017,H,.047,flax,7);
      niche.ellipsoid(x,-.186,H+.054,.024,.024,.055,'amber',5,3);
     }
    }
   }
   if(k.detail===2&&i!==2){
    for(const s of hands)f.box(s*.709,-.067,h-3.923,.105,.107,2.248,chalk);
    f.box(0,-.069,h-4.067,w+.007,.184,.159,hewn);
    for(let j=-4;j<=4;j++)f.box(.295*j,-.107,h-.578,.177,.124,.233,chalk);
   }
  }
 }
 if(k.detail){
  k.box(0,0,h+1.936,2.767,.248,.254,pitch);
  bell(k.frame(0,0,h+1.011));
 }
 k.box(0,0,h+2.483,w+.441,w+.441,.284,chalk);
 k.box(0,0,h+2.726,w+.59,w+.59,.14,'copper');
 const q=k.frame(0,0,h+2.831);
 lathe(q,0,0,[[0,2.024],[.17,2.063,foliageRoof],[.578,1.478,foliageRoof],[1.053,1.144,foliageRoof],
  [1.211,1.121,'brass'],[3.746,.374,foliageRoof],[4.873,.057,azure]],8,PI/8,[foliageRoof,.051,'brass']);
 pinnacle(q,0,0,4.837,1.374);
 if(k.detail){
  for(const s of hands)for(const t of hands)pinnacle(q,1.299*s,1.299*t,.224,.839);
  if(k.detail===2){
   const f=q.frame(0,0,5.952);
   arc(f,0,-.038,0,.339,.041,.077,'gold',12);
   for(let j=0;j<8;j++){
    const a=j*PI/4;
    f.beam([0,0,0],[.422*sin(a),0,.422*cos(a)],.047,.046,'brass');
   }
  }
 }
}

function chapel(k){
 const w=6.26,d=8.31,base=k.g(0,-d/2),eave=6.117,h=4.107;
 k.block(0,0,w+.357,d+.393);
 sill(k,0,0,base,w+.201,d+.201,.875,ash);
 k.box(0,0,base+.82,w,d,eave-base-.751,wallstone);
 k.box(0,0,base+.851,w+.312,d+.304,.166,chalk);
 k.box(0,0,eave-.319,w+.284,d+.236,.29,hewn);
 roof(k,w,d,eave,h,foliageRoof,0,.513);
 for(const s of hands){
  const end=k.frame(0,d/2*s,0,s>0?PI:0);
  end.face([[-w/2,0,eave],[w/2,0,eave],[0,0,eave+h]],chalk);
  if(k.detail){
   for(const t of hands){
    end.beam([w/2*t,-.076,eave],[0,-.076,eave+h],.212,.212,hewn);
    if(k.detail===2){
     end.beam([w*.481*t,-.135,eave-.073],[0,-.135,eave+h-.228],.083,.114,chalk);
     for(let j=0;j<10;j++)end.box(w*.045*j*t,-.109,eave+h-.393-j*h*.09,.164,.199,.202,hewn);
    }
   }
  }
  const f=k.frame(w/2*s,0,0,s<0?half:-half);
  if(k.detail)for(let j=0;j<3;j++){
   if(s===-1&&j===2)continue;
   const x=s<0?[-2.937,-.564][j]:s*(1-j)*d/3;
   lancet(f.frame(x,0,1.457),1.367,3.679);
   if(k.detail===2)for(let i=-2;i<=2;i++)f.box(x+i*.481,-.104,eave-.526,.238,.233,.244,chalk);
  }
  for(let j=0;j<4;j++){
   if(s<0&&j>1)continue;
   buttress(f.frame(s<0?[-3.997,-1.787][j]:s*d*(.481-j*.321),0,0),4.957);
  }
 }
 const facade=k.frame(0,-d/2,base);
 facade.block(0,-.266,2.877,.464);
 if(k.detail){
  portal(facade,0,-.199,-.026,1.851,blue,true,2.061);
  arch(facade,0,-.249,2.044,1.182,.161,.261,15);
  for(const s of hands){
   const p=facade.frame(1.256*s,-.201,0);
   p.post(0,0,0,2.016,.147,'limestone',8);
   p.post(0,0,1.916,.141,.216,hewn,8);
   p.post(0,0,0,.296,.198,ash,8);
   wallLamp(facade,s*1.71,2.473);
   if(k.detail===2)ivy(facade,2.621*s,-.258,eave-.294,2.71,9*s);
  }
  rose(facade.frame(0,-.121,0),5.479,1.581);
  arc(facade,0,-.271,5.479,2.013,.146,.271,hewn,28);
  if(k.detail===2){
   for(const s of hands){
    for(let j=0;j<6;j++)facade.box(2.148*s,-.098,1.174+j*.719,.146,.168,.635,pick(courses,j));
    facade.box(1.899*s,-.135,3.361,1.234,.224,.103,chalk);
   }
   for(let j=-7;j<=7;j++){
    const t=PI/2+j*.186;
    facade.rod([1.955*cos(t),-.258,5.479+1.955*sin(t)],[1.955*cos(t),-.327,5.479+1.955*sin(t)],.063,'brass',6);
   }
  }
  const g=k.frame(0,d/2,0,PI);
  rose(g,7.285,.758,8);
 }
 for(const s of hands)buttress(facade.frame(s*2.796,0,0),5.318,.434);
 pinnacle(k,0,-d/2-.51,eave+h,.966);
 const apse=k.frame(0,d/2-.163,0);
 apse.circle(0,0,2.649);
 lathe(apse,0,0,[[-.672,2.688],[.93,2.688,ash],[1.059,2.763,chalk],[1.166,2.539,hewn],
  [4.36,2.539,wallstone],[4.534,2.684,chalk],[4.751,2.755,'copper'],[5.084,2.262,foliageRoof],[6.335,0,foliageRoof]],8,PI/8,[foliageRoof,.063,'brass']);
 if(k.detail)for(let i=-2;i<=2;i++){
  const t=i*PI/4;
  lancet(apse.frame(sin(t)*2.35,cos(t)*2.35,1.444,t+PI),.846,2.411,true);
 }
 bellTower(k.frame(-4.103,-2.19,0));
}
// Across the track, a stone ciborium over a spring. The pool, columns,
// and stone seat have independent contacts. The spaces between stay open.
function spring(k){
 k.course?.('monastery');
 fountainSpouts(k,'monastery');
 const r=2.204;
 k.circle(0,0,1.169);
 lathe(k,0,0,[[-.32,.979],[.158,1.149,ash],[.285,.996,hewn],[.713,1.124,wallstone],
  [.807,1.175,chalk],[.878,1.04,chalk],[.681,.94,hewn],[.681,0,'water']],12);
 k.post(0,0,.642,.855,.236,hewn,8,.139);
 k.post(0,0,1.391,.186,.444,chalk,8,.531);
 k.post(0,0,1.58,.013,.441,'water',8);
 for(let i=0;i<6;i++){
  const t=tau*i/6,x=r*cos(t),y=r*sin(t),f=k.frame(x,y,0,-t);
  f.circle(0,0,.312);
  const bottom=f.g(0,0)-.162;
  f.post(0,0,bottom,3.644-bottom,.163,chalk,k.detail?10:6,.133);
  if(k.detail){
   f.post(0,0,bottom,.65,.312,hewn,8,.264);
   f.post(0,0,bottom+.631,.146,.269,'brass',8,.206);
   f.post(0,0,3.019,.164,.215,hewn,8,.264);
   f.post(0,0,3.18,.281,.268,chalk,8,.33);
   const archway=k.frame(0,0,0,half-t-PI/6).frame(0,-r*cos(PI/6),0);
   archway.box(0,0,3.493,r+.106,.317,.261,hewn);
   for(const s of hands)archway.beam([s*1.099,0,2.776],[s*.416,0,3.577],.155,.159,pitch);
   if(k.detail===2){
    archway.box(0,-.074,3.68,r+.182,.328,.119,chalk);
    for(let j=0;j<7;j++){
     const x=.269*(j-3);
     archway.box(x,-.173,3.482,.125,.118,.147,foliageRoof);
    }
    if(i%2===0)ivy(f,-.055,-.154,3.379,1.79,i*4);
   }
  }else f.beam([0,0,3.511],[-r/2,r*sin(PI/3),3.511],.234,.211,pitch);
 }
 const cover=foliageRoof;
 lathe(k,0,0,[[3.503,2.62],[3.718,2.661,'copper'],[3.905,2.468,cover],
  [4.502,1.46,cover],[4.927,.774,cover],[5.414,.434,cover],[5.803,0,'brass']],6,half,[cover,.059,'brass']);
 pinnacle(k,0,0,5.757,1.033);
 if(k.detail){
  for(let i=0;i<6;i++){
   const t=tau*i/6;
   k.beam([r*cos(t),r*sin(t),3.652],[0,0,5.498],.115,.122,pitch);
  }
  k.post(0,0,3.23,2.316,.03,'brass',6);
  lamp(k,0,0,2.817,1.188);
 }
}
function boughs(k){
 chapel(place(k,-11.384,2.257,-1.199));
 spring(place(k,9.821,3.734,.312));
 bench(k,6.598,-3.26,2.324,2.384);
 bench(k,-6.483,9.961,-1.088,2.628);
 pot(k,-5.78,1.732,1.246,azure,true);
 pot(k,-5.959,2.547,.913,'clay',true);
 track(k,[-3.484,-1.588],[-7.627,.69],2.705);
 track(k,[3.683,.852],[8.872,3.121],1.886,9);
}

// The ore crossing. Each tower stands on a closed loading bunker, with
// splayed bents above, a catwalk and a pair of sheaves under the roof.
// All four cable seats and the suspended carriers use the same centreline.
function bunker(k,w,d,left){
 sill(k,0,0,0,w,d,2.82,['basalt','#85776a']);
 k.box(0,0,2.717,w+.202,d+.205,.254,hewn);
 if(!k.detail)return;
 for(let j=0;j<4;j++){
  const span=j%2?d:w,L=j%2?w:d;
  const f=k.frame(0,0,0,j*half).frame(0,-L/2,0);
  if(j===0){
   const z=f.g(0,0)-.057;
   panel(f,0,-.042,z,2.799,2.151,shade);
   panel(f,0,-.054,z,2.49,1.832,'oak');
   for(const s of hands){
    f.box(s*1.341,-.116,z,.194,.214,2.217,pitch);
    f.beam([0,-.131,z+.23],[s*1.235,-.131,z+1.86],.094,.113,honey);
    if(k.detail===2){
     for(let i=0;i<5;i++)f.box(s*(i+.5)*.248,-.061,z,.232,.048,1.892,pick(boards,i));
     f.box(s*.637,-.143,z+.285,1.211,.093,.133,soot);
     f.box(s*.637,-.143,z+1.664,1.211,.093,.122,soot);
     f.rod([s*.199,-.108,z+1.01],[s*.199,-.199,z+1.01],.071,'brass',7);
    }
   }
   f.box(0,-.201,z+2.138,3.294,.359,.272,pitch);
  }else{
   for(const s of hands){
    const a=span*.192*s;
    panel(f,a,-.012,1.366,1.193,.697,shade);
    if(k.detail===2){
     f.box(a,-.078,1.261,1.328,.22,.137,hewn);
     f.box(a,-.091,2.048,1.417,.251,.153,hewn);
     for(let j=-3;j<=3;j++)f.box(a+j*.158,-.057,1.353,.043,.069,.717,'iron');
    }
   }
  }
  if(k.detail===2)for(const s of hands){
   const x=s*(span/2-.253);
   for(let i=0;i<7;i++)f.box(x,-.035,i*.355+.183,i%2?.491:.615,.16,.334,pick(courses,i));
   if((j===3&&left)||(j===1&&!left))wallLamp(f,s*1.801,2.486);
  }
 }
}
function headframe(k,z,left){
 const w=left?5.63:5.304,d=6.062,footX=w*.423,footY=d*.449,deck=z-3.048;
 const frameH=deck-2.809,levels=left?3:2;
 const X=1.849,Y=2.053;
 const p=(s,t,f)=>[s*(footX+(X-footX)*f),t*(footY+(Y-footY)*f),2.839+f*frameH];
 k.block(0,0,w+.242,d+.25);
 bunker(k,w,d,left);
 for(const s of hands)for(const t of hands){
  k.beam(p(s,t,0),p(s,t,1),.354,.361,pitch);
  k.box(X*s,Y*t,deck,.289,.285,4.173,'oak');
  if(k.detail)for(let j=0;j<=levels;j++){
   const a=p(s,t,j/levels);
   if(k.detail===2)k.box(a[0],a[1],a[2]-.131,.417,.424,.216,'iron');
   if(j===levels)continue;
   const b=p(-s,t,(j+1)/levels),c=p(s,-t,(j+1)/levels);
   k.beam(a,b,.171,.208,'oak');
   k.beam(a,c,.174,.21,'oak');
   if(k.detail===2){
    const mid=lerp(a,b,.5);
    k.rod([mid[0],mid[1]-.18,mid[2]],[mid[0],mid[1]+.18,mid[2]],.116,soot,7);
    k.rod([mid[0],mid[1]-.218,mid[2]],[mid[0],mid[1]+.218,mid[2]],.067,'brass',6);
   }
  }
 }
 for(const s of hands){
  if(!k.detail)for(let j=0;j<levels;j++){
   for(const t of hands){
    const a=p(s,t,j/levels),b=p(-s,t,(j+1)/levels);
    k.face([a,b,[b[0],b[1],b[2]+.21],[a[0],a[1],a[2]+.21]],'oak');
   }
  }
  if(k.detail)for(let j=1;j<levels;j++){
   const [x,y,h]=p(1,1,j/levels);
   k.box(0,s*y,h-.08,x*2+.461,.206,.18,pitch);
   k.box(x*s,0,h-.08,.212,2*y+.452,.18,pitch);
  }
  k.box(0,s*Y,deck-.288,5.873,.29,.356,pitch);
  if(k.detail){
   k.beam([s*X,Y,deck+2.934],[s*1.004,Y,deck+3.988],.15,.167,pitch);
   k.beam([s*X,-Y,deck+2.934],[s*1.004,-Y,deck+3.988],.15,.167,pitch);
  }
 }
 k.box(0,0,deck,5.89,5.192,.218,'cedar');
 if(k.detail)for(const s of hands){
  k.box(0,s*2.511,deck+1.174,5.811,.111,.112,'oak');
  k.box(s*2.847,0,deck+1.174,.118,5.076,.114,'oak');
  for(let i=0;i<=(k.detail===2?8:2);i++){
   const t=i/(k.detail===2?8:2)-.5;
   k.box(5.678*t,s*2.511,deck+.15,.088,.087,1.067,pitch);
   if(i)k.box(2.847*s,5.022*t,deck+.15,.083,.088,1.067,pitch);
  }
  if(k.detail===2){
   k.box(0,s*2.511,deck+.682,5.816,.083,.093,pitch);
   k.box(s*2.847,0,deck+.682,.083,5.025,.092,pitch);
  }
 }
 const r=1.111;
 k.rod([0,-2.525,z-r],[0,2.525,z-r],.139,'iron',8);
 for(const s of hands){
  wheel(k.frame(0,s*1.163,z-r),r,12,.238);
  if(k.detail){
   const pulley=k.frame(0,s*1.459,z-r);
   arc(pulley,0,-.048,0,.634,.102,k.detail===2?.106:0,'copper',12);
   for(let j=0;j<3;j++)pulley.beam([-.61*cos(j*PI/3),0,-.61*sin(j*PI/3)],[.61*cos(j*PI/3),0,.61*sin(j*PI/3)],.073,.059,'iron');
  }
  k.box(0,s*Y,z-r-.151,.417,.344,r+.99,pitch);
  if(k.detail)for(const t of hands)k.beam([0,s*Y,z-r],[t*1.351,s*Y,deck+.191],.192,.231,'oak');
 }
 const eave=z+1.041,cover=left?['roof','#93402e']:smoke;
 roof(k,4.346,4.684,eave,1.989,cover,.88,.542);
 for(const s of hands){
  gable(k.frame(0,s*2.342,0,s>0?PI:0),4.346,eave,1.989,'cedar',oxblood,.88,false);
  k.box(0,s*Y,eave-.133,4.416,.324,.235,pitch);
 }
 if(left)pennon(k,0,-1.036,eave+1.982,1.618,'red',.141);
 if(k.detail){
  // The access ladder leans the same amount as the north face.
  for(const s of hands)k.beam([s*.359,footY+.292,2.891],[s*.359,2.679,deck+1.448],.078,.083,'oak');
  const n=ceil((deck-1.512)/.321);
  for(let i=0;i<n;i++){
   const t=(i+.28)/n;
   const y=footY+.292+(2.679-footY-.292)*t,h=2.891+t*(deck-1.443);
   if(k.detail===2)k.box(0,y,h,.777,.068,.076,'iron');
   else panel(k,0,y,h,.777,.076,'iron');
  }
 }
}
function oreBin(k,w,d,h,ore=true){
 // Body with a smaller, reinforced foot and splayed forged side plates.
 const p=(s,t,v)=>[w*s*(.352+.148*v),d*t*(.405+.095*v),h*v];
 const col=['iron','#5d5249'];
 for(const s of hands){
  k.face([p(s,-1,0),p(s,1,0),p(s,1,1),p(s,-1,1)],col);
  k.face([p(-1,s,0),p(1,s,0),p(1,s,1),p(-1,s,1)],['copper','#994b2a']);
  if(k.detail){
   for(const t of hands){
    k.beam(p(s,t,0),p(s,t,1),.071,.071,soot);
    if(k.detail===2)k.beam(p(s*.603,t,0),p(s*.603,t,1),.049,.051,'iron');
   }
   k.box(0,s*d/2,h-.066,w+.12,.111,.101,soot);
   k.box(s*w/2,0,h-.073,.115,d+.103,.105,soot);
  }
 }
 k.box(0,0,-.045,w*.748,d*.884,.126,soot);
 if(ore){
  k.box(0,0,h-.198,w*.945,d*.894,.201,ash);
  if(k.detail===2)for(let i=0;i<13;i++){
   const x=(noise(i)-.5)*w*.747,y=(noise(i+57)-.5)*d*.675;
   const r=.131+.116*noise(i*.76);
   k.ellipsoid(x,y,h+.026,r,r*.94,r*.912,pick([ash,soot,['basalt','#63736a'],'copper'],i*5.06),5,3,i);
  }
 }
}
function cableway(k){
 const a=-11.855,b=11.964,H=13.19,L=10.668;
 headframe(k.frame(a,0,0),H,true);headframe(k.frame(b,0,0),L,false);
 for(const s of hands){
  const y=s*1.163,t=s<0?.377:.768;
  const cable=u=>[a+(b-a)*u,y,H+(L-H)*u-4*1.146*u*(1-u)];
  const n=k.detail===2?24:k.detail?12:6;
  for(let i=0;i<n;i++)k.beam(cable(i/n),cable((i+1)/n),.073,.086,soot);
  const f=k.frame(...cable(t));
  const grade=(L-H-4*1.146*(1-2*t))/(b-a);
  oreBin(f.frame(0,0,-3.082),1.804,1.238,.979,s===-1);
  for(const u of hands){
   f.beam([0,u*.41,-.61],[0,u*.649,-2.518],.089,.091,'iron');
   if(!k.detail)continue;
   const x=u*.317;
   f.rod([x,-.167,.188+x*grade],[x,.167,.188+x*grade],.191,'iron',9);
   f.rod([x,-.219,.188+x*grade],[x,.219,.188+x*grade],.077,'brass',8);
   for(const v of hands){
    f.beam([x,v*.166,.187+x*grade],[0,v*.409,-.636],.079,.073,'iron');
    f.beam([0,v*.663,-2.652],[u*.647,v*.654,-2.111],.086,.082,'brass');
   }
  }
  f.box(0,0,-.703,.131,.894,.151,soot);
  // The haul line rides on the smaller sheave and meets the hanger.
  if(k.detail)for(let i=0;i<n;i++){
   const p=cable(i/n),q=cable((i+1)/n);
   p[1]+=s*.296;q[1]+=s*.296;p[2]-=.477;q[2]-=.477;
   k.beam(p,q,.046,.043,'iron');
  }
 }
}

function mineTrack(k,L,loaded){
 // The rails follow the grade beyond the bunker. Each cross-tie is
 // embedded, so the visitor can step between trucks and around the line.
 for(const s of hands){
  const x=.689*s;
  if(k.detail){
   const n=6;
   for(let i=0;i<n;i++){
    const p=u=>[x,L*u,k.g(x,L*u)+.074];
    k.beam(p(i/n),p((i+1)/n),.084,.092,'iron');
   }
  }
 }
 if(k.detail===2)for(let j=0;j<13;j++){
  const y=L*(j+.32)/13;
  k.beam([-1.023,y,k.g(-1.023,y)-.061],[1.023,y,k.g(1.023,y)-.061],.195,.186,pick(boards,j*7));
  for(const s of hands)k.post(.788*s,y,k.g(.788*s,y)+.032,.043,.043,'iron',6);
 }
 const v=loaded?.364:.671;
 const c=place(k,0,v*L,half);
 c.block(0,0,2.276,1.812);
 c.box(0,0,.417,2.167,1.622,.181,pitch);
 for(const s of hands){
  if(!k.detail){c.box(s*.684,0,.085,.412,1.489,.374,soot);continue}
  c.rod([s*.684,-.847,.352],[s*.684,.847,.352],.073,soot,6);
  for(const t of hands){
   const x=.684*s,y=t*.686;
   c.rod([x,y-.067,.357],[x,y+.067,.357],.283,'iron',k.detail?10:6);
   if(k.detail===2)c.rod([x,y-.136,.357],[x,y+.136,.357],.116,'brass',8);
  }
 }
 oreBin(c.frame(0,0,.613),2.016,1.482,.965,loaded);
}
function trestle(k){
 const q=k.frame(0,1.092,0,-.108);
 cableway(q);
 mineTrack(q.frame(-11.855,-12.622,0),9.527,true);
 mineTrack(q.frame(11.964,-10.792,0),7.664,false);
 const hut=place(q,-10.621,8.31,-1.368);
 house(hut,6.887,5.754,{floors:1,rise:2.996,cover:smoke,lower:['sandstone','#a59277'],wall:['plaster','#bb915e'],paint:oxblood,across:true,chim:-1});
 const yard=place(q,12.809,7.345,.127);
 lumber(yard,5.184,2.211,6);
 logs(place(q,9.249,6.361,-.096),4.163,3,.29,2);
 fence(q,-7.28,-7.872,1.117,5.421,3);
 fence(q,7.864,-5.323,-1.526,6.798,3);
 track(q,[-3.8,3.823],[-8.113,7.42],1.968);
}

// At the pass the gardener winters the tender plants under a ribbed crown
// of blue glass. The dome and the sash fronts share the same ten facets.
function glasshouse(k){
 const sides=10,r=3.023,d=r*cos(PI/sides),span=2*r*sin(PI/sides),eave=4.329;
 const copper=['verdigris','#336965'],glaze=['glass','#50858a'];
 k.circle(0,0,r+.11);
 lathe(k,0,0,[[-.747,r+.042],[.736,r+.042,wallstone],[.821,r+.118,chalk],[.952,r+.078,hewn],
  [1.034,r,copper],[4.113,r,glaze],[4.21,r+.143,'brass'],[eave,r+.206,copper]],sides,0);
 const profile=[[eave,r+.206],[4.457,r+.218,copper],[4.691,r+.087,copper],
  [5.218,2.918,glaze],[5.881,2.541,glaze],[6.381,1.982,glaze],[6.781,1.281,glaze],
  [6.978,.738,copper],[7.121,.736,'brass']];
 lathe(k,0,0,profile,sides,0,[glaze,.079,copper]);
 if(k.detail){
  for(let i=0;i<sides;i++){
   const t=(i+.5)*tau/sides;
   const f=k.frame(d*sin(t),d*cos(t),0,t+PI);
   f.box(-span/2,-.012,.95,.139,.15,3.232,copper);
   f.box(0,-.028,2.973,span,.104,.102,copper);
   const entry=i===2;
   if(entry)portal(f,0,-.157,f.g(0,0)-.043,1.287,pine,false,1.942);
   else f.box(0,-.046,.988,.067,.083,2.011,pine);
   if(k.detail===2){
    for(const s of hands){
     if(!entry)f.box(s*span*.231,-.033,1.028,.033,.058,1.927,'brass');
     for(const sign of hands)f.beam([span*.434*s,-.062,3.587],[0,-.061,3.586+sign*.451],.044,.047,copper);
    }
    f.box(0,-.032,3.105,span,.083,.036,'brass');
    if(!entry){
     f.box(0,-.045,1.853,span,.086,.041,copper);
     for(const s of hands)f.box(s*.627,-.079,.222,.153,.132,.464,hewn);
    }
    f.box(-span/2,-.042,1.071,.181,.153,.164,'brass');
    f.box(-span/2,-.055,3.864,.18,.179,.223,'brass');
    disc(f,0,-.078,3.587,.207,foliageRoof,8);
    arc(f,0,-.124,3.587,.219,.044,.063,'brass',8);
    f.rod([0,-.115,3.587],[0,-.194,3.587],.097,'gold',6,.035);
    if((i+1)%3===0)ivy(f,-.762,-.151,4.205,2.148,i*2);
    for(const [z,R] of profile.slice(2,-1))k.beam([R*sin(t-PI/sides),R*cos(t-PI/sides),z],
     [R*sin(t+PI/sides),R*cos(t+PI/sides),z],.051,.062,copper);
   }
  }
 }
 const crown=k.frame(0,0,7.031);
 crown.post(0,0,0,.765,.633,shade,10);
 for(let i=0;i<sides;i++){
  const t=i*tau/sides;
  if(k.detail)crown.post(.654*sin(t),.654*cos(t),0,.84,.052,'brass',5);
 }
 lathe(crown,0,0,[[.744,.605],[.836,.88,'brass'],[1.041,.688,copper],[1.43,.314,copper],[2.191,.039,copper]],10,0,[copper,.033,'brass']);
 pinnacle(crown,0,0,2.143,.821);
}
const herbs=[
 [['leaves','#53745e'],'#8d69ad','#b49bd1'],[['leaves','#849444'],'#e8ad3d','#fbd276'],
 [['leaves','#4a7448'],'#af4338','#de754a'],[['leaves','#5d805d'],'#f1d791','#f7e9bd']
];
function herbBed(k,length,type,seed){
 const w=1.32,h=.389,colors=herbs[type];
 k.block(0,0,w+.062,length+.087);
 sill(k,0,0,0,w,length,h,ash);
 if(k.detail){
  k.box(0,0,h-.044,w-.137,length-.173,.093,dark);
  for(const s of hands){
   k.box(0,s*(length/2-.069),h-.079,w+.068,.192,.185,hewn);
   if(k.detail===2){
    const n=ceil(length/.54);
    for(let i=0;i<n;i++){
     const y=length*((i+.5)/n-.5);
     k.box(s*(w/2-.059),y,h-.274,.217,length/n-.018,.364+.037*noise(i+seed),pick(courses,i+seed));
    }
   }else k.box(s*(w/2-.06),0,h-.113,.191,length,.211,hewn);
  }
 }
 if(k.detail===0){
  k.box(0,0,h-.043,.937,length-.12,.343,colors[0]);return;
 }
 const steps=ceil(length/.62);
 for(let i=0;i<steps;i++){
  const y=length*((i+.5)/steps-.5);
  k.ellipsoid(0,y,h+.209,.545,.453,.286,colors[0],6,3,.224*sin(i));
  if(k.detail===1){
   k.ellipsoid(.083*sin(i),y,h+.448,.341,.331,.137,colors[1],5,3);
   continue;
  }
  for(let j=0;j<8;j++){
   const u=seed+i*7.61+j*1.556,x=((j%4)-1.5)*.232+.123*(noise(u)-.5);
   const Y=y+(j<4?.164:-.131)+.095*(noise(u+3)-.5),H=.319+.371*noise(u+81);
   const bloom=colors[1+(j%2)];
   sprig(k,x,Y,h+.139,H,.204,u,type?bloom:null,7);
   if(!type){
    const a=x+.151*(noise(u+41)-.5),b=Y+.151*(noise(u-21)-.5);
    const stem=h+H+.056;
    // Tiers of bracts break up the silhouette, with pale new buds on top.
    lathe(k,a,b,[[stem,.018],[stem+.048,.057,'#695184'],[stem+.13,.041,bloom],
     [stem+.18,.046,colors[1]],[stem+.248,0,colors[2]]],4,u);
   }
  }
 }
}
function braid(k,x,y,z,n,seed){
 const [leaf,bloom,other]=herbs[n];
 const f=k.frame(x,y,z);
 if(!k.detail)return;
 f.rod([0,0,0],[0,0,-.321],.024,'rope',5);
 f.post(0,0,-.719,.513,.174,leaf,6,.021);
 if(k.detail===1){
  f.post(0,0,-.833,.185,.088,bloom,5,.173);return;
 }
 f.post(0,0,-.339,.067,.081,'rope',6,.076);
 for(let i=0;i<9;i++){
  const t=i*tau/9,h=.675+.211*noise(seed+i);
  const X=.174*cos(t),Y=.174*sin(t);
  f.face([[0,0,-.266],[X,Y,-.692],[X*.669+.087*sin(t),Y*.669-.087*cos(t),-.733]],pick(foliage,seed+i*14));
  f.face([[0,0,-.269],[X,Y,-.695],[X*1.25-.06*sin(t),Y*1.25+.06*cos(t),-.848]],leaf);
  f.post(X,Y,-h,.189,.023,i%2?bloom:other,4,.071);
 }
}
function still(k){
 const body=[[0,.223],[.083,.339,soot],[.34,.433,'copper'],[.586,.389,'copper'],[.716,.247,'copper'],
  [.768,.237,'brass'],[.808,.351,'brass'],[.924,.319,'copper'],[1.025,.152,'copper'],[1.152,.082,'brass'],[1.177,0,'brass']];
 lathe(k,0,0,body,k.detail===2?14:8);
 k.rod([.162,0,.978],[1.107,0,.784],.073,'copper',7,.045);
 k.rod([1.107,0,.784],[1.152,0,.513],.047,'copper',7,.037);
 const jug=[[0,.13],[.046,.167,'clay'],[.194,.203,blue],[.313,.121,blue],[.418,.087,'clay'],[.433,.12,'clay'],[.438,.079,'clay'],[.389,0,shade]];
 lathe(k,1.151,0,jug,9);
 if(k.detail===2){
  for(const s of hands){
   k.rod([s*.319,0,.483],[s*.534,0,.563],.036,'brass',6);
   k.rod([s*.523,0,.546],[s*.312,0,.655],.031,'brass',6);
  }
  for(let i=0;i<6;i++){
   const x=-.493-(i%3)*.243,y=(i<3?.113:-.137);
   const color=i%3?lakeGlass:wineGlass;
   lathe(k,x,y,[[0,.071],[.24,.088,color],[.294,.052,color],[.364,.045,color],[.382,.055,'brass'],[.399,0,honey]],7);
  }
 }
}

function dryingHouse(k){
 const w=5.966,d=3.487,h=3.165;
 for(const s of hands)for(const t of hands){
  const x=s*w/2,y=t*d/2;
  foot(k,x,y,h,.202,pitch);
  if(k.detail){
   k.beam([x,y,h-.751],[s*(w/2-.671),y,h-.15],.138,.144,'oak');
   k.beam([x,y,h-.688],[x,t*(d/2-.601),h-.177],.128,.134,'oak');
  }
 }
 for(const s of hands){
  k.box(0,s*d/2,h-.167,w+.489,.238,.225,pitch);
  k.box(s*w/2,0,h-.172,.257,d+.357,.234,'oak');
 }
 // Scalloped linen is laced over the high centre pole and the two eaves.
 const p=(i,t)=>[i*(w+.56)/11-(w+.56)/2,t*(d/2+.296),h+.896-.843*abs(t)-.189*sin(PI*abs(t))];
 const n=k.detail===2?5:1;
 for(let i=0;i<11;i++)for(const s of hands){
  const m=i%2?flax:['linen','#4d775e'];
  for(let j=0;j<n;j++)k.face([p(i,s*j/n),p(i+1,s*j/n),p(i+1,s*(j+1)/n),p(i,s*(j+1)/n)],m);
  if(k.detail){
   const [a,y,z]=p(i,s),x=a+(w+.56)/22;
   panel(k,x,y,z-.147,(w+.56)/11,.147,m);
   if(k.detail===2)disc(k,x,y,z-.147,(w+.56)/22,m,7,PI,tau);
  }
 }
 k.box(0,0,h+.744,w+.741,.173,.154,pitch);
 for(const s of hands){
  k.box(w/2*s,0,h,.155,.13,.873,'oak');
  for(const t of hands)k.beam([w/2*s,0,h+.714],[w/2*s,t*d/2,h-.075],.134,.15,'oak');
  if(k.detail)ivy(k,w/2*s,-d/2-.14,h,1.406,s*4);
 }
 k.block(0,.733,4.98,1.167);
 k.box(0,.733,.834,4.981,1.168,.13,'cedar');
 for(const t of hands)for(const s of hands)foot(k,2.238*s,.733+.428*t,.854,.172,pitch,false);
 for(let i=0;i<9;i++)braid(k,-2.168+i*.537,-d/2,3.051,i%4,31+i*.793);
 if(k.detail)still(k.frame(.521,.638,.963));
 if(k.detail===2){
  const p=k.frame(-1.434,.592,.964);
  lathe(p,0,0,[[0,.236],[.089,.291,ash],[.143,.274,hewn],[.471,.369,chalk],[.507,.306,hewn],[.126,0,ash]],10);
  p.rod([0,0,.225],[.457,-.073,.773],.082,'oak',7,.053);
  spray(k,-1.903,1.117,1.014,.836,9);
 }
 pot(k,2.338,-.336,1.212,'clay',true);
 pot(k,1.413,-.545,.916,azure);
}
function heath(k){
 const home=place(k,-11.616,-3.918,-1.644);
 const {eave}=house(home,6.893,6.11,{cover:['roof','#924b35'],wall:wash,lower:['plaster','#deb578'],
  floors:1,across:true,paint:pine,chim:1,hood:false,rise:3.538,hip:1.132});
 dormer(home.frame(0,-2.912,eave+.194),2.329,1.457,1.361,pine,smoke);
 canopy(home.frame(0,-3.051,0),4.843,3.014,1.271,.488,'green',true);
 glasshouse(place(k,-11.159,3.737,.058));
 dryingHouse(place(k,11.992,2.219,1.813));
 herbBed(place(k,-6.937,6.34,.113),4.386,0,2.942);
 herbBed(place(k,-6.316,-6.145,-.156),3.586,2,3.171);
 herbBed(place(k,6.39,4.252,.077),4.297,1,8.018);
 herbBed(place(k,6.181,-3.611,-.117),4.404,0,4.5);
 herbBed(place(k,9.413,-5.611,.124),4.355,3,1.25);
 bench(k,-9.72,9.57,0,2.634);
 fence(k,-11.236,10.659,-.041,5.946,3,1.116,pine);
 fence(k,10.717,-9.21,-.271,6.159,3,.943);
 pot(k,-8.113,-1.691,1.074,azure,true);
 pot(k,-8.412,-.819,.834,'clay');
 track(k,[-3.491,-2.516],[-8.445,-3.464],1.741,6);
 track(k,[3.39,.231],[10.386,1.735],1.773,34);
}

// Visitor positions use the road bearings in the west survey.
export const west=[
 {id:'inlet',name:'小湖の舟小屋',x:-655,y:253,yaw:2.79525,radius:21,view:[-1.87,-19.83,.01,.183],
  note:'帆を張った舟と修理小屋の間から、坂の下に西の小湖が見える。',build:inlet},
 {id:'cooper',name:'樽職人の庭',x:-511,y:416,yaw:-.34986,radius:21,view:[0,-17.369,-.078,.139],
 note:'小湖へ下る分かれ道。荷車の向かいには、職人の背丈を越す大樽が並ぶ。',build:cooper},
 {id:'postern',name:'森の馬継ぎ場',x:-734,y:820,yaw:-.46401,radius:26,view:[.064,-22.146,-.082,.143],
 note:'赤い旗の宿を目印に。厩の向かいでは、次の馬が水桶のそばで待っている。',build:relay},
 {id:'sawyer',name:'木挽きの工房',x:-874,y:1424,yaw:-.84101,radius:24,view:[-1.172,-12.535,-.348,.176],
 note:'木挽き小屋の軒先に大きな踏み車がある。道の右手に、丸太を吊るした櫓が立つ。',build:sawyer},
 {id:'boughs',name:'森の小礼拝堂',x:-1050,y:1590,yaw:.23262,radius:20,view:[1.254,-15.77,-.608,.327],
 note:'十二枚の花びらをかたどった薔薇窓。街道を挟んだ泉の東屋から見上げると、鐘楼まで見渡せる。',build:boughs},
 {id:'trestle',name:'坑夫の索道',x:-1127,y:1810,yaw:-.05579,radius:22,view:[3.697,-21.278,-.163,.297],
 note:'頭上の索道をたどると、二つの櫓の下で、鉱石を積んだトロッコと空の一台が待っている。',build:trestle},
 {id:'heath',name:'峠の薬草園',x:-556,y:2394,yaw:1.44984,radius:19,view:[-.772,13.672,-2.498,.204],
 note:'硝子の丸屋根の足もとに、香りの違う薬草がひと畝ずつ。向かいの天幕では、摘みたての花を束ねて干している。',build:heath}
];

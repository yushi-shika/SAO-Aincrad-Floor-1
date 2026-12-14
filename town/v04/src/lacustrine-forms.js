// Small botanical meshes in metres. Angular cuts, curling rims and paired
// blades read at eye height without alpha cards or downloaded textures.
import {random} from './lacustrine-survey.js';
const {PI,sin,cos,min,max,hypot}=Math,tau=2*PI;
const polar=(p,a,r,z=0)=>[p[0]+r*cos(a),p[1]+r*sin(a),p[2]+z];
const step=(p,q,t)=>p.map((v,i)=>v+t*(q[i]-v));
const shift=(p,dx,dy,dz)=>[p[0]+dx,p[1]+dy,p[2]+dz];
const unit=(x,y,z)=>{const r=1/(hypot(x,y,z)||1);return [x*r,y*r,z*r]};
const clamp=x=>min(255,max(0,x));
function drawing(){
 const points=[],ink=[],surface=[],index=[];
 function vertex(p,c,k,u=0,v=0,lum=1){
  const j=points.length/3;
  points.push(...p);ink.push(clamp((c>>16&255)*lum),clamp((c>>8&255)*lum),clamp((c&255)*lum));
  surface.push(u,v,k);return j;
 }
 function quad(a,b,c,d){index.push(a,b,c,a,c,d)}
 function triangle(a,b,c,tint,k,gloss=1){
  index.push(vertex(a,tint,k,-1,0,.81*gloss),vertex(b,tint,k,1,0,gloss),vertex(c,tint,k,0,1,gloss));
 }
 function tube(path,radii,n,tint,k,cap=false){
  const base=points.length/3;
  let u;
  for(let j=0;j<path.length;j++){
   const p=path[j],a=path[max(0,j-1)],b=path[min(path.length-1,j+1)];
   const [x,y,z]=unit(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
   // Parallel-transport a seam along each twisting root, including the
   // almost-vertical segments at the exposed crown.
   if(!u)u=Math.abs(z)>.86?[1,0,0]:[0,0,1];
   const [i,l,m]=unit(y*u[2]-z*u[1],z*u[0]-x*u[2],x*u[1]-y*u[0]);
   u=[l*z-m*y,m*x-i*z,i*y-l*x];
   for(let s=0;s<n;s++){
    const phi=tau*s/n,r=radii[j],w=r*cos(phi),h=r*sin(phi);
    const pos=shift(p,w*u[0]+h*i,w*u[1]+h*l,w*u[2]+h*m);
    const v=vertex(pos,tint,k,s/n,j/(path.length-1),.912+.127*j/(path.length-1)+.064*sin(13.7*s));
    if(!j)continue;
    const e=s===0?v+n-1:v-1;quad(e-n,v-n,v,e);
   }
  }
  if(cap){
   const end=base+n*(path.length-1);
   for(let i=2;i<n;i++)index.push(end,end+i-1,end+i);
  }
 }
 // One continuous leaf, folded along its midrib in the foreground. The
 // width and pitch at each knot control both the cup and the drooping tip.
 function leaf(path,width,angle,turn,tint,k,crease=0,light=1){
  const ends=path.length-1;
  for(let j=0;j<=ends;j++){
   const f=j/ends,a=angle+turn*f,w=width[j],p=path[j];
   const intensity=light*(.78+.28*Math.sqrt(f));
   const left=vertex(polar(p,a,-w),tint,k,-1,f,intensity);
   if(crease)vertex(shift(p,0,0,w*crease),tint,k,0,f,intensity*1.085);
   vertex(polar(p,a,w),tint,k,1,f,intensity*.918);
   if(!j)continue;
   if(crease){
    quad(left-3,left-2,left+1,left);
    quad(left-2,left-1,left+2,left+1);
   }else quad(left-2,left-1,left+1,left);
  }
 }
 function strip(p,a,r,h,w,drop,tint,k,detail,twist=.38){
  const b=a+PI/2-twist*.31;
  if(!detail){
   const c=polar(p,a,r,h-drop),m=polar(p,a,r*.35,h*.58-drop*.06);
   return leaf([p,m,c],[w*.39,w,.001],b,twist,tint,k);
  }
  const line=[p,polar(p,a,.118*r,h*.362),polar(p,a,.399*r,h*.715-.065*drop),
    polar(p,a,.743*r,h*.95-.38*drop),polar(p,a,r,h-drop)];
  leaf(line,[.53*w,w,.91*w,.52*w,.0007],b,twist,tint,k,-.32);
 }
 return {vertex,quad,triangle,tube,leaf,strip,index,points,ink,surface};
}

// Surface index: 0 strap, 1 culm, 2 ear, 3 silky awn, 4 petal, 5 pad,
// 6 bark, 7 exposed wood, 8 pollen head, 9 litter, 10 dragonfly, 11 wing,
// 12 willow bark, 13 willow leaf, 14 catkin.
const greens=[0x456a37,0x687e3d,0x889746,0x7c8e3f,0x808448,0x4f7739,0x4e6941];
function sheaf(g,kind,lod){
 const full=lod===0,far=lod===2,rand=random(7747+kind.length*79+kind.charCodeAt(0));
 const typha=kind==='typha',umbel=kind==='sedge',low=kind==='flag'||kind==='iris';
 const blades=low?16:umbel?9:typha?14:12;
 for(let j=0;j<blades;j++){
  const a=j*2.4+rand()*.416,r=.016+rand()*.116,h=(low?.047:.35)+.513*rand();
  const origin=[r*cos(a),r*sin(a),-.074];
  const width=(.013+.017*rand())*(low?1.18:1);
  const reach=(.17+rand()*.26)*(low?1.13:1);
  const rise=(low?.39+h:h)*(umbel?.579:1);
  const drop=(low?.11:.039)+rand()**2*.251;
  const green=j%11===8?0xc4a669:greens[j%greens.length],twist=rand()-.48;
  if(far){
   if(j<7)g.triangle(polar(origin,a+1.57,-width*1.17),polar(origin,a+1.57,width*1.17),polar(origin,a,reach*.84,rise-drop*.53),green,0);
  }else if(full||j<10)g.strip(origin,a,reach,rise,width*(full?1:1.2),drop,green,0,full,twist);
 }
 if(low)return;
 for(let j=0;j<(umbel?3:typha?2:4);j++){
  const a=j*2.399+rand(),x=.021+rand()*.17,s=.114+rand()*.101;
  const foot=[x*cos(a),x*sin(a),-.083],h=.74+rand()*.274;
  const hub=polar(foot,a,s*(umbel?.94:.87),h);
  const tip=polar(hub,a,s*.44,.151);
  const green=j%2?0x8d994a:0x788537;
  // Consume the whole seedhead now. Dropping an awn at a distance must
  // not change the direction or height of any following stem.
  const seeds=Array.from({length:umbel?42:typha?0:13},rand);
  if(far){
   if(j>=2)continue;
   g.triangle(polar(foot,a,.019),polar(foot,a,-.019),hub,green,1);
   if(umbel){
    for(let i=0;i<7;i++){
     const phi=i*.898;
     g.triangle(hub,polar(hub,phi,.132,.061+.014*cos(i)),polar(hub,phi+.143,.173,.036+.023*sin(i)),0x8d9742,3);
    }
   }else{
    const w=typha?.031:.057;
    g.leaf([hub,tip],[w,w*.66],a+1.077,.05,typha?0x6b4025:0xcda969,typha?2:3);
   }
   continue;
  }
  const joint=polar(foot,a,s*.39,h*.557);
  if(full)g.tube([foot,joint,hub],[.012,.009,.006],4,green,1);
  else g.leaf([foot,hub],[.014,.008],a+1.57,.16,green,1);
  if(umbel){
   // An open crown of arching rays and smaller seedlets. The unequal
   // lengths keep the center hollow against a bright reflection.
   for(let i=0;i<(full?21:11);i++){
    const phi=i*2.399+.73*j,d=.081+.126*seeds[2*i],pitch=.143*seeds[2*i+1];
    const b=polar(hub,phi,d*.47,.066+pitch*.63),end=polar(hub,phi,d,pitch-.071);
    const tint=i%4?0x84963e:0x698235;
    if(full){
     g.leaf([hub,b,end],[.0075,.0049,.0017],phi+1.54,.38,tint,0);
     if(i%2)g.triangle(polar(end,phi-.92,.023,.009),polar(end,phi+.87,.017,-.002),polar(end,phi,.053,.021),0xbe9b4c,3);
    }else{
     g.leaf([hub,b,end],[.009,.008,.001],phi+1.54,.32,tint,0);
    }
   }
   if(full)for(let i=0;i<5;i++)g.strip(hub,i*1.257+.191,.268,.061,.011,.107,0x76903e,0,false);
  }else if(typha){
   const color=j?0x855132:0x673722;
   if(full){
    g.tube([hub,step(hub,tip,.087),step(hub,tip,.927),tip],[.009,.023,.022,.011],7,color,2,true);
    g.tube([tip,polar(tip,a,.018,.045)],[.004,.001],4,0xc19e56,3);
   }else g.tube([hub,tip],[.024,.022],4,color,2);
  }else{
   const top=polar(tip,a,.124,.045);
   g.leaf([hub,tip,top],[.006,.004,.0008],a+.5,.15,0xb8a261,1);
   if(full)g.strip(joint,a+.9,.34,.263,.017,.126,0x86964e,0,false);
   for(let i=0;i<(full?13:6);i++){
    const theta=i*2.399+a,v=i/(full?14:7),p=step(hub,top,v*.91);
    const x=polar(p,theta,.052*(1.-v*.79),.059+.041*seeds[i]);
    const end=polar(x,a,.043,.016-.045*v);
    const col=[0xe2be7d,0xdfc88f,0xb38656,0xebd5a7][i%4];
    if(full){
     g.leaf([p,x,end],[.001,.012,.001],theta+.47,.27,col,3);
     g.triangle(x,polar(x,theta,.013,.005),polar(end,theta,.046,.019),0xf4dfb4,3);
    }else g.leaf([p,x,end],[.003,.012,.001],theta+.47,.27,col,3);
   }
  }
 }
}
function iris(g,lod){
 sheaf(g,'iris',lod);
 if(lod===2)return;
 for(let m=0;m<3;m++){
  const a=2.399*m;
  const base=[.095*cos(a),.095*sin(a),-.04];
  const c=polar(base,a,.115,[.91,.726,.804][m]);
  g.tube([base,c],[.009,.006],lod?3:5,0x667d31,1);
  for(let i=0;i<3;i++){
   const phi=a+tau*i/3;
   const outer=polar(c,phi,.041,.043),lip=polar(c,phi,.093,.023);
   const tip=polar(c,phi,.094,-.009);
   const col=i%2?0x8170c9:0x7965b5;
   g.leaf([c,outer,lip,tip],[.009,.026,.033,.009],phi+1.48,.17,col,4,lod?0:-.44);
   g.leaf([c,polar(c,phi+1.047,.028,.046),polar(c,phi+1.08,.019,.096)],[.007,.024,.004],phi+2.668,.22,0xb29aef,4,-.34);
   if(!lod)g.leaf([shift(c,0,0,.004),shift(outer,0,0,.005),shift(lip,0,0,.004)],[.007,.007,.001],phi+1.53,.074,0xffc94c,8);
  }
 }
}
function lilyPad(g,lod){
 const count=lod===0?28:lod===1?15:8;
 const center=g.vertex([-.021,0,.011],0x83904a,5,0,0);
 const ring=lod===0?[.46,.89,1]:[1];
 for(let k=0;k<ring.length;k++){
  const r=ring[k];
  for(let j=0;j<=count;j++){
   const a=.061+.073*r+(tau-.122-.146*r)*j/count;
   const w=.185*r*(1.+.026*cos(9*a)+.022*sin(6*a)+.058*cos(3*a));
   const x=-.021+cos(a)*w,y=1.025*sin(a)*w;
   const z=.012+.004*r+.017*r**8*(.82+.26*cos(5*a)+.28*sin(7*a)+.38*cos(a));
   const col=r>.95?0x79924c:k===0?0x66893d:0x4e7137;
   const v=g.vertex([x,y,z],col,5,r*cos(a),r*sin(a),.965+.064*sin(5*a));
   if(j){
    if(k===0)g.index.push(center,v-1,v);
    else g.quad(v-count-2,v-count-1,v,v-1);
   }
  }
 }
}
function blossom(g,lod){
 const center=[0,0,.034],full=lod===0;
 g.tube([[0,0,-.014],center],[.013,.016],full?7:4,0x809553,1);
 for(let j=0;j<(full?3:2);j++){
  const n=full?[10,8,6][j]:[7,5][j];
  const reach=[.123,.091,.055][j],up=[.029,.057,.077][j];
  for(let i=0;i<n;i++){
   const a=i*tau/n+.391*j,r=reach*(.954+.071*sin(11*a+j));
   const root=polar(center,a,.009,-.012+.006*j);
   const p=polar(center,a,r*.521,up*.252),end=polar(center,a,r,up*(.93+.08*sin(i+j)));
   const tint=[0xf4c6cd,0xffdee0,0xffeedc][j];
   if(full){
    const lip=polar(center,a,r*.829,up*.719);
    g.leaf([root,p,lip,end],[.004,.030-j*.004,.021-j*.003,.0006],a+1.535,.079,tint,4,-.28);
   }else g.leaf([root,p,end],[.008,.032,.003],a+1.57,.048,tint,4);
  }
 }
 if(full)for(let i=0;i<17;i++){
  const a=i*2.399,r=.022+.014*(i%4)/3;
  const p=polar(center,a,.008,.005),tip=polar(center,a,r,.069+.009*cos(7*a));
  g.leaf([p,tip],[.003,.0045],a+1.5,.38,i%2?0xffb42e:0xf5c63c,8);
 }
 g.tube([center,shift(center,0,0,.063)],[.014,.025],full?9:5,0xf5ae21,8,true);
}

// A storm-torn alder. Pale fibre shows inside the split end. Long roots
// bend siltwards and hooked feeder roots return underneath the wet bank.
function deadwood(g,lod){
 const n=lod===0?11:5;
 const axis=[[-.24,.06,-.071],[-.067,.014,.14],[.17,.073,.185],[.544,.049,.114],
  [.843,-.047,.121],[1.327,-.118,.027],[1.612,-.203,-.122]];
 g.tube(axis,[.098,.139,.122,.101,.081,.058,.028],n,0x574d42,6);
 const fracture=[axis[2],[.194,.108,.253],[.301,.126,.298]];
 g.tube(fracture,[.096,.071,.061],n,0x564d43,6);
 if(!lod){
  g.tube([fracture[2],[.305,.127,.301]],[.059,.05],n,0xc3965e,7,true);
  for(let j=0;j<6;j++){
   const a=j*tau/6,p=fracture[2],x=sin(a)*.056,y=cos(a)*.049;
   g.triangle(shift(p,-y*.46,x,-y),shift(p,-y*.46,x+.022,-y-.012),
    shift(p,.051+.025*sin(j*7),x,-y+.021),0xb48758,7);
  }
 }
 if(!lod){
  const rand=random(47783);
  for(let i=0;i<18;i++){
   const side=rand()>.5?-1:1,phi=rand()*2.7+.22;
   const color=[0x473c36,0x736551,0x554a3c,0x827351][i%4];
   const spine=[],widths=[];
   for(let j=1;j<6;j++){
    const r=[0,.139,.122,.101,.081,.058][j],angle=phi+.059*sin(i+j*2.3);
    spine.push(shift(axis[j],0,side*r*cos(angle),r*sin(angle)));
    widths.push((.008+.012*rand())*(j===1||j===5?.23:1));
   }
   g.leaf(spine,widths,PI*.5,.06,color,6,-.41);
  }
 }
 const knots=[
  [[-.04,.016,.13],[-.28,.24,.081],[-.49,.29,.048],[-.62,.51,-.069]],
  [[-.1,.014,.081],[-.33,-.11,.143],[-.471,-.234,.092],[-.584,-.29,-.069]],
  [[.112,.04,.159],[.147,-.233,.133],[.337,-.391,.017],[.33,-.527,-.061]],
  [[.067,.112,.146],[-.172,.373,.173],[-.145,.523,.076],[-.24,.708,-.027]],
  [[.513,.022,.113],[.696,.284,.154],[.943,.411,.107],[1.127,.438,.047]],
  [[.791,-.05,.106],[.977,-.151,.221],[1.009,-.242,.243],[1.141,-.321,.233]],
  [[1.316,-.115,.026],[1.386,.092,.143],[1.434,.144,.213],[1.542,.094,.256]]
 ];
 for(let j=0;j<knots.length;j++){
  const arr=knots[j],w=[.067,.045,.061,.036,.039,.026,.021][j];
  g.tube(arr,[w,w*.682,w*.391,w*.072],lod?3:6,j%2?0x5c5044:0x493e36,6);
  if(lod)continue;
  for(let s of [-1,1]){
   const a=arr[s===1?2:1],b=shift(a,.019*s,.079*s,.047*s),c=shift(b,.117,.083*s,-.109);
   g.tube([a,b,c],[w*.27,w*.175,.002],4,0x74604a,6);
  }
 }
 // Loose strips of sun-bleached bark along the water-facing side.
 if(!lod)for(let j=0;j<7;j++){
  const a=axis[2+j%3],b=axis[3+j%3],h=[.116,.091,.068][j%3],theta=1.13*j;
  const p=shift(a,0,h*cos(theta),h*sin(theta)),q=shift(b,0,h*.726*cos(theta),h*.726*sin(theta));
  g.leaf([p,shift(step(p,q,.48),.0,.008,.015),q],[.005,.016,.004],1.57,.03,j%2?0x8d704e:0xa7804c,7);
 }
}
function debris(g,lod){
 const rand=random(3134);
 for(let j=0;j<(lod?4:8);j++){
  const x=rand()-.5,y=(rand()-.5)*.29;
  const p=[x,y,.009+.007*rand()],a=rand()-.5;
  if(j%3===0){
   const end=polar(p,a,.22+rand()*.259,.004),m=shift(step(p,end,.62),.001,.026,.003);
   g.tube([p,m,end],[.008,.006,.002],3,0x987e51,9);
   if(!lod)g.tube([m,polar(m,a+.56,.127,.022)],[.005,.001],3,0x8f7545,9);
  }else{
   const theta=j*2.399,r=.067+rand()*.101;
   g.leaf([p,polar(p,theta,r*.28,.01),polar(p,theta,r*.75,.006),polar(p,theta,r,.012)],
    [.001,.029,.018,.001],theta+1.55,.12,[0x815030,0xab782a,0xac7535,0x8b693e][j%4],9,.24);
  }
 }
 if(lod)return;
 // Small fan of growth ridges on an empty freshwater shell.
 const hinge=g.vertex([.141,-.067,.026],0x8c6751,9);
 for(let j=0;j<=12;j++){
  const r=j/12,a=tau*(r-.5)*.42;
  const pt=[.18+.031*cos(a),-.067+.027*sin(a),.014+.007*sin(PI*r)];
  const v=g.vertex(pt,j%2?0xd5c9a6:0xb0997e,9,2*r-1,1);
  if(j)g.index.push(hinge,v-1,v);
 }
}
function dragonfly(g){
 const body=[[-.071,0,.005],[-.024,0,.004],[.008,0,.005],[.027,0,.005]];
 g.tube(body,[.0027,.004,.008,.006],5,0x187f8d,10,true);
 for(let j=0;j<4;j++)g.tube([[-.059+.01*j,0,.005],[-.057+.01*j,0,.005]],[.004,.004],5,0xa7c957,10);
 for(let s of [-1,1]){
  g.tube([[.021,.004*s,.006],[.028,.004*s,.006]],[.006,.004],5,0x275146,10,true);
  for(let j=0;j<2;j++){
   const p=[.01-.013*j,.003*s,.01],q=shift(p,j?-.035:.004,.061*s,.006);
   const c=shift(step(p,q,.55),.0,.01*s,.002);
   g.leaf([p,c,q],[.001,j?.01:.008,.003],0,.2,0xcde5d9,11);
   g.tube([p,q],[.0008,.0004],3,0x25332d,11);
   g.triangle(q,shift(q,-.005,.002*s,.0),step(p,q,.88),0x374936,11);
  }
 }
}
// A low, multi-stemmed willow growing out over the water. The main canes
// arch upward, then each side shoot turns down at a different node. Long
// narrow leaves alternate on either side and expose a paler underside.
function willow(g,lod){
 const rand=random(601441),near=lod===0,far=lod===2;
 const greens=[0x82a155,0x67884e,0xa8b973,0x578145,0x456635,0x679262];
 if(near){
  const knot=[0,0,.063];
  g.tube([[0,0,-.08],knot,[.011,-.047,.172]],[.114,.103,.051],7,0x4c4133,12,true);
  for(let i=0;i<6;i++){
   const a=i*2.399,r=.11+.017*i;
   const head=polar(knot,a,.071,.027),bend=polar(head,a+.491,r*.67,-.024);
   const end=polar(bend,a-.31,r,-.14);
   g.tube([knot,head,bend,end],[.047,.032,.018,.003],4,0x5e5341,12);
   g.tube([bend,polar(bend,a+1.31,.081,-.071)],[.014,.003],3,0x6b5f42,12);
  }
 }
 for(let j=0;j<5;j++){
  const a=(j-2)*.721+.52*rand()-.18,r=.476+.454*rand(),h=[.624,.47,.689,.368,.47][j]+.397*rand();
  const foot=[.033*cos(a),.043*sin(a),-.037];
  const bend=polar(foot,a+.52,.171*r,(.231+.053*j)*h),joint=polar(foot,a-.19,.465*r,.88*h);
  const tip=polar(foot,a,r,h-.134*rand());
  const bark=j%2?0x736442:0x544c3b;
  if(near)g.tube([foot,bend,joint,tip],[.031,.021,.011,.004],5,bark,12);
  else g.leaf([foot,joint,tip],[.021,.013,.002],a+1.57,.2,bark,12);
  if(!far&&j%2===0){
   const side=polar(bend,a+1.17,.141,.196);
   const crown=polar(side,a+1.57,.096,.073);
   g.leaf([bend,side,crown],[.01,.007,.002],a+.32,.74,0x6d6532,12);
   for(let i=0;i<10;i++){
    const p=i<6?step(bend,side,.391+.1*i):step(side,crown,.25*(i-6));
    const theta=i*2.39+j,r=.116+.063*Math.abs(sin(i*4.7));
    const mid=polar(p,theta,.65*r,.053);
    g.leaf([p,mid,polar(p,theta+.27,r,.019+.067*cos(i*2.8))],[.003,.028,.0007],theta+1.44,.4,greens[i%6],13);
   }
  }
  // Consume the same values at all tiers so the individual branch tips
  // stay in place as the walker approaches.
  for(let m=0;m<6;m++){
   const sign=m%2===1?1:-1,spread=.601+rand()*.65;
   const dir=a+sign*spread,run=.206+rand()*.269;
   const start=m<3?step(bend,joint,.149+m*.341):step(joint,tip,.126+.39*(m-3));
   const knuckle=polar(start,dir,run*.37,.072+.118*rand());
   const twig=polar(knuckle,dir+.19*sign,run*.38,.035+.099*rand());
   const end=polar(twig,dir+.41*sign,run*.24,-.246+.242*rand());
   if(far){
    if(m%2===0||m===5){
     const edge=polar(twig,dir+1.41,.135,.027);
     g.triangle(start,edge,polar(end,dir,.093,-.026),greens[(m+j)%6],13);
     g.triangle(start,polar(twig,dir-1.23,.11,.067),end,greens[(m+j+3)%6],13);
    }
    continue;
   }
   if(near)g.tube([start,knuckle,twig,end],[.009,.006,.004,.001],3,0x736742,12);
   else g.leaf([start,twig,end],[.009,.007,.0007],dir+1.4,.41,0x736742,12);
   const n=near?12:5;
   for(let i=0;i<n;i++){
    const f=i/n,s=i%2?1:-1;
    const p=f<.21?step(start,knuckle,.26+f*3.47):f<.59?step(knuckle,twig,(f-.21)/.38):step(twig,end,(f-.59)/.41);
    const yaw=dir+.28*sign+(.91+.38*sin(i*6.7+j))*s;
    const size=.127+.088*Math.abs(sin(i*1.27+.28*m));
    const droop=.159*f+.081*cos(m+i*2.7);
    const width=near?.028:.049;
    const mid=polar(p,yaw,size*.513,.017-.25*droop);
    const finish=polar(p,yaw+.18*s,size,-droop);
    const color=greens[(3*m+j+i)%6];
    if(near){
     g.leaf([p,mid,finish],[.002,width,.0007],yaw+1.46,.39,color,13,-.39);
    }else g.triangle(polar(p,yaw+1.57,-width),polar(mid,yaw+1.57,width),finish,color,13);
   }
   if(near&&m%3===1){
    const start=step(knuckle,twig,.73),tip=polar(start,dir,.031,.063);
    g.tube([start,step(start,tip,.494),tip],[.004,.014,.004],4,0xc8c285,14);
   }
  }
 }
}
function sprite(g,kind){
 // The small translucent marks share one program. Their local xy axes
 // are either a sun projection on the water or a camera-facing frame.
 const n=kind==='motes'?9:kind==='fry'?6:kind==='shade'?2:1;
 const k={shade:20,contact:21,rings:22,motes:23,fry:24,twigs:25,woodland:27}[kind];
 for(let j=0;j<n;j++){
  let i;
  const layer=kind==='shade'&&j===1?26:k;
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])i=g.vertex([x,y,j],0xffffff,layer,x,y);
  g.quad(i-3,i-2,i-1,i);
 }
}

export function drawForm(kind,lod){
 const g=drawing();
 switch(kind){
  case 'plume':case 'typha':case 'sedge':case 'flag':sheaf(g,kind,lod);break;
  case 'pad':lilyPad(g,lod);break;
  case 'bloom':blossom(g,lod);break;
  case 'iris':iris(g,lod);break;
  case 'snag':deadwood(g,lod);break;
  case 'litter':debris(g,lod);break;
  case 'darter':dragonfly(g);break;
  case 'willow':willow(g,lod);break;
  default:sprite(g,kind);
 }
 return g;
}

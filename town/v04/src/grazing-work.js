// Small joinery, lashings and fieldstone. Dimensions in metres. Each assembly
// owns a local frame. Feet and courses sample the terrain in that frame.
const {PI,sin,cos,hypot,min,max,abs}=Math;
export const tau=2*PI, sides=[-1,1];
export const cloth=['linen','#e6d5a7'],madder=['red','#923f31'],woad=['teal','#3a6466'],
 willow=['wood','#ae814b'],bark=['wood','#6d523c'],cut=['wood','#c9a26c'],
 hemp=['rope','#bd945e'],hide=['walnut','#79402a'],smith=['iron','#49423c'],
 tin=['iron','#86877a'],bell=['cast','#b58345'];
export function random(seed){
 let i=seed|0;
 return ()=>((i=Math.imul(i,1664525)+1013904223)>>>0)/4294967296;
}
// Seat a rigid frame just above the highest corner. Shoulders, stones and
// individual feet still extend down to the ground independently.
export function seat(k,x,y,a=0,w=0,d=0){
 const f=k.frame(x,y,0,a);
 let z=f.g(0,0);
 if(w||d)for(const i of sides)for(const j of sides)z=max(z,f.g(i*w*.5,j*d*.5));
 return f.frame(0,0,z);
}
export function foot(k,x,y,t,r,m='oak',n=7){
 const b=k.g(x,y)-max(.055,.54*r);
 k.post(x,y,b,t-b,r,m,n,.92*r);
}
export function span(k,[x,y],[u,v]){
 return [k.frame((x+u)*.5,(y+v)*.5,0,Math.atan2(y-v,u-x)),hypot(u-x,v-y)];
}
export function ring(n,fn){
 const p=[];
 for(let j=0;j<n;j++)p.push(fn(j*tau/n,j));
 return p;
}
export function join(k,p,q,m){
 for(let i=0;i<p.length;i++){
  const t=(i+1)%p.length;
  k.face([p[i],p[t],q[t],q[i]],typeof m==='function'?m(i):m);
 }
}
// Barycentric point on the two triangles emitted by join(). Avoid
// floating details on twisted quads and at changing cross-sections.
export function surface(rows,u,t){
 const n=rows[0].length,i=min(rows.length-2,Math.floor(u)),v=u-i;
 const a=n*(1+t/tau),j=Math.floor(a)%n,l=(j+1)%n,f=a-Math.floor(a);
 const A=rows[i][j],B=rows[i][l],C=rows[i+1][l],D=rows[i+1][j];
 return A.map((x,k)=>f>=v?x*(1-f)+B[k]*(f-v)+C[k]*v:x*(1-v)+D[k]*(v-f)+C[k]*f);
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const s=1/(hypot(...a)||1);return [a[0]*s,a[1]*s,a[2]*s]};
// Transport the cross section along a bent handle, willow switch or cord.
// There are no overlapping end caps at the bends.
export function cord(k,points,r,m=hemp,n=5,loop=false){
 const L=points.length;
 let last,first,side;
 for(let j=0;j<L;j++){
  const p=points[j];
  const d=unit(sub(points[j<L-1?j+1:loop?0:j],points[j?j-1:loop?L-1:j]));
  if(!side)side=abs(d[2])>.82?[1,0,0]:[0,0,1];
  const u=unit(cross(side,d)),v=cross(d,u);
  side=v;
  const radius=typeof r==='number'?r:r[j];
  const q=ring(n,a=>{
   const x=radius*cos(a),y=radius*sin(a);
   return [p[0]+x*u[0]+y*v[0],p[1]+x*u[1]+y*v[1],p[2]+x*u[2]+y*v[2]];
  });
  if(last)join(k,last,q,m);
  else first=q;
  last=q;
 }
 if(loop)join(k,last,first,m);
 else if(n>=4){k.face(first,m);k.face(last,m)}
}
export function lash(k,x,y,z,r,count=3,a=0){
 if(k.detail<2)return;
 const p=[];
 for(let i=0;i<=count*9;i++){
  const t=i/9*tau+a;
  p.push([x+r*cos(t),y+r*sin(t),z+.002*i-.009*count+.006*sin(t*2)]);
 }
 cord(k,p,.0104,hemp,4);
 const c=cos(a),s=sin(a),h=r+.009;
 cord(k,[[x+r*c,y+r*s,z+.008*count],[x+h*c-.036*s,y+h*s+.036*c,z-.018],
  [x+(h+.021)*c-.05*s,y+(h+.021)*s+.05*c,z-.092],
  [x+(h+.018)*c-.08*s,y+(h+.018)*s+.08*c,z-.142]],.009,hemp,4);
}
export function peg(k,x,y,z,r=.021,side=-1,m=smith){
 if(k.detail>1)k.rod([x,y-side*r*.48,z],[x,y+side*r*.46,z],r,m,7,.76*r);
}
// Two-tone split rails, pegged through the uprights, on a walking line.
// A thin strip is enough for the furthest rails, which are subpixel there.
export function fence(k,points,h=1.1,rails=3,braces=false){
 for(let i=0;i<points.length;i++){
  const [x,y]=points[i],z=k.g(x,y)+h+.071+.037*sin(11*i);
  k.circle(x,y,.098);
  if(k.detail){
   foot(k,x,y,z,.092,bark,k.detail===1?5:8);
   if(k.detail>1){
    k.post(x,y,z-.005,.025,.085,cut,8,.073);
    if(i%2===0)lash(k,x,y,z-.144,.103,2,-1.77+i);
   }
  }else k.post(x,y,k.g(x,y)-.05,z-k.g(x,y)+.05,.082,bark,3);
  if(!i)continue;
  const [f,len]=span(k,points[i-1],points[i]),d=len*.5;
  f.block(0,0,len,.182);
  const z0=f.g(-d,0),z1=f.g(d,0);
  for(let j=0;j<rails;j++){
   const t=h*(.221+j*.696/(rails-1)),y=j===1?.063:-.071;
   const a=[-d-.041,y,z0+t],b=[d+.041,y,z1+t+.012*sin(i*5)];
   if(k.detail){
    f.beam(a,b,.075,j===rails-1?.113:.082,j%2?bark:'wood');
    for(const [x,y,z] of [a,b])peg(f,Math.sign(x)*d,y+Math.sign(y)*.04,z,.016,Math.sign(y));
   }else if(j!==1||rails===2)f.face([a,b,[b[0],y,b[2]+.09],[a[0],y,a[2]+.09]],'wood');
  }
  if(braces&&k.detail)f.beam([-d,.018,z0+h*.217],[d,.018,z1+h*.895],.062,.074,'oak');
 }
}
const stone=['#918172','#988c78','#827c70','#a69980','#72695d','#8a826d','#a39789','#776f62','#aea28c']
 .map(c=>['plaster',c]);
const lichen=['#767345','#8e8b53','#686940','#878354'].map(c=>['moss',c]);
// Individual through-stones. A broad shoulder and two chipped arrises break
// the light at each bed. Suppress the extra arris in the middle distance.
export function rock(k,x,y,b,w,d,h,m,seed=147,tilt=0){
 const rand=random(seed),n=k.detail>1?6:5;
 const raw=ring(n,(a,i)=>{
  a+=.33+rand()*.18;
  const c=cos(a),s=sin(a);
  return [.49*w*Math.sign(c)*abs(c)**.55*(.915+.175*rand()),.48*d*Math.sign(s)*abs(s)**.52*(.93+.16*rand()),h*(rand()-.5)*.221];
 });
 const tier=(z,r,j)=>raw.map(([u,v,h0])=>[x+r*u,y+r*v,b+z*h+h0*j+u*tilt]);
 const top=tier(.996,.82,1),lo=tier(0,.87,.63);
 if(k.detail>1){
  const p=tier(.17,1,-.46),q=tier(.811,.97,.77);
  if(w>.38&&h<.39)join(k,lo,q,m);
  else{join(k,lo,p,m);join(k,p,q,m)}
  join(k,q,top,m);
 }else join(k,lo,top,m);
 k.face(top,m);
}
// Dry wall, with staggered beds following the hillside instead of a single
// floating masonry strip. The rubble core is recessed behind the joints.
export function wall(k,points,height=.99,seed=23){
 for(let j=1;j<points.length;j++){
  const [f,len]=span(k,points[j-1],points[j]),d=len*.5,rand=random(seed+j*5171);
  const high=x=>height*(.91+.037*sin(x*1.26+j*1.8)+.026*cos(x*2.7-j));
  f.block(0,0,len+.16,.724);
  const base=x=>f.g(x,0),h=x=>base(x)+high(x);
  const cells=k.detail===0?1:Math.ceil(len/.85);
  for(let t=0;t<cells;t++){
   const u=-d+t*len/cells,v=u+len/cells;
   const a=min(base(u),base(v),base((u+v)/2))-.16;
   const z=high(u)*(k.detail?.921:1.107)+base(u),q=high(v)*(k.detail?.921:1.107)+base(v);
   const m=k.detail===2?['plaster','#635443']:stone[(j+3)%stone.length];
   const w=k.detail===2?.248:.314,r=k.detail===2?.154:.224;
   const lo=[[u-.039,-w,a],[v+.039,-w,a],[v+.039,w,a],[u-.039,w,a]];
   const hi=[[u-.039,-r,z],[v+.039,-r,q],[v+.039,r,q],[u-.039,r,z]];
   join(f,lo,hi,m);f.face(hi,m);
  }
  if(!k.detail)continue;
  if(k.detail===2){
   const beds=height>.86?4:3;
   for(let layer=0;layer<beds;layer++){
    let x=-d-.146;
    while(x<d+.051){
     let w=.395+rand()*.495+(layer===0?.22:0);
     if(d+.154-x-w<.303)w=d+.154-x;
     const a=x+w*.5,ratio=layer/beds;
     const b=base(a)+ratio*high(a)-(layer===0?.107:.021);
     const rise=high(a)/beds+(layer===0?.134:.038);
     const grade=(base(x+w)-base(x))/w;
     rock(f,a,(rand()-.5)*.069,b,w+.041,.79-ratio*.247+rand()*.054,rise,
      stone[Math.floor(rand()*stone.length)],rand()*1e6,grade+.142*(rand()-.5));
     x+=w;
    }
   }
  }
  let x=-d-.114;
  while(x<d+.034){
   let w=(k.detail===2?.242:.53)+rand()*.279;
   if(d+.124-x-w<.19)w=d+.124-x;
   const a=x+w*.5,y=rand()*.054-.027,z=h(a)-(k.detail===2?.044:.151);
   const rise=(k.detail===2?.147:.249)+rand()*.102;
   const grade=(base(x+w)-base(x))/w;
   rock(f,a,y,z,w+.021,.537+rand()*.13,rise,stone[Math.floor(rand()*stone.length)],rand()*1e6,grade);
   if(k.detail>1&&rand()<.312){
    f.ellipsoid(a,y-.18,z+rise*.924,.111,.083,.022,lichen[Math.floor(rand()*4)],6,2,.103);
   }
   x+=w;
  }
 }
}
// Small rooted plants at the sheltered side of worked stone and posts.
// Bent blades share a buried root, with no flat patch over the terrain.
export function tuft(k,x,y,t=.28,seed=0,flowers=false){
 if(k.detail<2)return;
 const rand=random(seed+9753),z=k.g(x,y)-.025;
 for(let i=0;i<15;i++){
  const a=tau*rand(),s=sin(a),c=cos(a),r=(.18+rand()*.58)*t,b=t*(.4+rand()*.68),w=t*(.024+rand()*.05);
  const m=['leaves',i%3===0?'#99943e':i%3===1?'#586b27':'#768233'];
  const p=[x+c*r*.33,y+s*r*.33,z+b*.68];
  const u=[p[0]-s*w,p[1]+c*w,p[2]],v=[p[0]+s*w,p[1]-c*w,p[2]];
  k.face([[x-.48*s*w,y+.48*c*w,z],[x+.48*s*w,y-.48*c*w,z],v,u],m);
  k.face([u,v,[x+c*r+.056*t,y+s*r,z+b]],m);
  if(flowers&&i%5===3){
   const tip=[x+.55*c*r,y+.55*s*r,z+b+.5*t];
   k.rod([x,y,z],tip,.004,['leaves','#657332'],3,.003);
   for(let j=0;j<6;j++){
    const a=j*2.4,u=tip[0]+.024*cos(a),v=tip[1]+.024*sin(a);
    k.face([[...tip],[u+.014*cos(a+1),v+.014*sin(a+1),tip[2]+.014],[u,v,tip[2]+.025]],['leaves','#ebd89a']);
   }
  }
 }
}

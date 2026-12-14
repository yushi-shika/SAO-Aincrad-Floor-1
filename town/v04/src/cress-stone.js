// Hand-set rubble on a continuous recessed core. The bedding plane is
// sampled independently at each end for the effective hillside grade.
import {random,span,join} from './grazing-work.js';
const {cos,sin,min,max,PI}=Math;
const mortar=['plaster','#605646'];
const stones=['#80715f','#a39883','#756954','#847a6f','#a59783','#756954','#998574','#968878'].map(x=>['basalt',x]);
const light=['#b6a88c','#ac997e','#b5a889','#918374','#c3b395'].map(x=>['limestone',x]);
const moss=['#74763c','#808248','#65683c','#605d38'].map(x=>['moss',x]);
export const granite=['limestone','#998973'],smoke=['limestone','#766957'],tufa=['limestone','#cdbc99'];

// Split corners and a narrow shoulder keep the rain-catching top readable.
export function ashlar(k,x,y,z,w,d,h,m,seed,tilt=0,grade=0){
 if(!k.mark)return;
 if(!k.detail){k.box(x,y,z,w,d,h,m);return}
 const noise=random(seed),high=k.detail===2,a=w*.5,b=d*.5;
 const t=min(a,b,h)*(.125+.092*noise());
 const path=[[-a+t,-b],[a-1.18*t,-b],[a,-b+t],[a,b-t],[a-t,b],[-a+t,b],[-a,b-t],[-a,-b+t]];
 const scale=1-min(.127,t*1.1/min(a,b)),skew=(noise()-.5)*.095;
 const stone=path.map(([u,v])=>[u+v*skew,v+u*skew*.31,(noise()-.5)*h*.028,(noise()-.5)*.019]);
 const tier=(r,v,s)=>stone.map(([p,q,e,o])=>[x+p*(r+o),y+q*(r+o),z+v+p*tilt+q*grade+s*e]);
 const lo=tier(scale,0,1),hi=tier(scale,h,.5);
 if(high){
  const a=tier(1,h*.128,-1),b=tier(.998,h*.879,1);
  join(k,lo,a,m);join(k,a,b,m);join(k,b,hi,m);
 }else join(k,lo,hi,m);
 k.face(hi,m);k.face(lo.reverse(),m);
}
function patch(k,x,y,z,w,d,seed,tilt){
 const rnd=random(seed);
 for(let j=0;j<5;j++){
  const t=j*2.4,r=.023+.037*rnd(),dx=.58*w*rnd()*cos(t),dy=.5*d*rnd()*sin(t);
  k.ellipsoid(x+dx,y+dy,z+tilt*dx-.006,r,r*(.56+.45*rnd()),.011+.17*r,
   moss[(j+seed)%4],7,2,t);
 }
 // Two tiny lanceolate leaves disappear into the same joint.
 const h=.039+.045*rnd();
 for(const u of [-1,1]){
  const a=[x,y,z-.019],b=[x+h*.31*u,y-h*.21,z+h*.57],c=[x+h*.77*u,y-h*.24,z+h];
  k.face([a,[b[0]-.017,b[1]-.01,b[2]],c,b],moss[0]);
  k.face([a,b,c,[b[0]+.015,b[1]+.012,b[2]]],moss[1]);
 }
}
export function springWall(k,points,H,seed){
 for(let i=1;i<points.length;i++){
  const [f,length]=span(k,points[i-1],points[i]),half=length*.5;
  f.block(0,0,length+.16,.724);
  if(!k.mark)continue;
  const rand=random(seed+377*i),high=k.detail===2;
  const base=x=>f.g(x,0),rise=x=>H*(.913+.019*cos(3.767*x+i)+.026*sin(x*2.8+.34*i));
  const spanX=half+.083,parts=Math.ceil(length/.72);
  for(let j=0;j<parts;j++){
   const x=-spanX+2*spanX*j/parts,y=x+2*spanX/parts;
   const line=(x,y,h)=>[x,y,base(x)+(h<0?h:rise(x)*h)];
   const row=(w,h)=>[line(x,-w,h),line(y,-w,h),line(y,w,h),line(x,w,h)];
   const lo=row(k.detail?.257:.321,-.209),hi=row(k.detail?.202:.27,k.detail?.981:1.164);
   join(f,lo,hi,k.detail?mortar:stones[i]);f.face(hi,stones[i]);
  }
  if(!k.detail)continue;
  const beds=high?3:2;
  for(let j=0;j<=beds;j++){
   const cap=j===beds;
   let x=-spanX-.031+rand()*.042;
   while(x<spanX-.04){
    let w=(cap?.327:.396)+rand()*(cap?.265:.368)+(!j?.091:0);
    if(spanX-x-w<.217)w=spanX-x+.015;
    const centre=x+w*.5,h=rise(centre),slope=(base(x+w)-base(x))/w;
    const z=base(centre)+j*h/beds;
    const d=cap?.568+.048*rand():.723-j/beds*.13+.042*rand();
    const bottom=cap?z-.055:z-(j?.017:.151);
    const height=cap?.144+.069*rand():h/beds+(j?.034:.166);
    const m=cap?light[(rand()*5)|0]:stones[(rand()*8)|0],v=(rand()-.5)*.033;
    const key=(rand()*81779)|0,grade=slope+(rand()-.5)*.062;
    ashlar(f,centre,v,bottom,w+.014,d,height,m,key,grade,.037*(rand()-.5));
    if(high&&cap&&rand()<.49)patch(f,centre-.233*w,-.299*d,bottom+height,w*.237,d*.15,key,grade);
    if(high&&!cap&&j&&rand()<.58){
     for(const sign of [-1,1]){
      const p=.104*rand(),a=centre-.162*w+p;
      f.ellipsoid(a,v+sign*d*.465,bottom+.011+(a-centre)*grade,
       .065+.082*rand(),.038,.026,moss[(key+j)%4],7,3,0);
     }
    }
    x+=w;
   }
  }
 }
}


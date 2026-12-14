// Hand-made details shared by the three service roads. +Y faces away
// from the lane. All supports take their datum from the final height field.
import {sides,tau,colors,grade,lathe,line,hoop,strip} from './watermarks-kit.js';
export {sides,tau,grade,lathe,line,hoop,strip};
const {PI,sin,cos,max,hypot,floor,ceil}=Math;
export const c={...colors,
 lime:['limestone','#d4c2a5'],clay:['clay','#b76342'],burnt:['clay','#89432c'],
 slate:['slate','#465663'],dust:['basalt','#908477'],jar:['jewel','#24617a'],
 moss:['moss','#797a3c'],sage:['leaves','#4f7045'],ivy:['leaves','#395d3f'],
 weather:['wood','#827160'],cordovan:['walnut','#683324'],redwood:['wood','#9f4228']};
export function random(i){
 const n=sin(42.7189*i+8.214)*15675.897;return n-floor(n);
}
export function seat(k,x=0,y=0,turn=0,w=0,d=0){
 const u=k.frame(x,y,0,turn);
 return u.frame(0,0,grade(u,0,0,w,d)[1]);
}
export function bed(k,x,y,w,d,z,m=c.darkStone,block=true){
 const lo=grade(k,x,y,w,d)[0]-.132;
 k.box(x,y,lo,w,d,max(.014,z-lo),m);
 if(block)k.block(x,y,w,d);
}
export function foot(k,x,y,h,w=.215,wood=c.bark,block=true){
 const top=grade(k,x,y,w+.138,w+.138)[1]+.213;
 bed(k,x,y,w+.137,w+.137,top,c.darkStone,block);
 k.box(x,y,top-.006,w,w,h-top+.01,wood);
 if(!k.detail)return;
 k.box(x,y,top-.048,w+.164,w+.164,.096,c.dust);
 k.box(x,y,top+.056,w+.021,w+.021,.131,c.iron);
 k.box(x,y,h-.167,w+.028,w+.028,.072,c.redIron);
 if(k.detail===2)for(const sign of sides){
  for(const b of [top+.124,h-.129])k.rod([x,y+sign*w*.51,b],[x,y+sign*(w*.51+.024),b],.024,c.brass,6);
 }
}
// Laid-in stones follow the ground at every corner. The flat upper edge is
// only a few centimetres proud, with a buried bevel around each fragment.
export function cobbles(f,x,y,w,d,angle=0,seed=8){
 if(!f.detail)return;
 const k=f.frame(x,y,0,angle),nx=ceil(w/.62),ny=ceil(d/.436),a=w/nx,b=d/ny;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const h=seed+i*31+j*917,m=random(h);
  if((j===0||i===0||i===nx-1)&&m<.32)continue;
  const u=(i+.5-nx*.5+(j%2)*.335)*a+.023*(m-.5),v=(j+.5-ny*.5)*b+.021*(random(h+2)-.5);
  const p=(s,t,l,drop)=>{
   const X=u+s*(a*.5-l),Y=v+t*(b*.5-l);
   return [X,Y,k.g(X,Y)+.024+m*.011-drop];
  };
  const ring=(l,z)=>[p(-1,-1,l,z),p(1,-1,l,z),p(1,1,l,z),p(-1,1,l,z)];
  const col=m<.28?c.darkStone:m<.72?c.dust:c.sand;
  const high=ring(.027,0);
  strip(k,...high,col);
  if(k.detail===2){
   const low=ring(.004,.139);
   for(let n=0;n<4;n++)k.face([high[n],high[(n+1)%4],low[(n+1)%4],low[n]],c.darkStone);
  }
 }
}
// A cap of separate overlapping shingles. The ridge runs across the
// opening, leaving a deep dry eave and a visible ladder of rafters.
export function cover(k,w,d,eave,pitch,roof,wood=c.bark,tiles=true){
 const h=eave+pitch;
 for(const s of sides){
  const edge=s*d*.5;
  k.face([[-w*.5,0,h],[w*.5,0,h],[w*.5,edge,eave],[-w*.5,edge,eave]],roof);
  k.box(0,edge,eave-.134,w+.021,.149,.144,wood);
  if(!k.detail)continue;
  const rafters=ceil(w/.873);
  for(let i=0;i<=rafters;i++){
   const x=(i/rafters-.5)*(w-.121);
   k.beam([x,0,h-.079],[x,edge,eave-.087],.118,.15,wood);
  }
  for(const u of sides){
   k.beam([u*w*.5,0,h-.015],[u*w*.5,edge,eave-.05],.14,.217,wood);
   k.beam([u*w*.5,0,h+.083],[u*w*.5,edge,eave+.048],.16,.045,c.pine);
  }
  if(k.detail<2)continue;
  const n=ceil(w/.342),rows=ceil(hypot(edge,pitch)/.416);
  const colors=tiles?[roof,['roof','#9d4731'],['roof','#b05238'],['roof','#b7603e']]:
   [roof,['slate','#3e535b'],['slate','#5f6d70'],['slate','#52626b']];
  for(let j=0;j<rows;j++){
   const t=j/rows,a=(j+1)/rows;
   for(let i=0;i<n;i++){
    const x=(i/n-.5)*w,b=x+w/n,seed=123*i+743*j+s,mat=colors[floor(random(seed)*4)];
    const near=h-pitch*t+.014,far=h-pitch*a+.043+.018*random(seed+16);
    const l=[x+.004,edge*t,near],r=[b-.006,edge*t,near];
    const u=[x+.004,edge*a,far],v=[b-.006,edge*a,far];
    k.face([l,r,v,u],mat);
    k.face([v,u,[u[0],u[1],u[2]-.05],[v[0],v[1],v[2]-.05]],wood);
    if(tiles&&i%2===0)k.rod(l,u,.026,c.burnt,5,.034);
   }
  }
 }
 k.rod([-w*.5-.063,0,h],[w*.5+.063,0,h],.132,tiles?c.burnt:c.slate,k.detail?9:5);
 if(k.detail)for(const s of sides){
  const x=s*(w*.5+.061);
  k.rod([x-.045,0,h],[x+.045,0,h],.149,c.bronze,10);
  k.post(x,0,h,.33,.081,c.bronze,7,.022);
 }
}
export function lantern(k,x,y,top,s=1){
 const t=k.frame(x,y,top);
 if(!k.detail)return;
 t.post(0,0,-.18*s,.206*s,.018*s,c.iron,5);
 if(k.detail===1){t.post(0,0,-.655*s,.48*s,.137*s,c.light,5);return}
 lathe(t,0,0,0,[[-.757,0],[-.688,.043,c.brass],[-.615,.162,c.iron],[-.554,.156,c.bronze],
  [-.32,.173,c.light],[-.294,.183,c.bronze],[-.268,.214,c.deep],[-.178,.046,c.patina],[-.151,0,c.brass]]
  .map(([z,r,m])=>[z*s,r*s,m]),6);
 for(let i=0;i<6;i++){
  const a=PI*i/3;
  t.rod([.154*s*cos(a),.154*s*sin(a),-.573*s],[.175*s*cos(a),.175*s*sin(a),-.312*s],.019*s,c.iron,5);
 }
}
export function vine(k,x,y,top,length,seed=1){
 if(!k.detail)return;
 const n=ceil(length/.092);
 const at=t=>[x+.114*sin(t*8+seed)+.042*cos(t*22),y-.055-.041*cos(t*11),top-t*length];
 if(k.detail===2){
  const p=Array.from({length:n+1},(_,i)=>at(i/n));
  line(k,p,.011,c.ivy,4);
 }
 for(let i=0;i<n;i+=k.detail===2?1:3){
  const a=at(i/n),s=i%2?-1:1,f=(1-.403*i/n)*(.73+.61*random(seed+i));
  const v=(u,d,h)=>[a[0]+s*f*u,a[1]-f*d,a[2]-f*h];
  const q=v(.125,.083,.194),b=v(.091,.076,.089);
  const m=[c.sage,c.ivy,c.moss,c.sage][i%4];
  k.face([a,v(.016,.065,.137),q,b],m);
  k.face([a,b,q,v(.183,.054,.064)],i%3?c.sage:m);
  if(k.detail===2&&i%5===1){
   const [u,w,h]=v(.036,.094,.076);
   k.post(u,w,h-.075,.102,.051,c.cloud,5,.021);
   k.post(u,w,h-.096,.033,.021,c.ochre,5);
  }
 }
}
export function wedge(k,x,y,z,r,width,depth,mat,count=15,lo=0,hi=PI){
 const p=(a,rad,v)=>[x+cos(a)*rad,y+v,z+sin(a)*rad];
 for(let i=0;i<count;i++){
  const step=(hi-lo)/count,a=lo+i*step+.001,b=a+step-.002;
  const key=i===(count-1)*.5,u=key?-.049:0;
  const R=r+width+(key?.069:0);
  const m=i%4===2?c.dust:key?c.lime:mat;
  const shape=v=>[p(a,r,v),p(a,R,v),p(b,R,v),p(b,r,v)];
  const face=shape(u),back=shape(depth);
  k.face(face,m);k.face(back,m);
  for(let j=0;j<4;j++)k.face([face[j],face[(j+1)%4],back[(j+1)%4],back[j]],m);
 }
}
export function drum(k,x,y,z,r,h,m,closed=false){
 const p=(a,b,M)=>[a*h,b*r,M];
 if(!k.detail){k.post(x,y,z,h,r,m,6,r*.824);return}
 lathe(k,x,y,z,[p(0,0),p(0,.582,c.burnt),p(.061,.682,c.burnt),p(.24,.911,m),
  p(.512,1,m),p(.613,.963,c.lime),p(.664,.925,m),p(.699,.866,c.lime),
  p(.812,.588,m),p(.867,.482,m),p(.93,.49,m),p(.94,.547,c.lime),p(.997,.547,m),
  p(1,.398,c.lime),p(.866,.41,c.burnt),p(.76,.49,c.tar),p(.72,0,c.pitch)],k.detail===2?16:8);
 if(closed){
  k.post(x,y,z+h,.045,r*.589,c.pine,10,r*.54);
  k.post(x,y,z+h+.041,.068,r*.122,c.bark,9);
 }
 if(k.detail!==2)return;
 for(const s of sides){
  const path=[[.474,.879],[.708,.907],[.871,.901],[.994,.85],[1.014,.754],[.942,.672],[.824,.648]];
  line(k,path.map(([u,v])=>[x+u*r*s,y,z+v*h]),.074*r,m,6);
 }
 for(let i=0;i<12;i++){
  const a=tau*(i+.5)/12;
  const q=(du,v,rad)=>[x+rad*r*sin(a+du),y+rad*r*cos(a+du),z+v*h];
  k.face([q(0,.5,1.003),q(-.131,.421,.977),q(0,.312,.944),q(.131,.421,.977)],c.cloud);
 }
}

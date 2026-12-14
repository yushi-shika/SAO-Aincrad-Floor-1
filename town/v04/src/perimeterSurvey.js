import {CY,N,R} from './region.js';

// Use the actual outside chords of the polar terrain. The intervening straight
// stretches follow the clipped apron of the old gatehouse on the south seam.
const {sin,cos,hypot,min,max,floor,ceil,abs,PI}=Math;
const arc=2*PI/N,apron=-159.7,turn=451.6+13/.615;
const wingStart=463,skin=1.14;
export const rnd=i=>{let x=Math.imul((i*701+421)|0,0x34329143);x=Math.imul(x^(x>>>15),0x1b873593);return ((x^(x>>>13))>>>0)/4294967296};
const point=i=>({x:R*sin(i*arc),y:CY-R*cos(i*arc),i});
const palette=i=>{
 // Warm pale limestone on the approaches, blue copper on the eastern water,
 // grey schist at the north pass, timber and old terracotta in the west.
 const t=i/N;
 return t<.118||t>.876?0:t<.362?1:t<.63?2:3;
};
function stations(){
 const n=ceil(Math.acos((CY-apron)/R)/arc);
 const lo=point(n-1),hi=point(n);
 const tip=lo.x+(hi.x-lo.x)*(apron-lo.y)/(hi.y-lo.y);
 const wing=[{x:wingStart,y:-172.7+(wingStart-451.6)*.615},{x:turn,y:apron}];
 const count=ceil((tip-turn)/7.8);
 for(let i=1;i<=count;i++)wing.push({x:turn+(tip-turn)*i/count,y:apron});
 for(let k=0;k<wing.length;k++)wing[k].i=n-wing.length+k;
 const row=wing.slice();
 // An intersection at a terrain vertex should not produce a zero-length bay.
 const first=hi.x-tip<.015?n+1:n;
 for(let i=first;i<=N-first;i++)row.push(point(i));
 for(let i=wing.length-1;i>=0;i--)row.push({x:-wing[i].x,y:wing[i].y,i:N-wing[i].i});
 return row;
}
export function perimeterSurvey(world){
 const row=stations(),bays=[],houses=[],foot=[],cell=12,hash=new Map();
 // Each segment, post and shelter contributes its own local collision hull.
 // Index only the cells hit by a hull, never search the complete circumference.
 function insert(x,y,u,v,r,type){
  const dx=u-x,dy=v-y,len=dx*dx+dy*dy;
  const shape={x,y,dx,dy,r,l:len?1/len:0,type};foot.push(shape);
  for(let i=floor((min(x,u)-r-1)/cell);i<=floor((max(x,u)+r+1)/cell);i++){
   for(let j=floor((min(y,v)-r-1)/cell);j<=floor((max(y,v)+r+1)/cell);j++){
    const key=i*1024+j;
    if(!hash.has(key))hash.set(key,[]);
    hash.get(key).push(shape);
   }
  }
  return shape;
 }
 function blocked(x,y,r=.32){
  // The low parapet is a real solid even beyond a cutoff or a long frame.
  if(x*x+(y-CY)*(y-CY)>=(R-skin-r-.005)**2)return true;
  if(y<apron+skin+r){
   const ax=abs(x);
   if(ax>=wingStart-r&&y<=-172.7+min(13,(ax-451.6)*.615)+skin+r)return true;
   if(ax<wingStart&&y< -164.02+r)return true;
  }
  const hit=hash.get(floor(x/cell)*1024+floor(y/cell));
  if(hit)for(let i=0;i<hit.length;i++){
   const a=hit[i],px=x-a.x,py=y-a.y;
   if(a.type==='post'){
    const tx=max(0,abs(px*a.u+py*a.v)-a.w),ty=max(0,abs(-px*a.v+py*a.u)-a.d);
    if(tx*tx+ty*ty<=r*r)return true;
    continue;
   }
   const t=min(1,max(0,(px*a.dx+py*a.dy)*a.l));
   if((px-a.dx*t)**2+(py-a.dy*t)**2<=(a.r+r)**2)return true;
  }
  return false;
 }
 for(let k=0;k<row.length-1;k++){
  const a=row[k],b=row[k+1],L=hypot(b.x-a.x,b.y-a.y);
  const u=(b.x-a.x)/L,v=(b.y-a.y)/L;
  bays.push({k,a,b,L,u,v});
 }
 let due=13;
 for(let k=0;k<row.length;k++){
  const a=row[k],prev=bays[max(0,k-1)],next=bays[min(k,bays.length-1)];
  const len=1+prev.u*next.u+prev.v*next.v;
  // Mitered offsets give exactly common vertices at changes in direction.
  a.nx=-(prev.v+next.v)/len;a.ny=(prev.u+next.u)/len;
  a.z=world.height(a.x+a.nx*skin,a.y+a.ny*skin);
  a.base=world.height(a.x,a.y);
  const i=a.i,s=palette(i);
  a.style=s;
  const reach=floor((i+floor(3*sin(i*.089)))/9);
  a.district=reach;
  const r=rnd(reach*101);
  a.rail=r<(s===2?.23:s===1?.805:.57);
  a.high=!a.rail&&r>(s===2?.50:.88);
  a.cap=(a.rail?.876:a.high?1.46:1.078)+.036*sin(i*.77)+.04*sin(i*.085);
  const shoulder=[15.82,6.53,4.26,2.28,1.48][min(k,row.length-1-k)];
  if(shoulder){a.cap=shoulder;a.high=true;a.rail=false}
  a.big=k%4===0||k<2||k>row.length-3;
  a.lamp=a.big&&(k%12===0||rnd(k*11)>.66);
  a.anchor=k===1||k===row.length-2;
  a.width=a.anchor?1.56:a.big?.93:.717;
  a.depth=a.anchor?1.362:a.big?1.342:1.207;
  const normal=hypot(a.nx,a.ny),tx=a.ny/normal,ty=-a.nx/normal;
  const x=a.x-ty*.734,y=a.y+tx*.734;
  const w=a.width*.5+.077,d=a.depth*.5+.053;
  Object.assign(insert(x,y,x,y,hypot(w,d),'post'),{u:tx,v:ty,w,d});
  if(k===due&&k<row.length-8){
   const open=houses.length%4===0||rnd(k*617)>.84;
   const large=!open&&rnd(k*313)>.59;
   const depth=open?4.24:large?3.69:3.14,radius=open?2.64:large?3.04:2.43;
   const dir=Math.hypot(a.nx,a.ny),u=a.ny/dir,v=-a.nx/dir;
   const x=a.x-v*depth,y=a.y+u*depth;
   const height=open?3.58:large?9.61:6.04+rnd(k*172)*1.75;
   const roof=(open?2.31:large?5.12:3.68)*(s===2?1.27:s===1?.91:1);
   let z=world.height(x,y),low=z;
   const posts=[];
   for(let j=0;j<8;j++){
    const t=(j+.5)*PI/4,dx=radius*cos(t),dy=radius*sin(t);
    const px=x+dx*u-dy*v,py=y+dx*v+dy*u,h=world.height(px,py);
    posts.push({x:px,y:py,z:h,dx,dy});z=max(h,z);low=min(low,h);
    if(open)insert(px,py,px,py,.366,'pier');
   }
   if(!open){
    insert(x,y,x,y,radius+.203,'watch');
    const threshold=radius*cos(PI/8)+.35;
    insert(x-v*threshold-.83*u,y+u*threshold-.83*v,x-v*threshold+.83*u,y+u*threshold+.83*v,.105,'step');
   }
   a.house={x,y,u,v,z,low,style:s,k,i,posts,open,large,radius,height,roof};
   houses.push(a.house);
   due+=14+floor(rnd(k*607)*21);
  }
 }
 // Keep the outward view from every open shelter clear of battlements.
 for(const house of houses)if(house.open){
  for(let j=-2;j<=2;j++){
   const p=row[house.k+j];p.rail=true;p.high=false;p.cap=.806+abs(j)*.057;
   if(abs(j)<=1)p.lamp=false;
  }
 }
 for(const bay of bays){
  const {a,b}=bay;
  insert(a.x+a.nx*.55,a.y+a.ny*.55,b.x+b.nx*.55,b.y+b.ny*.55,.592,'wall');
 }
 return {row,bays,houses,blocked,foot};
}

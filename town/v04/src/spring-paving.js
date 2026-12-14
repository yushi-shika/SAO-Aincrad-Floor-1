import {wellRadius,wellBench,sill,benchPlanes} from './spring-survey.js';
const {abs,sin,cos,hypot,PI}=Math;
const jade=['verdigris','#366d68'],reed=['gilt','#dcac60'];
const mortar=['basalt','#92836d'],ash=['limestone','#d4be9a'];
const white=['marble','#e9e1cb'],pearl=['marble','#ebe4cc'],shade=['limestone','#cbb69b'];
const palette=[ash,shade,white,['limestone','#decfb0'],['limestone','#d3c4a7'],pearl];
const point=(k,x,y,z)=>[x,y,k.g(x,y)+z];
const sink=(a,z)=>[a[0],a[1],a[2]+z];

function set(k,top,mat,down,bevel=0){
 let sides=top;
 if(bevel){
  const x=(top[0][0]+top[1][0]+top[2][0]+top[3][0])*.25;
  const y=(top[0][1]+top[1][1]+top[2][1]+top[3][1])*.25;
  sides=top.map(([u,v,z])=>{
   const d=bevel/hypot(u-x,v-y);
   return [u+d*(u-x),v+d*(v-y),z-bevel];
  });
 }
 k.face(top,mat);
 for(let j=0;j<4;j++){
  const l=(j+1)%4,p=sides[j],q=sides[l];
  if(bevel)k.face([p,q,top[l],top[j]],mat);
  if(down)k.face([sink(p,-down),sink(q,-down),q,p],mat);
 }
}

// Eight scalloped fans around a circular basin. The sloping joints
// follow the existing survey rather than raising a terrace over the path.
export function paving(k){
 if(!k.mark)return;
 const high=k.detail===2,medium=k.detail===1;
 const courses=[
  [2.031,'limestone'],[2.258,'limestone'],[2.345,jade],[2.797,null],
  [3.065,null],[3.278,null],[3.544,null],[3.633,jade],[wellRadius,null]
 ];
 for(let j=0;j<8;j++){
  const a=k.frame(0,0,0,j*.25*PI);
  // The first band hugs the bowl. By the third it has straightened
  // into the octagon beneath the column bases.
  function P(t,r,h){
   const v=t*.41421356237;
   const factor=Math.min(1,Math.max(0,(2.794-r)/.56));
   const d=r*(1+factor*(1/hypot(1,v)-1));
   return point(a,d*v,-d,h);
  }
  const slab=(l,r,u,v,z)=>[P(l,u,z),P(r,u,z),P(r,v,z),P(l,v,z)].reverse();
  for(let i=0;i<4;i++){
   const l=i/2-1,r=l+.5;
   set(a,slab(l,r,1.892,wellRadius,k.detail?.009:.017),k.detail?mortar:ash,.087);
  }
  if(!k.detail)continue;
  for(let row=1;row<courses.length;row++){
   const [inner]=courses[row-1],[outer,mat]=courses[row];
   const n=medium?2:row===2||row===7?8:row===6||row===8?6:4;
   const joint=medium?.006:.009;
   for(let i=0;i<n;i++){
    const t=(2*i+1)/n-1,lo=t-1/n+joint,hi=t+1/n-joint;
    const pigment=mat||(row===4||row===5?white:palette[(j*13+row*7+i*5)%palette.length]);
    const lift=.021+.0014*sin(j*31.4+row*4.68-i);
    set(a,slab(lo,hi,inner+joint*.54,outer-joint*.54,lift),pigment,high?.021:0,high?.003:0);
   }
  }
  if(high){
   for(let i=-3;i<=3;i++){
    const t=i*.25;
    for(const r of [2.299,3.588])
     a.face([P(t-.026,r,.025),P(t,r+.031,.025),P(t+.026,r,.025),P(t,r-.031,.025)],reed);
   }
   // Paired, tapering reeds are set flush into each pale band.
   for(const t of [-.75,-.25,.25,.75]){
    for(const s of [-1,1]){
     const x=t+s*.014;
     a.face([P(x,2.871,.026),P(t+s*.101,3.03,.026),P(t+s*.115,3.214,.026),
      P(t+s*.041,3.101,.026)],s===1?jade:['marble','#77aca2']);
     a.face([P(x,2.871,.027),P(x+s*.023,2.961,.027),P(t+s*.101,3.174,.027)],reed);
    }
   }
  }
 }
}

export function benchStone(k){
 if(!k.mark)return;
 const {x,y,a}=wellBench,f=k.frame(x,y,0,a);
 const planes=benchPlanes(f.g),level=planes[1][2];
 const {x:u,y:v,w:b,d:h}=sill;
 const slab=(l,r,z0,z1,mat)=>set(f,[[l,v-.5*h,z0],[r,v-.5*h,z1],
  [r,v+.5*h,z1],[l,v+.5*h,z0]],mat,.127,k.detail===2?.007:0);
 slab(...planes[0],shade);
 slab(...planes[1],white);
 slab(...planes[2],ash);
 if(k.detail===2)for(const s of [-1,1]){
  f.box(u,v+s*(h*.5-.042),level-.003,b-.074,.011,.009,jade);
  for(const j of [-1,1])f.post(u+j*(b*.5-.042),v+s*(h*.5-.042),level-.006,.009,.018,reed,9);
 }
}


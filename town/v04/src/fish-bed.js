// The packed ice follows each actual tray, including the round ends of
// the willow flat. Catch, garnishes and ice chips all sample the same
// triangles. Units are metres, in the tray's sloping frame.
const {abs,min,max,sin,cos,pow,PI,hypot,floor,round,exp,sqrt}=Math;
const clamp=(t,a=0,b=1)=>max(a,min(b,t));
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const normal=(a,b)=>{
 const x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0];
 const s=1/(hypot(x,y,z)||1);
 return [x*s,y*s,z*s];
};
export function iceAndReedBed(k,map,w,d,baseZ,thickness,{seed,rows,tag,chips,reeds,rimHeight}){
 const fine=k.detail===2,basket=rimHeight===.07,flat=rimHeight<.03;
 const hw=w*.46,hd=d*.45;
 const nx=fine?38:10,ny=fine?14:4,step=nx+1;
 let r=seed;
 const rng=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296);
 const bound=x=>basket?min(hd,sqrt(max(.001,.174**2-max(0,abs(x)-.369)**2))):hd;
 const fish=rows.map(({x,y,length,yaw})=>({x,y,c:cos(yaw),s:sin(yaw),length}));
 // Distance to the projection of the plump part. Extend the soft
 // contact under tails and fins, but keep a clear space for the stake.
 function crowd(x,y){
  let gap=1;
  for(const f of fish){
   const dx=x-f.x,dy=y-f.y;
   const a=(dx*f.c+dy*f.s)/f.length,b=(-dx*f.s+dy*f.c)/f.length;
   const rr=hypot(a*.27,b);
   gap=min(gap,(rr-.115)*f.length,
    (hypot(.75*(a+.41),b)-.088)*f.length);
  }
  return tag?min(gap,hypot(x-tag[0],y-tag[1])-.016):gap;
 }
 const pts=[],z=[],rgb=[],ix=[],ns=[];
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const u=2*i/nx-1,v=2*j/ny-1,x=u*hw,y=v*bound(x);
  const margin=min(hw-abs(x),bound(x)-abs(y));
  const wash=sin(seed+x*15.9)*cos(seed*3.2+y*19.3)+.36*sin(x*28.-y*19.5);
  const rim=clamp(margin/(flat?.036:.024));
  const chip=rng()-.5;
  const h=baseZ+.00115+rim*thickness*(.83+.068*wash+chip*.134);
  const contact=exp(-max(0,crowd(x,y)+.016)*45.);
  const wet=(.765+.235*rim)*(1.-.34*contact)*(.92+.15*chip+.072*wash);
  z.push(h);pts.push(map(x,y,h));
  rgb.push(round(204*wet),round(220*wet),round(223*wet));
  if(i&&j){
   const c=z.length-1,a=c-step-1;
   ix.push(a,a+1,c,a,c,c-1);
  }
 }
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  const a=j*step+i;
  ns.push(normal(sub(pts[a+(i<nx?1:0)],pts[a-(i?1:0)]),
                 sub(pts[a+(j<ny?step:0)],pts[a-(j?step:0)])));
 }
 k.indexed(pts,'iceFlake',ns,ix,rgb);
 function height(x,y){
  const u=clamp((x/hw+1)*nx/2,0,nx),i=min(floor(u),nx-1),fx=u-i;
  const l=bound(hw*(2*i/nx-1)),b=bound(hw*(2*(i+1)/nx-1));
  const v=clamp((y/(l+(b-l)*fx)+1)*ny/2,0,ny);
  const j=min(floor(v),ny-1),a=j*step+i;
  const fy=(v-j)*(l+(b-l)*fx);
  // The rounded ends are trapezoids: the vertical fraction on the
  // diagonal of the cell is fx*b, not fx times the mean cell width.
  if(fy<fx*b)return z[a]*(1-fx)+z[a+1]*(fx-fy/b)+z[a+step+1]*fy/b;
  const back=(fy-fx*b)/l;
  return z[a]*(1-fx-back)+z[a+step]*back+z[a+step+1]*fx;
 }
 if(!fine)return height;
 // Scatter translucent angular crystals with occluded bases.
 for(let i=0,n=0;i<chips*14&&n<chips*2;i++){
  const x=(rng()-.5)*1.94*hw,y=(rng()-.5)*1.82*hd;
  const rad=.006+.009*rng(),theta=PI*2*rng();
  if(min(hw-abs(x),bound(x)-abs(y))<rad+.006||crowd(x,y)<rad+.008)continue;
  const p=[],shades=[],nt=[],tris=[];
  const centre=height(x,y),high=centre+rad*(.43+.53*rng());
  for(let j=0;j<5;j++){
   const a=theta+j*2*PI/5,dx=rad*cos(a),dy=rad*sin(a)*.83;
   const damp=(j===0?.84:1)*(.76+.17*rng());
   p.push(map(x+dx,y+dy,max(baseZ+.00125,height(x+dx,y+dy)-.004)));
   shades.push(round(202*damp),round(222*damp),round(227*damp));
  }
  p.push(map(x+.28*rad,y-.08*rad,high));
  shades.push(226,236,238);
  for(let j=0;j<5;j++){
   nt.push(normal(sub(p[(j+1)%5],p[j]),sub(p[5],p[j])));
   tris.push(j,(j+1)%5,5);
  }
  nt.push(normal(sub(p[1],p[0]),sub(p[2],p[0])));
  k.indexed(p,'iceFlake',nt,tris,shades);n++;
 }
 // Slender folded rush tips lie along the inside of the long rim.
 // Pin the root just under the ice and bring up only the blade tip.
 for(let i=0;i<reeds;i++){
  const side=i%2?-1:1,s=side*(i%3?-1:1);
  const start=((i+.5)/reeds-.5)*hw*1.84;
  const len=.078+.05*rng(),curve=.009+.025*rng(),width=.005+.004*rng();
  const py=hd-.015-rng()*.012;
  const a0=clamp(start,-hw+.055,hw-.055);
  const pts=[],ns=[],ix=[],tones=[];
  let valid=true;
  const green=78+floor(34*rng());
  for(let a=0;a<=6;a++){
   const t=a/6;
   const x=a0+s*(t-.5)*len,y=side*(py-curve*(1-t)**2);
   const half=width*pow(sin(PI*t),.68)*(1.25-.48*t);
   if(min(hw-abs(x),bound(x)-abs(y))<half+.004||crowd(x,y)<half+.009)valid=false;
   const count=a===0||a===6?1:3;
   for(let j=0;j<count;j++){
    const f=count===1?0:j-1,b=y+half*f;
    const tip=t*t*t*t*(.011+.011*sin(i*.52+seed)**2);
    const h=height(x,b)-.004+.0075*min(1,t*3)+tip+half*abs(f)*.32;
    const light=(f===0?1.12:f>0?.92:.76)*(.65+.44*t);
    const p=map(x,b,h);
    const nn=normal(sub(map(x+.01,b,h-.003*t*s),p),sub(map(x,b+.01,h+.002*f),p));
    pts.push(p);ns.push(nn);
    tones.push(round(green*.71*light),round(green*light),round(green*.43*light));
   }
   const face=(a,b,c)=>s>0?ix.push(a,b,c):ix.push(a,c,b);
   if(a===1){face(0,1,2);face(0,2,3)}
   else if(a===6){face(13,16,14);face(14,16,15)}
   else if(a>1)for(let j=0;j<2;j++){
    const p=1+(a-2)*3+j;
    face(p,p+3,p+4);face(p,p+4,p+1);
   }
  }
  if(valid)k.indexed(pts,'leaves',ns,ix,tones);
 }
 return height;
}

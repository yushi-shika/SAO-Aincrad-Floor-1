// Site definitions, exact siteFrame transforms, resident linkages, and Joint
// Frustum Lock sight-test helpers for the Plains Market ('market' in quarter-plains.js):
//   slot 0: ruby stall  (Orin; guests Dara, Gertie)
//   slot 1: jade stall  (Alba; guests Tova + nearby Mira at 3.43 m)
//   slot 2: ochre stall (Sera; guest Jos)
//   slot 3: exchange    (weighing colonnade; regulars Rhea, Ludo; nearby Janna)
//
// Coordinates match quarter-plains.js verbatim without modifying any existing file.
const {PI,sin,cos,max,hypot,round}=Math;

export const MARKET_SITE={
 id:'market',
 name:'三街道の市',
 x:21.577,
 y:799.11,
 yaw:-0.24059,
 radius:26
};

// Slot metadata shared by plains-fold geometry, mask, and parent resident-hours hooks.
export const plainsFoldSlots=[
 {
  slot:0,
  id:'market_ruby',
  kind:'stall',
  tone:'ruby',
  label:'赤天幕の露店',
  seller:'Orin',
  unitName:'Road / market / Orin',
  guests:['Road / market / Dara','Road / market / Gertie'],
  x:-7.32,y:-6.03,a:-1.204,w:4.382,d:1.749,goods:0,
  crates:round(4.382/.914),
  defaultOn:5.73,defaultOff:20.37
 },
 {
  slot:1,
  id:'market_jade',
  kind:'stall',
  tone:'jade',
  label:'緑天幕の露店',
  seller:'Alba',
  unitName:'Road / market / Alba',
  // Mira stands 3.43 m in front of Alba (beyond resident-hours.js 3.1 m auto-link)
  // and lingers 18 min past Alba's 19:19 departure; parent should couple Mira to slot 1.
  guests:['Road / market / Tova','Road / market / Mira'],
  x:8.76,y:-3.853,a:1.082,w:4.226,d:1.749,goods:3,
  crates:round(4.226/.914),
  defaultOn:6.15,defaultOff:19.62
 },
 {
  slot:2,
  id:'market_ochre',
  kind:'stall',
  tone:'ochre',
  label:'黄天幕の露店',
  seller:'Sera',
  unitName:'Road / market / Sera',
  guests:['Road / market / Jos'],
  x:-14.668,y:8.041,a:-0.937,w:3.251,d:1.749,goods:2,
  crates:round(3.251/.914),
  defaultOn:5.13,defaultOff:20.42
 },
 {
  slot:3,
  id:'market_exchange',
  kind:'exchange',
  tone:'jade',
  label:'計量回廊',
  // Exchange has no counter-role seller; Rhea (until 21:01) & Ludo (until 21:09)
  // stand directly inside the colonnade facing the scales and counters.
  seller:null,
  unitName:null,
  keepers:['Road / market / Rhea','Road / market / Ludo'],
  guests:['Road / market / Janna'],
  x:9.55,y:18.48,a:0.475,w:7.56,d:5.91,goods:-1,
  crates:3,
  defaultOn:8.28,defaultOff:21.15
 }
];

// Replicate quarter-plains.js siteFrame(k, x, y, a, w, d) exactly in market-local coords.
export function evalMarketFrame(world,x,y,a,w,d){
 const sx=MARKET_SITE.x,sy=MARKET_SITE.y,syaw=MARKET_SITE.yaw;
 const z0=world.height(sx,sy);
 const c0=cos(syaw),s0=sin(syaw);
 const ox=c0*x+s0*y;
 const oy=-s0*x+c0*y;
 const rot=syaw+a;
 const cr=cos(rot),sr=sin(rot);
 let z=world.height(sx+ox,sy+oy)-z0;
 for(const u of [-1,1]){
  for(const v of [-1,1]){
   const lx=u*w*.5,ly=v*d*.5;
   const wx=sx+ox+cr*lx+sr*ly;
   const wy=sy+oy-sr*lx+cr*ly;
   z=max(z,world.height(wx,wy)-z0);
  }
 }
 return {ox,oy,oz:z+.034,rot,c:cr,s:sr,w,d,z0};
}

// Transform market-site-local point (px, py, pz) into a slot's local frame (u, v, h).
export function toSlotLocal(frame,px,py,pz){
 const dx=px-frame.ox,dy=py-frame.oy,dz=pz-frame.oz;
 return [frame.c*dx-frame.s*dy,frame.s*dx+frame.c*dy,dz];
}

// Transform slot-local point (u, v, h) into world coordinates (wx, wy, wz).
export function toWorld(frame,u,v,h){
 return [
  MARKET_SITE.x+frame.ox+frame.c*u+frame.s*v,
  MARKET_SITE.y+frame.oy-frame.s*u+frame.c*v,
  frame.z0+frame.oz+h
 ];
}

// Build exact frames + 5-point sight-lock anchors for all 4 market slots.
export function marketFoldLayout(world){
 const z0=world.height(MARKET_SITE.x,MARKET_SITE.y);
 return plainsFoldSlots.map(spec=>{
  const frame=evalMarketFrame(world,spec.x,spec.y,spec.a,spec.w,spec.d);
  const hw=spec.w*.5,hd=spec.kind==='exchange'?2.85:1.15;
  const hMid=spec.kind==='exchange'?2.2:1.45;
  const hTop=spec.kind==='exchange'?4.3:2.75;
  // 5 anchor points (center + 4 outer canopy/arch corners) for Joint Frustum Lock.
  const anchors=[
   toWorld(frame,0,spec.kind==='exchange'?-.5:-.2,hMid),
   toWorld(frame,-hw,-hd,hMid),
   toWorld(frame,hw,-hd,hMid),
   toWorld(frame,-hw,hd,hTop),
   toWorld(frame,hw,hd,hTop)
  ];
  const center=toWorld(frame,0,spec.kind==='exchange'?-.4:-.1,hMid);
  const radius=spec.kind==='exchange'?5.2:3.1;
  return {...spec,frame,z0,center,radius,anchors};
 });
}

// Joint Frustum Lock visibility check for a market slot (matches resident-hours.js
// camera convention: look vector = (sin yaw * cos pitch, cos yaw * cos pitch, sin pitch),
// with extended far = 260 m so approaching down the straight south road in the evening
// never pops a stall closed while it is visibly ahead).
export function isSlotSeen(slotLayout,viewer,sun=null,options={}){
 if(!viewer)return false;
 const near=options.near??6;
 const far=options.far??260;
 const cone=cos(options.cone??1.187); // 68 deg half-angle, matching resident-hours.js
 const pitch=viewer.pitch??0,yaw=viewer.yaw??0,cp=cos(pitch);
 const ex=viewer.x,ey=viewer.y,ez=viewer.eye??1.62;
 const fx=sin(yaw)*cp,fy=cos(yaw)*cp,fz=sin(pitch);

 const inSight=(x,y,z)=>{
  const dx=x-ex,dy=y-ey,dz=z-ez,d=hypot(dx,dy,dz);
  if(d<near)return true;
  if(d>far)return false;
  return dx*fx+dy*fy+dz*fz>cone*d;
 };

 for(const [x,y,z] of slotLayout.anchors){
  if(inSight(x,y,z))return true;
  if(sun&&sun.z>0.01){
   const k=Math.min(14,2.6/max(.12,sun.z));
   const u=x-sun.x*k,v=y-sun.y*k;
   if(inSight(u,v,z-1.2)||inSight(.5*(x+u),.5*(y+v),z-.6))return true;
  }
 }
 return false;
}

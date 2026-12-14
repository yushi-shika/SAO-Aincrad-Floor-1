// The court before the labyrinth door. East, north and height in metres,
// in the same world frame as the packed tower. Every figure here was taken
// from worldgen/portal-court: the door leaves stand at grade, the ground is
// level to 3 cm as far as the ring where the meadow begins, and the axis
// of the door is x = 0. Pure numbers only, shared by the walk and the mesh.
const {PI,sin,cos,hypot,atan2,abs,sqrt,asin,min,max}=Math;
export const centre=[0,3120];
// Outer skin of the tower at the ground, and the last radius the meadow
// leaves bare (groves.js keeps tufts beyond 169 m from the tower's centre).
export const wallR=149.29,innerR=149.2,outerR=168.3;
export const floorZ=.07;
export const spread=12.5*PI/180;
// The carpet is as wide as the two leaves. It runs under them to the dark
// rebate behind, and ends on a straight sill where the road arrives.
export const carpet={half:12.9,south:2951.86,north:2970.18};
export const band=.6,wingX=carpet.half+band;
export const roundel={y:2961,r:4.35,half:4.6};
export const wicket=5.2,lane=.6;
export const polar=(r,f)=>[r*sin(f),centre[1]-r*cos(f)];
export const radius=(x,y)=>hypot(x,y-centre[1]);
export const bearing=(x,y)=>atan2(x,centre[1]-y);

// Two lantern pylons close the court at the sill. A low wall follows the
// outer course of each wing and returns along its end, leaving a walk
// beside the tower. Six standards line the carpet.
export const pylon={x:wingX+1.5,y:carpet.south+1.5,half:1.5};
export const wallLine=outerR-.4;
const wallFrom=asin((pylon.x+pylon.half)/wallLine);
export const arcBays=5,returnBays=4,returnEnd=153.2;
export const walls=[];
export const piers=[];
for(const side of [-1,1]){
 const step=(spread-wallFrom)/arcBays;
 for(let i=0;i<arcBays;i++){
  const a=side*(wallFrom+i*step),b=side*(wallFrom+(i+1)*step);
  walls.push({side,from:polar(wallLine,a),to:polar(wallLine,b),inward:[-sin((a+b)/2),cos((a+b)/2)],arc:true});
  if(i)piers.push({side,at:polar(wallLine,a),turn:-a,lamp:i%2===0,faces:[0,2]});
 }
 // Faces that no wall meets carry the tower's tile: quarter turns from
 // the one that looks away from the tower.
 piers.push({side,at:polar(wallLine,side*spread),turn:-side*spread,lamp:true,faces:[0,side>0?3:1]});
 const run=(wallLine-returnEnd)/returnBays;
 for(let i=0;i<returnBays;i++){
  const a=wallLine-i*run,b=wallLine-(i+1)*run;
  // The return faces the court, which lies towards the axis.
  walls.push({side,from:polar(a,side*spread),to:polar(b,side*spread),inward:[-side*cos(spread),-sin(spread)],arc:false});
  const end=i===returnBays-1;
  piers.push({side,at:polar(b,side*spread),turn:-side*spread,lamp:end||i===1,faces:end?[1,2,3]:[1,3]});
 }
}
// Beside each leaf the tower carries two lamp piers that begin 1.016 m up:
// they stood on the landing of the old flights. Each gets a plinth to the
// ground, and the jamb between them a foot under its 0.18 m soffit.
export const jamb={piers:[[12.63,14.07],[15.89,18.02]],face:2970.35,back:2972.3,top:1.016,
 column:[14.03,15.45],columnFace:2970.64,columnTop:.18};
export const standards=[roundel.y-4,roundel.y,roundel.y+4].flatMap(y=>[-1,1].map(side=>({side,x:side*(carpet.half+band/2),y})));
export const pedestal=.6,pierHalf=.31,wallHalf=.29;

// Stone underfoot. A pad widens the test for a body or a contact shade.
export function paved(x,y,pad=0){
 const u=abs(x);
 if(u<=wingX+pad&&y>=carpet.south-pad&&y<=carpet.north+pad)return true;
 if(u<wingX)return false;
 const r=radius(x,y);
 return r>=innerR-pad&&r<=outerR+pad&&abs(bearing(x,y))<=spread+pad/r;
}
const segment=(x,y,a,b)=>{
 const vx=b[0]-a[0],vy=b[1]-a[1],t=max(0,min(1,((x-a[0])*vx+(y-a[1])*vy)/(vx*vx+vy*vy)));
 return hypot(x-a[0]-t*vx,y-a[1]-t*vy);
};
const square=(x,y,cx,cy,h)=>hypot(max(0,abs(x-cx)-h),max(0,abs(y-cy)-h));
// Distance in plan to the nearest thing that stands on the court.
export function standing(x,y){
 let d=min(square(x,y,pylon.x,pylon.y,pylon.half),square(x,y,-pylon.x,pylon.y,pylon.half));
 if(d>24)return d;
 for(const s of standards)d=min(d,square(x,y,s.x,s.y,pedestal));
 for(const w of walls)if(w.side*x>0)d=min(d,segment(x,y,w.from,w.to)-wallHalf);
 for(const p of piers)if(p.side*x>0)d=min(d,hypot(x-p.at[0],y-p.at[1])-pierHalf*1.2);
 return d;
}

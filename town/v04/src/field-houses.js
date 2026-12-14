// Rebuilt by worldgen/holdings.mjs from surveyed locations and local pivots.
export const homesteads=[
 [-159,576.4,0.97718927,-0.21237025,1.07,1],
 [199,466,-0.97769766,0.21001734,0.856,1],
 [-459,409,0.97479412,0.22310628,0.78,0],
 [-224,392.5,0.42575526,-0.90483836,0.744,0],
 [122,369,0.99740912,-0.07193776,0.878,0],
 [353,714,-0.30334748,0.95288001,1.07,0],
 [215,445.5,0.18964079,0.98185354,0.843,0],
 [-202,385,0.94923542,0.31456654,1.1,0],
 [-181,571,0.97697638,-0.21334749,1.19,0],
 [220,467,0.98200422,-0.18885895,1.18,0],
 [407,338,0.59783401,-0.80161992,1.16,0],
 [141,370,0.98592114,-0.16721093,1.14,0],
 [336,702,0.92754768,0.37370483,0.861,0],
 [-172,555,0.32479627,0.945784,0.85,0]
];
export function buildingAt(x,y,r){
 if(y<318||y>733||Math.abs(x)>480)return false;
 for(const [a,b,c,s,k,mill] of homesteads){
  const dx=x-a,dy=y-b;
  if(Math.abs(dx)>15||Math.abs(dy)>15)continue;
  if(mill){
   if(dx*dx+dy*dy<=(3.83*k+r)**2)return true;
   const u=dx*c+dy*s,v=dy*c-dx*s;
   if(u< -2.74*k&&u> -3.852*k-r&&Math.abs(v)<1.52*k+r)return true;
  }else{
   const u=Math.max(0,Math.abs(dx*c+dy*s)-4.471*k);
   const v=Math.max(0,Math.abs(dy*c-dx*s)-7.46*k);
   if(u*u+v*v<=r*r)return true;
  }
 }
 return false;
}

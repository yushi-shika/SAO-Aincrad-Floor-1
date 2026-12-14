// Mill flour-bag arrangements for the plains windmill flourShed (lower oak
// deck, upper cedar shelf) and the adjacent 3-sack yard cluster.
//
// Designed around the exact structural bays of flourShedFoundation(f)
// (stanchions & knee braces at x = -3.26, -1.356, +1.356, +3.26, y = 1.08;
// upper front bearer z = 1.395..1.519; upper shelf underside z = 1.507;
// upper shelf top z = 1.635; rear walnut studs y_front = 1.8775; upper casks
// j = -3..0 reaching x <= +0.399) and Rilla's standing gaze at (0.347, -0.26).
import {emitTiedSack,emitOpenFlourSack,emitLyingSack} from './flour-bag-kit.js';

const DECK_Z=.465;
const SHELF_Z=1.635;

export function flourShedBags(f){
 if(!f.detail)return;

 // -------------------------------------------------------------------------
 // 1. LOWER OAK DECK (z_top = 0.465 m, clear height 0.930 m to front bearer
 //    and 1.042 m to upper shelf underside). Organized into the 3 timber bays.
 // -------------------------------------------------------------------------

 // Left bay (x in [-3.20, -1.41]): 2 cross-stacked horizontal sacks + 1 slumped upright
 emitLyingSack(f,{
  x:-2.64,y:1.50,z:DECK_Z,yaw:.22,
  length:.76,width:.46,height:.26,
  cloth:'burlap',stripe:'none',flourDust:.18,seed:11
 });
 emitLyingSack(f,{
  x:-2.62,y:1.51,z:DECK_Z+.235,yaw:-.18,
  length:.72,width:.44,height:.25,drapeSag:.034,
  cloth:'flax',stripe:'doubleRed',flourDust:.28,seed:12
 });
 emitTiedSack(f,{
  x:-1.80,y:1.48,z:DECK_Z,yaw:.28,
  h:.84,rx:.295,ry:.265,
  leanX:-.042,leanY:.032,neckTiltX:-.024,neckTiltY:.016,slump:1.08,
  cloth:'bleached',stripe:'tripleIndigo',flourDust:.24,hasTag:true,seed:13
 });

 // Center working bay (x in [-1.29, +1.29]), directly in front of Rilla:
 // 2 full tied sacks + 1 open rolled-cuff sack with heaped flour & wooden scoop
 emitTiedSack(f,{
  x:-.82,y:1.47,z:DECK_Z,yaw:-.24,
  h:.85,rx:.305,ry:.275,
  leanX:.028,leanY:.036,neckTiltX:.022,neckTiltY:.018,slump:1.05,
  cloth:'oatmeal',stripe:'mossBand',flourDust:.22,hasTag:false,seed:21
 });
 emitTiedSack(f,{
  x:-.08,y:1.52,z:DECK_Z,yaw:.14,
  h:.87,rx:.312,ry:.278,
  leanX:-.016,leanY:.042,neckTiltX:-.018,neckTiltY:.026,slump:1.10,
  cloth:'hemp',stripe:'bandRed',flourDust:.26,hasTag:true,seed:22
 });
 emitOpenFlourSack(f,{
  x:.68,y:1.40,z:DECK_Z,yaw:-.18,
  h:.58,rx:.285,ry:.258,
  cloth:'bleached',stripe:'doubleRed',seed:23
 });

 // Right bay (x in [+1.41, +3.20]): 1 slumped upright + 2 cross-stacked horizontal sacks
 emitTiedSack(f,{
  x:1.84,y:1.48,z:DECK_Z,yaw:-.26,
  h:.86,rx:.300,ry:.270,
  leanX:.034,leanY:.030,neckTiltX:.024,neckTiltY:-.012,slump:1.06,
  cloth:'flax',stripe:'doubleRed',flourDust:.25,hasTag:true,seed:31
 });
 emitLyingSack(f,{
  x:2.65,y:1.50,z:DECK_Z,yaw:-.24,
  length:.76,width:.46,height:.26,
  cloth:'hemp',stripe:'singleRed',flourDust:.18,seed:32
 });
 emitLyingSack(f,{
  x:2.64,y:1.51,z:DECK_Z+.235,yaw:.20,
  length:.71,width:.43,height:.245,drapeSag:.034,
  cloth:'oatmeal',stripe:'mossBand',flourDust:.24,seed:33
 });

 // -------------------------------------------------------------------------
 // 2. UPPER CEDAR SHELF (z_top = 1.635 m, right of the 4 wooden casks x <= 0.40)
 //    1 tied upright + 2 cross-stacked horizontal sacks + 1 tied upright
 // -------------------------------------------------------------------------
 emitTiedSack(f,{
  x:.94,y:1.52,z:SHELF_Z,yaw:-.22,
  h:.78,rx:.275,ry:.250,
  leanX:-.014,leanY:.030,neckTiltX:-.022,neckTiltY:.014,slump:1.02,
  cloth:'bleached',stripe:'tripleIndigo',flourDust:.26,hasTag:false,seed:41
 });
 emitLyingSack(f,{
  x:1.82,y:1.50,z:SHELF_Z,yaw:.16,
  length:.74,width:.44,height:.245,
  cloth:'oatmeal',stripe:'doubleRed',flourDust:.22,seed:42
 });
 emitLyingSack(f,{
  x:1.84,y:1.51,z:SHELF_Z+.222,yaw:-.15,
  length:.68,width:.41,height:.23,drapeSag:.030,
  cloth:'bleached',stripe:'bandRed',flourDust:.30,seed:43
 });
 emitTiedSack(f,{
  x:2.72,y:1.52,z:SHELF_Z,yaw:.34,
  h:.75,rx:.275,ry:.248,
  leanX:-.030,leanY:.028,neckTiltX:-.025,neckTiltY:.018,slump:1.06,
  cloth:'flax',stripe:'mossBand',flourDust:.24,hasTag:true,seed:44
 });
}

// ---------------------------------------------------------------------------
// 3. NEARBY OUTDOOR YARD FLOUR SACKS beside flourShed (exact existing centres
//    & collision footprints in windmill(k): [8.287,-4.77], [9.154,-4.646],
//    [8.856,-3.938]). Each bottom conforms smoothly to local turf slope.
// ---------------------------------------------------------------------------
function terrainSlope(k,x,y,d=.28){
 const gx=(k.g(x+d,y)-k.g(x-d,y))/(2*d);
 const gy=(k.g(x,y+d)-k.g(x,y-d))/(2*d);
 return [gx,gy];
}

export function flourYardBags(k){
 if(!k.detail)return;

 // Hero foreground sack (visible bottom-left of g4_staddleA_loft-rack990.jpg)
 {
  const x=8.287,y=-4.77;
  emitTiedSack(k,{
   x,y,z:k.g(x,y)-.018,yaw:.62,
   h:.92,rx:.355,ry:.320,
   leanX:.030,leanY:-.022,neckTiltX:.034,neckTiltY:-.016,slump:1.12,
   cloth:'bleached',stripe:'doubleRed',flourDust:.32,hasTag:true,
   groundSlope:terrainSlope(k,x,y),baseDrop:.006,seed:51
  });
 }

 // Companion heavy upright sack leaning subtly toward the hero sack
 {
  const x=9.154,y=-4.646;
  emitTiedSack(k,{
   x,y,z:k.g(x,y)-.018,yaw:-.48,
   h:.83,rx:.320,ry:.290,
   leanX:-.038,leanY:.018,neckTiltX:-.026,neckTiltY:.020,slump:1.08,
   cloth:'oatmeal',stripe:'tripleIndigo',flourDust:.24,hasTag:true,
   groundSlope:terrainSlope(k,x,y),baseDrop:.006,seed:52
  });
 }

 // Third sack resting horizontally on the turf beside the standing pair
 {
  const x=8.856,y=-3.938;
  emitLyingSack(k,{
   x,y,z:k.g(x,y)-.018,yaw:.38,
   length:.625,width:.415,height:.25,drapeSag:0,
   cloth:'hemp',stripe:'mossBand',flourDust:.20,
   groundSlope:terrainSlope(k,x,y),baseDrop:.008,seed:53
  });
 }
}

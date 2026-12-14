// Two working edges of the south shore, either side of the sail beach.
// Rope is laid on the level lake road; cloth whitens behind the ridge.
// The sail mended between them needs both. Same tuples as watermarks.js:
// the view uses the local bearings of craft.place. No atlas pin is added.
import {ropewalk} from './lakeside-traces-rope.js';
import {bleachGreen} from './lakeside-traces-bleach.js';
const deg=Math.PI/180;
export const lakesideTraces=[
 {id:'field_ropewalk',name:'三つ撚りの綱打ち場',x:957,y:1215,yaw:33*deg,radius:14,
  view:[-1.15,-12.9,.06,-.03],note:'三本の撚りが一本にまとまる所で、木の独楽が止まっている。濡れ布の青い耳は、稜線の向こうで晒している帆布と同じ織り。',build:ropewalk},
 {id:'field_bleach',name:'帆布を晒す窪地',x:1614,y:1270,yaw:6.84*deg,radius:11,
  view:[-.35,-10.4,.02,-.07],note:'日ごとに白くなる四筋の布が、高水の鐘のほうへ伸びている。杭の輪は、湖道で打ったばかりの三つ撚り。',build:bleachGreen}
];
// Ground wear for worksoil.js, keyed like its own table (site id without
// "field_"): half-width, wear, dampness, then pairs of local coordinates.
// Only an inner leg keeps its full strength, so each line has a short lead.
export const lakesideRoutes={
 ropewalk:[
  // the maker's beat beside the strands, and round the jack to the bench
  [.4,.8,.2, .62,-11.2, .6,-10.2, .56,-4, .58,2.2, .52,8.6, .5,9.6],
  [.3,.62,.18, -.6,-9.4, -.58,-3, -.56,2.4, -.6,3.4],
  [.46,.82,.22, -1.3,-11.6, -.5,-11.9, .7,-11.8, 1.7,-10.6, 2.3,-8.9, 2.6,-8.2],
  [.3,.7,.2, 1.6,-7.6, 2.4,-6.6, 3.9,-6.5, 4.4,-7.6],
  // the sledge has been dragged up the walk: two runner grooves that fade
  [.1,.78,.3, -.3,9.9, -.3,10.6, -.32,11.9, -.3,12.9],
  [.1,.78,.3, .3,9.9, .3,10.6, .31,12.1, .3,13.1],
  [.26,.66,.2, -.9,9.4, -1.7,8.6, -2.2,8.1, -2.5,8.2]
 ],
 bleach:[
  // mown and watered under each length; the last one bare to its head
  [.5,.56,.5, -3,-7.4, -3,-6.8, -3,6.9, -3,7.5],
  [.5,.56,.52, -1,-7.8, -1,-7.2, -1,6.4, -1,7],
  [.5,.56,.5, 1,-7.2, 1,-6.6, 1,7.1, 1,7.7],
  [.5,.6,.42, 3,-7.6, 3,-7, 3,.4, 3,6.8, 3,7.4],
  // barefoot lanes between them, the foot path and the way to the bench
  [.15,.64,.3, -2,-8.4, -2,-7.5, -2,-1, -1.98,6.2, -2,7.1],
  [.15,.66,.3, 0,-8.6, 0,-7.6, .02,-2, 0,3, 0,6.6, 0,7.4],
  [.15,.66,.3, 2,-8.4, 2,-7.5, 1.98,-3, 2,2, 2,6.4, 2,7.2],
  [.2,.72,.3, -5.3,-6.9, -4.3,-6.6, -2.2,-7.9, 0,-8.1, 2,-7.9, 3.6,-7.5, 4.4,-7.1],
  [.3,.76,.24, -3.4,-6.4, -4.3,-6.2, -4.9,-5.3, -5.1,-4.9, -5.2,-4.5]
 ]
};

// Small local changes to existing walks. Coordinates are in metres.
// The thin watercourse and swath marks share this frame with worksoil.
import {drain} from './verge-works-drain.js';
import {cuts} from './verge-works-cuts.js';
export const vergeWorks=[
 {id:'field_drain',x:501.13,y:-127.45,yaw:178.2*Math.PI/180,radius:15,
  name:'南壁の暗渠',view:[.336,-5.164,-.042,-.171],
  note:'車輪の跡を横切る短い鉄格子。水は路肩の石の口へ入り、向こう側の草むらへ抜けていく。',build:drain},
 {id:'field_cuts',x:1048.49,y:274.95,yaw:141*Math.PI/180,radius:19,
  name:'刈り草の丘',view:[-.839,-12.263,.164,-.053],
  note:'赤い紐で束ねた草が丘の両側に並ぶ。草に隠れた穂先と、刈り残した短い茎が風の向きに傾いている。',build:cuts}
];

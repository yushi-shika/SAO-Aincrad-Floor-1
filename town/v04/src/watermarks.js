// The lake circuit. View tuples use the same local bearings as craft.place.
import {bell} from './watermarks-bell.js';
import {oars,ferry} from './watermarks-skiffs.js';
import {flume} from './watermarks-flume.js';
import {hook} from './watermarks-catch.js';
import {rust} from './watermarks-rust.js';
import {tack} from './watermarks-sail.js';
import {lantern} from './watermarks-lantern.js';

export const watermarks=[
 {id:'field_bell',name:'高水の鐘',x:1658,y:1637,yaw:-1.604,radius:16,
  view:[-2.4,-9.84,.215,.194],note:'湖を見下ろす見張り場。測り縄の赤い結び目が、鐘の引き綱の隣で尺の赤い線に重なる。',build:bell},
 {id:'field_oars',name:'櫂直しの入江',x:1278,y:1254,yaw:-.557,radius:14,
  view:[-.416,-9.126,.017,.003],note:'舟を引き上げ、傷んだ外板に新しい木を継いだ。五本の櫂が風に当たっている。',build:oars},
 {id:'field_ferry',name:'雨覆いの渡し',x:-1367,y:1734,yaw:2.113,radius:11,
  view:[.898,-4.474,-.057,-.123],note:'引き綱をひと巻きずつ杭に戻し、柳の骨に雨覆いを結んだ。次の荷だけが岸で待つ。',build:ferry},
 {id:'field_flume',name:'汀の揚げ樋',x:925,y:1349,yaw:.664,radius:12,
  view:[7.55,-6.97,-.948,.086],note:'干上がった水路の脇で、石の白い水痕と木の軸受けの色が変わる高さが揃う。',build:flume},
 {id:'field_hook',name:'魚籠の吊り秤',x:796,y:1550,yaw:1.525,radius:13,
  view:[1.45,-9.236,-.176,.059],note:'吊り秤の片側に魚籠、もう片側には分銅。隣の手車にはぬれ布をかけた浅箱が積まれている。',build:hook},
 {id:'field_rust',name:'錆びた船揚げ場',x:780,y:1746,yaw:1.312,radius:12,
  view:[6.48,-8.208,-.519,.069],note:'手回しの歯車は錆びつき、引き上げられたままの舟は骨組みだけを残す。',build:rust},
 {id:'field_tack',name:'帆を繕う浜',x:1451,y:1373,yaw:-1.013,radius:14,
  view:[1.625,-9.527,-.219,.157],note:'縁のかがりと継ぎ当てが陽に透ける。手前の布には、まだ糸巻きから赤い糸がつながっている。',build:tack},
 {id:'field_lantern',name:'岬の合図灯',x:1221,y:2101,yaw:2.737,radius:12,
  view:[-2.346,-10.532,.164,.142],note:'ひとつは沖へ合図を送り、もうひとつは芯を替えるため、扉を開けたまま台に下りている。',build:lantern},
];

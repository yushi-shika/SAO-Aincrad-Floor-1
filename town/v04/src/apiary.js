import {beeWall} from './apiary-boles.js';
import {rookery} from './apiary-dove.js';
import {chandler} from './apiary-wax.js';
import {wildRose} from './apiary-rose.js';
import {flowerShift} from './apiary-harvest.js';
import {crosswind} from './apiary-barn.js';

export const apiary=[
 {id:'field_bees',name:'七つの蜂窓',x:281,y:1002,yaw:0,radius:19,view:[-4.39,-4.9,0.62831853,0.001745],
  note:'石垣に編み籠が六つ。空いている一窓と、作りかけの籠の間に湿った踏み跡が続く。',build:beeWall},
 {id:'field_dove',name:'麦畑の鳩楼',x:164,y:1473,yaw:2.0952046820334465,radius:13,view:[-2.54,-17.2,0.130201562,0.32114058],
  note:'八角の鳩楼。麦を仕分ける棚があり、裏の小窓から白い羽根がのぞく。柱の間から風車の帆が見える。',build:rookery},
 {id:'field_sunring',name:'蜜蝋の灯し場',x:192,y:1144,yaw:-0.890117918517108,radius:15,view:[-2.46,-12.31,0.215,0.261],
  note:'編み籠と同じ印の蜜蝋を煮て、二本ずつ芯を掛ける。風の通る軒下でろうそくが冷めるのを待つ。',build:chandler},
 {id:'field_gate',name:'野薔薇の抜け道',x:135,y:967,yaw:-0.933227551041368,radius:11,view:[0.708,-8.158,-0.078,0.039],
  note:'栗の枝を組んで、古い石垣の切れ目に薔薇を這わせている。向こうには牧場の屋根がのぞく。',build:wildRose},
 {id:'field_gather',name:'香草を積む丘',x:468,y:1160,yaw:1.2217304763960306,radius:18,view:[-2.1,-8,0.34,-0.019],
  note:'風を通していた花穂を編み籠に移す。すだれの上に残った紫の花が、荷車の轍までこぼれている。',build:flowerShift},
 {id:'field_turn',name:'風を分ける納屋',x:-267,y:1522,yaw:1.335142001052224,radius:14,view:[0,-9.3881906,0,0.337],
  note:'午後4時半ごろ、麦穂を刻んだ西口の平石に立つと、奥の丸窓に日が重なる。風の抜ける大戸の脇には、麦を選り分けた箕が残る。',build:crosswind}
];


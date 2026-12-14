// Minor weather stations encountered on foot, with no pins or new routes.
import {meridian,meridianYaw} from './airshed-meridian.js';
import {windcloth} from './airshed-air.js';
import {fogBow} from './airshed-hazel.js';
import {rainTiles} from './airshed-chalk.js';
import {cloudWatch,cloudYaw} from './airshed-storm.js';
export const airshed=[
 {id:'field_storm',name:'雲鏡の丘',x:1067,y:746,yaw:cloudYaw,radius:17,view:[-.448,-3.443,.172,-.157],
  note:'黒い鏡に映る雲を、三つの輪で追う。明日の風を旅人に知らせる布の笠には、上下どちらにも吊り金具がある。',build:cloudWatch},
 {id:'field_chalk',name:'畑の雨尺',x:440,y:2473,yaw:.451,radius:13,view:[-1.166,-3.674,.292,-.227],
  note:'雨の深さを読む白い筒と、雨を貯める三列の瓦。石槽の下では、欠け瓦がひとつ、苗床へ水を渡している。',build:rainTiles},
 {id:'field_hazel',name:'霧の櫛',x:-264,y:2586,yaw:.115,radius:16,view:[.142,-3.146,.357,-.107],
  note:'しならせたハシバミの枝から糸を張り、霧のしずくを集めている。切れた糸の隣に赤い結び目。樋の先には両耳の壺がある。',build:fogBow},
 {id:'field_air',name:'風をはらむ継ぎ布',x:451,y:1690,yaw:2.01177,radius:17,view:[2.568,-4.92,-.269,.038],
  note:'吹き流しの尾に赤と白の切れ端が結んである。青い当て布に白い三角。風読みの詰所の裁ち台にも、同じ形の布がある。',build:windcloth},
 {id:'field_ridge',name:'時計をのぞく丘',x:248,y:2838,yaw:meridianYaw,radius:12,view:[0,-2.2,0,.013],
  note:'真鍮の輪が二つ重なるところで足を止める。輪の真ん中に、北都の大時計が小さく収まる。',build:meridian}
];

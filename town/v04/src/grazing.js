// Unmarked pasture discoveries. Positive local Y follows the drove upstream.
// Keep these independent of the town quarters, map and waypoints.
import {fold,pastureGate,herds} from './grazing-fold.js';
import {woolRun} from './grazing-fibre.js';
import {hayrack} from './grazing-forage.js';
import {haywagon,cartwheel} from './grazing-wheels.js';
import {flax} from './grazing-flax.js';
import {cress} from './grazing-spring.js';
import {sill} from './grazing-sill.js';
import {tether} from './grazing-tether.js';

export const grazing=[
 {id:'field_pastureGate',name:'移牧の木戸',x:-81,y:969,yaw:-.94788,radius:13,view:[-.272,-4.139,-.061,-.146],
  note:'開いた木戸の向こうに親子がいる。柳の編み柵には白い毛が引っかかっている。',build:pastureGate},
 {id:'field_fold',name:'丘の羊囲い',x:-152,y:1020,yaw:-.85521,radius:26,view:[-.21,-3.157,-.512,-.266],
  note:'石を空積みにした囲いの中で、小さな鈴を下げた羊が顔を上げる。奥の細い追い道は毛を干す丘へ抜ける。',build:fold},
 {id:'field_herds',name:'塩飼いの丘',x:353,y:1429,yaw:.87,radius:25,view:[.16,-4.082,.052,-.227],
  note:'巻き角の雄羊と仔羊たち。風を避けた石垣の内側に、岩塩を入れた木槽がある。',build:herds},
 {id:'field_woolRun',name:'洗い毛の干し場',x:-225,y:1087,yaw:-.8282,radius:19,view:[-1.351,-5.261,.227,-.105],
  note:'洗い桶の向こうに干した生成りの羊毛。藍色の綛の下に、洗い上がった毛が籠からこぼれそうに盛られている。',build:woolRun},
 {id:'field_hayrack',name:'風通しの干し草塚',x:297,y:891,yaw:.239,radius:17,view:[-.815,-4.941,-.028,-.042],
  note:'一本の芯木を囲んで草を積み、高床の下に風を通す。櫛の歯が並ぶ熊手の脇にはまだ乾かす束が残る。',build:hayrack},
 {id:'field_haywagon',name:'積み荷の草の香',x:-297,y:802,yaw:2.925,radius:15,view:[1.642,-5.352,-.211,-.035],
  note:'ずれないように綱を掛けた草の荷車。轅は草むらに下ろし、後輪に木の楔を差している。',build:haywagon},
 {id:'field_cartwheel',name:'車輪の仕立て場',x:-446,y:1090,yaw:-1.497,radius:13,view:[.854,-3.697,-.181,-.223],
  note:'作業台に横たえた白木の車輪と、鉄輪をはめた古い車輪。鉋屑が細く丸まっている。',build:cartwheel},
 {id:'field_flax',name:'亜麻の糸車',x:-123,y:1350,yaw:-1.489,radius:13,view:[.213,-3.589,-.052,-.157],
  note:'種の残る亜麻の束と、手前の糸車。糸巻きから伸びる一本を辿ると、赤い紐でくくった繊維に届く。',build:flax},
 {id:'field_cress',name:'クレソンの洗い鉢',x:576,y:692,yaw:-.997,radius:12,view:[.596,-3.336,-.031,-.222],
  note:'石の鉢に細い水が落ちる。摘んだクレソンの束を割り木に載せて水を切り、柳の籠に集めている。',build:cress},
 {id:'field_sill',name:'外した三本の牧柵',x:-534,y:657,yaw:1.673,radius:18,view:[-.86,-4.751,.449,-.151],
  note:'敷石の両側に三つずつ、丸太を通す穴。通り道を空けるために抜いた横木は、二股の杭の上で結わえてある。',build:sill},
 {id:'field_tether',name:'荷鞍の休み杭',x:-239,y:657,yaw:1.855,radius:13,view:[-1.056,-3.427,.289,-.205],
  note:'鞍敷きの縁取りは丘の糸と同じ藍と茜。緩めた腹帯と二つの柳籠が荷下ろしの跡を残す。',build:tether}
];

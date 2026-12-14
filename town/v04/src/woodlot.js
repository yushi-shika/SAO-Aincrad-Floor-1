// Unmapped work in the western woods and the moor below the escarpment.
// Views are measured from the player's eyes in each plot's own frame.
import {oak} from './woodlot-oak.js';
import {bridge} from './woodlot-crossing.js';
import {cedar} from './woodlot-pine.js';
import {amber} from './woodlot-amber.js';
import {mould} from './woodlot-dye.js';
import {wayfarer} from './woodlot-fork.js';
import {stone} from './woodlot-stone.js';
import {peat} from './woodlot-peat.js';
import {ledge} from './woodlot-fall.js';

export const woodlot=[
 {id:'field_oak',name:'芽吹きの切り株',x:-927,y:699,yaw:-2.27,radius:15,view:[-.172,-3.68,-.096,-.21],
  note:'樫の木口を横切る、幅の狭い年輪。株の縁に若枝が萌え、奥には伐りそろえた枝がひと抱え。',build:oak},
 {id:'field_bridge',name:'雨沢の丸太渡り',x:-973,y:1365,yaw:-1.837,radius:12,view:[.615,-5.865,-.139,-.247],
  note:'雨水の通り道に四本の丸太。手すりの新しい縄と同じ高さまで、隣の倒木も枝を払ってある。',build:bridge},
 {id:'field_cedar',name:'松脂の受け壺',x:-1084,y:1169,yaw:-1.49,radius:14,view:[.12,-3.71,-.072,-.123],
  note:'刻み跡を伝う松脂が銅の樋を下り、青い縁の壺にたまる。根元には手桶と、先の飴色に染まったへら。',build:cedar},
 {id:'field_amber',name:'樹脂運びの休み木',x:-571,y:1843,yaw:-1.88,radius:16,view:[.242,-3.477,-.155,-.199],
  note:'股木に預けた天秤棒の片方だけ、まだ壺に蓋がない。切り株の上で松葉を巻き込んだ樹脂が固まっている。',build:amber},
 {id:'field_mould',name:'虫こぶの試し染め',x:-287,y:1786,yaw:-1.31,radius:19,view:[.24,-3.774,-.16,-.133],
  note:'樫の枝と、虫こぶでいっぱいの籠。臼の底には砕いた殻。染め上がった布に、絞ったところだけ白い菱が残った。',build:mould},
 {id:'field_wayfarer',name:'傾く陽の分かれ木',x:-163,y:1947,yaw:-1.936,radius:13,view:[.212,6.841,-3.051,.113],
  note:'低い陽を拾う枝先の真鍮。白い石の枝と菱染めの枝が分かれ、幹の裏の古い折れ口には小さな巣がある。',build:wayfarer},
 {id:'field_stone',name:'石臼の送り場',x:-466,y:1995,yaw:-.5,radius:15,view:[.165,-4.397,-.089,-.176],
  note:'臼の目から外へ走る細い溝。裏手の岩には楔の列が残り、もう一枚の石臼は穴に縄を通して橇に縛ってある。',build:stone},
 {id:'field_peat',name:'泥炭を干す丘',x:-1540,y:1445,yaw:-.08,radius:13,view:[.428,-3.783,-.194,-.189],
  note:'風の通る隙間をあけて積んだ泥炭。柳の背負い籠には乾いた分だけ詰めて、肩紐の擦れた片側を赤い端切れで繕ってある。',build:peat},
 {id:'field_ledge',name:'倒木の下道',x:-1324,y:966,yaw:-1.5,radius:16,view:[.232,-9.262,.077,.041],
  note:'土を抱えた根が起き上がり、向かいの木の股に古い幹が渡る。背に生えた若木の下、茸のひさしに黄色い斑の山椒魚がいる。',build:ledge},
];

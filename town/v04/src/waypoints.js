// Metres in the survey's east/north system. Positive yaw looks east from north.
// Descriptive map anchors are separate from safe standing positions.
import {relocated,shifts} from './district-centres.js';
import {parapets} from './battlements.js';
import {quarters} from './quarters.js';
import {place} from './craft.js';
import {landmarks} from './traverse.js';
const local=(key)=>landmarks.find(row=>row.id===key);
const source=[
 ['gates','はじまりの街','entry'],['overview','時計塔の広場','tower'],
 ['depart','公会堂','hall'],['steps','南の見晴らし台',-107.788,-170.24,Math.PI,-.117],
 ['orchard','北門と石橋','orchard'],['pasture','果樹園の先','meadow'],
 ['garden','石垣の曲がり道','wayside'],['rest','見返りの丘',38.042,724.,-.177,-.043],
 ['pond','西の小湖',-655.,253.,Math.PI,-.073],
 ['horunka','ホルンカ',-2380.42,2598.82,-.23,.11],['grove','西の森',-1050.,1590.,.25,.009],
 ['pass','北の洞窟',-2670.95,5441.37,.176,.17],
 ['plains','ラータ平原',-9.,1433.,.713,.002],
 ['canyon','ダルハリ地塁',125.,2074.,-.15,.047],
 ['medai','メダイ',2308.35,2228.75,.19,.12],
 ['lake','東の湖沼',2544.7,2536.36,.707,-.015],
 ['ruin','東の遺跡',3046.34,5548.26,.225,.18],
 ['join','北の合流点',-229.7,7276.62,-.72,.17],
 ['town','トールバーナ',166.96,8106.32,-.35,.16],
 ['tower','第一層迷宮区',24.,9243.,-.165,.28]
];
export function regionalPlaces(sites={}){
 const old=source.map(([id,title,x,y,yaw,pitch])=>{
   const key=id==='lake'?'medai':id;
   const a=typeof x==='string'?local(x):shifts[key]?relocated(key,{x,y,yaw,pitch}):{x,y,yaw,pitch};
   const b=sites[id]||{};
   return {...a,...b,id,title};
 });
 const places=quarters.map((q,i)=>({
  ...place(q,...q.view),id:({market:'crossMarket',roses:'roseSpring'})[q.id]||q.id,title:q.name,region:q.region,note:q.note,priority:q.id==='market'?0:5+i,
  roadside:true,focus:[q.x,q.y],radius:q.radius
 }));
 return [...old,...places,...parapets];
}

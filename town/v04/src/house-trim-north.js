// Tolbana: the northern town of ashlar pilasters, string courses and red
// paint. Its side walls repeated one bare window up to three floors. Timber
// houses get ledged shutters and a trough, stone houses either panelled
// leaves or a label mould with wrought iron on the sill. The eight-ray
// star of the gate lamps turns up small, in brass, on each.
import {WOOD,POST,BOARDS,IRON,GOLD,tint,mix,lin,iron,brass,cream,hash,
 tall,leafHeight,headroom,slab,plate,star,straps} from './house-trim-kit.js';
import {drapedCloth,windowGuard,seatedSillPots,bracketedFlowerBox,stoneLabel,wallAnchor} from './house-trim-hooks.js';

const blooms=[lin(.779,.184,.107),lin(.646,.121,.22),lin(.814,.674,.639)];

function leaf(K,x,z,w,s,angle,panelled,hs,tier){
 const H=K.frame(x,-.098,z+.04,s*angle),L=H.frame(s*w*.5,0,0,0),h=leafHeight,face=-.035;
 if(tier===0)slab(L,0,0,w,h,face,.035,[panelled?POST:BOARDS,hs.paint]);
 else if(tier===1){
  if(panelled){
   // Stiles and three rails stand proud of two sunk panels.
   const raised=[POST,tint(hs.paint,1.2)];
   for(const u of [-1,1])plate(L,u*(w*.5-.032),0,.064,h,face-.012,raised);
   for(const [v,t] of [[0,.12],[h*.44,.085],[h-.1,.1]])plate(L,0,v,w-.128,t,face-.012,raised);
  }else{
   for(const v of [.12,h-.18])plate(L,0,v,w,.082,-.062,[WOOD,tint(hs.paint,.73)]);
   L.beam([s*w*.34,face-.02,.214],[-s*w*.34,face-.02,h-.19],.036,.07,[WOOD,tint(hs.paint,1.17)]);
  }
 }else{
  star(L,0,face-(panelled?.006:.042),h*.735,.046,[GOLD,brass]);
  if(panelled)for(const v of [.2,h-.22])plate(L,-s*(w*.5-.02),v,.04,.1,face-.016,[IRON,iron]);
  else straps(L,w,s,-.0655);
 }
}
export function north(K,hs,wl,tier){
 const timber=hs.boards,panelled=!timber&&wl.room>=.3&&hs.seed%2===0,stonework=!timber&&!panelled;
 const room=headroom(hs,1);
 for(let row=1;row<hs.levels;row++){
  const z=wl.sill(row),top=row===hs.levels-1;
  for(let j=0;j<wl.count;j++){
   const x=wl.bay(j),seed=hash(hs.seed,wl.side,row,j);
   const shut=timber||panelled||(top&&hs.levels>2&&wl.room>=.3);
   const hooded=stonework?!shut:!timber&&row===1&&hs.levels>2;
   const fenced=stonework&&hooded&&(j+hs.variant)%2===0;
   const boxed=timber&&(j+row+hs.variant)%3===0;
   if(shut)for(const s of [-1,1])
    leaf(K,x+s*wl.hinge,z,wl.room,s,.04+.1*((seed>>>(s+2))%8)/8,!timber,hs,tier);
   if(hooded)stoneLabel(K,x,z+tall+.108,wl.opening+.38,room,hs,tier);
   if(fenced){
    windowGuard(K,x,z,wl.opening+.15,hs,tier);
    seatedSillPots(K,x,z,wl.opening-.1,hs,seed,tier,blooms,false);
   }
   if(boxed)bracketedFlowerBox(K,x,z,wl.opening+.1,hs,seed,tier,blooms);
   if(!fenced&&!boxed&&seed%8===0)
    drapedCloth(K,x+(seed%5-2)*.04,z,wl.opening*.50,.44+.02*(seed%9),seed,
     [tint(hs.dye,.86),mix(cream,hs.dye,.18),tint(hs.paint,.78),tint(hs.dye,.74)],tier);
  }
  if(!timber&&tier===2)for(let j=1;j<wl.count;j++)if(hash(hs.seed,wl.side,row,j,5)%2)
   wallAnchor(K,wl.post(j),row*hs.step+hs.step*.5,j%2?1:-1);
 }
}

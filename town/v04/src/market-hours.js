// Market clock. One proprietor owns each stall, its inventory,
// lighting and any short visits. Times are in decimal local hours.
// [district, stall, resident, east, north, ground, bounding radius, late close]
export const stalls=[
 ["city",0,"C01 • wicker.006",-52.9,20.31,0.02,4.45,0],
 ["city",1,"C01 • weaver.005",-52.9,-20.31,0.02,4.45,0],
 ["city",2,"Road / city / Mirel",52.9,-20.31,0.02,4.45,0],
 ["city",3,"Road / city / Beran",52.9,20.31,0.02,4.45,0],
 ["city",4,"C01 • apron.001",-54.73,14.66,0.02,4.45,22.33],
 ["city",5,"Road / city / Renna",-54.73,-14.66,0.02,4.45,0],
 ["city",6,"C01 • verger.004",54.73,-14.66,0.02,4.45,0],
 ["city",7,"C01 • fish.004",54.73,14.66,0.02,4.45,22.48],
 ["city",8,"Road / city / Anouk",-55.96,8.86,0.02,4.45,0],
 ["city",9,"C01 • linen.004",-55.96,-8.86,0.02,4.45,22.28],
 ["city",10,"C01 • damask.005",55.96,-8.86,0.02,4.45,0],
 ["city",11,"C01 • wicker.007",55.96,8.86,0.02,4.45,22.43],
 ["medai",0,"Village 3 / fish",815.69,1037.56,8.8,3.9,0],
 ["medai",1,"Village 5 / linen",817.59,1044.47,8.8,3.9,0],
 ["medai",2,"Village 6 / apron",819.41,1051.41,8.8,3.9,0],
 ["medai",3,"Village 8 / jar",821.14,1058.34,8.8,3.9,0],
 ["town",0,"Village 9 / apron",80.73,2681.66,15,3.9,0],
 ["town",1,"Road / town / Rolf",79.62,2688.58,15,3.9,22.12],
 ["town",2,"Village 11 / jar",78.51,2695.51,15,3.9,0],
 ["town",3,"Village 12 / weaver",77.41,2702.35,15,3.9,22.25],
 ["town",4,"Road / town / Leno",76.28,2709.12,15,3.9,0],
 ["town",5,"Village 14 / verger",75.08,2715.88,15,3.9,0],
 ["town",6,"Road / town / Hanna",113.31,2686.9,15,3.9,0],
 ["town",7,"Village 15 / wicker",112.2,2693.8,15,3.9,0],
 ["town",8,"Road / town / Viola",111.1,2700.7,15,3.9,0],
 ["town",9,"Village 17 / fish",109.98,2707.68,15,3.9,0],
 ["town",10,"Road / town / Voss",108.8,2714.73,15,3.9,22.07],
 ["town",11,"Village 18 / damask",107.56,2721.76,15,3.9,0],
 ["market",0,"Road / market / Orin",15.9,791.51,7.57,4,0],
 ["market",1,"Road / market / Alba",31,797.46,7.63,4,0],
 ["market",2,"Road / market / Sera",5.42,803.42,7.69,4,0],
 ["market",3,"Road / market / Rhea",26.45,819.33,7.87,8.5,0],
 ["paddock",0,"Road / paddock / Brigit",26.582,1043.935,8.61,3.4,0],
 ["net",0,"Road / net / Eran",728.176,1479.025,7.85,3.8,0],
 ["cider",0,"Road / cider / Caro",-347.749,2411.232,14.855,3.8,0]
];
const byKeeper=new Map(stalls.map(row=>[row[2],row]));
export const tradeOf=a=>byKeeper.get(a.props.name);

// The four previously unstaffed stands face their surveyed counterparts.
// The deck is 108 mm above the 18 mm paving. Their feet are behind the
// counter in the same solid footprint as the eight existing merchants.
export function squareKeepers(add){
 for(const [name,slot,actor,x,y,heading,scale,tint] of [
  ['Mirel',2,'wicker',52.86138,-20.79609,4.13187,1.712,13],
  ['Beran',3,'weaver',52.84023,20.85117,5.29291,1.742,6],
  ['Renna',5,'fish',-54.98939,-14.24675,1.61860,1.685,15],
  ['Anouk',8,'damask',-56.02998,9.25115,1.19989,1.663,16]
 ]){
  add('city',name,actor,{x,y,yaw:Math.PI-heading},scale,tint,'counter',
   {z:.126,marketSlot:slot,gesture:'sell'});
 }
}

// The stall, its pool of lamplight and the shadow of the canvas must
// all leave the picture together. At sunrise the shadow is much longer
// than a stall. Guard it in short sections so a passer-by to its side
// doesn't freeze an entire street.
export function inMarketView(slot,eye,sun,cone,near){
 const [key,,,x,y,z,r]=slot;
 const a=x-eye.x,b=y-eye.y,c=z+1.45-eye.z,range=Math.hypot(a,b,c);
 const light=eye.night>.05?6:0;
 if(range<=near+r+light)return true;
 const reach=key==='city'||key==='medai'||key==='town'?300:1260;
 if(range>reach+r)return false;
 const axis=a*eye.fx+b*eye.fy+c*eye.fz;
 if(axis+r+light>=cone*range)return true;
 if(!sun||sun.z<=0)return false;
 const d=Math.min(82,3.65/Math.max(.044,sun.z));
 const segments=Math.ceil(d/8),step=d/segments,radius=r+step*.5;
 for(let i=0;i<segments;i++){
  const offset=(i+.5)*step;
  const dx=a-sun.x*offset,dy=b-sun.y*offset,dz=c-1.45;
  const length=Math.hypot(dx,dy,dz);
  if(length<=radius||dx*eye.fx+dy*eye.fy+dz*eye.fz+radius>=cone*length)return true;
 }
 return false;
}
export function linkShops(of){
 const flags=Object.fromEntries(stalls.map(([key])=>[key,0]));
 for(const [a,u] of of){
  const slot=tradeOf(a);
  if(slot)u.stall=slot;
 }
 return {
  closed:(key,n)=>!!(flags[key]&(1<<n)),
  flip(u,away){
   if(!u.stall)return;
   const [key,n]=u.stall;
   flags[key]=away?flags[key]|(1<<n):flags[key]&~(1<<n);
  }
 };
}


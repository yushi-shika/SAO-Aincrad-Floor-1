// Resting freshwater fish. The double-sided web is drawn as one indexed
// surface between rays. The sweep and folds stay in each fish's own frame.
const {sin,cos,PI,hypot,round,max,min}=Math;
const lerp=(a,b,t)=>a+(b-a)*t;
const dir=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]];
function normal([x,y,z],[u,v,w]){
 const a=y*w-z*v,b=z*u-x*w,c=x*v-y*u,l=hypot(a,b,c)||1;
 return [a/l,b/l,c/l];
}
function fan(k,map,col,segments,stem,edge,drape,glint=1){
 const pts=[],norms=[],ix=[],tones=[];
 const bands=3;
 for(let j=0;j<=segments;j++){
  const t=j/segments,wave=j%2===0,rib=wave?1.086:.834;
  const a=stem(t),b=edge(t),s=sin(PI*t);
  for(let i=0;i<=bands;i++){
   const u=i/bands,reach=u*(1-(wave?0:.046)*s);
   const x=lerp(a[0],b[0],reach),z=lerp(a[2],b[2],reach);
   const y=lerp(a[1],b[1],reach)+sin(PI*reach)*drape+(wave?.0018:-.0018)*s*u;
   pts.push(map(x,y,z));
   // Denser at the base and along the leading ray, translucent at the scallops.
   const m=(.72+.38*u+.13*s)*lerp(1,rib,u)*glint;
   for(const v of col)tones.push(min(255,round(m*v+u*13)));
   if(i&&j){
    const c=pts.length-1,b=c-1,a=b-bands-1;
    ix.push(a,b,c,a,c,a+1);
   }
  }
 }
 for(let j=0;j<=segments;j++)for(let i=0;i<=bands;i++){
  const a=j*(bands+1)+i;
  const n=normal(dir(pts[j?a-bands-1:a],pts[j<segments?a+bands+1:a]),
             dir(pts[i?a-1:a],pts[i<bands?a+1:a]));
  norms.push(n[2]<0?[-n[0],-n[1],-n[2]]:n);
 }
 k.indexed(pts,'fishFin',norms,ix,tones);
}

export function restingFins(k,map,bend,sp,curl,station,surface){
 const d=sp.depth,g=sp.girth,bronze=sp.belly[0]-sp.belly[2]>42;
 const back=bronze?[139,100,58]:[80,103,107],belly=bronze?[166,121,67]:[125,138,130];
 // Tail fans out from inside the peduncle, with a shallow central notch.
 fan(k,map,back,22,t=>[-.327,bend(-.327)[0],(.5-t)*.031*d+bend(-.327)[1]],
 t=>{
  const u=2*t-1,a=Math.abs(u);
  const x=-.416-.102*a**1.57+.023*a**12;
  const [y,z]=bend(x);
  return [x,y-curl*u-.014*a,z-u*(.137-.012*a**6)*d];
 },-.012);
 function base(x,side,embed){
  const row=station(x),[y,z]=bend(x);
  return [x,y,z+(row[4]+(row[side>0?1:2]-embed)*side)*d];
 }
 // Leading rays fold towards the tail rather than standing upright.
 fan(k,map,back,16,t=>base(.056-.206*t,1,.008),t=>{
  const x=-.011-.185*t+.023*t*t,[y,z]=bend(x);
  return [x,y-.006-.024*t,z+(.152+.029*sin(PI*t)-.057*t-.021*t*t)*d];
 },.007);
 fan(k,map,back,8,t=>base(-.218-.055*t,1,.006),t=>{
  const x=-.231-.056*t,[y,z]=bend(x);
  return [x,y-.009,z+(.075+.019*sin(t*PI)-.025*t)*d];
 },.003,1.1);
 fan(k,map,belly,10,t=>base(-.153-.094*t,-1,.008),t=>{
  const x=-.18-.103*t,[y,z]=bend(x);
  return [x,y-.008-.012*t,z-(.087+.021*sin(t*PI)-.03*t)*d];
 },.002);
 // Pectoral and pelvic fins rest directly on the curved flank. A shallow
 // free edge and a line of soft occlusion make the folds readable.
 function onSkin(x,z,off){return surface(x,z,1,bend,g,d,off).pos}
 fan(k,map,belly,14,t=>onSkin(.178-.025*t,-.13-.29*t,-.002),
 t=>onSkin(.041+.076*t-.012*sin(t*PI),-.44-.33*t,.006+.006*sin(PI*t)),.018);
 fan(k,map,belly,10,t=>onSkin(.018-.048*t,-.79-.099*t,-.003),
 t=>onSkin(-.096+.038*t,-.74-.192*t,.003+.009*sin(PI*t)),.009,.94);
}

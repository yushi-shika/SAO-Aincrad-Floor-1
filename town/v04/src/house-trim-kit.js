// Measures and small joinery shared by the three settlements. In a wall
// frame +X runs along the wall, -Y leaves it and Z rises from the house's
// ground floor. Every dimension was read back from the house recipe in
// worldgen/house-trim/survey.py and checked against the shipped mesh.
const {PI,sin,cos,min,max,floor,round,sqrt,imul}=Math;

// Finishes of the village palette, by the kit's own material names.
export const WOOD='wood',CARVED='walnut',POST='cedar',BOARDS='rope',IRON='iron',METAL='brass',GOLD='gold',
 CLOTH='linen',CUT='limestone',LEAF='leaves',BLOOM='petal',UMBRA='peel',JEWEL='jewel',ROOF='roof',SLATE='slate';

// Paint is stored as the square root of its scene-linear colour.
const parse=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const pack=c=>'#'+c.map(v=>round(255*min(1,max(0,v))).toString(16).padStart(2,'0')).join('');
export const lin=(r,g,b)=>pack([sqrt(r),sqrt(g),sqrt(b)]);
export const tint=(h,f)=>pack(parse(h).map(v=>v*sqrt(f)));
export function mix(a,b,w){
 const p=parse(a),q=parse(b);
 return pack(p.map((v,i)=>sqrt(v*v*(1-w)+q[i]*q[i]*w)));
}
export const iron=lin(.047,.044,.041),rust=lin(.122,.062,.031),brass=lin(.492,.286,.083),cream=lin(.671,.553,.368),
 bark=lin(.042,.023,.014),dark=lin(.022,.014,.009),clay=lin(.326,.084,.041),straw=lin(.52,.36,.13);
export const greens=[lin(.043,.143,.027),lin(.111,.193,.029),lin(.053,.133,.035),lin(.032,.112,.039)];

export function hash(...values){
 let h=2166136261;
 for(const v of values)h=imul(h^(v|0),16777619);
 h^=h>>>15;h=imul(h,0x2c1b3c6d);h^=h>>>12;
 return h>>>0;
}
export function dice(seed){
 let a=seed|0;
 return ()=>{
  a=a+0x6D2B79F5|0;
  let t=imul(a^a>>>15,1|a);
  t=t+imul(t^t>>>7,61|t)^t;
  return ((t^t>>>14)>>>0)/4294967296;
 };
}

export const tall=1.428,leafHeight=1.397;
export function house(row,key){
 const [x,y,z,yaw,w,d,h,rise,hip,variant,seed,flags,sides,paint,wood,fascia,stone,wall,dye,roof]=row;
 const levels=max(1,floor((h+.43)/3.25));
 return {key,x,y,z,yaw,w,d,h,rise,hip,variant,seed:seed>>>0,boards:!!(flags&1),sides,levels,step:h/levels,
  paint,wood,fascia,stone,wall,dye,roof};
}
// One outer wall: its frame, its bays and the room left beside each window.
export function wall(hs,side){
 const length=side%2?hs.d:hs.w,dep=side%2?hs.w:hs.d,a=hs.yaw+side*PI/2;
 const count=max(2,round(length/3.22)),span=length/count,opening=min(1.277,span*.414)+.129;
 // A new leaf hangs outside the jamb strip. It stops short of the bay
 // pilaster and of the long quoins (or the corner post) at either end.
 const hinge=opening*.5+.12,edge=hs.boards?.202:.442,mid=hs.boards?.122:hs.key==='town'?.148:.03;
 return {side,length,count,span,opening,a,hinge,
  x:hs.x+sin(a)*dep*.5,y:hs.y-cos(a)*dep*.5,
  leaf:min(.483,(span-opening)*.5-.19),
  room:min(.46,span*.5-hinge-max(edge,mid)),
  bay:j=>length*((j+.5)/count-.5),
  post:j=>length*(j/count-.5),
  sill:row=>hs.step*(row+.374),
  // The recipe gave these windows plain plank shutters already.
  shuttered:j=>hs.key==='horunka'||(hs.key==='medai'&&side!==2&&(j+hs.variant)%3===1),
  slant:j=>.031+.048*((hs.variant+j)%3)};
}
// Clear height between the window cap and the string course above it.
export const headroom=(hs,row)=>hs.step*.626-tall-.108-.254;

// A moulding with its back against something: front, top, underside, ends.
export function slab(K,x,z,w,h,front,back,mat,ends=true){
 const a=x-w*.5,b=x+w*.5,t=z+h;
 K.face([[a,front,z],[b,front,z],[b,front,t],[a,front,t]],mat);
 K.face([[a,front,t],[b,front,t],[b,back,t],[a,back,t]],mat);
 K.face([[a,back,z],[b,back,z],[b,front,z],[a,front,z]],mat);
 if(ends){
  K.face([[a,back,z],[a,front,z],[a,front,t],[a,back,t]],mat);
  K.face([[b,front,z],[b,back,z],[b,back,t],[b,front,t]],mat);
 }
}
export function plate(K,x,z,w,h,y,mat){
 K.face([[x-w*.5,y,z],[x+w*.5,y,z],[x+w*.5,y,z+h],[x-w*.5,y,z+h]],mat);
}
// Flat figure facing the lane, from [x,z] pairs around a centre.
export function figure(K,x,y,z,points,mat){
 K.face(points.map(([u,v])=>[x+u,y,z+v]),mat);
}
export function star(K,x,y,z,r,mat){
 const q=r*.7071;
 figure(K,x,y,z,[[-q,-q],[q,-q],[q,q],[-q,q]],mat);
 figure(K,x,y,z,[[0,-r],[r,0],[0,r],[-r,0]],mat);
}
// One leaf or flower: the first edge is level, as the scanned plates expect.
// Nothing grows further into the lane than the eaves above it reach.
export function blade(K,x,y,z,w,h,angle,slope,mat,roll=0){
 const u=cos(angle),v=sin(angle),a=w*.5*u,b=w*.5*v,d=h*sin(slope);
 y+=max(0,-.53-min(y,y+u*d)+Math.abs(b)+Math.abs(u*roll));
 const x1=x-v*d,y1=y+u*d,z1=z+h*cos(slope);
 K.face([[x-a,y-b,z],[x+a,y+b,z],[x1+a-v*roll,y1+b+u*roll,z1],[x1-a+v*roll,y1-b-u*roll,z1]],mat);
}
// Rooted plants in a trough or a pot. The far tier keeps a little colour,
// the nearer tiers add to it and never replace a leaf.
export function planting(K,x,y,z,w,d,seed,tier,hues,trail=0){
 const g=dice(seed+tier*977),range=(a,b)=>a+(b-a)*g();
 const leaves=[2,3,4][tier]+round(w*[1,3,4][tier]),flowers=[1,1,1][tier]+round(w*[1,2.4,3][tier]);
 for(let i=0;i<leaves;i++){
  const r=range(.11,.24),c=tint(greens[floor(g()*4)],range(.65,1.2));
  blade(K,x+range(-.46,.46)*w,y+range(-.4,.4)*d,z+.02,r*.97,r*1.19,g()*PI*2,range(-1.,.9),[LEAF,c],.028);
 }
 for(let i=0;i<flowers;i++){
  const r=range(.085,.16),a=range(-1.2,1.15),tilt=range(-.14,.9),h=z+range(.13,.31);
  const u=x+range(-.44,.44)*w,v=y+range(-.5,.1)*d;
  const c=tint(hues[i%3?0:hues.length>1?1+floor(g()*(hues.length-1)):0],range(.74,1.12));
  blade(K,u+sin(a)*.5*r*sin(tilt),v-cos(a)*.5*r*sin(tilt),h-.5*r*cos(tilt),r,r,a,tilt,[BLOOM,c],.019);
 }
 if(tier===2)for(let i=0;i<trail;i++){
  const u=x+range(-.42,.42)*w,drop=range(.05,.26);
  blade(K,u,y-d*.5-.03,z-drop-.1,.17,.16,range(-.5,.5),range(-.65,.25),[LEAF,tint(greens[0],range(.7,1.2))],.019);
 }
}
// Thrown pot on a sill.
export function pot(K,x,y,z,r,h,mat){
 K.rod([x,y,z],[x,y,z+h],r*.7,mat,6,r);
 K.rod([x,y,z+h],[x,y,z+h+.022],r*1.12,mat,6,r*1.12);
}
// A blanket put out to air over the sill: a wide field, two narrow woven
// stripes and a hem that hangs lower on one side. The fringe is a near detail.
export function airing(K,x,z,w,drop,seed,colours,tier){
 const g=dice(seed),lean=.014+.02*g(),skew=(g()-.5)*.11,a=x-w*.5,b=x+w*.5;
 const parts=[.5,.07,.07,.36];
 if(tier===0)K.face([[a,-.05,z+.044],[b,-.05,z+.044],[b,-.292,z+.046],[a,-.292,z+.046]],[CLOTH,colours[0]]);
 let left=z+.046,right=z+.046,y=-.294;
 for(let i=0;i<4;i++){
  const l=left-drop*parts[i]*(1+skew),r=right-drop*parts[i]*(1-skew),y1=y-lean*.25;
  if(tier===0)K.face([[a,y,left],[b,y,right],[b,y1,r],[a,y1,l]],[CLOTH,colours[i]]);
  left=l;right=r;y=y1;
 }
 if(tier===1){
  const n=Math.max(5,Math.round(w/.11));
  for(let i=0;i<n;i++){
   const t0=(i+.18)/n,t1=(i+.82)/n,z0=left+(right-left)*t0,z1=left+(right-left)*t1;
   K.face([[a+w*t0,y,z0],[a+w*t1,y,z1],[a+w*t1,y-.004,z1-.045],[a+w*t0,y-.004,z0-.045]],[CLOTH,colours[1]]);
  }
 }
}
// Trough of flowers on two braces, hung in front of the sill.
export function flowerBox(K,x,z,w,hs,seed,tier,hues){
 const timber=[WOOD,tint(hs.fascia,1.12)];
 if(tier===0){
  slab(K,x,z-.27,w,.2,-.47,-.29,timber);
  K.face([[x-w*.5+.02,-.455,z-.085],[x+w*.5-.02,-.455,z-.085],[x+w*.5-.02,-.3,z-.085],[x-w*.5+.02,-.3,z-.085]],[UMBRA,bark]);
 }else if(tier===1){
  for(const u of [-1,1])K.beam([x+u*w*.36,-.146,z-.56],[x+u*w*.36,-.44,z-.285],.05,.06,[WOOD,hs.wood]);
  plate(K,x,z-.2,w-.07,.032,-.474,[CARVED,tint(hs.paint,1.1)]);
 }else figure(K,x,-.4745,z-.15,[[0,-.034],[.026,0],[0,.034],[-.026,0]],[UMBRA,dark]);
 planting(K,x,-.38,z-.09,w,.15,seed,tier,hues,5);
}
// Two or three pots on the stone sill, kept from the edge by an iron rod.
export function sillPots(K,x,z,w,hs,seed,tier,hues,rail=true){
 const g=dice(seed),count=2+(seed&1);
 for(let i=0;i<count;i++){
  const u=x+w*((i+.5)/count-.5)*.72+(g()-.5)*.05,r=.06+.022*g(),h=.11+.04*g();
  const glaze=i===1?[CARVED,mix(hs.paint,cream,.35)]:[CARVED,tint(clay,.8+.5*g())];
  if(tier===1)pot(K,u,-.17,z+.038,r,h,glaze);
  if(tier>0||i===0)planting(K,u,-.17,z+.036+h,.17,.1,seed+i*31,tier,hues);
 }
 if(rail&&tier===2){
  K.beam([x-w*.5,-.272,z+.15],[x+w*.5,-.272,z+.15],.012,.012,[IRON,iron]);
  for(const u of [-1,1])plate(K,x+u*w*.5,z+.038,.012,.118,-.272,[IRON,iron]);
 }
}
// Strap hinges across the two ledges of a leaf.
export function straps(L,w,s,y){
 for(const v of [.147,leafHeight-.153])plate(L,s*w*.17,v,w*.6,.028,y,[IRON,iron]);
}

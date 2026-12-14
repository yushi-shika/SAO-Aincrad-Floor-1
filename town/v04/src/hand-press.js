// Two-handed press-cage inspection and hoop-seating task for Hein (cider).
// Pairs with trade-reach.js Hein minimal stance:
//   at:[12.539367,1.261748,-71.9], lift:0
// Centered 1.598 m from the slatted cage axis (25.3 cm shift, +2.3 deg turn)
// so both hands reach the oak staves (ahead 61.5-64.1 cm) and middle forged
// iron hoop (z=146.5-155.3 cm, ahead 59.3-62.3 cm) with 92-125 deg elbows,
// <= 21 deg wrist bend, <= 6% mid-key skinning shrink and zero mesh clipping.
const pose=(x,y,z,cross,down,roll)=>({x,y,z,cross,down,roll});

// Cylindrical press cage ahead distance (cm) at r = 1.598 m from axis.
// Stave outer radius 95.0 cm; 16-sided iron hoop radius ~96.5 cm.
const staveY=(x,pad=6.4)=>159.8-Math.sqrt(95*95-x*x)-pad;
const hoopY=(x,pad=4.95)=>159.8-Math.sqrt(96.5*96.5-x*x)-pad;

// Right and left palm orientations calibrated to weaver's base hand frames.
// Cross tracks horizontal reach toward centre so wrist bend stays <= 21 deg;
// palms face forward-downward onto the curved staves and middle iron hoop.
const cageR=(x,y,z,d=-.48,c=.14)=>pose(x,y,z,c,d,-1.02);
const cageL=(x,y,z,d=-.48,c=-.14)=>pose(x,y,z,c,d,1.32);

// Work phrases (active keys i=1..end-1; rest endpoints i=0 and i=end match plain).
// strokes (W1/W2, i=1..6): left braces the oak stave below the middle iron hoop
// while right checks the middle iron hoop lip and right-center stave seam twice.
const STROKES={
 r:[
  pose(-19,44,116,.16,.12,-.76),
  cageR(-15,staveY(-15,6.4),139,-.34,.20),
  cageR(-20,hoopY(-20,4.95),147,-.48,.12),
  cageR(-11,staveY(-11,6.4),137,-.30,.28),
  cageR(-18,hoopY(-18,4.95),146,-.46,.16),
  pose(-19,44,117,.16,.10,-.76)
 ],
 l:[
  pose(19,43,115,-.15,.14,1.02),
  cageL(17,staveY(17,6.4),135,-.28,-.16),
  cageL(18,staveY(18,6.35),137,-.32,-.14),
  cageL(19,staveY(19,6.35),140,-.36,-.12),
  cageL(17,staveY(17,6.4),136,-.30,-.16),
  pose(18,42,115,-.15,.14,1.02)
 ],
 tx:[.09,.145,.155,.145,.155,.09],
 tz:[0,-.012,-.02,.008,-.016,0],
 hx:[.01,-.01,-.02,-.01,-.015,.01]
};

// press (W2, i=1..4): both hands plant symmetrically below the middle iron hoop
// and lean in lightly to test stave seating and hoop tension under screw load.
const PRESS={
 r:[
  pose(-19,44,117,.15,.10,-.76),
  cageR(-19,staveY(-19,6.4),138,-.34,.14),
  cageR(-18,hoopY(-18,4.95),145,-.44,.16),
  pose(-19,44,117,.15,.10,-.76)
 ],
 l:[
  pose(19,44,117,-.15,.10,1.04),
  cageL(19,staveY(19,6.4),138,-.34,-.14),
  cageL(18,hoopY(18,4.95),145,-.44,-.16),
  pose(19,44,117,-.15,.10,1.04)
 ],
 tx:[.10,.16,.165,.10],
 tz:[0,0,0,0],
 hx:[.01,-.01,-.02,.01]
};

// reach (W1, i=1..5): left steadies the middle iron hoop while right sweeps
// along the forged iron band across the stave seam toward the centre stave.
const REACH={
 r:[
  pose(-20,44,117,.14,.10,-.76),
  cageR(-21,hoopY(-21,4.95),147,-.48,.10),
  cageR(-14,hoopY(-14,5.05),148,-.50,.22),
  cageR(-9,hoopY(-9,5.05),145,-.44,.30),
  pose(-16,44,118,.20,.10,-.76)
 ],
 l:[
  pose(19,43,117,-.15,.12,1.02),
  cageL(18,hoopY(18,4.95),146,-.46,-.14),
  cageL(18,hoopY(18,4.95),147,-.48,-.14),
  cageL(19,staveY(19,6.4),141,-.38,-.12),
  pose(18,43,117,-.15,.12,1.02)
 ],
 tx:[.10,.15,.16,.145,.095],
 tz:[0,-.018,.014,.024,0],
 hx:[.005,-.02,-.025,-.015,.01]
};

export const pressTask={
 both:true,
 look:[-4,63,143],
 key(e,j,n){
  const work=e?.kind==='work',i=work?j-e.a:0,end=work?e.b-e.a:0;
  const breath=Math.sin(2*Math.PI*j/n),rest=!work||!i||i===end;
  const rightRest=pose(-18+.6*breath,28,97+.8*breath,.15,.50,-.56);
  const leftRest=pose(18+.5*breath,28,97-.7*breath,-.15,.50,.76);
  if(rest){
   return {...rightRest,other:leftRest,channels:{tx:.042,tz:0,hx:.02}};
  }
  const seq=e.name==='press'?PRESS:e.name==='reach'?REACH:STROKES;
  const k=Math.min(seq.r.length-1,Math.max(0,i-1));
  const right=seq.r[k],left=seq.l[k];
  return {...right,other:left,channels:{tx:seq.tx[k],tz:seq.tz[k],hx:seq.hx[k]}};
 }
};

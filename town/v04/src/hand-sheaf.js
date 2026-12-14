// Two-handed harvest craft pose for Adael at the foreground wheat rick.
// Coordinates are centimetres in the worker's body frame: left, ahead, up.
// Both hands work at the foreground vertical hold-down rope (x ~ -7 cm,
// ahead ~ 61.3 cm, z ~ 110..126 cm) and its flanking golden straw courses:
// the left hand steadies and presses the wheat flank beside the rope while
// the right hand seats the straw and checks the rope tension.
const {sin,PI}=Math;
const steady=(x,y,z,cross,down,roll)=>({x,y,z,cross,down,roll});

// Weaver's baseRow hand_r and hand_l have an ~0.47 rad roll offset:
// vertical inward palm is roll ~+0.42 on the right and ~-0.05 on the left;
// natural ~20-30 deg pronated hold is roll ~+0.14 (R) / +0.24 (L).
//
// Phrase 1: strokes (i = 1..6) — left hand presses & steadies the wheat
// flank beside the vertical rope while right hand smooths along the rope
// and draws the right straw course snug.
const STROKES_R=[
 null,
 steady(-13.6,46.0,108.5,.24,.08,.20),
 steady(-11.8,56.6,120.0,.26,-.20,.30),
 steady(-12.2,57.2,113.0,.28,-.06,.24),
 steady(-12.4,56.8,118.0,.26,-.16,.28),
 steady(-12.0,57.2,111.5,.28,-.02,.22),
 steady(-14.4,45.5,101.5,.20,.26,.14)
];
const STROKES_L=[
 null,
 steady(7.2,46.5,108.5,-.22,.10,.22),
 steady(1.2,59.7,117.5,-.30,-.14,.14),
 steady(.8,59.6,115.5,-.30,-.10,.16),
 steady(1.2,59.4,114.0,-.28,-.06,.18),
 steady(1.0,59.4,112.5,-.28,-.04,.18),
 steady(7.6,45.5,101.5,-.20,.26,.26)
];

// Phrase 2: press (i = 1..4) — both hands flank the vertical rope (-7 cm)
// directly opposite each other to press the straw firm and test the tie.
const PRESS_R=[
 null,
 steady(-13.2,48.5,108.5,.24,.04,.24),
 steady(-12.0,57.1,114.0,.28,-.10,.32),
 steady(-11.8,57.0,117.0,.28,-.16,.34),
 steady(-14.0,46.5,102.5,.22,.22,.18)
];
const PRESS_L=[
 null,
 steady(6.0,48.5,109.0,-.24,.06,.16),
 steady(.4,59.6,114.5,-.30,-.10,.10),
 steady(.2,59.5,117.2,-.30,-.16,.08),
 steady(7.4,46.0,102.5,-.22,.22,.22)
];

// Phrase 3: reach (i = 1..5) — left hand anchors the lower flank beside
// the rope while right hand reaches higher along the rope and draws down.
const REACH_R=[
 null,
 steady(-13.0,47.0,111.5,.24,-.06,.24),
 steady(-11.6,56.6,124.0,.24,-.30,.32),
 steady(-11.5,56.7,121.0,.26,-.24,.30),
 steady(-12.1,57.1,114.0,.28,-.08,.24),
 steady(-14.2,45.5,102.0,.20,.24,.16)
];
const REACH_L=[
 null,
 steady(6.8,46.5,107.0,-.22,.12,.22),
 steady(1.0,59.2,113.0,-.28,-.06,.18),
 steady(.8,59.3,114.0,-.28,-.08,.18),
 steady(1.4,58.6,112.5,-.28,-.04,.18),
 steady(7.8,45.5,101.5,-.20,.26,.26)
];

export const sheafTask={
 both:true,
 look:[-7,61,116],
 key(e,j,n){
  const work=e?.kind==='work',i=work?j-e.a:0,end=work?e.b-e.a:0;
  const breath=sin(2*PI*j/n),rest=!work||!i||i===end;
  if(rest){
   return {
    ...steady(-16.0+.55*breath,30.0,92.0+.80*breath,.18,.44,.10),
    other:steady(14.6+.48*breath,29.5,92.5-.72*breath,-.18,.42,.28),
    channels:{tx:.045,tz:0,hx:.02}
   };
  }
  const kind=e.name;
  const R=(kind==='press'?PRESS_R:kind==='reach'?REACH_R:STROKES_R)[i];
  const L=(kind==='press'?PRESS_L:kind==='reach'?REACH_L:STROKES_L)[i];
  const mid=i===1?.62:i===end-1?.52:1;
  // Mild forward lean + subtle left-shoulder-forward turn (-tz in body frame,
  // +X left / -Y ahead / +Z up) to square naturally to the curved rick face
  // and balance both elbows comfortably around 115-150 deg.
  const tx=.045+.185*mid;
  const tz=(kind==='reach'?-.115:kind==='press'?-.125:(i%2?-.120:-.112))*mid;
  const hx=.02-.105*mid;
  return {...R,other:L,channels:{tx,tz,hx}};
 }
};

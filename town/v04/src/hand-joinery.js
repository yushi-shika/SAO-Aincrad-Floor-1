// Two-handed joinery inspection at the sawmill's half-fitted tenon bench.
// Coordinates are in centimetres from Willem's boots: left, ahead, above.
// Left hand anchors the cedar timber beside the tenon shoulder while the
// right hand checks the mating mortise block for flatness, cross-grain
// warp and joint seating across strokes, reach and press phrases.
const tau = 2 * Math.PI;
const pose = (x, y, z, cross, down, roll) => ({x, y, z, cross, down, roll});

// Relaxed ready stance ahead of the apron: elbows forward of the shoulders
// and palms turned gently inward-down so neither arm pulls behind the torso.
const restRight = b => pose(-18 + .7 * b, 33.5, 95 + .9 * b, .18, .48, -.70);
const restLeft  = b => pose( 18.5 + .6 * b, 33.5, 95 - .8 * b, -.18, .48, 1.04);

// Approach / lift keys clear the 102.2 cm mortise block edge cleanly on both
// entry and exit while keeping single-key rotation small for linear skinning.
const liftRight = (x, y, z = 107.8) => pose(x, y, z, .06, .28, -.92);
const liftLeft  = (x, y, z = 107.2) => pose(x, y, z, -.04, .28, 1.26);

// Flat-palm working contacts on the real timber tops (mortise block top
// 102.2 cm, cedar beam top 101.3 cm; weaver palm mesh hangs ~3.7 cm below
// the palm target so z ~ 106.32 / 105.45 lands 3-4.5 mm clear of wood).
const workRight = (x, y, z = 106.32, cross = -.04, down = .22, roll = -1.12) =>
 pose(x, y, z, cross, down, roll);
const workLeft  = (x, y, z = 105.45, cross = .01, down = .22, roll = 1.48) =>
 pose(x, y, z, cross, down, roll);

function key(e, j, n) {
 const work = e?.kind === 'work';
 const i = work ? j - e.a : 0;
 const end = work ? e.b - e.a : 0;
 const breath = Math.sin(tau * j / n);
 const rest = !work || !i || i === end;

 if (rest) {
  return {
   ...restRight(breath),
   other: restLeft(breath),
   channels: {tx: .035, tz: 0, hx: .04}
  };
 }

 const name = e.name;
 let right, left, lean = 1, tz = -.045;

 if (name === 'press') {
  // Two-handed seating check across the half-fitted tenon joint (i = 1..4).
  if (i === 1) {
   right = liftRight(-23, 45.5, 107.6);
   left  = liftLeft(  19, 45.5, 107.0);
   lean = .56; tz = -.025;
  } else if (i === 2) {
   right = workRight(-25.5, 57.6, 106.32, -.05, .23, -1.12);
   left  = workLeft(  19.0, 57.6, 105.45, .01, .23,  1.48);
   lean = .98; tz = -.052;
  } else if (i === 3) {
   right = workRight(-22.0, 58.2, 106.30, -.01, .22, -1.10);
   left  = workLeft(  18.5, 57.8, 105.44, .00, .22,  1.46);
   lean = 1.0; tz = -.045;
  } else {
   right = liftRight(-20.5, 46, 108.2);
   left  = liftLeft(  19.0, 46, 107.4);
   lean = .52; tz = -.022;
  }
 } else if (name === 'reach') {
  // Cross-grain warp check across the depth of the mortise block (i = 1..5).
  if (i === 1) {
   right = liftRight(-24, 45.5, 107.8);
   left  = liftLeft(  19.5, 45.5, 107.0);
   lean = .56; tz = -.025;
  } else if (i === 2) {
   right = workRight(-26.5, 56.8, 106.32, -.06, .23, -1.12);
   left  = workLeft(  19.0, 57.6, 105.45, .01, .23,  1.48);
   lean = .96; tz = -.052;
  } else if (i === 3) {
   right = workRight(-23.5, 60.2, 106.32, -.03, .21, -1.10);
   left  = workLeft(  19.8, 58.6, 105.45, .02, .21,  1.48);
   lean = 1.10; tz = -.048;
  } else if (i === 4) {
   right = workRight(-21.0, 58.2, 106.32, .00, .22, -1.12);
   left  = workLeft(  19.0, 57.8, 105.45, .01, .22,  1.48);
   lean = .98; tz = -.044;
  } else {
   right = liftRight(-20.5, 46, 108.2);
   left  = liftLeft(  19.0, 46, 107.4);
   lean = .52; tz = -.022;
  }
 } else {
  // `strokes`: left hand holds the cedar beam; right hand sweeps across the
  // mortise block top and joint edge to inspect flatness and step (i = 1..6).
  if (i === 1) {
   right = liftRight(-26.5, 45.5, 107.8);
   left  = liftLeft(  19.5, 45.5, 107.0);
   lean = .56; tz = -.028;
  } else if (i === 2) {
   right = workRight(-31.5, 57.2, 106.32, -.10, .22, -1.13);
   left  = workLeft(  19.0, 57.6, 105.45, .01, .23,  1.48);
   lean = 1.00; tz = -.064;
  } else if (i === 3) {
   right = workRight(-20.0, 58.4, 106.32, .02, .22, -1.10);
   left  = workLeft(  18.5, 57.6, 105.45, .00, .23,  1.48);
   lean = 1.00; tz = -.036;
  } else if (i === 4) {
   right = workRight(-30.5, 58.8, 106.32, -.09, .21, -1.13);
   left  = workLeft(  19.5, 58.2, 105.45, .02, .22,  1.48);
   lean = 1.06; tz = -.060;
  } else if (i === 5) {
   right = workRight(-20.5, 58.2, 106.32, .01, .22, -1.11);
   left  = workLeft(  18.5, 57.6, 105.45, .00, .23,  1.48);
   lean = .98; tz = -.038;
  } else {
   right = liftRight(-20.5, 46, 108.2);
   left  = liftLeft(  19.0, 46, 107.4);
   lean = .52; tz = -.022;
  }
 }

 return {
  ...right,
  other: left,
  channels: {
   tx: .035 + .255 * lean,
   tz,
   hx: .04 - .075 * lean
  }
 };
}

export const joineryTask = {
 both: true,
 look: [-4, 62, 102],
 key
};

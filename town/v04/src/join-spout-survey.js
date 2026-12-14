// Exact survey of the coaching inn horse trough's inlet pipe and brass sleeve
// in villages.bin (key 'join', 90,645 triangles). Measured by
// worldgen/join-spout/survey.mjs. The water surface, falling thread, wooden
// standpost, trough boards, baked atlas and walking collision stay untouched.

// Retire only the faceted copper pipe (28623..28744, 122 faces, mode 13) and
// the coarse ten-sided brass sleeve (28745..28764, 20 faces, mode 21).
export function retiredJoinSpout(key,i,n){
 return key==='join'&&n===90645&&i>=28623&&i<=28764;
}

// Coordinates in absolute world metres (troughWorld) and trough-local metres
// (+X east along the trough, +Y north, +Z up from the water surface).
export const spoutSite={
 key:'join',
 totalFaces:90645,
 retired:[28623,28764],
 joinCentre:[-90,2460],
 troughWorld:[-137.955,2505.494,15.3867],
 // Existing wooden standpost (j 28611..28622, kept intact).
 post:{x:[-1.8380,-1.6739],y:[-0.0135,0.1505],z:[-0.6211,0.6289]},
 // Existing trough west end capping and wall (kept intact).
 westCap:{x:[-1.5997,-1.4005],y:[-0.3729,0.3693],z:[0.1094,0.2031]},
 westWall:{x:[-1.5606,-1.4395],y:[-0.3573,0.3576],z:[-0.2851,0.1133]},
 // Existing falling water thread (j 28765..28790, kept intact).
 // Top of the packed pentagonal proxy rod and exact twThread() shader axis.
 waterTop:{x:-1.1364,y:0.0654,z:0.4414,visualRadius:0.0095,proxyRadius:0.01782},
 waterFoot:{x:-1.1286,y:0.0591,z:0.0},
 // Real terrain height under the riser axis, relative to trough water.
 groundZ:-0.6989,
 // New standpipe centerline and hollow nozzle specification (trough-local m).
 riserX:-1.639,
 armY:0.0654,
 armZ:0.582,
 pipeRadius:0.026,
 lipZ:0.418,
 boreRadius:0.020,
 boreCeilingZ:0.516
};

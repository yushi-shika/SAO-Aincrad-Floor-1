// Sculpted terracotta urn planters with dressed basalt/limestone plinths,
// brass-and-verdigris relief collars, rolled hollow lips, granular loam beds,
// layered foliage cushions, trailing rim vines, curved 3D stems, calyxes,
// focal blooms, buds, and airy filler florets.
// Public API preserved: urn(a, s, warm, flower). Does not consume a.rng().
import {emitVessel} from './posies-vessel.js';
import {emitFlora} from './posies-flora.js';

const {PI,round}=Math;
const TAU=PI*2;

function potSeed(a,warm){
 const o=typeof a.point==='function'?a.point(0,0,0):[0,0,0];
 let h=warm?991:2209;
 h=Math.imul(h^round(o[0]*100),16777619);
 h=Math.imul(h^round(o[1]*100),16777619);
 h=Math.imul(h^round(o[2]*100),16777619);
 return ((h>>>0)%2147483645)+1;
}

export function urn(a,s,warm,flower){
 const detail=a.detail??2;
 let seed=potSeed(a,warm);
 const next=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const phase=next()*TAU;
 emitVessel(a,s,detail,phase,next);
 emitFlora(a,s,warm,flower,detail,phase,next);
}

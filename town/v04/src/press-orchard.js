// Aged heirloom cider-apple trees for quarter-north.js orchard(k, size).
// Preserves the exact solid trunk circle (.346 * size), occupancy envelope,
// zero k.rng() calls, and existing pressTreeApple() hanging fruit API.
import {buildOrchardSkeleton} from './press-orchard-skeleton.js';
import {emitOrchardMesh} from './press-orchard-mesh.js';

export function pressOrchardTree(k,size){
 // Preserve exact legacy solid trunk collision footprint.
 k.circle(0,0,.346*size);
 const origin=k.point(0,0,0);
 const skel=buildOrchardSkeleton(origin,size,(x,y)=>k.g(x,y));
 emitOrchardMesh(k,skel);
}

export {buildOrchardSkeleton};

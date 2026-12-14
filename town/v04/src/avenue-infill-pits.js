// Tree pits for the slender firs that stand in the avenue's paving. Each
// had its trunk pushed straight through the stone. A pit gives it bare
// soil, a cast grate to walk over and a limestone kerb.
//
// Frame of one tree: origin at its foot, Z = 0 just above the highest flag
// under the kerb, or above the gully grate where the street drain lies in
// the pit. The opening is 0.36 m and the kerb ends at 0.79 m; both scale
// with the spread of the roots. The kerb stands 22 mm above that level,
// at most 65 mm over the lowest flag beside it, so people and the walker
// cross it as they cross the flags.
import {stock} from './avenue-infill-kit.js';

const {cos,sin,PI}=Math;
const {limestone,bronze,soil}=stock;
export const opening=.36,kerb=.79,rise=.022;
const on=(r,i,n,z)=>{const a=2*PI*i/n;return [r*cos(a),r*sin(a),z]};

export function pit(k){
 const n=24,deck=.014;
 // Soil heaped a little against the trunk, and the dark under the grate.
 for(let i=0;i<12;i++)k.face([[0,0,.05],on(opening,i,12,.006),on(opening,i+1,12,.006)],soil,.8);
 for(let i=0;i<n;i++)k.face([on(opening,i,n,.002),on(.665,i,n,.002),on(.665,i+1,n,.002),on(opening,i+1,n,.002)],soil,.22);
 // Three cast rings and sixteen spokes.
 for(const [a,b] of [[opening,.4],[.49,.53],[.62,.665]]){
  for(let i=0;i<n;i++)k.face([on(a,i,n,deck),on(b,i,n,deck),on(b,i+1,n,deck),on(a,i+1,n,deck)],bronze,.95);
 }
 for(let i=0;i<16;i++){
  const a=2*PI*(i+.5)/16,c=cos(a),s=sin(a),w=.016;
  const at=(r,side)=>[r*c-side*w*s,r*s+side*w*c,deck];
  k.face([at(.4,-1),at(.62,-1),at(.62,1),at(.4,1)],bronze,.95);
 }
 // Kerb: a flat ring, worn round on the outside, bedded below the flags.
 for(let i=0;i<n;i++){
  k.face([on(.665,i,n,rise),on(.765,i,n,rise),on(.765,i+1,n,rise),on(.665,i+1,n,rise)],limestone,1);
  k.face([on(.765,i,n,rise),on(kerb,i,n,.008),on(kerb,i+1,n,.008),on(.765,i+1,n,rise)],limestone,.95);
  k.face([on(kerb,i,n,.008),on(kerb,i,n,-.075),on(kerb,i+1,n,-.075),on(kerb,i+1,n,.008)],limestone,.7);
  k.face([on(.665,i,n,.002),on(.665,i,n,rise),on(.665,i+1,n,rise),on(.665,i+1,n,.002)],limestone,.5);
 }
}

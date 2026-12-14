// Distant woodland crowns: volumetric 6-triangle impostors (vertical side card
// + domed overhead crown cap) backed by a 24-layer branch/canopy array texture.
// Re-exports crownSheet, slopeVertex, slopeFragment (plus skylineCrown) so
// groves.js stays compatible both before and after connecting skylineCrown().
export {
 buildCrownSheet as crownSheet,
 skylineVertex as slopeVertex,
 skylineFragment as slopeFragment,
 skylineCrown
} from './skyline-crown.js';

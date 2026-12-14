// Tree shadow, dappled light and the woodland floor share one 128 m
// atlas at four texels per metre. Its origin moves in whole steps of 8 m,
// so that a stored texel always belongs to the same piece of ground.
// What the eye sees of it must not move in steps. The atlas is weighted by
// a radial, altitude-aware window travelling with the eye itself: full
// strength near the walker, nothing at its rim, leaving >2 m of margin
// inside the 64 m half-span in every direction (including diagonals).
// Coordinates are east and north in metres.
export {
 shadeStep,
 shadeSpan,
 shadeReach,
 altitudeSpan,
 farCastScale,
 maxFlightLead,
 eveningSearchSpan,
 shadeWindow,
 canopyShadow,
 canopyWorldShadow,
 shadeUniforms,
 createShadowTracker
} from './shadow-wood.js';

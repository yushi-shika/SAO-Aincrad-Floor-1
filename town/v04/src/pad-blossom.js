// Minimal integration facade for improved Typha seedheads, Nymphaea pads and
// water-lily blossoms. Connect in lacustrine.js by swapping drawForm and
// lakeVertex/lakeFragment for these exports (zero extra samplers/draws).
export {drawPadBlossomForm} from './pad-blossom-forms.js';
export {padBlossomVertex,padBlossomFragment,patchLakeVertex,patchLakeFragment} from './pad-blossom-light.js';

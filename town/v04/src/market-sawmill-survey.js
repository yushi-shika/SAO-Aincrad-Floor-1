// The sawyers' stock on Horunka's square: two decks of round timber and one
// stack of sawn boards. worldgen/market-sawmill/survey.mjs measured the old
// props in the shipped stream; verify.mjs checks every retired corner.
// The ground, the baked atlas and the walking contours remain untouched.
export function retiredSawmill(key,i,n){
 if(key!=='horunka'||n!==369799||i<1924||i>=4436)return false;
 return i<2340||(i>=2756&&i<2816)||i>=4020;
}
// District, metres east and north of its centre, datum of the paving, turn
// of the kit frame (logs and boards run along its +Y / +X), and the job.
export const yards=[
 ['horunka',-28.0279, -8.8369,8.30078125,-.01419,'deckA'],
 ['horunka',-26.1973,-25.6523,8.30078125, .16344,'deckB'],
 ['horunka',-21.0908,-16.7891,8.30078125, .01028,'stack']
];
// Old solids in each kit frame: half width of the sticks, the old bearers
// (where the walking contour is wider), the two ends and the height.
// Nothing new may stand outside them below head height.
export const envelopes={
 deckA:{half:1.86,bearers:[2.1203,2.065,.16],ends:[-4.38,4.6],top:2.957},
 deckB:{half:1.86,bearers:[2.1203,2.065,.16],ends:[-3.53,3.58],top:2.957},
 stack:{half:[2.8498,1.3145],top:1.383}
};

// Where the people who sell and work with their hands stand, and what is
// under those hands.
//
// The foot stance is shared by a wardrobe fit. The five craft workers
// reach to measured surfaces with fixed arm lengths (bench-work.js).
// Each entry below was found by trying the whole
// surroundings of a bench against the built meshes, at every key of every
// phrase that person plays: no bone of either arm passes through anything,
// no vertex of a hand lies inside anything, and the busy hand comes down
// to a real top or onto the goods. worldgen/trade-reach has the search,
// the check and the numbers, and its README says what each hand does.
//
// at     [u, v, angle] in the district's own frame, metres and degrees,
//        as stall() takes them. For the three towns that frame is the
//        centre in district-centres.js with no turn.
// lift   the setts or boards drawn on the land at that place, so that
//        the soles stand on what is seen
// clear  free radius asked of the walker's survey, where the default of
//        the caller is wider than the gap between a bench and its shelf
import {place} from './craft.js';
export const benches={
 // The long side of the joiner's bench, uphill, where its top is 88 cm.
 Willem:{site:'sawyer',gesture:'work',at:[-15.596,.475,-164.3],lift:0},
 // Facing the last oil jar from the road end of the trestle.
 Theo:{site:'olive',gesture:'work',at:[-7.972,5.268,-106.1],lift:0},
 // The front tie descending the shoulder of the nearest rick.
 Adael:{site:'harvest',gesture:'work',at:[-6.81784,-2.85679,-171.4],lift:0},
 // The slatted cage of the apple press, over the rim of its tray.
 Hein:{site:'cider',gesture:'work',at:[12.539367,1.261748,-71.9],lift:0,clear:.35},
 // The potter's wheel across the road from the kiln, beside the pot.
 Jelte:{site:'ceramic',gesture:'work',at:[5.585699,3.672390,104.6],lift:0,clear:.349},
 // The end of the fish table, past its high back board.
 Eran:{site:'net',gesture:'sell',at:[7.742,11.768,-102],lift:.016,clear:.37},
 // The apple bench is knee high: a hand on the side of the first basket.
 Caro:{site:'cider',gesture:'sell',at:[-9.199,.035,83.9],lift:0,clear:.45},
 // The front of the loom: the reed at rest, the shuttle when offering.
 Noa:{site:'dyer',gesture:'sell',at:[-6.622,-7.715,-63.8],lift:.016,clear:.45},
 // A counter of the trading hall, for someone 1.65 m tall.
 Viola:{site:'town',gesture:'sell',at:[16.988,.354,-85],lift:.023},
 // The three fruit and honey stalls, whose counters are 1.03 m high.
 Orin:{site:'market',gesture:'sell',at:[-7.462,-5.69,144.9],lift:0,clear:.35},
 Alba:{site:'market',gesture:'sell',at:[8.746,-3.262,-152.4],lift:0,clear:.35},
 Sera:{site:'market',gesture:'sell',at:[-14.767,8.509,113],lift:0,clear:.35}
};
const rad=Math.PI/180;
// The place of somebody above, as place() gives one in a district frame.
export function post(frame,name){
 const [u,v,angle]=benches[name].at;
 return place(frame,u,v,angle*rad);
}
// A phrase that somebody leaves out. The village counters are 89 cm high
// and the surveyed places of the nineteen residents also drive the baked
// contact shade, so a seller of 1.63 m is not moved: she does not tidy,
// which is the one phrase that takes her hand 5 cm into the counter.
const spared={
 'Village 18 / damask':['tidy'],
 // Extended display across a raised fish board runs into its back.
 'Road / net / Eran':['S2:show']
};
export function plays(name,phrase,loop){
 const skip=spared[name];
 return !skip||(!skip.includes(phrase)&&!skip.includes(loop+':'+phrase));
}

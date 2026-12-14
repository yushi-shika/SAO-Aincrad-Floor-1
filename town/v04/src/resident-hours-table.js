// Working hours on the floating plain, in local hours. The sun clears the
// cloud horizon a little after six and is gone before six in the evening.
// Every range contains the original 16:30, so that hour still shows the
// whole surveyed cast in its surveyed places.
import {centres} from './district-centres.js';

// [first arrival, last arrival, first to leave, last to leave]. A person's
// place inside a range comes from their rank among neighbours of the same
// trade, so one street never empties or fills in a single minute.
export const lane={
 vendor:[6.0,7.6,17.8,18.9],
 craft:[5.9,6.9,17.3,18.3],
 hand:[6.0,7.5,17.2,18.4],
 porter:[5.4,8.2,17.2,18.6],
 shopper:[7.6,11.0,17.1,18.5],
 patron:[8.2,12.2,17.1,18.3],
 stroller:[8.5,13.6,17.3,19.2],
 companion:[10.5,14.5,17.4,19.4],
 talker:[9.2,14.8,17.2,19.0],
 sitter:[10.2,15.2,17.1,18.6],
 idler:[7.2,13.2,17.1,18.8]
};
// Lamps, the hall and the trading squares hold people after dark. The
// evening walk and the last conversations belong here, not in the lanes.
// A square also wakes first: the stalls are dressed before the sun is up.
export const hub={
 vendor:[5.8,7.3,18.6,20.6],
 craft:[5.9,6.9,17.6,18.8],
 hand:[5.8,7.3,17.6,19.4],
 porter:[5.3,8.0,17.6,19.8],
 shopper:[7.2,10.6,17.7,20.0],
 patron:[7.8,12.0,17.6,19.8],
 stroller:[6.2,13.5,19.0,24.3],
 companion:[10.5,14.5,19.5,22.8],
 talker:[8.8,14.6,18.6,23.8],
 sitter:[9.6,15.0,18.2,22.4],
 idler:[6.3,12.8,18.2,22.0]
};
// The watch comes on before the stalls close and hands over at first
// light. Hours past 24 run into the following morning.
export const watch=[14.6,16.0,28.7,29.7];
// Travellers reach the caravan inn through the afternoon and sit up late.
// Whoever serves them has been there since the morning deliveries.
export const inn={guest:[10.5,15.3],late:[21.6,26.2]};
// Boats and nets are handled before sunrise.
export const shore=[4.6,6.0];

// Radius of the lively part of each settlement and where it has faded to
// an ordinary lane, in metres from the surveyed centre.
export const squares={
 city:[0,0,58,84],
 horunka:[...centres.horunka,24,46],
 medai:[...centres.medai,24,46],
 town:[...centres.town,26,48]
};
// The smaller roadside stops are a single yard each.
export const yards={
 market:{bustle:1},hostel:{bustle:1,inn:true},waysidewell:{bustle:.55},
 landing:{bustle:0,shore:true},net:{bustle:0,shore:true},inlet:{bustle:0,shore:true}
};
// How many of the unladen walkers keep the night round in each place.
export const rounds={square:2,city:1,horunka:1,medai:1,town:2,market:1};
// Trousers and a hat read as a watchman under the lamps.
export const steady=['tallhat','weaver','fish','apron'];

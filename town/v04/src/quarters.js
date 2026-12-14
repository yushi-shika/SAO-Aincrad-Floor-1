import {west} from './quarter-west.js';
import {plains} from './quarter-plains.js';
import {east} from './quarter-east.js';
import {north} from './quarter-north.js';
export const quarters=Object.entries({west,plains,east,north}).flatMap(([region,list])=>list.map(site=>({...site,region})));


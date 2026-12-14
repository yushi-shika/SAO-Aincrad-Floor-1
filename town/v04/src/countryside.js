// Named destinations stay in quarters.js. These are smaller spaces reached
// on foot, using the same building, light and wall-contact code as the town.
import {westVerge} from './west-verge.js';
import {boundaryRemnants} from './boundary-remnants.js';
import {lakesideTraces} from './lakeside-traces.js';
import {vergeWorks} from './verge-works.js';
import {apiary} from './apiary.js';
import {grazing} from './grazing.js';
import {watermarks} from './watermarks.js';
import {woodlot} from './woodlot.js';
import {airshed} from './airshed.js';
import {rimwork} from './rimwork.js';
export const countryside=[...grazing,...watermarks,...woodlot,...airshed,...apiary,...rimwork,...vergeWorks,...lakesideTraces,...boundaryRemnants,...westVerge];


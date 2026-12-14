// Walking on the court. It replaces the two raised flights: the whole
// court is one level floor 7 cm above the turf, so a visitor reaches either
// wicket and the middle of the door without a step. The door itself, its
// left handle and the foot of the tower are still stopped in villages-foot.
import {floorZ,paved,standing,carpet,jamb} from './portal-court-plan.js';
const {abs,max}=Math;
export function courtFloor(x,y,z){
 if(y<2951||y>2974.6||abs(x)>37.6)return z;
 return paved(x,y)?max(z,floorZ):z;
}
// The pylons, the low walls with their piers, the six pedestals and the
// plinths under the jamb piers. The ring of the right wicket hangs at
// chest height now, as the left one does.
export function courtEdges(x,y,r=.29){
 if(y<2950.4-r||y>2972.4+r||abs(x)>37.4+r)return false;
 if(abs(x-5.2)<.396+r&&y>2969.86-r&&y<2970.38+r)return true;
 // The jambs beside the leaves. The old landing kept a walker out of them.
 if(y>jamb.face-.06-r&&abs(x)>12.3&&abs(x)<jamb.piers[1][1]+.06+r)return true;
 if(abs(x)<carpet.half-.7-r)return false;
 return standing(x,y)<r;
}

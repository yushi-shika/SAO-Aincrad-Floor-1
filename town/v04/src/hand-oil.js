// Two-handed olive oil jar tending for Theo at the press shed trestle end.
// Left hand steadies the amphora's ovoid belly and ivory slip cordon while
// the right hand checks/wipes the sculpted ear handle, upper shoulder and
// seating across the strokes, reach and press phrases.
// Coordinates in centimetres from Theo's boots: left (+X), ahead (+Y), above (+Z).
const {sin,PI}=Math;
const hand=(x,y,z,cross,down,roll)=>({x,y,z,cross,down,roll});

export const oilTask={
 both:true,
 look:[0,62,148],
 key(e,j,n){
  const work=e?.kind==='work',i=work?j-e.a:0,end=work?e.b-e.a:0;
  const breath=sin(2*PI*j/n),rest=!work||!i||i===end;
  const press=e?.name==='press',reach=e?.name==='reach';

  // Relaxed standing rest pose: well clear of trestle edge (37.5cm ahead, 94.7cm high)
  // and torso, elbows forward of shoulders, wrists aligned with forearms.
  let right=hand(-21.0+.5*breath,34.8,102.5+.7*breath,.12,.22,-.02);
  let left=hand(21.0-.5*breath,35.2,103.0-.6*breath,-.12,.20,.02);
  let lean=0,twist=0,nod=.01;

  if(!rest){
   const approach=i===1,leave=i===end-1;
   lean=approach?.56:leave?.52:1;
   nod=.01-.09*lean;

   if(approach){
    const zR=reach?134:press?126:131;
    const xR=reach?-14.2:press?-17.2:-15.6;
    right=hand(xR,52.8,zR,.00,-.30,.08);
    left=hand(18.2,52.8,127.0,.08,-.20,.04);
    twist=-.012;
   }else if(leave){
    const zR=reach?134:press?125:130;
    const xR=reach?-14.2:press?-17.5:-15.8;
    right=hand(xR,52.6,zR,.00,-.26,.08);
    left=hand(18.5,52.0,126.0,.08,-.16,.04);
    twist=-.010;
   }else if(press){
    // Symmetrical two-hand steadying press along the curved belly & ivory cordon.
    const k=i-2; // 0, 1
    right=hand(-16.4+.15*k,60.4+.2*k,143.5+2.0*k,-.22,-.46,.30);
    left=hand(16.6-.15*k,60.45+.2*k,142.5+2.0*k,.22,-.42,.02);
    twist=0;
   }else if(reach){
    // Right hand checks the upper ear-handle arch & shoulder while left steadies belly.
    const zR=[156.0,158.8,157.2][i-2];
    const yR=[56.5,56.3,56.4][i-2];
    const xR=[-6.1,-5.8,-6.0][i-2];
    const dR=[-.74,-.82,-.78][i-2];
    right=hand(xR,yR,zR,-.04,dR,.10);
    left=hand(16.55,60.5,142.5+(i-2)*1.2,.22,-.42,.02);
    twist=-.020;
   }else{
    // strokes (i = 2, 3, 4, 5): wipe & inspect ear handle / upper shoulder while left steadies belly.
    const zR=[156.0,151.8,157.4,153.2][i-2];
    const yR=[56.8,57.4,57.0,57.3][i-2];
    const xR=[-6.8,-9.2,-6.4,-8.4][i-2];
    const cR=[-.06,-.10,-.06,-.08][i-2];
    const dR=[-.76,-.68,-.80,-.72][i-2];
    right=hand(xR,yR,zR,cR,dR,.14);
    left=hand(16.6-.15*(i%2),60.45+.2*(i%2),141.5+(i-2)*1.1,.22,-.42,.04);
    twist=-.016;
   }
  }

  return {
   ...right,
   other:left,
   channels:{tx:.042+.162*lean,tz:twist,hx:nod}
  };
 }
};

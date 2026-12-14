// The player's contacts use the simulation clock. No look-ahead timer or
// scheduled series of strokes that would carry on after a stop or a cut.
const {min,max,floor,cos,sin,hypot}=Math;
const between=(a,b)=>a+(b-a)*Math.random();
function fade(a,b,x){
  const f=max(0,min(1,(x-a)/(b-a)));
  return f*f*(3-2*f);
}

export function journeyAudio(foot,clip,play,clear){
  let leg=0,travel=0,lastMove=0,wetUntil=0,lastEntry=0;
  let wading=0,arm=-1,lastContact=0;
  let flying=false,air=false,hops=0,top=0,swimming=false,depth=0,stroke=0;
  let lastX=0,lastY=0;

  // One submerged foot or landing. The low, short entrainment
  // follows the leading sheet. The smaller, brighter release moves outwards.
  function splash(side,force,water,fall=false){
    const deep=fade(.015,.78,water);
    const weight=force*(.58+.42*deep)*between(.9,1.06);
    const span=(fall?.65:.231+.097*deep)*between(.89,1.08);
    const rate=between(.65,.89)-.209*deep-(fall?.085:0);
    play('splash',rate,weight,side,4120+1560*force,span);
    play('foam',between(.91,1.21)-.164*deep-(fall?.15:0),
        weight*(.38+.23*deep),side*.72,3210,0,between(.009,.038));
    if(fall||Math.random()<.28+.19*deep){
      play('spray',between(.78,1.13),weight*between(.22,.39),side*1.41,
           7310,between(.136,.257),span*between(.33,.57));
    }
  }
  function bearing(p){
    // Project the direction of travel onto the listener's right axis,
    // even when moving backwards or strafing.
    const x=p.x-lastX,y=p.y-lastY,d=hypot(x,y),yaw=p.yaw||0;
    const forward=d?(x*cos(yaw)-y*sin(yaw))/d:0;
    const right=d?(y*cos(yaw)+x*sin(yaw))/d:1;
    return {forward,right};
  }
  function pull(p,speed,cycle){
    const {forward,right}=bearing(p);
    const side=cycle%2?right:-right;
    const start=.406*forward+.253*side,end=-.285*forward+.485*side;
    const fast=fade(3.6,6.5,speed),span=between(.717,.816)-.179*fast;
    const level=between(.552,.633)*(.61+.39*fade(.12,3.6,speed)+.21*fast);
    play('pull',between(.473,.684),level,start,4340+1370*fast,span,0,end);
    play('foam',between(.794,1.142),level*.417,start*.84,3140,0,between(.019,.062));
    play('spray',between(.78,1.13),level*between(.213,.375),end,7390,
         between(.173,.295),span*between(.46,.649));
  }
  function ground(p,time,dt,speed,water){
    if(water?speed<=.055:speed<.12){
      if(time-lastMove>.23)travel=0;
      return;
    }
    const running=fade(1.65,4.35,speed),sprint=fade(5.32,12,speed);
    const fresh=time-lastMove>.26;
    lastMove=time;
    // 2.05 contacts/s on the old walk, 3.23 on a jog and 4.27 at 12 m/s.
    // Lengthen the stride and ease the heel slightly at full speed.
    const hz=min(speed/.446,3.62,1.066+.55*min(2.35,speed)+.292*max(0,speed-2.35));
    if(water){
      // Keep the exact, unjittered cadence of the shallow-water spray.
      // The submerged step count holds while the arms are doing the work.
      const before=floor(wading);
      wading+=dt*(hz+.65*max(0,min(1,(speed-5.32)/6.68)));
      if(floor(wading)===before)return;
      leg=before%2?-1:1;
    }else{
      if(fresh)travel=.74;
      travel+=dt*(hz+.65*sprint);
      if(travel<1)return;
      travel=travel%1+between(-.024,.024);
      leg=leg>0?-1:1;
    }
    const level=(.469+.149*running)*between(.928,1.068)*(.759+.241*fade(.14,1.19,speed));
    let pan=leg*between(.071,.149);
    if(water>0){
      const {forward,right}=bearing(p);
      pan=pan*right+.16*forward;
      const light=fade(.31,.012,water);
      if(light>.06)clip('sole',between(.88,1.04),level*.56*light,pan,680+1430*light);
      splash(pan*1.39,level*(1.06+.14*running),water);
    }else{
      foot(leg,running,level*(1-.12*sprint),pan);
      // Water carried off the bank is tied to the next actual footfalls.
      if(time<wetUntil)clip('drop',between(.62,.91),.115*fade(0,1.29,wetUntil-time),1.45*pan,5100,.062);
    }
  }
  function update(p,time,dt,speed,reset){
    const fly=!!p.fly,aloft=!!p.airborne&&!fly,free=fly||aloft;
    const water=free?0:max(0,p.wade||0),swim=!free&&(p.swim||0)>.35;
    const stage=aloft?p.hops||0:0,z=p.eye??1.62;
    // A continuous phase or a whole-number arm counter can be supplied.
    // Older callers provide speed alone. Never synthesize a catch-up burst.
    const phase=!free&&Number.isFinite(p.stroke)?p.stroke:
      swim&&speed>.055?stroke+dt*min(1,speed/3.6)/(.72-.25*fade(3.6,6.5,speed)):swim?stroke:0;
    if(!water||reset)wading=0;
    if(free||!(p.swim>.02))arm=-1;
    // The wake field expires 3.12 s after the last contact. Reset both
    // the active hand and the unfinished shallow stride on the same rest.
    if(reset||speed>.055||!depth||!water)lastContact=time;
    else if(time-lastContact>=3.12){arm=-1;wading=0}
    if(reset){
      top=z;lastMove=time-1;travel=0;wetUntil=lastEntry=-Infinity;
      arm=swim&&phase>0?floor(phase+1e-6):-1;
    }else if(fly){
      if(!flying)clear();
      top=z;travel=0;wetUntil=-Infinity;
    }else if(aloft){
      if(!air){top=z;travel=0}
      top=max(top,z);
      if(stage>hops){
        if(stage===2){
          play('lift',between(.86,1.01),.278,-.118,4450,.36);
          play('draft',between(.71,.91),.51,.151,2630,.47,.021);
        }else{
          play('push',between(1.05,1.21),.198,.083,2930,.22);
          if(depth>.02)splash(-.135,.454,depth);
        }
      }
    }else{
      // Free flight sets the visitor straight down on release. Do not
      // translate the full travel height into a physical impact.
      const land=air||flying,force=flying?.12:fade(.09,2.84,top-z);
      if(water>.025)wetUntil=time+1.29;
      if(land){
        // Count the impact as a contact, even with no horizontal velocity.
        // Don't add a regular step on the very next frame.
        lastMove=time;travel=0;leg=leg>0?-1:1;
        if(water>0||swim){
          splash(.063*leg,.72+.34*force,max(water,swim?1:0),true);
          lastEntry=time;
        }
        else{
          foot(leg,.23+.66*force,.546+.225*force,leg*.067);
          clip('sole',between(.77,.88),.135+.116*force,-leg*.093,1140,.058);
        }
      }else if(water>0&&!depth&&speed>.055&&time-lastEntry>.28){
        // Crossing the waterline is an event, even halfway through a stride.
        splash(leg*.11,.39+.19*fade(.52,6.5,speed),water);
        travel=wading=0;lastMove=lastEntry=time;
      }else if(swim){
        if(!swimming)travel=0;
        // The ripple solver gives each whole cycle a new leading hand.
        const cycle=floor(phase+1e-6);
        if(speed>.055){
          if(phase>0&&cycle!==arm&&time-lastEntry>.19)pull(p,speed,cycle);
          arm=cycle;
        }
      }else{
        if(swimming){travel=0;lastMove=time}
        ground(p,time,dt,speed,water);
      }
    }
    flying=fly;air=aloft;hops=stage;depth=water;swimming=swim;stroke=phase;
    lastX=p.x;lastY=p.y;
  }
  return update;
}

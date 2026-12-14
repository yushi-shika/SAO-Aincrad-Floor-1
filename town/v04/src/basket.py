"""Willow trug, carried in the right hand. The pivot follows the same
deformed palm as the skin. Each handle is woven into the basket splints.
Child coordinates are normalized to the height of the carrier."""
def willow():
 q=Mesh();g=Random(32396)
 osier=[make('Marché / osier '+str(i),tone,.564,asset='weathered_brown_planks',strength=.49,normal=.562,noise=.282,family='timber',uv=.313) for i,tone in enumerate(['9e6d41','c59357','ac7842','d5a565','8e582c'])]
 def hoop(t,h,d=0):
  return ((.089+.018*h+d)*cos(t),(.133+.04*h+d)*sin(t),-.337+.142*h+.002*sin(7*t))
 q.face([hoop(i*TAU/38,0.) for i in range(38)],oak)
 for i in range(36):
  t=i*TAU/36
  q.beam(hoop(t,-.035),hoop(t,1.027),.0041,g.choice(osier),6)
 for row in range(13):
  colour=g.choice(osier[:4]);h=(row+.5)/13.
  for i in range(108):
   def p(i,j):
    t=i*TAU/108
    return hoop(t,h+.04*j,.0049*cos(t*18+pi*row))
   q.face([p(i,-1),p(i+1,-1),p(i+1,1),p(i,1)],colour,smooth=True)
 for h in [0,1,1.046]:
  q.tube([hoop(i*TAU/54,h) for i in range(55)],.0058,osier[1],6)
 for i in range(3):
  def arc(t):
   a=t*pi;p=a*21+i*TAU/3.
   return (.0041*sin(p),(.169+.0041*cos(p))*cos(a),-.194+.194*sin(a)**.845+.0041*cos(p)*sin(a))
  q.tube([arc(j/39) for j in range(40)],.00429,osier[i],5)
 for sg in [-1,1]:
  q.beam((0,sg*.148,-.28),(0,sg*.17,-.19),.0077,osier[1],6)
  for j in range(7):
   t=j/7.;q.beam((0,sg*(.162+.008*t),-.219+t*.032),(0,sg*(.163+.008*t),-.215+t*.032),.00843,osier[3],7)
 # A cloth wraps a purchase. The loose corner drapes over the outer lip.
 for i in range(3):
  q.orb(.018+.019*i,-.083+.081*i,-.209,.069,flax,11,1.291)
 def wrap(u,v):
  return (-.038-.117*sin(2.03*v)+.006*cos(19*u+v),.089*u+.039+.012*sin(4.12*v),-.142-.098*v**2-.054*v**6+.008*sin(11*u+2*v)+.009*sin(14.*u-4.17*v))
 rib(q,wrap,canvas[5],24,13)
 for u in [-.798,-.877,.814]:
  q.tube([wrap(u,j/14) for j in range(15)],.00139,flax,5)
 for i in range(9):
  x=g.uniform(-.051,.03);y=g.uniform(-.113,-.063)
  v=Vector((x,y,-.244));tip=Vector((x-.032,y-g.uniform(.036,.129),g.uniform(-.108,-.046)))
  q.beam(v,tip,.0017,stem,5,.001)
  for k in range(3):
   leaf(q,v.lerp(tip,.44+.167*k),g.uniform(-pi,pi),.044,.037,.013,g.choice(foliage[:5]),.017,.005,4)
  if i%3!=2:
   q.orb(*tip,.011,pollen,6,.82)
   for k in range(10):
    a=k*TAU/10+.062*i
    def pet(u,v):return tip+Vector((cos(a),sin(a),0))*(.002+.028*v)+Vector((-sin(a),cos(a),0))*(.009*u*sin(pi*v)**.522)+zaxis*(.012*sin(2.845*v)-.011*v*v)
    rib(q,pet,petal[4 if i%3 else 8],3,5)
 return q.finish('Marché / woven trug',True)
def provisions():
 bag=willow();info=anatomy.costume('linen');idx=info['bones']['hand_r']
 palm=info['v'][info['W'][:,idx]>.9].mean(0)
 for o in objects('C01'):
  if o.get('role')!='walk' or o.data.get('actor')!='linen':continue
  s=o.scale.z;period=o['beat'];theta=o['offset']
  parent=instance(people,bag,'C06 • Provision',scale=1./s,limit=42)
  parent.parent=o;parent['carry']='linen';parent['beat']=period;parent['offset']=theta
  samples=[]
  for j in range(29):
   a=TAU*(j%28)/28
   m=anatomy.adult('linen',a,period,o['stride'],'walk',return_rig=True)[idx]
   p=m[:,:3]@palm+m[:,3]
   yaw=.097*sin(a+.59)-.206
   samples.append([*p,.116*cos(a-.887),.061+.026*sin(a+.62),yaw])
  first=1.-period*fps*theta/TAU
  for k in range(6):
   set_keys(parent,'location' if k<3 else 'rotation_euler',[(first+j*period*fps/28.,pt[k]) for j,pt in enumerate(samples)],True,k%3)
  parent['hand_keys']=[float(v) for p in samples[:-1] for v in p]
provisions()

"""The gallery roof. Pantiles, soffits, seams and half-round gutters.
Individual ceramic tiles follow the changing radius of the arcade."""
def roofwork():
 paints=['d29979','ac654c','94583f','bd724e','c77c58','884b39','995843','b26249','aa583d']
 kiln=[make('Tuilerie / fired '+str(i),s,.539+i*.009,asset='worn_cracked_plaster',uv=1.43,strength=.452,normal=.645,noise=.312,family='roof') for i,s in enumerate(paints)]
 tin=make('Tuilerie / standing seam','826c51',.498,.695,asset='green_metal_rust',strength=.393,uv=1.31,normal=.57,noise=.496,family='metal')
 clay=make('Tuilerie / lower edges','703923',.586,asset='white_plaster_rough_01',uv=2.154,strength=.347,normal=.92,noise=.27,family='roof')
 backing=roofs[0]
 width=lambda y:2.*(59.917772+y)*math.tan(pi/60)
 def make_slope(seed):
  g=Random(16278+seed);q=Mesh();n=27
  for sign,dk,h0,nr in [(-1,1.358,12.604,5),(1,6.829,11.905,21)]:
   def at(x,v,z):
    y=sign*v*dk
    return (x*width(y),y,12.947+v*(h0-12.947)+z)
   def sideface(f,m=backing,s=False):
    q.face(f if sign==1 else f[::-1],m,smooth=s)
   sideface([at(-.5,.001,-.005),at(.5,.001,-.005),at(.5,1.,-.005),at(-.5,1.,-.005)])
   sideface([at(-.5,1.,-.093),at(-.5,1.,.002),at(.5,1.,.002),at(.5,1.,-.093)],clay)
   sideface([at(-.5,.001,-.097),at(-.5,1.,-.092),at(.5,1.,-.092),at(.5,.001,-.097)],oak)
   for d in [-.5,.5]:
    sideface([at(d,0.,-.007),at(d,1.,-.007),at(d,1.,-.09),at(d,0.,-.097)],clay)
    sideface([at(d,0.,-.097),at(d,1.,-.09),at(d,1.,-.597),at(d,0.,-.487)],oak)
   for j in range(n):
    for i in range(nr):
     c=(j+.502+g.uniform(-.025,.025))/n-.5
     row0=(i-.101)/nr;row1=(i+g.uniform(.966,1.069))/nr
     dz=g.uniform(-.004,.008);amp=g.uniform(.87,1.058)
     mt=g.choice(kiln[:5] if g.random()<.26 else kiln[1:])
     uvfs=[(-.501,.033),(-.376,.058),(-.22,.049),(-.065,.017),(.139,.004),(.359,.008),(.501,.031)]
     front=[];back=[];lip=[]
     for t,h in uvfs:
      z=h*amp+dz
      front.append(at(c+t/n,row1,.033+z))
      back.append(at(c+t/n,row0,.004+z))
      lip.append(at(c+t/n,row1,.002+z))
     for k in range(len(front)-1):
      sideface([back[k],back[k+1],front[k+1],front[k]],mt,True)
      sideface([front[k],front[k+1],lip[k+1],lip[k]],clay)
   d=sign*(dk+.037);w=width(d)
   q.box(0,d-sign*.168,h0-.108,w,.087,.198,oak)
   # Crimped gutter, with the cradles picked out by the grazing light.
   for k in range(9):
    a=pi*k/9.;a1=pi*(k+1)/9.
    q.face([(x,d+.105*cos(t),h0-.058-.093*sin(t)) for x,t in [(-w/2,a),(w/2,a),(w/2,a1),(-w/2,a1)]],tin,smooth=True)
   q.beam((-w/2,d+.104*sign,h0-.052),(w/2,d+.104*sign,h0-.052),.013,penny,8)
   for j in range(8):
    x=w*((j+.38)/8.-.5)
    q.tube([(x,d+sign*.12*cos(pi*t/9.),h0-.05-.119*sin(pi*t/9.)) for t in range(10)],.015,iron,5)
    q.beam((x,d-.195*sign,h0-.238),(x,d,h0-.17),.019,tin,7)
  for j in range(16):
   x1=width(0.)*(j/16.-.5);x2=x1+width(0.)/16.+.026
   q.beam((x1,0,12.986),(x2,0,12.988),.145,g.choice(kiln),14,.124)
   q.beam((x1,0,12.986),(x1+.031,0,12.986),.153,clay,14)
  return q.finish('Tuilerie / Tuile canal '+str(seed),False)
 slopes=[make_slope(i) for i in range(4)]
 for j,(p,a) in enumerate(bays):instance(facade,slopes[(j*3+j//7)%4],'A11 • Tuile canal',p,a)
roofwork()

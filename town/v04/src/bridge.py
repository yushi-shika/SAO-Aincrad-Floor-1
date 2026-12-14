"""The granary road. A carriageway drains to two gulley lines. The central
crown sits a few millimetres above the kerbs. A footbridge leads out of the
outer city gate, with lamps and a short double flight to the north road."""
greenway=collection('27  /  Pont du Verger  •  並木と石橋')
def setts(width,index):
 g=Random(1788+index)
 q=Mesh();w=width*.704;H=11.92
 def lay(x1,x2,y1,y2,m,band=False):
  size=x2-x1
  a=x1+g.uniform(.002,.0056);b=x2-g.uniform(.002,.0056)
  c=y1+g.uniform(.002,.0043);d=y2-g.uniform(.002,.0043)
  off=g.uniform(.007,.021);gap=g.uniform(.0037,.0094);z=.014+g.uniform(-.0027,.0037)+.006*(1.-abs((x1+x2)*.53/w)**2)
  if band:z+=.0015
  curves=[(a+off,c),(b-g.uniform(.008,.022),c),(b,c+g.uniform(.007,.024)),(b,d-off),(b-off,d),(a+g.uniform(.007,.024),d),(a,d-g.uniform(.008,.023)),(a,c+off)]
  base=[(x,y,.0035) for x,y in curves]
  dx=g.uniform(-.0023,.0023);dy=g.uniform(-.0024,.0024)
  inner=[(x+math.copysign(gap,.5*(a+b)-x),y+math.copysign(gap,.5*(c+d)-y),z+dx*(x-a)+dy*(y-c)) for x,y in curves]
  for j,p in enumerate(curves):
   k=(j+1)%8
   q.face([base[j],base[k],inner[k],inner[j]],m)
  q.face(inner,m)
 def stretch(lo,hi,scale,row,centre):
  pitch=round((hi-lo)/scale);ordered=[lo]
  for k in range(1,pitch):
   u=k+g.uniform(-.177,.184)-.468*(row%2)
   ordered.append(lo+u*(hi-lo)/pitch)
  ordered.append(hi)
  return ordered
 rows=46;bands=[(.0,.171),(.171,w-.781),(w-.781,w-.514),(w-.514,w)]
 for row in range(rows):
  for a,(u,v) in enumerate(bands):
   for sign in (-1,1):
    curtain=stretch(u,v,g.uniform(.399,.517),row,0) if a==1 else [u,v]
    for x,y in zip(curtain,curtain[1:]):
     shade=g.choice([3,4,4,5,5,5,6,7,8,9,9,11]) if a==1 else g.choice([0,1,2,4,6]) if a==0 or a==2 else g.choice([10,11])
     lay(x if sign>0 else -y,y if sign>0 else -x,row*H/rows,(row+1)*H/rows,pavi[shade],a!=1)
 for sign in (-1,1):
  for j in range(2):
   x=sign*(w-.273)
   y=H*(.236+j*.5)
   q.box(x,y,.021,.473,.251,.012,iron)
   for k in range(13):q.box(x+k*.034-.204,y,.03,.012,.249,.009,tyre)
   for t in [-.121,.121]:q.box(x,y+t,.034,.475,.018,.014,stained)
 return q.finish('Cours / cobbles '+str(index),False)
cobbles=[setts(15.14,0),setts(8.86,1)]
for roadob in objects('R06'):
 if roadob.location.length<175.:
  instance(greenway,cobbles[int(abs(roadob.rotation_euler.z)>1.)],'R15 • Granite setts',roadob.location.copy(),roadob.rotation_euler.z,limit=106)
# A new opening and a slim stone bridge cut a long sight line to the ridge.
for x in objects('R07'):
 if x.location.y>300. and abs(x.location.x)<31.7:b.data.objects.remove(x,do_unlink=True)
def outer_gate():
 q=Mesh()
 span(q,0,0,11.87,9.516,63.64,8.9,23.91,chisel)
 for sg in (-1,1):
  for j in range(3):
   x=sg*(16.112+6.114*j)
   q.box(x,-4.91,11.177,1.633,1.321,22.552,plinth)
   if j<2:archband(q,x+3.065*sg,-4.661,15.633,2.522,3.177,stone,18)
   q.box(x,-4.954,22.333,2.144,1.433,1.32,salt)
  for z,ht,mt in [(1.147,2.362,stepslat),(3.024,.438,stone),(18.991,.472,salt),(22.682,.359,plinth)]:
   q.box(23.466*sg,-4.931,z,16.754,.967,ht,mt)
 for j in range(23):q.box((j-11)*2.669,-4.211,26.317,1.234,1.28,1.809,chisel)
 return q.finish('Faubourg / orchard gate',False)
instance(greenway,outer_gate(),'R16 • Orchard arch',(0,309.311,-.14))
for u in [-1,1]:
 instance(greenway,turrets[2 if u>0 else 1],'R16 • Water tower',(u*18.712,303.161,-.16),pi/2,(1.481,1.481,1.219))
# Pavement broadens at the parapet. Keep the gradient on both approaches
# low and the bridge feet below grade. No flat backdrop beyond the arch.
def causeway():
 q=Mesh();g=Random(36601);r=6.3
 def rise(y):return 3.842*max(0.,sin(pi*(y-218.)/117.))**1.52
 def add(a,d,z,m,w,x=0):
  q.face([(x-w,a,rise(a)+z),(x+w,a,rise(a)+z),(x+w,d,rise(d)+z),(x-w,d,rise(d)+z)],m)
 for j in range(50):
  y=218.+2.34*j;y2=y+2.34
  add(y,y2,.041,avenue,6.48)
  for side in [-1,1]:
   x=r*side
   add(y,y2,.191,plinth,.84,x-side*.668)
   q.box(x,y+1.17,rise(y+1.17)-.587,.817,2.364,1.53,stone)
   q.beam((x,y,rise(y)+.304),(x,y2,rise(y2)+.304),.276,plinth,6)
   for k in range(4):
    t=y+(k+.5)*.585;h=rise(t)
    q.lathe(x,t,[(h+.45,.166),(h+.593,.163),(h+.741,.115),(h+.904,.141),(h+1.179,.103),(h+1.241,.187)],stone,8)
   q.beam((x,y,rise(y)+1.276),(x,y2,rise(y2)+1.276),.173,rock,6)
   if j%5==0:
    z0=rise(y)
    q.box(x,y,z0+.91,.693,.754,1.476,chisel)
    q.box(x,y,z0+1.717,.816,.835,.152,plinth)
    q.cyl(x,y,1.794+z0,.107,2.39,iron,8)
    q.lathe(x,y,[(3.61,.184),(3.764,.348),(4.251,.396,lamp),(4.357,.453),(4.716,.073)],bronzel,8,zoff=z0)
    q.orb(x,y,z0+4.79,.103,brass,7)
  if j%5==0:
   for side in (-1,1):q.beam((side*r*.81,y,-3.),(side*r*.81,y,rise(y)),.871,chisel,8)
 return q.finish('Faubourg / orchard bridge',False)
instance(greenway,causeway(),'R17 • Orchard bridge')
def roadside():
 q=Mesh()
 for h,r,m in [(.0,.697,chisel),(.176,.641,salt),(.347,.533,rock),(.531,.494,plinth),(.634,.561,stone),(.761,.563,stone),(.791,.556,copper)]:
  q.cyl(.0,.0,h,r,.193 if h<.533 else .08,m,8)
 q.lathe(0,0,[(.843,.439),(.975,.481),(1.178,.393),(1.315,.296),(1.429,.427),(1.553,.329),(1.598,.192),(3.576,.109),(3.719,.187),(3.878,.312),(4.139,.409),(4.852,.51,lamp),(5.022,.542),(5.512,.073)],iron,8)
 for j in range(8):
  a=TAU*j/8
  q.beam(polar(.401,a,4.091),polar(.515,a,4.94),.025,brass,6)
 for z,r in [(1.042,.465),(1.452,.422),(1.582,.314),(3.588,.171),(4.19,.446),(4.795,.529)]:q.cyl(0,0,z,r,.041,brass,12)
 q.orb(.0,.0,5.576,.137,brass,8)
 return q.finish('Faubourg / lamplight',False)
lamplight=roadside()
def line_walk():
 g=Random(41882)
 poleplants=[o.data for o in objects('V01')];understory=[sample('shrub_02',w+'_LOD2') for w in 'abc']
 maple=next(o.data for o in objects('V06') if 'maple' in o.name.lower())
 for j,az in enumerate([0,pi*.5,-pi*.5]):
  width=[11.61,7.09,7.09][j]
  for sg in [-1,1]:
   for i in range(8 if not j else 5):
    y=72.88+i*8.597
    off=width if not j else width+.042
    p=xy((0,0,0),az,sg*off,y,.091)
    if i in [0,2,5,7] or (j and i==4):
     instance(greenway,lamplight,'R18 • Lamps',p,az+pi*.125,.759)
     light('Lamp / street',xy(p,az,0.,-.041,3.432),g.uniform(61.1,118.),.292,(1.,.722,.452),greenway)
   for i in range(10 if not j else 6):
    y=(151.4 if not j else 126.1)+i*7.165
    p=xy((0,0,0),az,sg*width,y,.063)
    instance(greenway,lamplight,'R18 • Lamps',p,az+pi*.125,.871)
    s=g.uniform(.966,1.321);pos=xy(p,az,-sg*.063,3.475,-.019)
    if i%3==1:instance(greenway,maple,'R19 • Plane trees',pos,g.uniform(-pi,pi),(s*1.26,s*1.35,s*1.97))
    else:instance(greenway,g.choice(poleplants),'R19 • Avenue',pos,g.uniform(-pi,pi),(.964*s,.864*s,s))
    for k in range(6):
     instance(greenway,g.choice(understory),'R19 • Shrubs',xy(p,az,g.uniform(-.873,.904),k*1.128,.053),g.uniform(-pi,pi),g.uniform(.712,1.487),limit=128)
 for i in range(26):
  for j in [-1,1]:
   x=j*g.uniform(10.618,32.73);y=218+i*3.58
   s=g.uniform(1.08,1.82)
   instance(greenway,g.choice(poleplants),'R19 • Hillside firs',(x,y,-.124),g.uniform(-pi,pi),(s,s,s))
line_walk()

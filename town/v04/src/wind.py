"""Open courtyard breeze and working water. All motion is native shape
keys or F-curves so the packed file plays with auto-run scripts disabled.
"""
def weather_motion():
 def standard(P,a):
  x,y,z=P.T;w=np.clip((12.054-z)/4.01,0,1.15)
  V=P.copy();l=(z-12.12);theta=2.*a+1.187*l+2.52*x+.517*np.sin(1.47*x+1.84*l+a)
  V[:,1]+=w**1.47*(.123*np.sin(theta)+.048*np.cos(4.*a-3*x+2.07*z)+.086*sin(a))
  V[:,0]+=.081*w*w*np.cos(2.*a+z*1.05+.991*x)
  V[:,2]+=w*w*(.051*np.sin(a+.953*x)+.018*np.cos(theta)-.015)
  return V
 def awning(P,a):
  x,y,z=P.T;V=P.copy()
  hem=smoothedge(2.616,2.26,z)*smoothedge(-1.39,-1.627,y)
  V[:,1]+=hem*(.039*np.sin(3.*a-x*3.77)+.011*np.sin(4*a+x*7.)+.027*cos(a))
  V[:,2]+=smoothedge(.0,.998,np.clip(np.sin((y+1.65)*pi/2.1),.0,1.))*(.007*np.cos(2*a+x*2.418)+.012*sin(a))
  V[:,2]+=hem*.013*np.sin(2.*a-x*5.34)
  return V
 def flowers(P,a):
  x,y,z=P.T;v=P.copy();w=np.maximum(.0,z-.037)
  v[:,0]+=(.028*sin(2*a)+.0119*sin(3*a)+.012*np.cos(a+8.12*x+3.42*z))*w**1.96
  v[:,1]+=(.0171*sin(a+.67)+.016*np.cos(3*a+1.738*z-4*x+3.1*y))*w**1.825
  v[:,2]-=.00312*w*w*(.68+.51*np.sin(2*a+.814*z))
  return v
 def cut(P,a):
  x,y,z=P.T;v=P.copy();w=np.maximum(.0,-z+.011)
  v[:,0]+=(.026*sin(a)+.014*sin(2*a+.417))*w
  v[:,1]+=(.024*cos(2*a+.58)+.016*cos(a-.72))*w
  v[:,2]+=.0026*w*sin(2*a)
  return v
 g=Random(135)
 for tag,fn,n,period in [('A03',standard,32,5.32),('S01',awning,22,3.777),('S11',cut,16,3.74),('G06',flowers,24,4.212),('G07',flowers,18,5.193),('G03',flowers,14,3.787),('G04',flowers,16,4.13)]:
  unique=set();closecuts={}
  for o in objects(tag):
   if tag.startswith('G'):
    # The flower closest to a lens receives true flexure. Other beds share
    # their rigid plant meshes and rotate softly from individual stem bases.
    x,y,z=o.location
    if (x-37.30)**2+(y+38.75)**2<.813**2 or (x+33.4)**2+(y-40.05)**2<1.83**2 or (x+26.36)**2+(y-59.12)**2<1.22**2 or (x+54.6)**2+(y-8.7)**2<1.81**2:
     source=o.data
     if source not in closecuts:
      closecuts[source]=source.copy();closecuts[source]['prototype']=source.get('prototype',source.name)
     o.data=closecuts[source]
    else:
     if tag in ('G06','G07') and g.random()<.552:
      phase=g.random()*TAU;gust=g.uniform(.0077,.024);time=g.uniform(3.87,6.78)
      axis=g.choice([0,1]);start=o.rotation_euler[axis]
      keys=[(1.+time*fps*k/14.,start+gust*(.62*sin(phase+k*TAU/7.)+.353*sin(phase+k*TAU/14.)+.173*cos(phase+3*k*TAU/14.))) for k in range(15)]
      set_keys(o,'rotation_euler',keys,True,axis,'BEZIER')
     continue
   if o.data in unique or o.data.shape_keys:continue
   unique.add(o.data)
   p=period*g.uniform(.858,1.242);r=g.random()*TAU
   o.data['wave']=[p,r];o.data['gesture']=tag
   pose_cycle(o,fn,n,p,r)
 # At 12 metres the wind carries branches by a few centimetres. The root
 # remains inside the planter. Large instanced trees keep their shared data.
 for o in objects('V06')+objects('V01')+objects('BG04'):
  amp=g.uniform(.00142,.0033);period=g.uniform(6.91,11.18);phase=g.random()*TAU;bias=g.uniform(.74,1.27)
  o['sway']=[amp,period,phase,bias]
  for axis in range(2):
   keys=[]
   for k in range(25):
    t=k*TAU/24+phase
    v=amp*(sin(t-.11)+.193*cos(3*t-1.328)+.371*sin(2*t)) if not axis else amp*bias*(cos(t*.0+phase)*.337*sin(2.*t+.633)+.62*sin(t-.43))
    keys.append((1.+period*fps*k/24.,v))
   set_keys(o,'rotation_euler',keys,True,axis,'BEZIER')
weather_motion()
def water_motion():
 def surface(P,a):
  x,y,z=P.T;V=P.copy()
  # Ten travelling ring systems intersect under the overhanging stone lip.
  mask=z<.825
  for j,(u,v,h) in enumerate(headings):
   d=np.hypot(x-u,y-v)
   V[:,2]+=mask*(.0087*np.exp(-d*6.62)*np.cos(81.*d-6.*a+j*.295)+.00371*np.exp(-d*4.4)*np.sin(52.751*d-4.*a+j*.275))
   V[:,2]+=mask*.00875*np.exp(-((d-.035)/.028)**2)*np.cos(17*a+(x-u)*134.+j*3.58)*np.sin(11*a+(y-v)*116.+j)
  V[:,2]+=mask*(.00141*np.sin(24.*x+7.*y-3.*a)+.00111*np.cos(-9.*x+28.*y+2.*a))
  return V
 g=Random(915147)
 particles=[]
 for start,end,p,org,phi,d in dropset:
  life=g.uniform(.149,.347)
  launch=g.uniform(.23,1.04)
  particles.append((start,end,np.float32(p),np.float32(org),np.float32([launch*cos(phi),launch*sin(phi),life*4.905]),life,g.uniform(0.,1.),g.choice([2,3,2,4])))
 def pour(P,a):
  V=P.copy()
  for j,(start,end) in enumerate(flowrange):
   x,y,z=P[start:end].T;R=V[start:end]
   # Advection follows the square-root of the fall distance. Impact
   # locations are stationary, the stream narrows with increasing velocity.
   u=np.sqrt(np.maximum(.0,1.678-z));A=a*3.-u*19.+j*.711
   amp=.0051*np.clip(u,0.,1.)**.627
   R[:,0]+=amp*(np.sin(A)+.333*np.sin(2.*A+.027))
   R[:,1]+=amp*(np.cos(A)+.42*np.cos(2.*A+.546))
   R[:,2]+=amp*(.234*np.cos(A)+.72*np.sin(3.*A))
  # The thin foam around the jet is advected outwards, bursts and reforms.
  for start,end,c,r,t,ph,k in foamcoords:
   a0=ph+k*a
   prop=.484+.34*cos(a0)+.176*sin(2*a0-.547+ph)
   delta=.0071*sin(a0+.365)
   z0=.717+.021*prop*exp(-10.*r)+.0048*cos(.774+2*a0+t)
   move=(c[0]+delta*cos(t),c[1]+delta*sin(t),z0)
   V[start:end]=(P[start:end]-c)*(.214+.976*prop)+move
  for start,end,p,org,vel,life,phase,k in particles:
   phase0=(k*a/TAU+phase)%1.
   sec=phase0*.845/k
   duration=min(life,.826/k)
   origin=org+vel*sec
   origin[2]=.712+4.905*sec*(duration-sec)
   # Particles rejoin the pool before their next emission.
   # Fade the radius below the surface before resetting the trajectory.
   gain=min(1.,phase0/.076,max(0.,(duration-sec)/.015),max(.0,(.945-phase0)/.061))
   if sec>duration:origin[2]=.697
   V[start:end]=origin+(P[start:end]-p)*max(.007,gain)
  return V
 for tag,fn,n,period in [('T09',surface,48,2.431),('T10',pour,48,.845)]:
  obj=objects(tag)[0];obj.data['wave']=[period,0.];obj.data['gesture']=tag
  pose_cycle(obj,fn,n,period,0.)
water_motion()

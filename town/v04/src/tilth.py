"""Damp, raised earth under the understory. Elevations referenced to the
garden coping. Small things grouped into pockets where water collected."""
tilthmat=make('Jardin / humus','c6ab8d',.713,asset='mud_forest',uv=.731,strength=.954,normal=1.175,noise=.547,family='soil')
loams=[make('Jardin / compost '+str(i),col,.73,asset='dirt_floor',uv=.43,strength=.926,normal=1.104,noise=.531,family='soil') for i,col in enumerate(['664831','986e4c','845c46'])]
shales=[make('Jardin / gravel '+str(i),c,.541,asset='dark_rock_02',uv=.172,strength=.681,normal=1.003,noise=.275,family='soil') for i,c in enumerate(['6e573f','a1866c','ab9583','96836f'])]
chip=make('Jardin / tanbark','9a7046',.632,asset='bark_platanus',uv=.34,strength=.792,normal=.941,noise=.28,family='soil')
def cultivation(seed):
 q=Mesh();g=Random(10821+seed)
 def elevation(x,y):
  r=hypot(x,y);margin=max(0.,min(1.,(2.205-r)/.33));return .722+.008*margin+.0043*sin(x*19+y*8.71+seed)+.0031*sin(y*26.821+1.681*x)+.00353*cos(y*14.-x*23)+.002*sin(x*70.17+.89*y+seed)*sin(y*63.37)+.017*margin*(.56+.44*sin(x*2.731+2.349*y+seed))-.008*(1.-margin)**5
 # Slight ridges and depressions. Meter-scale geometry carries the contact
 # shadows. A scanned humus normal supplies detail below three millimetres.
 step=224
 for i in range(42):
  ring=[];r=2.207-(i*.0194 if i<27 else 27*.0194+(i-27)*.106)
  for j in range(step):
   a=TAU*j/step
   x,y,_=polar(r+(g.uniform(-.007,.007) if i else 0.),a+g.uniform(-.007,.007),0.)
   ring.append((x,y,elevation(x,y)+g.uniform(-.00433,.00433)))
  if i:
   for j in range(step):
    k=(j+1)%step
    q.face([prev[j],prev[k],ring[k],ring[j]],tilthmat,smooth=True)
  prev=ring
 q.face(ring,tilthmat)
 return q.finish('Jardin / mounded earth '+str(seed)),elevation
def clippings(s,elevation):
 q=Mesh();g=Random(54321+4541*s)
 def clod(x,y,z,a,r,w,h,mt,n,edge):
  base=(x,y,z);ex,ey=g.uniform(-.14,.13),g.uniform(-.12,.14);tip=xy(base,a,ex*r,ey*w,h)
  rim=[];crown=[];hh=g.uniform(.39,.876)
  for i in range(n):
   t=TAU*(i+g.uniform(-.17,.17))/n
   x0=r*g.uniform(.76,1.09)*cos(t);y0=w*g.uniform(.71,1.1)*sin(t)
   rim.append(xy(base,a,x0,y0,g.uniform(-.291,.271)*h))
   crown.append(xy(base,a,x0*hh+ex*r,y0*hh+ey*w,g.uniform(.512,.94)*h))
  for i,v in enumerate(rim):
   j=(i+1)%n;p=rim[j]
   q.face([v,p,crown[j],crown[i]],mt,smooth=True)
   q.face([crown[i],crown[j],tip],mt,smooth=True)
   q.face([p,v,(x,y,z-h*.688)],mt,smooth=True)
 for i in range(4200):
  a=i*2.399962+g.uniform(-.322,.355);r=2.191-.66*g.random()**1.589
  if i%6==0:r=g.uniform(.48,2.183)
  x,y,z=polar(r,a,0);z=elevation(x,y)
  u=g.random();angle=a+g.uniform(-2.49,2.733)
  if u<.32:
   d=g.uniform(.006,.029);mt=g.choice([chip,chip,loams[1],loams[2]])
   clod(x,y,z+.0021,angle,d,g.uniform(.0026,.0092),g.uniform(.0032,.0113),mt,5,True)
  elif u<.836:
   d=.0038+.017*g.random()**2.044
   clod(x,y,z+.0031,angle,d,d*g.uniform(.43,.861),d*g.uniform(.49,.698),g.choice(loams),5,True)
  elif u<.938:
   d=g.uniform(.006,.0198);clod(x,y,z+.003,angle,d,d*g.uniform(.47,.91),d*g.uniform(.41,.815),g.choice(shales),7,False)
  elif u<.984:
   pt=Vector((x,y,z+.0039));sp=g.uniform(.016,.049);w=g.uniform(.0037,.012)
   leaf(q,pt,angle,sp,.004,w,g.choice([foliage[i] for i in [2,4,7]]+[chip]),.0026,g.uniform(-.004,.009),3)
  else:
   d=g.uniform(.044,.098);p=xy((x,y,z),angle,d,0.,0.)
   q.beam((x,y,z+.0037),(p[0],p[1],elevation(p[0],p[1])+.003),.0024,chip,6,.001)
 # Detached rose petals on the moist earth and coping. One curled edge lifts
 # off, while the central vein stays in contact with the surface.
 for i in range(65):
  a=2.4*i;r=g.uniform(1.841,2.158) if i%6 else g.uniform(2.269,2.453)
  x,y,_=polar(r,a,0.);z=elevation(x,y) if r<2.201 else .734
  l=g.uniform(.024,.049);t=g.uniform(-pi,pi);w=g.uniform(.011,.022)
  def petal_v(u,v):
   return xy((x,y,z),t,v*l*(1.-.143*u*u),u*w*(.08+.92*sin(2.67*v)**.716),.001+.005*u*u+.003*sin(6*u+v)*v+.008*v**4)
  rib(q,petal_v,petal[g.choice([1,2,2,3,5,6,7,10,12,13])],5,4)
 return q.finish('Jardin / bark chips and petals '+str(s),False)
grounds={};litter={}
for idx in range(3):
 grounds[idx],hill=cultivation(idx);litter[idx]=clippings(idx,hill)
for j,(p,a) in enumerate(beds):
 az=a+2.147*j;jj=j%3
 instance(garden,grounds[jj],'V07 • Cultivation',p,az,limit=25)
 instance(garden,litter[jj],'V08 • Rose petals and loam',p,az,limit=14)

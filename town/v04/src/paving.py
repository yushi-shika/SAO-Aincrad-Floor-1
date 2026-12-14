"""The rain is breaking. Each radial paver has its own joints, split edges and falls."""
streetwork=collection('17  /  Pavimento  •  敷石と排水')
def crowns():
 g=Random(1852)
 tiles=[]
 for j,c in enumerate(['ccbda8','bba58b','eadbc6','cac9c2','ada99c','968675','baa79d','ccb39a','987c68','988479','6d6b66','646467']):
  a=make('Pietra • '+str(j),c,.455,asset='rock_surface' if j%4!=1 else 'worn_rock_natural_01',uv=g.uniform(.93,1.83),strength=.81,normal=.84,noise=.49,family='paving')
  wet(a);tiles.append(a)
 return tiles
pavi=crowns()
# Remove the old planes underneath the new setts. Keep the four street outflows
# and the star geometry. Ground is never a stack of coplanar reflective faces.
base=objects('P01')[0];me=base.data
bm=bmesh.new();bm.from_mesh(me);old=[]
for f in bm.faces:
 z=f.calc_center_median().z
 if .005<z<.021:old.append(f)
 elif z>.021 and f.calc_center_median().length>46.8:old.append(f)
 elif z>.021:
  for v in f.verts:v.co.z=.0243
bmesh.ops.delete(bm,geom=old,context='FACES');bm.to_mesh(me);bm.free()
for i,m in enumerate(me.materials):
 if m.name in ('Ivory cobbles','Rose setts'):me.materials[i]=mortar
q=Mesh();g=Random(8154);segments=32;arc=TAU/segments
# A narrow border expands into large flags inside the colonnade.
zones=[(8.93,11.70,6,1),(11.70,12.33,2,2),(12.33,16.92,12,0),(16.92,17.20,1,2),(17.20,25.,23,0),(25.,25.67,2,1),(25.67,25.92,1,2),(25.92,37.74,31,0),(37.74,38.15,1,1),(38.15,45.83,22,0),(45.83,46.49,2,2),(46.49,49.38,7,1),(49.38,56.82,21,0),(56.82,57.31,1,2),(57.31,59.71,5,1),(59.71,65.07,9,3),(65.07,66.86,5,2)]
def setblock(q,lo,hi,a,d,z,mt):
 avg=(lo+hi)*.5
 gap=g.uniform(.0027,.0063)
 x,y=lo+gap,hi-gap;angle=gap/avg;u,w=a+angle,d-angle
 if (w-u)*avg<.025:return
 def ring(s,h,irregular=False):
  r0=x+s;r1=y-s;u0=u+s/avg;u1=w-s/avg
  p=[]
  for i in range(4):
   f=g.uniform(.004,.026) if irregular else .008
   if i==0:p.extend([(r0+f,u0),(r1-g.uniform(.009,.026),u0)])
   elif i==1:p.extend([(r1,u0+f/avg),(r1,u1-g.uniform(.006,.033)/avg)])
   elif i==2:p.extend([(r1-f,u1),(r0+g.uniform(.008,.023),u1)])
   else:p.extend([(r0,u1-f/avg),(r0,u0+g.uniform(.008,.022)/avg)])
  return [polar(r,b,h) for r,b in p]
 bottom=ring(.0,-.0033);mid=ring(.0,z-.008)
 inset=g.uniform(.005,.011);top=ring(inset,z,True)
 for k in range(8):
  j=(k+1)%8;q.face([bottom[k],bottom[j],mid[j],mid[k]],mortar)
  q.face([mid[k],mid[j],top[j],top[k]],mt)
 q.face(top,mt)
rows=0;counts=0
for lo,hi,n,style in zones:
 for k in range(n):
  r0=lo+(hi-lo)*k/n;r1=lo+(hi-lo)*(k+1)/n
  r2=(r0+r1)*.5;num=max(3,round(arc*r2/([.56,.625,.49,.78][style]+g.uniform(-.065,.069))))
  shift=.5*(rows%2);radians=arc/num
  # A half pitch shift keeps the mortar bond staggered all the way round.
  edges=[(l-shift+g.uniform(-.124,.124))*radians for l in range(num)];edges.append(edges[0]+arc)
  for a,d in zip(edges,edges[1:]):
   mt=pavi[g.choice([[0,0,1,2,2,3,3,4,5,6,7],[7,7,8,9,8,8,1],[10,11,10,9],[3,4,5,3,6,4,4,2]][style])]
   setblock(q,r0,r1,a,d,g.uniform(.013,.0223),mt);counts+=1
  rows+=1
q0=q.finish('Cut pavers / modular fan',False)
for j in range(segments):instance(streetwork,q0,'P03 • Hand cut paving',ang=arc*j)
# Incised double ring and bronze drainage at each arch.
def strip(s,r,w,h,mt,a=0.,b=TAU,n=256):
 for i in range(n):
  u=a+(b-a)*i/n;v=a+(b-a)*(i+1)/n
  s.face([polar(r,u,h),polar(r+w,u,h),polar(r+w,v,h),polar(r,v,h)],mt)
q=Mesh()
for r,d in [(11.68,.049),(12.32,.071),(25.33,.038),(25.83,.046),(46.18,.075),(46.39,.034),(57.2,.06)]:strip(q,r,d,.0252,copper,n=512)
for j in range(128):
 a=j*TAU/128;r=46.64;d=.091
 q.face([polar(r-d,a,.028),polar(r,a-.002,.028),polar(r+d,a,.028),polar(r,a+.002,.028)],patina if j%2 else copper)
instance(streetwork,q.finish('Bronze / Radial fillets',False),'P04 • Bronze inlay')
q=Mesh()
for x in [-2.41,2.41]:
 q.box(x,.0,.0218,.46,.265,.003,iron)
 for i in range(16):q.box(x+(i-7.5)*.027,0,.024,.011,.237,.0033,stained)
 for y in [-.132,.132]:
  q.box(x,y,.024,.469,.019,.005,copper)
  for dx in [-.21,.21]:q.orb(x+dx,y,.025,.006,iron,6)
drain=q.finish('Drainage / channel')
for p,a in positions('A01'):instance(streetwork,drain,'P05 • Grille',xy(p,a,0,4.782,0),a,limit=27)
print('laid blocks',counts*segments,flush=True)

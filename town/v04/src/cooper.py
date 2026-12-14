"""Delivery carts. Ash felloe, dished spokes, dry oak boards and waxed
linen over produce. Contact height and parking footprint in metres."""
staves=make("Cart / ash",'f2c58e',.467,asset='wood_table_worn',uv=.962,normal=.486,noise=.28,family='timber')
worn=make('Cart / split oak','e1c39d',.64,asset='old_planks_02',uv=1.296,strength=.977,normal=.843,noise=.41,family='timber')
tyre=make('Cart / worn iron','796f60',.494,.732,asset='rusty_metal_03',uv=.543,strength=.592,noise=.393,family='metal')
dyed=make('Cart / green paint','3f7061',.527,asset='old_planks_02',uv=1.41,strength=.907,noise=.536,normal=.934,family='timber')
def handcart():
 g=Random(7085)
 q=Mesh();z=.512
 # Thin steel tyre shrunk around six joined lengths of ash.
 for s in (-1,1):
  xx=s*.713
  def radial(x,r,a):return (xx+s*x,r*cos(a),z+r*sin(a))
  def ring(ro,ri,width,m,parts=1,shift=0):
   for i in range(parts):
    lo=TAU*i/parts+shift;hi=lo+TAU/parts
    n=round(84/parts)
    for k in range(n+1):
     a=lo+(hi-lo)*k/n+(.0017*cos(k*pi/n) if parts>1 else 0)
     v=[radial(x,r,a) for x,r in [(-width,ro-.004),(-width+.003,ro),(width-.003,ro),(width,ro-.004),(width,ri),(-width,ri)]]
     if k:
      for j in range(6):
       l=(j+1)%6;q.face([prev[j],v[j],v[l],prev[l]][::s],m,smooth=True)
     elif parts>1:q.face(v[::s],m)
     prev=v
    if parts>1:q.face(v[::-s],m)
  ring(.512,.498,.041,tyre)
  ring(.499,.444,.036,staves,6,.123)
  ring(.46,.448,.0375,owood,6,.123)
  for j in range(12):
   a=TAU*j/12+.381
   q.beam(radial(.019,.079,a),radial(.009,.174,a),.027,staves,10,end=.021)
   q.beam(radial(.009,.168,a),radial(-.001,.456,a),.021,staves,10,end=.0142)
   q.beam(radial(.017,.112,a),radial(.012,.136,a),.027,owood,10,end=.027)
   q.beam(radial(.033,.472,a),radial(.04,.472,a),.0083,tyre,8)
  for u,v,r,m in [(-.111,.102,.093,staves),(.041,.066,.102,tyre),(.091,.12,.098,tyre),(.12,.144,.076,owood),(.139,.163,.049,tyre),(.165,.173,.038,copper)]:
   q.beam((xx+s*u,0,z),(xx+s*v,0,z),r,m,28)
  q.beam((xx+s*.154,.0,z-.064),(xx+s*.154,0,z+.064),.0093,tyre,8)
  # Handles and wooden props, with ferrules, riveted strap eyes and grip bindings.
  x=s*.393
  q.box(x,-.493,.606,.096,2.851,.108,wood)
  q.beam((x,-1.884,.602),(x,-2.37,.594),.048,staves,14,.031)
  for j in range(23):
   y=-2.345+j*.0106;q.beam((x,y,.596),(x,y+.0097,.596),.0354+.00038*j,rope,10)
  for y in [-1.93,-2.36,-2.11]:q.beam((x,y,.596),(x,y-.014,.596),.049 if y>-2.2 else .039,tyre,14)
  q.beam((x,-.868,.603),(x,-1.021,.019),.046,wood,8)
  q.box(x,-1.023,.019,.102,.126,.038,tyre)
  q.beam((x,-.982,.166),(x,-.608,.564),.028,wood,6)
  for y in [-.671,.681,.0]:
   q.box(x,y,.606,.099,.078,.11,tyre)
  for y in (-.913,-.416,.335,.918):
   q.box(s*.563,y,.994,.058,.069,.582,wood)
   q.box(s*.597,y,1.012,.017,.047,.473,tyre)
   q.box(s*.566,y,1.267,.077,.085,.039,tyre)
   for z1 in (.785,.934,1.083,1.207):
    q.beam((s*.599,y,z1),(s*.614,y,z1),.0119,brass,10)
  for j in range(4):
   q.box(s*.519,.0,.788+.136*j,.035,1.891,.125,g.choice([worn,staves,dyed]) if j<3 else dyed)
   q.box(0,s*.926,.788+.136*j,1.,.034,.126,g.choice([worn,wood]) if j<3 else dyed)
  q.box(s*.521,0,1.245,.045,1.909,.035,wood)
  q.box(0,s*.927,1.245,1.01,.048,.035,wood)
  for x1 in (-.381,.381):
   q.box(x1,s*.953,.979,.052,.028,.522,owood)
   for z1 in (.777,1.05,1.177):
    q.beam((x1,s*.964,z1),(x1,s*.973,z1),.012,tyre,9)
 q.beam((-.844,0,z),(.843,0,z),.062,tyre,14)
 for i in range(8):q.box((i-3.5)*.136,.0,.687,.133,1.924,.056,worn)
 for y in [-.857,.0,.849]:q.box(0,y,.582,1.156,.104,.109,wood)
 me=q.finish('Portage / apple cart',True,.0024)
 me['movement']='parked';return me
cart_body=handcart()
def provisions(k):
 q=Mesh();g=Random(14+k);mt=calico[[0,3,2,0][k]]
 r=.202;h=g.uniform(.553,.724)
 profile=[(.0,.76),(.011,.91),(.072,.993),(.113,.987),(.3,1.031),(.463,.964),(.633,.946),(.741,.887),(.86,.638),(.894,.491),(.912,.377),(.93,.229),(.948,.229),(.967,.315),(.981,.342),(1.012,.405),(1.,.311),(.965,.273),(.932,.221)]
 for i,(t,w) in enumerate(profile):
  ring=[]
  for j in range(32):
   a=TAU*j/32
   m=cos(a*5+2.719*t+k)+.81*sin(11*a+2.1*t+k)+.6*cos(14*a-4.88*t)
   d=r*w*(1.+m*(.018+.027*t*t+.071*t**17)+.034*cos(4*a))
   ring.append((d*cos(a)+.056*t*t,d*1.012*sin(a)-.019*t,t*(h+.008*m+.0085*sin(a*2))+min(.028*t,.013)*sin(4*a+k+6*t)))
  if i:
   for j in range(32):
    l=(j+1)%32
    q.face([prev[j],prev[l],ring[l],ring[j]],calico[4] if j in (14,15) else mt,[(j/12,pt*2),((j+1)/12,pt*2),((j+1)/12,t*2),(j/12,t*2)],True)
  else:q.face(ring[::-1],mt)
  prev=ring;pt=t
 q.face(ring,mt)
 for i in range(4):q.cyl(.049,-.018,h*.929+i*.006,.052+i*.0008,.0064,rope,21)
 for i in range(2):q.tube([(.046,-.07,.94*h),(.035-.021*i,-.123,.88*h),(.047-.042*i,-.151,.84*h),(.063-.047*i,-.19,.784*h)],.0038,rope,5)
 return q.finish('Portage / sacking '+str(k))
def provisions_tarp(k):
 q=Mesh();shade=calico[(3,2,1,4)[k]]
 # Hand hemmed cover, loosely drawn over crates and hanging down by the rail.
 def drape(u,v):
  y=.224+.51*v;x=u*1.619-.454;wave=.566*sin(13*v+u*6.7)+.665*cos(19*v-u*1.07)+.56*cos(v*6.8+u*16)
  if x<.508:z=1.336+.020*(.91+wave)+.004*sin(u*6.7);xx=x
  elif x<.653:
   a=(x-.508)/.145
   z=1.354-.076*(1.-cos(1.571*a))+.02*wave-.004*a
   xx=.508+.145*sin(1.571*a)
  else:
   d=x-.653;xx=.653-.046*sin(4.614*d)+.021*wave;z=1.274-d*.977+(.02+.033*d)*wave+.024*sin(6.14*v-11.*d)
  return (xx,y+.027*sin(v*4.+u*7.6)+.014*sin(u*15.),z)
 n=54;l=32
 for i in range(n):
  for j in range(l):
   u=i/n;v=j/l;t=(i+1)/n;p=(j+1)/l
   mt=shade if j in (1,4,5,26,27,30) or i in (1,51) else calico[0]
   q.face([drape(u,v),drape(t,v),drape(t,p),drape(u,p)],mt,[(u*3,v),(t*3,v),(t*3,p),(u*3,p)],True)
 return q.finish('Portage / awning '+str(k))
def stock_carts():
 lid=sample('wooden_crate_01','lid','compound')
 sacks=[provisions(j) for j in range(4)]
 for j,o in enumerate(objects('C03')):
  x,y,z,a=list(o['bind']);sc=o.scale.z
  def put(m,d,e,h,ang,ratio,lim=52):
   instance(people,m,'C04 • '+m.name,xy((x,y,z),a,d*sc,e*sc,h*sc),a+ang,ratio*sc,limit=lim)
  if j in (0,3):
   for m in parts+[pins]:put(m,-.099,-.438,.715,-.373,.951)
  else:
   for k in range(4):
    put(sacks[(j+k)%4],-.242+.459*(k%2),-.637+.441*(k//2),.716,.68*(k+j),1.)
  for k in range(2):
   for m in crates+[lid]:put(m,-.008+.032*k,.485,.716+k*.309,-.016+k*.049,.962)
  put(provisions_tarp(j),0.,0.,0.,0.,1.)
  if j==3:
   for k in range(2):put(sacks[(k+3)%4],-.255+.455*k,.01,.718,k*1.74,.82)

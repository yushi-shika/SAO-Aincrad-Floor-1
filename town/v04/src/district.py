"""The uphill city. Masons' quarter: quarried cores, overhanging half-timbered
bays and roofers' lofts. The four avenues stay clear; the near blocks are
modular for editing. All corners are built in local, metric coordinates.
"""
for k in ('BG02','BG03'):remove(k)
renderwall=[make('Lime • '+s,s,.726,asset='worn_cracked_plaster' if i in [0,2,5] else 'white_plaster_rough_01',uv=3.361,strength=.61,noise=.54,family='masonry') for i,s in enumerate(['e0cfb6','d7b299','b3a08b','e4dcca','b5b5a4','d8ba87','9f8472','b89381'])]
roofs=[make('Roof • '+s,s,.534,.07,asset='clay_roof_tiles_02' if i<3 else 'roof_slates_02',uv=3.13+i*.137,strength=.781,normal=.92,noise=.51,family='roof') for i,s in enumerate(['d6a486','d2c0aa','b28a73','8499a3','92918e','6a8589'])]
terrace=make('Road • old stone steps','c0b8a8',.58,asset='stone_pavers',uv=3.2,strength=.857,normal=.78,noise=.39,family='masonry')
chisel=make('Walls • Warm grey','c4b4a2',.61,asset='sandstone_blocks_05',uv=3.69,strength=.97,normal=.92,noise=.61,family='masonry')
shale=make('Walls • mountain slate','757479',.65,asset='dark_rock_02',uv=5.44,strength=.79,noise=.63,family='masonry')
for mt in [*renderwall,chisel,terrace,shale]:exposed(mt,.56)
windowtones=[make('Attic • '+str(i),s,.197,.29,emit=amt,noise=.24,coat=.49,family='patio' if amt==0 else 'light') for i,(s,amt) in enumerate([('313334',0),('324343',0),('25272a',0),('5d6966',0),('26363a',0),('ffc792',.444),('ffc98c',1.1),('ffb569',.24)])]
def rectface(q,x,y,z,w,h,mt,s=1.):
 q.face([(x+i*w,y,z+j*h) for i,j in ((-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5))],mt)
def trimline(q,x,y,z,addr,wd,h,mt):
 q.box(x,y,z,wd,.168,h,mt,addr)
def roofslope(q,corners,mt):
 a,d,e,c=map(Vector,corners)
 w=(d-a).length;vec=(d-a).normalized()
 def tex(x):
  s=(x-a).dot(vec);v=(x-(a+vec*s)).length
  return (s/mt.get('tile',2.),v/mt.get('tile',2.))
 q.face(corners,mt,[tex(x) for x in [a,d,e,c]])
def ridge(q,x,y,z,A,B,h,mt,hip=.61,edge=.124):
 # Hipped roofs, dressed ridge tiles and individual corner caps.
 a,d,e,c=[(x+u*A,y+v*B,z) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
 l=(x-A*hip,y,z+h);r=(x+A*hip,y,z+h)
 roofslope(q,[a,d,r,l],mt);roofslope(q,[e,c,l,r],mt)
 if hip<.999:
  q.face([a,l,c],mt);q.face([d,e,r],mt)
  for s,top in [(a,l),(c,l),(d,r),(e,r)]:q.beam(s,top,edge,mt,6,caps=False)
 else:
  q.face([a,l,c],renderwall[0]);q.face([d,e,r],renderwall[0])
 q.beam(l,r,edge*1.22,mt,8)
 for f in (-1,1):q.box(x,y+f*B,z-.059,2*A,.166,.148,oak)
def pediment(q,x,y,z,span,depth,rise,mt,top):
 a=span*.5;m=y+depth
 q.box(x,(y+m)*.5,z+.523,span,depth,1.096,mt)
 t=z+1.;r=z+rise
 q.face([(x-a,y-.026,t),(x+a,y-.026,t),(x,y-.026,r)],mt)
 for sg in (-1,1):
  u=x+sg*(a+.178)
  roofslope(q,[(u,y-.241,t-.114),(u,m,t-.114),(x,m,r),(x,y-.241,r)],top)
  q.beam((u,y-.253,t-.114),(x,y-.253,r),.081,wood,6)
  q.box(x+a*.91*sg,y-.081,z+.536,.117,.118,1.07,oak)
 q.beam((x,y-.249,r),(x,m,r),.061,top,6)
 q.box(x,y-.06,z+.078,span+.21,.274,.134,salt)
 q.box(x,y-.071,z+.627,span*.58,.073,.884,windowtones[1])
 q.box(x,y-.139,z+.611,.067,.071,.867,wood);q.box(x,y-.141,z+.75,span*.675,.073,.055,wood)
def pots_on_roof(q,x,y,z,g,near):
 mt=g.choice([stone,chisel,renderwall[1],renderwall[6]])
 h=g.uniform(.593,1.62);w=g.uniform(.546,.97);d=g.uniform(.598,.84);zt=z+h
 q.box(x,y,zt-2.917,w,d,5.832,mt)
 q.box(x,y,zt-.37,w+.124,d+.146,.143,stone);q.box(x,y,zt-.117,w+.212,d+.194,.172,stepslat)
 if near:
  for j in (-1,1):
   q.lathe(x+w*.244*j,y,[(0,.153),(.185,.134),(.42,.172),(.491,.159),(.49,.111),(.223,.104)],g.choice([russet,stepslat,plinth]),8,zoff=zt-.042,caps=False)
def baylite(q,x,y,z,size,h,g,accent,detail=1):
 # A dark reveal, slightly proud sill, glazing and manually opened shutters.
 top=z+h*.5;bottom=z-h*.5
 mt=g.choices(windowtones,weights=[19,19,17,15,21,3,1.2,4])[0]
 if detail<1:
  rectface(q,x,y-.028,z,size,h,mt)
  q.box(x,y-.09,bottom,size+.18,.265,.138,stone)
  return
 q.box(x,y-.028,z,size+.14,.12,h+.134,oak);rectface(q,x,y-.092,z,size-.047,h-.123,mt)
 q.box(x,y-.158,bottom-.049,size+.331,.379,.151,plinth)
 q.box(x,y-.129,top+.04,size+.281,.244,.164,stone)
 q.box(x,y-.126,z+.271,size,.082,.064,wood)
 q.box(x,y-.126,z,.071,.081,h-.072,wood)
 if g.random()<.571:
  for sg in (-1,1):
   t=g.uniform(.036,1.539)*sg
   xp=(x+sg*(.5*size+.072),y-.163,z)
   X,Y,Z=xy(xp,-t,sg*size*.222,0,0)
   q.box(X,Y,Z,.443*size,.078,h+.031,accent,-t)
   if detail>1:
    for v in [-.32,.32]:
     X,Y,Z=xy(xp,-t,sg*size*.219,-.053,v*h);q.box(X,Y,Z,.457*size,.056,.087,iron,-t)
 if detail>1 and g.random()<.24:
  q.box(x,y-.358,bottom-.27,size+.44,.696,.126,stepslat)
  q.box(x,y-.694,bottom+.609,size+.418,.066,.062,iron)
  for i in range(7):q.box(x+(i-3)*(size+.34)/6,y-.694,bottom+.218,.039,.047,.834,iron)
  for sg in [-1,1]:q.box(x+(size+.34)*.5*sg,y-.356,bottom+.608,.067,.686,.064,iron)
def townhome(i,detail,pocket=False):
 g=Random(4469+103*i+detail*102)
 q=Mesh();mx=4.978;my=4.424;h=g.choice([3.161,3.248,3.353]);n=(4+i%3) if detail else (4+i%4);eave=4.12+h*n
 tint0=g.choice(renderwall);mt=g.choice(roofs);tt=g.choice([tint,patina,hutch,wood,oak,weathered])
 dark=g.choice([chisel,stone,plinth,sand]);cornice=g.choice([salt,stone,plinth,sand]);timber=bool(i%3==1 or i in [2,5])
 if pocket:
  # A full display recess behind the old shop fronts, in metres.
  q.box(0,1.451,2.023,mx*2-.101,my*2-2.949,4.426,dark)
  q.box(0,-2.994,.113,9.843,3.23,.29,oak)
  q.box(0,-2.994,3.93,9.844,3.23,.312,darklime)
  for u in [-4.77,-1.612,1.611,4.77]:
   q.box(u,-4.162,2.03,.812,.504,3.813,dark)
   q.box(u,-4.388,2.028,.597,.158,3.726,cornice)
  for u in [-4.769,-1.61,4.771]:q.box(u,-2.925,2.,.29,3.019,3.84,dark)
 else:q.box(0,0,2.023,mx*2-.101,my*2-.047,4.426,dark)
 q.box(0,0,(4.111+eave)/2,mx*2,my*2,eave-4+.108,tint0)
 q.box(0,0,4.102,mx*2+.236,my*2+.39,.341,oak if timber else dark)
 q.box(0,0,eave-.23,mx*2+.664,my*2+.774,.367,cornice)
 q.box(0,0,eave-.051,mx*2+.813,my*2+.835,.21,oak)
 if detail>0:
  for j in (-1,1):
   x=mx*.951*j
   q.box(x,-my-.111,.5*eave,.369,.298,eave,wood if timber else dark)
   q.cyl(x-j*.225,-my-.396,.071,.084,eave,stained,7)
   for k in range(n):
    if not timber:
     for z in range(4):q.box(x-.07*j*(z%2),-my-.229,4.592+h*k+z*.778,.628+.16*(z%2),.22,.708,cornice)
    q.cyl(x-j*.225,-my-.396,4.431+h*k,.115,.099,copper,7)
  for j in range(2,13):
   x=(j-7)*.821;q.box(x,-my-.226,eave-.664,.191,.633,.489,wood if timber else dark)
  # Shops at street level.
  for j in range(3):
   x=(j-1)*3.223
   if pocket:
    if j:g.choice([1,3,5,7])
    for sg in [-1,1]:
     q.box(x+sg*1.257,-my-.101,1.804,.228,.263,3.622,cornice)
     q.box(x+sg*1.257,-my-.139,.543,.335,.321,1.062,dark)
     q.box(x+sg*1.257,-my-.171,1.047,.368,.389,.123,salt)
     q.box(x+sg*1.257,-my-.166,3.281,.372,.335,.143,salt)
    if j:q.box(x,-my+.064,.502,2.448,.469,.923,chisel)
    q.box(x,-my+.143,3.685,2.647,.55,.721,wood)
   else:
    q.box(x,-my-.028,1.663,2.306,.191,3.366,hutch if j==0 else windowtones[g.choice([1,3,5,7])])
    archband(q,x,-my-.12,2.641,1.146,1.374,stone,14)
    for sign in [-1,1]:q.box(x+sign*1.257,-my-.101,1.309,.235,.273,2.681,cornice)
    for k in (-.47,0,.47):q.box(x+k,-my-.142,1.7,.096,.091,3.347,wood)
    if j!=0:q.box(x,-my-.135,.45,2.456,.281,.87,chisel)
  q.box(0,-my-.594,.145,9.962,1.288,.286,dark)
  q.box(0,-my-.983,.066,9.723,1.416,.119,stepslat)
 for j in range(n):
  z=4.16+(j+.514)*h
  if detail or j>1:
   ncols=3+int(i%4==1)
   for col in range(ncols):
    x=(col-(ncols-1)*.5)*8.67/ncols
    baylite(q,x,-my,z,1.223,1.939,g,tt,detail)
   if detail:
    q.box(0,-my-.073,z-.5*h,mx*2,.21,.176,wood if timber else cornice)
    if timber:
     for x in (-4.314,-1.364,1.364,4.314):
      q.box(x,-my-.092,z,.143,.175,h,oak)
     for sg in [-1,1]:
      q.beam((sg*4.219,-my-.147,z-1.311),(sg*3.373,-my-.155,z-.192),.097,oak,4,caps=False)
      q.beam((sg*1.458,-my-.147,z-1.311),(sg*2.257,-my-.155,z-.192),.089,oak,4,caps=False)
    for sg in [-1,1]:
     for y in (-2.656,.051,2.71):
      q.box(sg*(mx+.028),y,z,.11,1.197,1.86,g.choice(windowtones[:5]))
      q.box(sg*(mx+.132),y,z-.891,.31,1.51,.134,stone)
      q.box(sg*(mx+.094),y,z,.083,.1,1.829,wood)
 pitch=g.choice([2.817,3.109,3.348,3.79,4.86]);mode=i%5
 if mode in (1,2):
  # Stepped, gabled facades.
  rise=pitch+.992
  for y in (-my,my):
   q.face([(-mx,y,eave),(mx,y,eave),(0,y,eave+rise)],tint0)
  for sg in (-1,1):
   x=sg*(mx+.519)
   roofslope(q,[(x,-my-.295,eave-.287),(x,my+.225,eave-.287),(0,my+.225,eave+rise),(0,-my-.295,eave+rise)],mt)
   q.beam((x,-my-.396,eave-.312),(0,-my-.396,eave+rise),.144,cornice if not timber else oak,6,caps=False)
   q.box(x,0,eave-.277,.182,my*2+.65,.207,oak)
   if detail:baylite(q,sg*1.332,-my,eave+1.328,.924,1.415,g,tt,1)
  q.beam((0,-my-.426,eave+rise),(0,my+.259,eave+rise),.121,mt,6)
  if detail:
   if timber:q.box(0,-my-.094,eave+rise*.486,.203,.211,rise*.984,oak)
   for j in range(4):
    sg=1 if j%2 else -1;u=j//2
    q.box(sg*(mx+.203),0,eave-.719-u*.224,.267,2*my+.332,.138,wood)
  pots_on_roof(q,g.choice([-1.1,.6]),1.21,eave+rise-.286,g,detail)
 else:
  if mode==3:
   ridge(q,0,0,eave,mx+.54,my+.497,pitch+.849,mt,.175)
   if detail:pediment(q,0,-my+.249,eave+.098,2.41,3.274,2.61,stone,mt)
  elif mode==4:
   ridge(q,0,0,eave,mx+.407,my+.417,pitch,mt,1.)
   for x in ((-2.361,2.361) if i%2 else (-2.786,0,2.786)):
    if detail:pediment(q,x,-my+.306,eave+.268,1.577,3.16,1.735,tint0,mt)
  else:
   ridge(q,0,0,eave,mx+.419,my+.411,pitch,mt,.615)
   if detail:pediment(q,g.choice([-1,1])*.863,-my+.258,eave+.218,2.283,3.22,2.197,stone,mt)
  if i%3 or not detail:pots_on_roof(q,-2.69,.63,eave+pitch-.47,g,detail)
  if i%2:pots_on_roof(q,2.68,-.702,eave+pitch+.041,g,detail)
 if detail and (i%6 in (1,3)):
  # Small octagonal observation turret built into a corner.
  x=mx*.846*(1 if i%2 else -1);y=-my+.578;z=eave+.684
  q.lathe(x,y,[(z-5.51,.351),(z-4.52,1.087),(z-4.39,1.239,cornice),(z-4.22,1.18),(z-.021,1.11),(z+.146,1.265,cornice),(z+.329,1.355,oak),(z+.66,1.,mt),(z+3.591,.183,mt),(z+4.444,.031,copper)],tint0,8,a=pi*.125,smooth=False)
  for t in range(8):
   ang=t*TAU/8
   q.box(x+1.068*cos(ang),y+1.068*sin(ang),z-1.614,.471,.051,2.02,windowtones[2],ang-pi/2)
   q.beam(xy((x,y,z+.387),ang,1.34,0,0),(x,y,z+3.96),.039,stained,5,caps=False)
  q.orb(x,y,z+3.795,.185,copper,6)
 me=q.finish('Hauts / maison '+str(detail)+'-'+str(i),False)
 me['district']='housing'
 return me
showrooms=[townhome(i,1+(i%3==0),True) for i in range(17)]
quarter=[townhome(i,1+(i%3==0)) for i in range(17)]
farHouses=[townhome(i,0) for i in range(13)]
# A worn road surface and curb below all roofs. No gaps at grazing angles.
q=Mesh();q.face([(-554,-211,-.033),(554,-211,-.033),(554,418,-.033),(-554,418,-.033)],terrace)
instance(background,q.finish('Hauts / street ground',False),'R00 • Street ground')
def rowhomes():
 g=Random(9847)
 for band,(rr,n) in enumerate([(78.44,44),(90.49,49),(104.58,58),(118.76,67),(135.,74),(151.,84),(169.,93),(188,99),(208,105),(237,118),(265,122),(295,136),(322,138),(355,150),(386,164),(418,188)]):
  near=band<4
  for j in range(n):
   a=TAU*(j+.206*(band%4)+g.uniform(-.035,.035))/n;x,y,_=xy((0,0,0),a,0,rr,0)
   if y< -159 or x*x+(y+150)**2>455**2:continue
   if abs(x)<(24 if band<7 else 38) and y>0:continue
   if abs(y)<(18.7 if rr<211 else 11):continue
   if y< -60 and (abs(x)<26 or (abs(x)<37 and -121<y<-75)):continue
   if y< -119 and abs(x)<30:continue
   if band>6 and g.random()<.105:continue
   candidates=quarter if near else farHouses
   k=g.randrange(len(candidates));me=candidates[k]
   rad=rr+g.uniform(-1.114,1.187);wide=g.uniform(.904,1.047)*rr*2*pi/(n*11.424)
   valley=1 if not near else .71;den=g.uniform(.62,.98) if near else g.uniform(.72,1.244)
   high=.123+den*.784 if band==0 else (.25+den*.709 if near else .398+den*.505)
   if rr>120:high*=1.+max(0.,cos(a*4-.98))*.146+.113*sin(5.*a+1.971)
   if abs(x)<38 and y>0:high*=.851
   if y<0:high*=.922
   if not near:high*=.893
   if band<3 and abs(x)>36 and y<0:high*=.93
   t=g.uniform(.891,1.009) if near else g.uniform(.931,1.39)
   loc=xy((0,0,0),a,0,rad,-.108)
   instance(background,me,('R01' if near else 'R02')+' • Habitation',loc,a+g.uniform(-.071,.071),(wide,t,high))
 # Height-true street frontages on the north, west and east exits.
 for k in [0,1,-1]:
  a=k*pi*.5
  for sg in (-1,1):
   for j in range(13):
    h=g.uniform(.623,.924);ss=(1.071 if not k else 1.023)
    pt=xy((0,0,0),a,sg*((20.441 if k==0 else 13.49)+g.uniform(-.317,.273)),75.18+j*11.397,-.03)
    instance(background,g.choice(showrooms),'R03 • Avenue',pt,a-sg*pi*.5,(ss,1.052,h))
rowhomes()

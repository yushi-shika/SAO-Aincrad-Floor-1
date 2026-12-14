"""Mixed canopy. The jacaranda is a CC0 specimen shared by the avenue and
the courtyard. The more compact pollarded trees retain the earlier grafts.
"""
def specimen():
 path=W/'assets/jacaranda_tree/jacaranda_tree.blend'
 key='jacaranda_tree_LOD1'
 with b.data.libraries.load(str(path),link=False) as (src,dst):dst.objects=[key]
 o=dst.objects[0];me=o.data;me.name='Garden / jacaranda • sheltered crown'
 for j,id in enumerate(['trunk','branches','leaves']):
  m=make('Canopy / Jacaranda '+id,('e7d7be','dfcbb9','fafbd7')[j],(.756,.722,.446)[j],asset='jacaranda_tree_'+id,
     normal=(.84,.72,.511)[j],family='botany' if j==2 else 'timber',translucent=.294 if j==2 else 0.,coat=.063 if j==2 else 0.)
  me.materials[j]=m
  if j==2:
   sh=bsdf(m);sh.inputs['IOR'].default_value=1.376
   t=m.node_tree;col=sh.inputs[0].links[0].from_socket
   obj=create(t,'ObjectInfo',-1215,1323);mixcol=mix(t,col,obj.outputs['Color'],.766,x=-306,y=873)
   link(t,mixcol,sh.inputs[0]);link(t,mixcol,next(n for n in t.nodes if n.type=='BSDF_TRANSLUCENT').inputs[0])
 # The full tree has just one shared mesh, even with scale and colour variants.
 return me
jacaranda=specimen()
def mixed_grove():
 g=Random(48125)
 for i,ob in enumerate(objects('V06')):
  if i in [3,6,9,10,12,14,17,19,21]:
   s=g.uniform(.831,1.053);ob.scale=(s,g.uniform(.92,1.066),g.uniform(.836,1.225))
   ob.rotation_euler.z+=1.238*i;continue
  ob.data=jacaranda
  x,y=ob.location[:2]
  ob.location.z=.671
  s=g.uniform(.485,.672) if i<8 else g.uniform(.398,.526) if i<16 else g.uniform(.43,.562)
  ob.scale=(s*g.uniform(.836,1.01),s*g.uniform(.772,1.),max(.478,s*g.uniform(.889,1.165)))
  ob.rotation_euler.z=atan2(y,x)+g.uniform(.74,2.373)
  ob.color=(g.uniform(.674,1.),g.uniform(.658,.914),g.uniform(.633,.821),1.)
  ob.name='V06 • Jacaranda'
 for i,ob in enumerate(objects('BG04')):
  if i%5!=2:continue
  ob.data=jacaranda
  s=g.uniform(.428,.528);ob.scale=(s,s*.955,s*1.135)
  ob.rotation_euler.z=g.uniform(-pi,pi)
  ob.color=(.884,.965,.717,1.)
mixed_grove()
# Wind-sheltered columnar firs along the road and a lower multi-stem tree
# pruned around the sidewalk. Preserve the cutout alpha for light transport.
@lru_cache(None)
def leaf_scan(key,live):
 if 'dead' in key:return bark
 leaf=bool(live)
 m=make('Canopy / '+key,'f9ffe7' if leaf else 'eaddc8',.45 if leaf else .694,
    asset=key,normal=.67 if leaf else .85,noise=.05 if leaf else .18,
    family='botany' if leaf else 'timber',translucent=.327 if leaf else 0,coat=.044 if leaf else 0)
 if leaf:
  t=m.node_tree;sh=bsdf(m);co=sh.inputs[0].links[0].from_socket
  c=mix(t,co,create(t,'ObjectInfo',-634,1252).outputs['Color'],.821,x=-402,y=803)
  link(t,c,sh.inputs[0]);link(t,c,next(n for n in t.nodes if n.type=='BSDF_TRANSLUCENT').inputs[0])
 return m
if str(src) not in sys.path:sys.path.insert(0,str(src))
from conifers import project_needles
def topiary(k,part,items):
 path=W/'assets'/k/(k+'.blend')
 with b.data.libraries.load(str(path),link=False) as (src,dst):dst.objects=[k+'_'+part]
 o=dst.objects[0];me=o.data;me.name='Plantation / '+k+' '+part
 project_needles(me)
 for j,mat in enumerate(me.materials):
  name=mat.name.split('.')[0]
  sub=items.get(name,name)
  me.materials[j]=leaf_scan(sub,'twig' in sub or 'leaves' in sub)
 return me
def avenue_trees():
 conifers=[topiary('fir_tree_01',part,{}) for part in ['b_LOD1','c_LOD1']]
 field=topiary('tree_small_02','LOD1',{'tree_small_02_trunk':'tree_small_02','tree_small_02_branches':'tree_small_02_branch'})
 g=Random(32741)
 for q in ['BG04','V01','V06']:
  for j,o in enumerate(objects(q)):
   if o.data==jacaranda:continue
   if q=='V06' or (q=='BG04' and j%4==1):
    o.data=field
    fac=g.uniform(1.46,1.9) if q=='V06' else g.uniform(1.13,1.72)
    o.scale=(fac*g.uniform(.823,1.073),fac*.94,fac*1.136)
    o.rotation_euler.z=g.uniform(-pi,pi)
    o.color=(g.uniform(.678,.997),g.uniform(.767,.945),g.uniform(.507,.847),1.)
    if q=='V06':o.location.z=.609
    o.name=q+' • Field maple'
   else:
    o.data=conifers[j%2]
    size=g.uniform(.531,.889) if q=='V01' else g.uniform(.611,.982)
    o.scale=(size*.747,size*.734,size)
    o.rotation_euler.z=g.uniform(-pi,pi)
    o.color=(g.uniform(.845,1.09),g.uniform(.965,1.117),g.uniform(.856,1.071),1.)
    o.name=q+' • Fir'
   if q=='BG04':o.location.z=.082
avenue_trees()

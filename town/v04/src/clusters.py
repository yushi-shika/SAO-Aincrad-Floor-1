"""Stream the same editor meshes to WebGL 2.

A catalogue entry owns one set of placements. Its visibility groups, such as
radial bands of paving or pane interiors, each own a small number of meshes.
Only geometry is tiered. Actor rigs, dimensions, materials and the probe
volume have one definition at every distance.
"""
from pathlib import Path
import time,io,struct,json,gzip,os,sys,subprocess
from collections import defaultdict,Counter
import numpy as np
from reduce import W,raw,D,Mesh,octa,rawmesh,normals,encode_v,encode_t,simple_indexes,vertex_key
from kinematics import bodymotion,influences
from daylight_bake import Light
import arbor,windfall,parapet
from layout import scene_layout,paving,dress_counter
meta=scene_layout(raw)
out=Path(os.getenv('DISTRICT',str(W/'district')))/'world'
out.mkdir(parents=True,exist_ok=True)
cache=W/'clusters';cache.mkdir(exist_ok=True)
O=meta['objects'];M=meta['materials'];check=os.getenv('VERIFY','1')=='1'
parapet.align(O)
glass=[i for i,m in enumerate(M) if m['params'].get('family')=='glass']
# Unique, legible city landmarks are shared between tiers in full. Thin
# leadwork, windows and capitals are not safe targets for edge collapsing.
landmarks=set("T01 T02 T03 T04 T05 T08 T11 T12 T13 T14 BG01 BG05 BG06 BG07 BG08 BG10 BG11 R01 R02 R03 R04 R05 R06 R07 R08 R16 A01 A07 A08 A09 F01 F06 V02 V03".split())
photographed=set("S03 S04 S05 S08 C01 C02 C04 V04 G02 G03 G04 G05 R19".split())
def profile(k,n,i):
 if k in landmarks:return [(435,1.)]
 if k in ('BG09','BG12','BG14'):return [(19,1.),(68,.52),(310,.24)]
 if k in ('F02','F04','F07'):return [(9,1.),(28,.392),(68,.191),(226,.096)]
 if k in ('A02','A04','A05','A06'):return [(19,1.),(46,.483),(84,.268),(226,.158)]
 if k=='V07':return [(3,5816),(9,1864),(28,583),(191,248)]
 if k=='G01':return [(2.,9100),(5.,1477),(13,423),(130,115)]
 if k=='S05':return [(2.26,1.),(4.88,.32),(12,.092),(32,.036)]
 if k=='S04':return [(2.91,1.),(7,.413),(21,.121),(49,.047)]
 if k=='G06':
  return [(2.14 if n>100000 else 1.34,70771 if n>100000 else 20141),(3.49,5103),(7.4,856),(19,263),(67,79)]
 if k=='G07':return [(1.87,29700 if n>35000 else 11750),(5.2,3384),(13,742),(42,176)]
 if k=='C01':return [(4.4,35870),(13,13703),(33,3969),(66,1280),(175,566)]
 if k=='C02':return [(3.17,17717),(9,4840),(22,1043),(53,342)]
 if k=='T10':return [(9.,1.),(22,.5),(175,.211)]
 if k=='R10':return [(13,1.),(29,.517),(73,.31),(166,.179)]
 if k=='H03':return [(10,.79),(35,.39),(134,.21)]

 # Distances in metres from the object. A threshold of 1.0
 # preserves the native mesh, larger values are triangle budgets.
 if k=='A11':return [(13,.45),(37,.134),(90,.058),(210,.028)]
 if k in ('A03','S01'):return [(9,1),(32,.36),(187,.133)]
 if k in ('P01','P04','R00','H01','H02'):return [(500,1.)]
 if k=='C03':return [(6,1),(17,.32),(50,.122),(151,.075)]
 if k=='C06':return [(4,1),(12,.31),(61,.061)]
 if k in ('G04','G08'):return [(2.45,7986),(6.75,1957),(18,420),(42,157)]
 if k=='G05':return [(2.44,496),(6.9,160),(15,53),(29,16)]
 if k=='G03':return [(1.92,3800),(5,883),(13,279),(32,84)]
 if k=='G02':return [(2.84,7195),(5,1075),(11,333),(42,99)]
 if k=='V08':return [(1.2,16235),(2.6,5360),(6,1835),(14,354)]
 if k=='R19':return [(6,.8),(16,.34),(44,.203),(85,.085)]
 if k in ('S11','S12'):
  return [(2.94,1.),(7.4,3072),(15,1152),(52,510)]
 if k in ('S03','S09'):
  return [(2.5,10528),(7.2,2051),(16,627),(52,181)]
 if k=='T09':return [(2.7,1),(7,.26),(23,.073),(150,.016)]
 if k=='P02':return [(20,1.),(67,.547),(235,.21)]
 if k in ('P05','B12') or k.startswith(('S','C')):
  return [(5,1),(14,.331),(31,.181),(146,.085)]
 return [(12,1),(45,.46),(126,.257),(295,.132)]
def reduce_uv(a,n,tag):
 # Keep UV islands intact on fruit and skin. A permissive collapse can
 # interpolate from one edge of the atlas to the opposite edge, pulling
 # black padding or leaf green over a red apple.
 t=simple_indexes(a.t,a.p,n,.082,features=np.column_stack([a.n,a.u]),weights=[.0018]*3+[.017,.017],flags=8)
 if len(t)<.21*n or not len(t):return a.t
 return t
def reduce_to(a,n,tag):
 if n>=len(a)*.97:return a.tidy()
 small=tag[0]=='G' or tag in ('V08','V04','V05','R19','R12','BG13','T09','T10')
 if tag in photographed:t=reduce_uv(a,n,tag)
 else:t=a.simplify(n,error=.076 if tag.startswith(('R','BG','A')) else .155,norm=.00067 if small else .00242,texture=.00025 if small else .00043)
 if not len(t):return None
 # Keep every fragment's primitive within a single material layer.
 m=a.m[t]
 valid=np.all(m==m[:,:1],axis=1)
 if not valid.all():
  if valid.sum()<len(t)*.983:raise ValueError(('mixed primitive',tag,len(t),valid.sum()))
  t=t[valid]
 if not len(t):return None
 return a.subset(t)
def schedule(k,i,a,lit,opaque=True):
 requested=[]
 for dist,size in profile(k,len(a),i):
  goal=min(len(a),max(12,int(size*len(a) if size<=1. else size)))
  if requested and goal>=requested[-1][1]*.83:requested[-1]=(dist,requested[-1][1])
  else:requested.append((dist,goal))
 if len(a)<330:requested=[(requested[-1][0],len(a))]
 if not opaque:return [(490,a.tidy())]
 foliage=k.startswith('G') or k in ('V04','R19','V05','V08')
 skip=k.startswith('C0') and k in ('C01','C02','C05','C06') or k in ('P01','R00','T09','T10','T12','T13','T14')
 if not skip:
  radius=.087 if foliage else .168 if k.startswith('S') else .382 if k.startswith('F') else .715
  ao=lit.accessibility(i,a.p,a.n,n=18 if foliage else 31,radius=radius)
  # The broad occlusion is in the probe field. Preserve the small-scale
  # contact term here, attenuated on thin, transmissive surfaces.
  w=.355 if foliage else .63 if k in ('R10','H03','C03') else .706
  a.ao=(1.-w)+w*np.clip(ao,0,1)**.756
 levels=[]
 # A rope or stalk is thin enough to disappear in the first edge
 # collapses. Keep the original paths right through the last tier.
 if k in ('S11','S12'):
  supported=np.isin(a.m[a.t[:,0]],(100,146))
  assert supported.any() and not supported.all()
  spine=a.subset(supported)
  clusters=a.subset(~supported)
 else:spine=None
 for dist,n in requested:
  if spine is not None:
   body=reduce_to(clusters,n,k)
   obj=Mesh.cat([spine,body]).tidy() if body is not None else None
  else:obj=reduce_to(a,n,k)
  if obj is None:continue
  if levels and len(obj)>.87*len(levels[-1][1]):levels[-1]=(dist,levels[-1][1])
  else:levels.append((dist,obj))
 return levels or [(requested[-1][0],a.tidy())]
def setts(data,street=False):
 # Every flagstone has a complete octagonal cap. Ordinary simplification
 # opens cracks between adjacent tops; instead retain tops as units.
 width=22 if street else 38
 t,m,v=data['t'],data['m'],data['v']
 n=len(t)-768 if street else len(t)
 assert n%width==0 and (not street or np.all(m[n:]<200))
 indices=np.arange(n).reshape(-1,width)
 top=indices[:,-6:]
 vp=v[t[top[:,0],1]].copy()
 spans=np.zeros(len(vp),int) if street else (np.hypot(vp[:,0],vp[:,1])/9.).astype('i')
 for band in np.unique(spans):
  blocks=indices[spans==band]
  a=Mesh.original(data,blocks.ravel()).tidy()
  levels=[(15 if street else 10,a)]
  if not street:
   bevel=np.arange(width)
   medium=Mesh.original(data,blocks[:,(bevel>=32)|(bevel%4>=2)].ravel()).tidy()
   levels.append((26,medium))
  face=Mesh.original(data,blocks[:,-6:].ravel())
  # A more open joint is visible at grazing incidence if bevels vanish
  # abruptly. Cover half the bevel by expanding each cap a few mm.
  p=face.p[face.t.reshape(-1,18)].mean(axis=1)
  centre=np.empty_like(face.p);centre[face.t.ravel()]=np.repeat(p,18,axis=0)
  face.p[:,:2]+=(face.p[:,:2]-centre[:,:2])*(.061 if street else .022)
  levels.append((182,face.tidy()))
  yield 'stone',levels
 if street:yield 'grate',[(134,Mesh.original(data,np.arange(n,len(t))).tidy())]
def separate(obj,lit):
 i=obj['number'];k=obj['type']
 with rawmesh(i) as file:d={x:file[x] for x in ('v','t','c','m','n','u')}
 dress_counter(obj,d['v'])
 if obj['id'].startswith('Exchange / twine '):
  # One object carries all four/six cords. Never strip a suspension
  # point when switching to a cheaper mesh.
  yield 'solid',[(52,Mesh.original(d).tidy())];return
 if obj['id'].startswith('Exchange / coarse cloth '):
  # The fabric turns through a right angle within 52 mm. Collapsing
  # across that crease pushes the drape through the solid wooden lip.
  a=Mesh.original(d)
  ao=lit.accessibility(i,a.p,a.n,n=31,radius=.168)
  a.ao=.294+.706*np.clip(ao,0,1)**.756
  yield 'solid',[(52,a.tidy())];return
 if k=='R00':
  yield 'solid',[(500,parapet.street())];return
 if k=='R17':
  import orchard
  yield 'solid',[(380,orchard.reusable_bridge(d))];return
 if k in ('P01','P03'):paving(k,d)
 if k=='V05':
  yield 'fallen',windfall.meshes(i,M);return
 if k=='V04':
  import ivy
  yield 'solid',ivy.tiers(d,i,lit);return
 if k in ('R12','BG13'):
  # The actual front faces of the vector text preserve counters and the
  # original kerning. A full bevel is well below a pixel at shop distance.
  y=d['v'][d['t']][:,:,1];front=np.max(y,axis=1)<y.min()+.00001
  assert front.sum()>.03*len(front),(i,k)
  a=Mesh.original(d,front).tidy()
  yield 'letter',[(72,a)];return
 if k in ('P03','R15'):
  yield from setts(d,k=='R15');return
 if k in ('BG04','V06'):
  levels=arbor.tiers(d,i)
  yield 'canopy',list(zip([11.6,27,63,217] if i in (10,11) else [12.5,32,72,354],levels));return
 if k=='C01':
  name=obj['props']['actor'];parts=bodymotion.costume(name);p=parts['v']
  a=Mesh.original(d,points=p,norm=normals(p,parts['tri']))
  yield 'actor',schedule(k,i,a,lit);return
 if k=='T10':
  drops=(d['t']%4903)>=1393
  assert np.all(drops==drops[:,:1])
  a=Mesh.original(d,~drops[:,0])
  yield 'jet',schedule(k,i,a,lit)
  grain=Mesh.original(d,drops[:,0]).tidy()
  # Thin whole droplets at range, so a particle can never stretch into
  # a neighbouring trajectory at a simplified level.
  ids=grain.src[grain.t[:,0]]
  ix=((ids%4903-1393)//30+(ids//4903)*37)%117
  yield 'drop',[(3.8,grain),(7.9,grain.subset(ix<35)),(15,grain.subset(ix<7))]
  return
 glazing=np.isin(d['m'],glass)
 for label,mask in [('solid',~glazing),('pane',glazing)]:
  if not mask.any():continue
  a=Mesh.original(d,mask)
  yield label,schedule(k,i,a,lit,label!='pane')
def floats(a):return np.asarray(a).astype(float).tolist()
def pack(obj,label,a,dist):
 xyzuv=np.column_stack([a.p,a.u]);minimum=xyzuv.min(axis=0);span=xyzuv.max(axis=0)-minimum
 f=np.empty((len(a.p),8),'<u2')
 quant=np.rint((xyzuv-minimum)*(65535./np.maximum(span,1.e-10))).clip(0.,65535.)
 f[:,:3]=quant[:,:3];f[:,4:6]=quant[:,3:]
 f[:,6:]=np.rint((octa(a.n)+1.)*32767.5).clip(0.,65535.)
 assert np.max(a.m)<512 and np.min(a.m)>=0 and np.isfinite(xyzuv).all()
 ao=127 if a.ao is None else np.rint(127.*np.clip(a.ao,0,1)).astype('i')
 f[:,3]=a.m+512*ao
 buf=f.view('B')
 if label=='canopy':
  piv=np.empty((len(a.p),4),'<u2')
  piv[:,:3]=np.rint((a.hinge[:,:3]-minimum[:3])*(65535./np.maximum(span[:3],1.e-10))).clip(0,65535)
  piv[:,3]=np.rint(a.hinge[:,3]*8192.)
  buf=np.column_stack([buf,piv.view('B')])
 if label=='actor':
  weights=influences(obj['props']['actor'])[a.src]
  buf=np.column_stack([buf,weights])
 elif label in ('jet','drop'):
  extra=np.zeros((len(a.p),2),'<u2')
  extra[:,0]=a.src//4903
  if label=='drop':extra[:,0]=extra[:,0]*117+(a.src%4903-1393)//30
  buf=np.column_stack([buf,extra.view('B')])
 vf=encode_v(buf,check=check);tf=encode_t(a.t,len(a.p),check=check)
 return dict(d=dist,n=len(a.p),f=len(a),w=int(buf.shape[1]),base=floats(minimum),span=floats(span),v=len(vf),t=len(tf)),vf+tf
def bake(obj,lit):
 i=obj['number'];groups=[];blob=bytearray();ntri=[]
 for label,levels in separate(obj,lit):
  chunks=[]
  for dist,a in levels:
   block,payload=pack(obj,label,a,dist)
   block['start']=len(blob);blob.extend(payload);chunks.append(block)
  b=np.array([x['base'][:3] for x in chunks]);e=b+np.array([x['span'][:3] for x in chunks])
  groups.append(dict(passName=label,bounds=[floats(b.min(axis=0)),floats(e.max(axis=0))],levels=chunks))
  ntri.append('/'.join(str(x['f']) for x in chunks))
 assert groups
 fn=cache/('%04d'%i);fn.with_suffix('.mesh').write_bytes(blob);fn.with_suffix('.json').write_text(json.dumps(groups))
 print('%03d %-4s %7d %s'%(i,obj['type'],len(blob),' '.join(ntri)),flush=True)
def compressed(j):
 if isinstance(j,float):return round(j,7)
 if isinstance(j,dict):return {k:compressed(a) for k,a in j.items()}
 if isinstance(j,(list,tuple)):return [compressed(a) for a in j]
 return j
def write(name,data):
 with (out/name).open('wb') as h:
  with gzip.GzipFile(filename='',fileobj=h,mode='wb',mtime=0,compresslevel=7) as f:f.write(data)
 return (out/name).stat().st_size
def bank(k,j,levels):
 # Some silhouettes fall apart if only the furthest LOD is resident.
 # Load enough for an intact market counter, baskets and nearby people
 # before the first step. Repartition existing mesh data without copies.
 count=len(levels)
 # At arm's length keep the mullions in the garden lanterns, the curled
 # petals on the coping and the supporting mound under the loose soil.
 minimum={'B12':4,'P02':3,'P03':2,'T09':3,'T10':2,
          'F04':3,'S04':4,'S01':2,'S03':3,'S05':3,'S06':2,'S08':2,
          'S09':3,'S11':3,'S12':3,
          'G01':2,'G02':3,'G03':3,'G04':2,'G06':4,'G07':3,'G08':3,
          'V04':3,'V05':2,'V07':4,'V08':3,'C01':4,'C02':2,'C03':2,'C04':2}
 if j>=count-minimum.get(k,1):return 0
 normal={'F04':4,'S05':3,'G06':4,'G07':3,'G02':3,'G03':3,'G04':3,
         'G08':3,'S03':3,'S09':3,'V04':3,'S11':3,'S12':3,'C01':5,'C02':3}
 if j>=count-normal.get(k,2) or (levels[j]['d']>14 and k[0] not in 'GR'):return 1
 return 2
def assemble():
 import stocklight
 contacts=stocklight.integrate(O)
 bundles=[bytearray(),bytearray(),bytearray()]
 names=['core.bin','detail.bin','close.bin']
 objs=[];sizes=defaultdict(Counter)
 far_name=os.getenv('STREET_LOD','v3')
 lod=W/'distance'/far_name
 far=json.loads(lod.with_suffix('.json').read_text()) if lod.with_suffix('.json').is_file() else {}
 if far:bundles[0].extend(lod.with_suffix('.bin').read_bytes())
 fallen=windfall.distribute(O)
 for o in O:
  i=o['number'];k=o['type'];fn=cache/('%04d'%i);groups=json.loads(fn.with_suffix('.json').read_text());blob=fn.with_suffix('.mesh').read_bytes()
  if k=='R00':
   # The copied cache still holds the old rectangular sheet. Repack only
   # this small slab on each link. No change to the original baked city.
   street=parapet.street()
   layer,blob=pack(o,'solid',street,500)
   layer['start']=0
   groups=[dict(passName='solid',bounds=[floats(street.p.min(0)),floats(street.p.max(0))],levels=[layer])]
  for part,group in enumerate(groups):
   distant=far.get(f'{i}.{part}')
   if distant:
    group['remote']={**distant,'bank':0}
    assert distant['f']<group['levels'][-1]['f'],i
   levels=group['levels'];num=len(levels)
   for j,b in enumerate(levels):
    s=b['v']+b['t']
    t=bank(k,j,levels)
    s0=b.pop('start');b['bank']=t;b['o']=len(bundles[t]);bundles[t].extend(blob[s0:s0+s]);sizes[k][t]+=s
  places=[]
  for x in o['places']:
   extra=x['props'].copy();extra.pop('district',None)
   if 'parent' in x:extra['parent']=x['parent']
   if k=='C01':extra['name']=x['name']
   if 'cycle' in x:extra['cycle']=x['cycle']
   if 'wave' in x:extra['wave']=x['wave']
   places.append([*x['p'],*x['q'][1:],x['q'][0],*x['s'],*x['tint'],extra])
  if k=='V05':
   assert groups[0]['passName']=='fallen','rebuild V05 before linking'
   places=fallen[i]
  objs.append(dict(i=i,k=k,props=o['props'],groups=groups,instances=places))
 import orchard
 orchard.populate(objs,bundles[0],pack,out/'relief.bin')
 import potting
 potting.dress(O,objs,bundles[0],pack)
 parapet.populate(objs,bundles[0],pack)
 import wallside
 wallside.populate(O,objs,bundles[0],pack)
 import mileposts
 mileposts.populate(objs,bundles[0],pack)
 import windmills
 windmills.populate(objs,bundles[0],pack)
 counter=len(bundles[0])
 bundles[0].extend(contacts)
 manifest=compressed(dict(sky=meta['sky'],lights=meta['lights'],objects=objs,bundles=names,revision=4,counter=counter))
 data=json.dumps(manifest,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
 print('catalogue',len(data),write('catalogue.bin',data))
 for b,buf in enumerate(bundles):print(names[b],len(buf),write(names[b],buf),sorted([(q[b]//1000,k) for k,q in sizes.items()],reverse=True)[:14],flush=True)
if __name__=='__main__':
 t=time.monotonic()
 if 'link' not in sys.argv:
  with Light(int(os.getenv('JOBS','3'))) as light:
   for o in O:
    i=o['number']
    if len(sys.argv)>1 and o['type'] not in sys.argv[1:] and str(i) not in sys.argv[1:]:continue
    if os.getenv('RESUME','0')=='1' and (cache/('%04d.json'%i)).exists():continue
    bake(o,light)
 if len(sys.argv)==1 or 'link' in sys.argv:
  assemble()
  # The panel mask has to follow the authored instance order exactly.
  # Draft geometry tests can use the slower unmasked fallback.
  if os.getenv('NO_SIGHT')!='1':
   subprocess.run([sys.executable,str(Path(__file__).with_name('sightlines.py'))],check=True)
 print('elapsed',round(time.monotonic()-t,2))

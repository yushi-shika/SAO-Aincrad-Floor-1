"""Pack the scene's PBR plates without introducing a global UV projection.

Texture banks are grouped by use, so the viewer can load a lower resolution
set first without shrinking the detailed floor and leaves to portrait size.
Roughness is sampled together with normal XY. Keep cutout alpha independent.
"""
import os,sys,json,struct,io,gzip
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import math
import cv2 as cv,numpy as np
from PIL import Image
cv.setNumThreads(1)
D=Path(__file__).resolve().parent
W=D.parents[2]/'work/v4';L=W/'library';V3=D.parents[1]/'v03'/'pbr'
RAW=W/'raw'
out=Path(os.getenv('DISTRICT',str(W/'district')))/'world'
out.mkdir(parents=True,exist_ok=True)
M=json.loads((RAW/'set.json').read_text())['materials']
old={'Weathered • vault':.58,'Honey limestone • coursed':.39,'Travertine • pale':.58,'Blush sandstone':.42,'Blue schist':.32,'Cedar':.44}
hi=set('''castle_brick_02_white white_plaster_02 weathered_peeling_timber
    rock_surface worn_rock_natural_01 stone_pavers white_plaster_rough_01 white_sandstone_blocks_02
    worn_cracked_plaster large_sandstone_blocks_01 sandstone_blocks_05 old_sandstone_02
    monastery_stone_floor clay_roof_tiles_02 roof_slates_02 marble_rock_01 marble_rock_03
    jacaranda_tree_trunk jacaranda_tree_branches jacaranda_tree_leaves tree_small_02_leaves tree_small_02
    fir_tree_01_twig fir_tree_01_bark bark_platanus weathered_brown_planks wood_table_worn old_planks_02
    fern_02 flower_gazania rough_linen people_city-pigeon wicker_basket_01 wicker_basket_02 brass_pot_01
    rusty_metal_03 green_metal_rust food_apple_01 lemon wooden_crate_01 wine_barrel_01'''.split())
def asset(m):
 if m['name'] in old:return m['maps'][0].split('_diff_')[0]
 return m['params'].get('asset','')
def paths(k):
 base=L/k
 if base.exists():
  return [p if p.is_file() else None for p in [base/'colour.jpg',base/'normal.jpg',base/'rough.jpg',base/'alpha.png']]
 return [V3/(k+'_'+t+'_4k.jpg') for t in ['diff','nor_gl','rough']]+[None]
def read(path,n,mono=False):
 if not path:return None
 data=cv.imread(str(path),0 if mono else 1)
 if data is None:raise RuntimeError(path)
 if not mono:data=cv.cvtColor(data,cv.COLOR_BGR2RGB)
 if data.shape[:2]!=(n,n):data=cv.resize(data,(n,n),interpolation=cv.INTER_AREA if data.shape[1]>n else cv.INTER_CUBIC)
 return data
def enwebp(a,q):
 b=io.BytesIO()
 Image.fromarray(a).save(b,format='WebP',quality=q,method=4,exact=True)
 return b.getvalue()
def make(key,n,quality):
 fp=paths(key);color=read(fp[0],n);normal=read(fp[1],n);rough=read(fp[2],n,True);alpha=read(fp[3],n,True)
 mask=alpha is not None
 if mask:
  # Retain fine grass blades and eyelashes when the first level is small.
  alpha=np.uint8(np.clip(np.round(np.power(np.float32(alpha)/255.,.839)*255.),0,255))
  color=np.dstack([color,alpha])
 albedo=enwebp(color,min(96,quality+(4 if mask else 0)))
 orm=b''
 if normal is not None or rough is not None:
  if normal is None:normal=np.full((n,n,3),128,dtype='B')
  normal[:,:,2]=rough if rough is not None else 128
  orm=enwebp(normal,quality-2)
 return albedo,orm
def bank(keys,n,name,path,quality):
 tasks=[(key,n,quality) for key in keys]
 blobs=[]
 with ThreadPoolExecutor(4) as pool:
  for a,b in pool.map(lambda p:make(*p),tasks):blobs.append(a);blobs.append(b)
 sizes=[len(b) for b in blobs]
 with (path/name).open('wb') as f:
  f.write(struct.pack('<II',len(keys),n));f.write(np.array(sizes,'<u4').tobytes());f.write(b''.join(blobs))
 print('bank',name,'edge',n,'count',len(keys),'size',round(sum(sizes)*1e-6,2),flush=True)

# Mobile plates. The stone courses, worn plaster and planks take up most
# of the close samples on the walk. Leaf silhouettes, fruit baskets and
# birds need colour detail even when their relief uses a smaller layer.
close_color=set('''rock_surface worn_rock_natural_01 weathered_brown_planks
 large_sandstone_blocks_01 stone_pavers old_planks_02 white_plaster_rough_01
 worn_cracked_plaster old_sandstone_02 castle_brick_02_white white_plaster_02
 wood_table_worn fir_tree_01_twig jacaranda_tree_leaves tree_small_02_leaves
 fern_02 flower_gazania people_city-pigeon wicker_basket_01'''.split())
close_surface=close_color.difference(('tree_small_02_leaves','fern_02','flower_gazania',
 'people_city-pigeon','wicker_basket_01'))|{'jacaranda_tree_trunk'}

def handheld(sets,table,tex):
 keys=sum(sets,[])
 assert close_color|close_surface<=set(keys)
 mapping={k:[0,0] for k in keys}
 for i,(size,quality) in enumerate(((576,92),(256,86))):
  channels=[[k for k in keys if (k in important)==(i==0) and table[k][c]]
            for c,important in enumerate((close_color,close_surface))]
  selection=sorted(set(sum(channels,[])))
  with ThreadPoolExecutor(4) as pool:
   images=dict(zip(selection,pool.map(lambda k:make(k,size,quality),selection)))
  blobs=[]
  count=max(map(len,channels))
  for j in range(count):
   for c,channel in enumerate(channels):
    if j>=len(channel):blobs.append(b'');continue
    k=channel[j];mapping[k][c]=(j+1)*(1 if i==0 else -1)
    blob=images[k][c];assert blob
    blobs.append(blob)
  name='paint%d-s.bin'%i
  with (out/name).open('wb') as f:
   f.write(struct.pack('<II',count,size))
   f.write(np.array([len(b) for b in blobs],'<u4').tobytes())
   f.write(b''.join(blobs))
  print('mobile',name,size,*map(len,channels),(out/name).stat().st_size,flush=True)
 # Index pairs for the compact and full-size arrays are kept together.
 # Uploading every set at once would undo the memory savings.
 switch=np.zeros((len(M),4),'<f4')
 switch[:,2:]=tex[2,:,:2]
 for j,m in enumerate(M):
  key=asset(m)
  if key:switch[j,:2]=mapping[key]
 combined=np.concatenate((tex,switch[None,:,:]))
 with (out/'parameters.bin').open('wb') as file:
  with gzip.GzipFile(filename='',mode='wb',mtime=0,fileobj=file) as f:
   f.write(struct.pack('<II',len(M),combined.shape[0]));f.write(combined.tobytes())
def label(m):
 q=m['params'];k=m['name'];p=q.get('family')
 if p=='glass':return 1
 if p in ('petal','leaf','botany','stem','pollen') or k.startswith(('Olive ','Petal •','Ivy •')):return 2
 if p=='water':return 3
 if p=='jet':return 4
 if p in ('gem','dew'):return 5
 if p=='foam':return 6
 if p=='face':return 7
 if p=='hair':return 8
 if p=='garment':return 9
 if p=='inhabitant':return 10
 if p=='fruit':return 11
 if p=='timber' or k in ('Cedar','Umber'):return 12
 if p=='metal' or m['metal']>.436:return 13
 if p=='patio' or k=='Recess':return 14
 if q.get('wet'):return 15
 if p=='mortar':return 16
 if p=='masonry' or k in old:return 17
 if p=='linen':return 18
 if p=='roof':return 19
 if p=='eyes':return 20
 if p in ('tessera','enamel'):return 21
 return 0
def values(m,table):
 p=m['params'];k=asset(m);mix=p.get('mix',old.get(m['name'],0.)) if k else 0.
 layer,detail,alpha,rough=table.get(k,(0,0,False,False))
 normal=p.get('normal',.62) if detail else 0.
 family=label(m);colour=np.array(m['color']);tint=0.;strength=0.
 if family==10:tint=.874
 if family==2 and m['name'].startswith('Canopy /'):tint=.766 if 'Jacaranda' in m['name'] else .821
 if family==9:tint=.925
 if family==7:strength=.055
 if p.get('part') in ('shirt','skirt','breeches'):strength=1.
 if family in (3,4,5):strength=p.get('ior',1.333)
 if family in (13,17) and m['metal']>.4:strength=.35
 if m['name'].startswith('Roof •'):strength=.51
 emit=np.array(m['light'])*m['power']
 trans=p.get('translucent',0.)
 # Properties are packed as rows in a floating-point texture for all passes.
 tab=[[*colour,m['metal']],[*emit,m['rough']],
  [layer,detail,normal,.48*rough],[mix,trans,m['coat'],family],
  [p.get('weather',0.),p.get('wet',0.),1. if alpha else 0.,tint],
  [p.get('opacity',1.),strength,p.get('shine',0.),m['ior']]]
 return tab
def build():
 keys=sorted({asset(m) for m in M}-{''})
 sets=[[k for k in keys if k in hi],[k for k in keys if k not in hi]]
 table={}
 for i,v in enumerate(sets):
  j=0;sign=1 if i==0 else -1
  for ix,k in enumerate(v):
   color,norm,r,alpha=paths(k)
   assert color.exists(),k
   if norm or r:j+=1
   table[k]=(sign*(ix+1),sign*j if norm or r else 0,alpha is not None,r is not None)
  print('bank',i,len(v),'surface',j,flush=True)
 entries=[values(m,table) for m in M]
 info=dict(keys=sets,layers=table,materials=[dict(**m,bank=asset(m),kind=tab[3][3]) for m,tab in zip(M,entries)])
 (RAW/'surfaces.json').write_text(json.dumps(info,separators=(',',':'),ensure_ascii=False))
 tex=np.asarray(entries,'<f4').transpose(1,0,2)
 requested=set(os.getenv('BANK','').split(','))
 if requested=={''} or requested.intersection({'paint0-s.bin','paint1-s.bin','parameters.bin'}):
  handheld(sets,table,tex)
 if '--mobile' in sys.argv:return
 # Area averages are auxiliary samples for the static diffuse transport.
 # Store both linear albedo and opacity at a moderate resolution per map.
 with (RAW/'albedo.bin').open('wb') as f:
  f.write(struct.pack('<II',len(keys),128))
  def albedo(key):
   col,_,__,cut=paths(key);x=read(col,128);alpha=read(cut,128,True) if cut else np.full((128,128),255,'B')
   return np.dstack([x,alpha])[::-1].copy()
  with ThreadPoolExecutor(4) as p:
   for data in p.map(albedo,sum(sets,[])):f.write(data.tobytes())
 for suffix,ratio,q in [('',1.,88),('-x',1.5,90)]:
  for i,v in enumerate(sets):
   if suffix=='-x' and i==1:continue
   want='paint'+str(i)+suffix+'.bin'
   if 'BANK' in os.environ and want not in os.environ['BANK'].split(','):continue
   bank(v,int([1024,512][i]*ratio),want,out,q)
if __name__=='__main__':build()

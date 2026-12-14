"""Fit a small ensemble of clothed, adult townspeople to one skeleton.
Read only data files from the CC0 MakeHuman system and community packs.
Prepared arrays are consumed by Blender and by the realtime exporter.
"""
from pathlib import Path
import os,re,io,gzip,json,posixpath,zipfile
from functools import lru_cache
from math import *
import cv2 as cv,numpy as np
from PIL import Image
D=Path(__file__).resolve().parents[1];W=D.parents[1]/'work/v4';C=W/'people';L=W/'library'
rig=C/'human'
cache=C/'fitting';cache.mkdir(exist_ok=True)
cv.setNumThreads(0)
files={};packs={}
for filename in sorted(C.glob('*.zip')):
 z=zipfile.ZipFile(filename);packs[filename.name]=z
 for name in z.namelist():
  if name.endswith('/'):continue
  files[name.lower()]=(filename.name,name)
aliases={Path(n).stem:n for n in files if n.endswith('.mhclo')}
def decode(file):
 name=posixpath.normpath(file.strip()).lower().replace('\\','/')
 if name not in files:
  options=[f for f in files if f.endswith('/'+name.split('/')[-1])]
  if len(options)!=1:raise KeyError((name,options))
  name=options[0]
 z,n=files[name];return packs[z].read(n)
def fields(txt):
 return {p[0]:p[1].strip() for t in txt.splitlines() if not t.strip().startswith(('#','/')) and len(p:=t.strip().split(None,1))==2}
def obj(bytes0):
 V=[];T=[];I=[];TI=[];part=[];groups={};current=''
 for l in bytes0.decode('utf-8-sig',errors='replace').splitlines():
  if l.startswith('v '):V.append(l.split()[1:4])
  elif l.startswith('vt '):T.append(l.split()[1:3])
  elif l.startswith('g '):current=l.split()[1];groups.setdefault(current,[])
  elif l.startswith('f '):
   p=[(s+'//').split('/') for s in l.split()[1:]]
   idx=[int(r[0])-1 for r in p];uv=[int(r[1])-1 if r[1] else 0 for r in p]
   if current:groups[current].extend(idx)
   for j in range(1,len(p)-1):
    I.append((idx[0],idx[j],idx[j+1]));TI.append((uv[0],uv[j],uv[j+1]));part.append(current)
 uv=np.asarray(T or [[0.,0.]],'f')[TI]
 return np.asarray(V,'f'),np.asarray(I,'i'),uv,{k:np.unique(v).astype('i') for k,v in groups.items()},np.array(part)
base,tri0,tc0,groups,kinds=obj((rig/'base.obj').read_bytes())
skeleton=json.loads((rig/'rig.game_engine.json').read_text())
labels=[k for k in skeleton if not any(n in k for n in ('index','thumb','pinky','middle','ring'))]
slots={k:i for i,k in enumerate(labels)}
weights=np.zeros((len(base),len(labels)),'f')
for key,table in json.loads((rig/'weights.game_engine.json').read_text())['weights'].items():
 if not table:continue
 t=np.asarray(table);col=key if key in slots else 'hand_'+key[-1]
 weights[t[:,0].astype('i'),slots[col]]+=t[:,1]
weights/=np.maximum(.0001,weights.sum(1,keepdims=True))
@lru_cache(None)
def target(key):
 path=rig/(key+'.target.gz')
 v=np.zeros_like(base)
 with gzip.open(path) as fh:
  if not fh.peek(1):return v
  data=np.loadtxt(fh)
 if len(data):v[data[:,0].astype('i')]=data[:,1:4]
 return v
def local(P):return P[:,[0,2,1]]*np.float32([.1,-.1,.1])
def shape(gender,age,strength,weight,facial,ethnicity):
 sex='female' if gender=='F' else 'male'
 V=base.copy()
 for ag,aw in zip(['young','old'],[1-age,age]):
  for e,frac in zip(['caucasian','african','asian'],ethnicity):
   if frac:V+=aw*frac*target(f'{e}-{sex}-{ag}')
  for mus,mw in [('average',1-strength),('max',strength)]:
   for fat,fw in [('average',1-weight),('max',weight)]:
    V+=mw*fw*aw*target(f'universal-{sex}-{ag}-{mus}muscle-{fat}weight')
 for k,v in zip(['nose-width2','chin-height','chin-width','mouth-scale-horiz','forehead-scale-vert','nose-scale-vert'],facial):
  V+=abs(v)*target(k+('-incr' if v>0 else '-decr'))
 return V
def joints(V):
 P=local(V)
 return np.stack([P[groups[skeleton[k]['head']['cube_name']]].mean(0) for k in labels])
def read_img(data):
 return np.array(Image.open(io.BytesIO(data)).convert('RGBA'))
def save_texture(asset,diffuse,norm=None,cut=False,keep=1024):
 path=L/asset;path.mkdir(exist_ok=True)
 if (path/'complete').exists():return
 img=read_img(decode(diffuse))
 h,w=img.shape[:2];s=min(keep,max(w,h))
 rgb=img[:,:,:3].copy()
 if cut and np.any(img[:,:,3]<176):
  mask=(img[:,:,3]>64);di,lab=cv.distanceTransformWithLabels(np.uint8(~mask),cv.DIST_L2,3,labelType=cv.DIST_LABEL_PIXEL)
  rgb[~mask]=rgb[mask][lab[~mask]-1]
  Image.fromarray(cv.resize(img[:,:,3],(s,s),interpolation=cv.INTER_AREA)).save(path/'alpha.png')
 Image.fromarray(cv.resize(rgb,(s,s),interpolation=cv.INTER_AREA)).save(path/'colour.jpg',quality=96,subsampling=0)
 if norm:
  try:rgb=read_img(decode(norm))[:,:,:3];Image.fromarray(cv.resize(rgb,(s,s),interpolation=cv.INTER_AREA)).save(path/'normal.jpg',quality=95,subsampling=0)
  except KeyError:pass
 (path/'complete').write_text(diffuse)
@lru_cache(None)
def access(id):
 path=aliases[id];folder=posixpath.dirname(path)
 d=decode(path).decode(errors='ignore');head,table=re.split(r'(?m)^\s*verts\b[^\n]*\n',d,maxsplit=1)
 data=fields(head);V,I,tc,_,_=obj(decode(folder+'/'+data['obj_file']))
 rows=[]
 for ln in table.splitlines():
  w=ln.strip().split()
  if not w:continue
  if w[0]=='material':data['material']=w[1];continue
  if not w[0].isdigit():break
  if len(w)==1:rows.append([w[0]]*3+['1']+['0']*5)
  elif len(w)==9:rows.append(w)
  elif len(w)==6:rows.append(w+['0']*3)
  else:raise ValueError((id,w[:10]))
 assert len(rows)==len(V),(id,len(rows),len(V))
 p=np.asarray(rows,'f')
 hidden=[]
 if 'delete_verts' in table:
  runs=re.findall(r'\b(\d+)\s*(?:-\s*(\d+))?',table.split('delete_verts')[-1])
  for lo,hi in runs:hidden.extend(range(int(lo),1+int(hi or lo)))
 wardrobe=posixpath.normpath(folder+'/'+data.get('material',id+'.mhmat'))
 try:mat=fields(decode(wardrobe).decode(errors='ignore'))
 except KeyError:mat={}
 hi=None
 asset='dress_'+id
 if 'diffuseTexture' in mat:
  prefix=posixpath.dirname(wardrobe)+'/'
  hi=prefix+mat['diffuseTexture']
  n=prefix+mat['normalmapTexture'] if 'normalmapTexture' in mat else None
  if id not in ['high-poly','low-poly']:save_texture(asset,hi,n,True,1024)
  else:save_texture(asset,hi,n,False,512)
 else:asset=''
 return I,tc,p[:,:3].astype('i'),p[:,3:6],p[:,6:],data,np.asarray(hidden,'i'),asset
def fit(V,id):
 I,tc,idx,w,ofs,d,hidden,asset=access(id)
 scale=np.array([1.,1.,1.],'f')
 for j,axis in enumerate('xyz'):
  if axis+'_scale' in d:
   u,v,m=d[axis+'_scale'].split()[:3];scale[j]=abs(V[int(u),j]-V[int(v),j])/float(m)
 P=(V[idx]*w[:,:,None]).sum(1)+ofs*scale
 B=(weights[idx]*w[:,:,None]).sum(1).clip(0,1)
 B/=np.maximum(.00001,B.sum(1,keepdims=True))
 return local(P),I,tc,B,asset,hidden
if __name__=='__main__' and os.getenv('CATALOG'):
 V=shape('M',.25,.22,.09,[0]*6,[1,0,0]);print('joints')
 print(np.column_stack([labels,joints(V).round(4)]))
 print('ranges',np.round(local(V[groups['body']]).min(0),3),np.round(local(V[groups['body']]).max(0),3))
 for id in sorted(aliases):
  if any(x in id for x in ['teeth','heel','hero','suit0','fisherman','skirt','fedora','hat','beard','short0','newsboy','ankle_boots','suit_with','shoes0','wool_pants','eyelashes01','high-poly','eyebrow008','braid01','male_boots','flats','moustache','ponytail','elegantsuit']):
   try:
    P,I,tc,B,asset,hidden=fit(V,id)
    print(id,len(P),len(I),P.min(0).round(3),P.max(0).round(3),len(hidden),bool(asset))
   except Exception as e:print(id,'ERROR',e)

# Adult casting table. Skin textures are used for the exposed face, neck
# and hands only. Wardrobes combine commercial workwear and Sunday clothes.
cast={
 'wicker':('F',.18,.12,.143,[-.16,.13,-.03,.11,-.05,.125],[.76,.05,.19],'young_lightskinned_female_diffuse2','ponytail01','694233','483a38','8b7c57'),
 'apron':('M',.51,.45,.25,[.23,-.061,.16,-.113,.092,.12],[.83,.09,.08],'middleage_lightskinned_male_diffuse2','short02','745140','d2bf98','66543f'),
 'fish':('M',.24,.54,.087,[.064,.143,.25,-.17,-.034,-.08],[.726,.074,.20],'young_lightskinned_male_diffuse3','short01','52392d','66584b','435452'),
 'damask':('F',.093,.21,.018,[-.17,-.035,-.07,.089,.072,.082],[.72,.147,.133],'young_lightskinned_female_diffuse3','braid01','38251c','6e4939','555933'),
 'weaver':('M',.667,.318,.062,[.026,.261,-.126,.053,-.031,.072],[.708,.11,.182],'old_lightskinned_male_diffuse2','short02','beb1a2','53574c','534231'),
 'linen':('F',.32,.061,.118,[.18,.133,.22,.024,.151,.314],[.81,.03,.16],'middleage_lightskinned_female_diffuse','ponytail01','966e47','985444','445557'),
 'jar':('F',.25,.09,.08,[.202,.138,.03,.191,-.073,.011],[.18,.72,.10],'middleage_darkskinned_female_diffuse','braid01','2e211f','986949','47515c'),
 'verger':('M',.813,.144,.074,[.28,-.17,-.096,.044,.16,.269],[.8,.076,.124],'old_lightskinned_male_diffuse','short01','b1a79c','55453c','6d5543'),
 'umbrella':('F',.079,.016,.017,[-.088,-.12,-.079,-.099,.16,-.272],[.676,.052,.272],'young_lightskinned_female_diffuse','ponytail01','543229','81483e','68423f'),
 'tallhat':('M',.345,.216,.237,[-.147,.119,.066,.029,.07,.15],[.716,.022,.262],'middleage_lightskinned_male_diffuse','short02','43342e','5e5351','4a463f')}
def release_hand(V,handle=False):
 # Skin a relaxed hand in the garment fitter so the phalanges are curved
 # already in the reference pose. The wrist remains free for forearm roll.
 from scipy.spatial.transform import Rotation
 P=local(V);Q=P.copy();W=json.loads((rig/'weights.game_engine.json').read_text())['weights']
 def unit(q):return q/max(np.linalg.norm(q),1e-8)
 def joint(key):return P[groups[skeleton[key]['head']['cube_name']]].mean(0)
 for sg,lr in [(1,'l'),(-1,'r')]:
  m=joint('middle_01_'+lr);hx=unit(joint('pinky_01_'+lr)-joint('index_01_'+lr))
  v=unit(joint('middle_02_'+lr)-m)
  palm=unit(np.cross(hx,v));palm=palm if palm[0]*sg<0 else -palm
  axis=unit(np.cross(v,palm))
  for finger,flex in [('index',.73),('middle',.772),('ring',1.),('pinky',1.101),('thumb',.34)]:
   if handle and sg<0:flex*=1.487 if finger!="thumb" else 1.277
   A=np.eye(3);d=np.zeros(3)
   for k in [1,2,3]:
    key=finger+'_0'+str(k)+'_'+lr;p=joint(key)
    if k==1:
     direction=unit(joint(finger+'_02_'+lr)-p)
     a0=np.cross(direction,v)*(.286 if finger=='thumb' else .632)
     hinge=Rotation.from_rotvec(a0).as_matrix()
    else:hinge=np.eye(3)
    hinge=hinge@Rotation.from_rotvec(axis*flex*[.252,.523,.311][k-1]).as_matrix()
    d+=A@(p-hinge@p);A=A@hinge
    table=np.array(W[key]);index=table[:,0].astype('i')
    Q[index]+=(P[index]@A.T+d-P[index])*table[:,1:2]
 return Q
def member(name):
 gender,age,power,wid,form,e,face,cut,hair,hue,sub=cast[name];woman=gender=='F';V=shape(gender,age,power,wid,form,e)
 def expression(id):
  return sum(m*target(cat+'-'+id) for cat,m in zip(['caucasian','african','asian'],e))
 V+=expression('mouth-corner-puller')*(.266 if name in ('wicker','weaver','jar') else .097)
 V+=expression('mouth-elevation')*(.138 if woman else .047)
 V+=expression('eye-left-slit')*.089+expression('eye-right-slit')*.076
 V+=expression('eyebrows-left-extern-up')*.131+expression('eyebrows-right-extern-up')*.087
 blink=expression('eye-left-closure')+expression('eye-right-closure')
 J=joints(V);P=release_hand(V,name=="linen");orig=P.copy();J0=J[slots['Root']].copy()
 j=J[slots['head']];hip=J[slots['pelvis'],2];neck=J[slots['neck_01'],2]
 facepath='skins/'+face+'.png';skin='portrait_'+face
 save_texture(skin,facepath,keep=2048)
 locs=[];faces=[];uvs=[];indices=[];bones=[];names=[];cats=[];starts=[]
 def emit(pos,tri,uv,B,kind,material,shade='ffffff',group=None,keep=None):
  if keep is not None:
   tri=tri[keep];uv=uv[keep]
  used,inv=np.unique(tri.ravel(),return_inverse=True)
  if not len(used):raise ValueError(name+' has empty '+kind)
  starts.append(sum(len(m) for m in locs))
  locs.append(pos[used]);faces.append(inv.reshape(-1,3)+starts[-1]);uvs.append(uv)
  bones.append(B[used]);cats.append(group or kind);names.append(dict(key=kind,asset=material,tint=shade))
  indices.append(np.full(len(tri),len(names)-1,'i'))
 def slotted(P,slot):
  B=np.zeros((len(P),len(labels)),'f');B[:,slots[slot]]=1;return B
 def grab(id,kind,tint,asset=None,scale=1.,group=None,hide=None):
  Q,I,U,B,tex,_=fit(V,id)
  if kind in ('hat','brow','hair','whisker','lashes','iris'):
   B=slotted(Q,'head');Q=(Q-J[slots['head']])*scale+J[slots['head']]
  if kind=='shirt':
   # The tucked-in tails of the knitwear finish inside the belt.
   middle=(Q[:,2]<hip+.321)&(abs(Q[:,0])<.24)
   w=np.clip((Q[:,2]-hip-.094)/.126,0,1)
   Q[middle,:2]*=(.879+.134*w[middle,None])
  if kind=='iris':
   # The cornea of the supplied mesh maps to a plain proxy colour.
   # Keep the underlying iris and model the wet surface with a dielectric coat.
   keep=~((U[:,:,0].mean(1)>.842)&(U[:,:,1].mean(1)<.19))
  elif kind=='coat' and name in ['linen','umbrella']:
   # Keep the fitted peplum, remove the knee-length built-in short skirt.
   keep=(Q[I,2].mean(1)>hip+.105)|(np.abs(Q[I,0]).mean(1)>.268)
  elif hide is not None:keep=hide(Q,I)
  else:keep=None
  if kind=='hat':Q[:,2]+=.003
  if kind in ('boot','pump'):
   B[:]=0
   for sg,lr in [(True,'l'),(False,'r')]:
    sel=(Q[:,0]>0)==sg;B[sel,slots['foot_'+lr]]=1.
  if kind=='skirt':
   Q[:,1]-=.004;Q[:,:2]*=1.035
   if name in ('damask','umbrella'):
    g=np.clip((hip+.164-Q[:,2])/.77,0,1)[:,None]
    Q[:,:2]*=1.+.173*g**1.56
   if name=='linen':Q[:,2]=.962*(Q[:,2]-hip)+hip
  if kind=='hat' and name=='apron':Q[:,2]+=.003
  if kind in ('shirt','breeches','coat','suit','skirt'):
   # Physical folds in the surfaces: longer diagonal creases for hanging cloth,
   # tight ridges at the wrists, elbow, knee and ankle. Retain original UV seams.
   if kind in ('shirt','breeches'):
    E=np.vstack([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]);E.sort(1)
    e,where=np.unique(E,axis=0,return_inverse=True);i,j,k=np.split(where.reshape(-1)+len(Q),3);u,v,w=I.T
    Q=np.vstack([Q,Q[e].mean(1)]);B=np.vstack([B,B[e].mean(1)])
    I=np.vstack([np.stack(row,1) for row in [(u,i,k),(i,v,j),(k,j,w),(i,j,k)]])
    u,v,w=U.transpose(1,0,2);i,j,k=(u+v)/2,(v+w)/2,(w+u)/2
    U=np.vstack([np.stack(row,1) for row in [(u,i,k),(i,v,j),(k,j,w),(i,j,k)]])
   N=np.zeros_like(Q);tri=Q[I];perp=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
   for qcol in I.T:np.add.at(N,qcol,perp)
   N/=np.maximum(1.e-8,np.linalg.norm(N,axis=1,keepdims=True))
   x,y,z=Q.T.copy()
   if kind in ('shirt','coat'):
    rib=np.sin(z*80+31*y-11*x)+.43*np.sin(129*z+32*x+6*np.sin(13*y))
    wrist=np.sin(138*x*np.sign(x)+97*y-87*z+2*np.sin(13*z))
    displacement=np.where(np.abs(x)>.23,.00451*wrist+.00267*rib,.00483*rib+.00361*np.sin(48*z-26*x+9*y))
    displacement+=np.where(np.abs(x)>.21,.0072,.0029)
   elif kind=='skirt':
    displacement=.0051*np.sin(37*x+63*y+8*z)*np.cos(28*z+6*y)
   else:
    displacement=.0055*np.sin(82*z+13*x-8*y+1.93*np.sin(24*x-11*z))+.0032*np.sin(127*z+48*y)+.0028*np.cos(56*y+63*z)
   if kind in ('shirt','coat'):
    displacement*=.266+.452*np.exp(-((np.abs(x)-.34)/.132)**2)
   elif kind=='skirt':displacement*=.41
   else:displacement*=.116+.381*np.exp(-((z-J[slots['calf_l'],2])/.108)**2)+.246*np.exp(-((z-J[slots['foot_l'],2]-.09)/.11)**2)
   Q+=N*displacement[:,None]
  emit(Q,I,U,B,kind,tex if asset is None else asset,tint,group,keep)
  return Q
 # There is no hidden body inside the garments. Retain the scalp, hands
 # and just enough of the wrists to tuck into full-length sleeves.
 neckmask=(P[:,2]>neck-.077)&(abs(P[:,0])<.153)
 wristmask=(np.abs(P[:,0])>.398)&(P[:,2]<neck-.176)
 selected=(kinds=='body')&np.all((neckmask|wristmask)[tri0],axis=1)
 emit(P,tri0,tc0,weights,'skin',skin,'f8ece4',keep=selected)
 grab('high-poly','iris','ffe9dd');grab('eyebrow008' if woman else 'eyebrow012','brow',hair);grab('eyelashes01','lashes','513329')
 grab(cut,'hair',hair,scale=1.004)
 if name in ('apron','weaver','verger'):
  grab({'weaver':'grinsegold_beard_sigmund_wip','apron':'rehmanpolanski_moustache_viking','fish':'wdg_scruffy_beard','verger':'rehmanpolanski_beard_viking'}[name],'whisker',hair)
 if name in ('apron','fish'):grab('jujube_newsboy_cap','hat','625b51' if name=='apron' else '736758','rough_linen',1.112)
 if name=='weaver':grab('fedora01','hat','99897b',scale=1.084)
 if name=='linen':grab('aethelraed_unraed_cloche_hat','hat','887a65','rough_linen',1.071)
 foot=grab('toigo_ankle_boots_female' if woman else 'toigo_ankle_boots_male','boot','674e42')
 shoes=foot[:,2].min()
 if name=='tallhat':
  grab('male_elegantsuit01','suit','cbc1b0')
 elif name not in ('linen','umbrella'):
  grab('toigo_fisherman_sweater','shirt',hue)
 else:grab('female_elegantsuit01','coat','e4c7a9' if name=='umbrella' else 'bcc9d0')
 if woman or name=='verger':
  skirt=grab('toigo_long_full_skirt','skirt',sub,'rough_linen' if name in ('wicker','verger','linen') else None)
 elif name!='tallhat':grab('toigo_wool_pants','breeches',sub)
 # Bespoke details. Use a local mesh with independent UVs for each cloth cut.
 def fabric(points,section,kind,asset,tint,group,repeat=(1.,1.),mask=None):
  m=len(points)-1;n=len(points[0])-1;position=np.asarray(points,'f').reshape(-1,3)
  tri=[];texture=[]
  for i in range(m):
   for k in range(n):
    if mask is not None and not mask(i,k):continue
    a=i*(n+1)+k;d=a+n+1
    tri.extend([(a,a+1,d+1),(a,d+1,d)])
    uv=[((k+u)*repeat[0]/n,(i+v)*repeat[1]/m) for u,v in ((0,0),(1,0),(1,1),(0,1))]
    texture.extend([(uv[0],uv[1],uv[2]),(uv[0],uv[2],uv[3])])
  emit(position,np.asarray(tri,'i'),np.asarray(texture,'f'),slotted(position,section),kind,asset,tint,group)
 def clothloop(center,tbl,tint,kind,section='head',asset='rough_linen'):
  ring=[]
  for z,r,d in tbl:
   ring.append([(center[0]+r*cos(a),center[1]+d*sin(a),center[2]+z) for a in np.linspace(0,2*pi,49)])
  fabric(ring,section,kind,asset,tint,kind)
 skull=orig[groups['body'],2].max()
 # From a wool top hat to a soft packed bonnet.
 if name in ('umbrella','tallhat'):
  c=(0.,j[1]-.003,skull-.06);d=1.273 if name=='umbrella' else 1.
  clothloop(c,[(0.,.098,.116),(-.006,.156*d,.161*d),(.001,.157*d,.164*d),(.008,.096,.114),(.023,.097,.115),(.03,.094,.111),(.107,.099,.116),(.119,.094,.111),(.12,.002,.002)],'534039' if name=='umbrella' else '373938','hat')
  clothloop(c,[(.012,.1,.118),(.045,.1,.116)],'915948' if name=='umbrella' else '837267','ribbon')
 if name=='wicker':
  ring=[];r=.103
  # Coif cut around the ears and tied under the braid.
  for t in np.linspace(0,1,27):
   yr=j[1]+.115-.202*t;radius=r*(.48+.59*sin(t*2.18)**.541)
   ring.append([(radius*cos(a)*(1+.036*sin(a*8+t*4)),yr+.013*sin(a-.7),skull-.092+radius*sin(a)+.008*cos(t*12+a*3)) for a in np.linspace(-.693,pi+.693,35)])
  fabric(ring,'head','cap','rough_linen','d3c4a9','cap')
 if name in ('damask','wicker','jar','weaver','fish','apron','verger'):
  c=J[slots['neck_01']].copy();c[1]-=.019
  color='8f6e44' if name in ('fish','weaver') else 'e6d3a9' if name in ('damask','wicker') else '693829'
  rows=[]
  for k in range(17):
   t=k/16;w=.069+.006*sin(6*pi*t)+.014*(1-t)**1.28
   pts=[]
   for a0 in np.linspace(0.,2*pi,73):
    front=max(0.,-sin(a0))**3;wrinkle=.0055*sin(6*a0+6*t)+.009*sin(4*pi*t+1.85*a0)
    r=w+wrinkle+.004+.012*front
    pts.append((c[0]+r*cos(a0),c[1]+r*sin(a0),c[2]+t*.061-.036-.063*front*(1-t)**1.74+.009*sin(a0+12*t)))
   rows.append(pts)
  fabric(rows,'neck_01','scarf','rough_linen',color,'scarf')
 if name=='linen':
  # Soft wool shawl. The back comes to a point over the spine, the two
  # front corners are tucked under the collar. Weave directions follow the
  # pleats, and a narrow contrasting selvedge travels with the mesh.
  rows=[]
  for i in range(37):
   t=i/36.;row=[]
   for a in np.linspace(0.,2*pi,89):
    front=max(0.,-sin(a));back=max(.0,sin(a))
    flounce=.014*sin(5*a+2.385*t)+.0064*sin(14*a+1.866*t)+.0027*cos(27*a-2.263*t)
    ease=1.-(1.-t)**2.227
    r=.089+.184*ease+.011*(1.-cos(a))*t-.011*back*t+flounce*(.514+.491*t)
    d=.092+.066*ease+.011*front+.684*flounce
    y=-.042-.003*t+d*sin(a)
    h=.016-.161*t-.128*back**5*t**2-.094*front**4*t**1.469
    h+=.0061*sin(5.*a+.94)+.0041*cos(11*a+3.78*t)+.0029*sin(21*a-3.77*t)
    row.append((r*cos(a),y,neck+h))
   rows.append(row)
  fabric(rows,'spine_03','kersey','rough_linen','bd9163','mantle',(2.,.437))
  hem=indices[-1].reshape(36,88,2)
  hem[[4,30,32,33,35]]=len(names)
  names.append(dict(key='kersey',asset='rough_linen',tint='6a3626'))
  hem[[31,34]]=len(names)
  names.append(dict(key='kersey',asset='rough_linen',tint='dec698'))
  # Cloth ties curve over the back gathering.
  for k in [-1,1]:
   rib=[]
   for t in np.linspace(.0,1.,25):
    x=k*(.014+.103*t-.041*t*t)+.021*sin(t*5.32)
    y=.076+.033*sin(t*2.96)+.014*sin(t*4.91+k)
    z=hip+.159-t*.202
    rib.append([(x+(j-2)*.006,y+.006*sin(j+t*11),z+.004*k*j*t) for j in range(5)])
   fabric(rib,'spine_01','tape','rough_linen','b4906d','ribbon')
 if name in ('apron','wicker','fish','jar','weaver','damask','verger','linen'):
  c=(.0,-.051 if woman else -.032,hip+(.145 if woman else .148))
  rn=.154 if woman else .162;dn=.105 if woman else .118
  clothloop(c,[(-.035,rn-.009,dn-.007),(-.033,rn+.006,dn+.003),(-.028,rn+.008,dn+.005),(-.021,rn+.005,dn+.004),(.002,rn,dn),(.007,rn+.001,dn+.001),(.014,rn-.002,dn-.001),(.018,rn-.018,dn-.016)],'5c3929' if name not in ('wicker','damask') else '916947','strap','spine_01','wood_table_worn')
 # An apron, from the narrow yoke to the gathered lower edge. Project to
 # the garment front so that the cloth stays outside the blouse and skirt.
 if name in ['apron','wicker','jar','verger']:
  c='b8a389' if name=='apron' else 'e6d4b6' if name=='wicker' else 'ae9675' if name=='jar' else '5c4a40'
  rows=[];zbot=hip-(.391 if not woman else .625);ztop=neck-.134 if name=='apron' else hip+.169
  Q=np.vstack([q for i,q in zip(cats,locs) if i in ('shirt','strap','skirt','breeches')])
  from scipy.spatial import cKDTree
  valid=(Q[:,1]<0)&(abs(Q[:,0])<.33);Q=Q[valid]
  search=cKDTree(Q[:,[0,2]])
  for u in np.linspace(.0,1.,39):
   z=zbot+(ztop-zbot)*u;v=np.linspace(-1,1,29)
   dx=(.151+.201*(1-u)**1.58)*v if woman else (.147+.068*(1-u)**1.5)*v
   if z>hip+.154:dx*=1-.483*min(1.,(z-hip-.154)/.182)
   distance,idx=search.query(np.stack([dx,np.full(len(dx),z)],1),k=13)
   y=np.min(Q[idx,1]+.036*distance,axis=1)
   pp=np.percentile(y,17)
   if not woman:y=np.minimum(y,pp+.017*v*v)
   if not woman and z<hip+.041:y=np.minimum(y,-.154+.01*v*v-abs(hip+.041-z)*.036)
   y=y-.008-.013*(.5+.5*np.sin(5.9*pi*v+3*u))*(1.-u)**.8
   rows.append(np.stack([dx,y,z+.008*(1.-u)**2*np.sin(v*9.)],1))
  from scipy.ndimage import gaussian_filter
  rows=np.asarray(rows);rows[:,:,1]=gaussian_filter(rows[:,:,1],(1.1,1.1))-.018
  fabric(rows,'pelvis','bib','rough_linen',c,'bib',(.8,1.46))
 # A fitted waistcoat uses the same edge loops as the doublet below it.
 # Fingers and sleeves can therefore brush past it without hooking a corner.
 from scipy.spatial import cKDTree
 if 'shirt' in cats:
  n=cats.index('shirt');Q=locs[n];B=bones[n];QQ=Q[(Q[:,1]<0)&(abs(Q[:,0])<.17)]
  lookup=cKDTree(QQ[:,[0,2]])
  def front(x,z):
   ds,ii=lookup.query(np.array([x,z]),k=8)
   return (x,np.min(QQ[ii,1]+.125*ds)-.008,z)
  if name=='apron':
   # The two continuous tapes pass around the shoulders.
   apron_index=cats.index('bib');tab=locs[apron_index]
   for side in [-1,1]:
    cen=(0,-.01,neck-.128);rows=[]
    for r in range(35):
     t=r/34
     angle=t*pi;coords=[]
     for h in np.linspace(-1,1,5):
      x=side*(.067+.028*t)+h*.014
      subset=Q[(abs(Q[:,0]-x)<.029)&(Q[:,2]>neck-.201)]
      dr=np.stack([subset[:,1]-cen[1],subset[:,2]-cen[2]],1)
      normal=np.float32([-cos(angle),sin(angle)])
      Z=dr@normal;d=np.abs(dr@np.float32([-normal[1],normal[0]]))
      distance=np.max(Z-2.713*d)+.012
      coords.append((x,cen[1]+normal[0]*distance,cen[2]+normal[1]*distance))
     rows.append(coords)
    from scipy.ndimage import gaussian_filter
    rows=np.asarray(rows)
    for k in [1,2]:rows[:,:,k]=gaussian_filter(rows[:,:,k],(1.344,.86))
    rows[0,:,1]=tab[-1,1];rows[1,:,1]=(tab[-1,1]+rows[2,:,1])*.5;rows[0,:,2]=ztop-.014
    rows[2:10,:,1]+=.009
    rows[-1,:,2]-=.074
    fabric(rows,'spine_03','tapes','rough_linen','987052','tapes')
  if name in ('weaver','fish','wicker','damask','jar','verger'):
   clothshade={'weaver':'76463b','fish':'435164','jar':'79462d','wicker':'44575a','verger':'614c35','damask':'683930'}[name]
   verts=faces[n]-starts[n];cent=Q[verts].mean(1)
   armweight=(B[verts,slots['upperarm_l']]+B[verts,slots['upperarm_r']]+B[verts,slots['lowerarm_l']]+B[verts,slots['lowerarm_r']]).mean(1)
   x,y,z=cent.T
   mask=(armweight<.302)&(z>hip+.121)&((y>-.042)|(np.abs(x)>.367*(z-neck+.294)))
   indices[n][mask]=len(names)
   names.append(dict(key='weskit',asset='rough_linen',tint=clothshade))
   yoke=neck-.31;plate=[]
   for u in np.linspace(hip+.156,neck-.276,19):
    plate.append([front(x,u) for x in (-.007,.006)])
   fabric(plate,'spine_02','pipe','rough_linen','947452','pipe')
   for zz in np.linspace(hip+.176,neck-.295,5):
    center=front(.0,zz);ring=[]
    for t in np.linspace(-pi/2,pi/2,6):
     ring.append([(center[0]+.0083*cos(a)*cos(t),center[1]-.003-.005*sin(t),center[2]+.0083*sin(a)*cos(t)) for a in np.linspace(0,2*pi,11)])
    fabric(ring,'spine_02','fastener','','aa8253','fastener')
 # Unit-height geometry, with exact ground datum in each costume.
 H=skull-shoes
 v=np.concatenate(locs);v[:,2]-=shoes;J[:,2]-=shoes;v/=H;J/=H
 assert np.isfinite(v).all()
 closed=np.zeros_like(v)
 sl=np.unique(tri0[selected].ravel())
 closed[:len(sl)]=local(blink[sl])/H
 for i,key in enumerate(cats):
  if key in ('lashes','brow'):
   keyid='eyelashes01' if key=='lashes' else ('eyebrow008' if woman else 'eyebrow012')
   p1,I,_,_,_,_=fit(V+blink,keyid);p0=fit(V,keyid)[0]
   closed[starts[i]:starts[i]+len(locs[i])]=(p1-p0)[np.unique(I.ravel())]/H
 np.savez_compressed(cache/(name+'.npz'),blink=closed.astype('f'),v=v.astype('f'),tri=np.concatenate(faces).astype('i'),tc=np.concatenate(uvs).astype('f'),slots=np.concatenate(indices),W=np.vstack(bones).astype('f'),J=J.astype('f'),starts=np.asarray(starts),label=labels,roles=cats,mats=json.dumps(names))
 print('fit',name,len(v),len(np.concatenate(faces)),np.round([H,np.min(v[:,2]),np.max(v[:,2])],4),flush=True)
if __name__=='__main__' and not os.getenv('CATALOG'):
 for id in (os.environ["ACTORS"].split(",") if os.getenv("ACTORS") else cast):member(id)

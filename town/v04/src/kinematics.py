"""Playback data at rest and in motion.

The realtime walk shares the fitted skeletons, FABRIK-free two-link pose
solver and pose clocks of the native scene. Batched GPU poses are small
3x4 bone transforms, not frame images. A separate field stores just the
position and radius of each spray particle.
"""
from pathlib import Path
import numpy as np,math,json,gzip,os,struct
from functools import lru_cache
import bodymotion
from reduce import D,W,raw,rawmesh,models
out=Path(os.getenv('DISTRICT',str(W/'district')))/'world';out.mkdir(exist_ok=True,parents=True)
def save(name,data):
 with (out/name).open('wb') as file:
  with gzip.GzipFile(filename='',fileobj=file,mode='wb',mtime=0,compresslevel=7) as encoder:encoder.write(data)
 print(name,(out/name).stat().st_size,flush=True)
@lru_cache(None)
def influences(name):
 r=bodymotion.costume(name)
 W0=r['W'];N=len(W0)
 ix=np.argsort(-W0,axis=1,kind='stable')[:,:4].copy()
 w=np.take_along_axis(W0,ix,axis=1)
 w/=np.maximum(1.e-8,w.sum(axis=1,keepdims=True))
 # Store just the four largest influences. Correct integer rounding in the most
 # significant weight, keeping the rest-space affine sum exactly one.
 q=np.rint(255.*w).astype('i')
 q[:,0]+=255-q.sum(axis=1)
 assert q.min()>=0 and q.max()<=255
 tag=np.zeros(N,'B')
 for part,code in [('skirt',1),('bib',2),('strap',3),('breeches',4),('suit',4),('body',4),('skin',4),('shirt',4)]:
  if part in r['ranges']:tag[r['ranges'][part]]=code
 blink=np.rint(np.clip(r['blink']*11200.,-127.,127.)).astype('i')+128
 return np.column_stack([ix,q,blink,tag]).astype('B')
def rate(ob):
 if 'beat' in ob['props']:return ob['props']['beat'],ob['props'].get('offset',0.)
 return ob['cycle'][0],ob['cycle'][1]*math.tau/ob['cycle'][0]
def footpoints(parts):
 # Sole patches for the ground-contact pass. Measure each pair of shoes
 # at the heel and ball. This also covers the seated and leaning postures.
 pts=parts['v'][parts['ranges']['boot']];out=[]
 for side,letter in [(1,'l'),(-1,'r')]:
  sole=pts[(pts[:,0]*side>0)&(pts[:,2]<.016)]
  lo=sole.min(axis=0);hi=sole.max(axis=0)
  x=.5*(lo[0]+hi[0])
  for t in [.79,.233]:
   out.append([parts['bones']['foot_'+letter],np.array([x,lo[1]+(hi[1]-lo[1])*t,lo[2],1.])])
 return out
def poses():
 samples=[];mappings=[];contacts=[]
 for info in models():
  if info['type']!='C01':continue
  name=info['props']['actor'];parts=bodymotion.costume(name);j=parts['bones']
  feet=footpoints(parts)
  category=dict(name=name,number=info['number'],motions={},pelvis=float(parts['J'][j['pelvis']][2]),gown=name in ('wicker','jar','umbrella','damask','verger','linen'),
             blink=.317+((sum(map(ord,name))+31)%19)/61.)
  for place in info['places']:
   role=place['props']['role']
   if role in category['motions']:continue
   period,offset=rate(place)
   stride=place['props'].get('stride',0.)
   count=28 if role=='walk' else 18
   category['motions'][role]=[len(samples),count]
   for i in range(count+1):
    bones=bodymotion.adult(name,(i%count)*math.tau/count,period,stride,role,return_rig=True)
    samples.append(bones)
    contacts.append(np.rint(np.concatenate([bones[b]@v for b,v in feet])*1.e4).astype(int).tolist())
  mappings.append(category)
 a=np.asarray(samples,'f');n,k,b,c=a.shape
 assert (k,b,c)==(23,3,4)
 table=json.dumps(dict(width=k*3,height=n,cast=mappings,bones=j,contacts=contacts),ensure_ascii=False,separators=(',',':')).encode()
 table+=b' '*(-len(table)%4)
 # Use half precision on upload. The normalised bodies are all below 1.2.
 save('bodies.bin',struct.pack('<I',len(table))+table+np.asarray(a,'<f2').tobytes())
 (raw/'motion.json').write_bytes(table)
def spray():
 nm=next(v for v in models() if v['type']=='T10')
 b=rawmesh(nm['number']);v=b['v'];frames=b['wave']
 assert v.shape==(49030,3) and len(frames)==48
 sphere=v.reshape(10,4903,3)[:,1393:].reshape(1170,30,3)
 back=frames.reshape(48,10,4903,3)[:,:,1393:].reshape(48,1170,30,3)+sphere
 c=sphere.mean(axis=1);offs=sphere-c[:,None,:]
 centre=back.mean(axis=2)
 scale=np.einsum('ijk,nijk->ni',offs,back-centre[:,:,None,:])/np.maximum(1.e-12,(offs*offs).sum(axis=(1,2)))
 e=np.abs(back-centre[:,:,None,:]-offs[None,:,:,:]*scale[:,:,None,None]).max()
 assert e<.00001,e
 print('water bodies',len(c),'max reconstruction error (m)',e,'peak',np.max(scale),flush=True)
 data=np.concatenate([centre,scale[:,:,None]],axis=-1)
 extra=np.concatenate([c,np.ones((len(c),1))],axis=1)
 samples=np.concatenate([extra[None],data,data[:1]],axis=0)
 save('splash.bin',np.ascontiguousarray(samples,dtype='<f2').tobytes())
def test():
 for info in models():
  if info['type']!='C01':continue
  name=info['props']['actor'];parts=bodymotion.costume(name);packed=influences(name)
  data=rawmesh(info['number']);base=bodymotion.adult(name,0.,5.)
  assert base.shape==data['v'].shape and np.max(np.abs(base-data['v']))<.0001
  assert (packed[:,4:8].sum(1)==255).all()
  role='walk' if any(q['props']['role']=='walk' for q in info['places']) else 'wait'
  stride=.599 if role=='walk' else 0.
  m=bodymotion.adult(name,1.923,1.,stride,role,return_rig=True)
  p=parts['v'];v=np.column_stack([p,np.ones(len(p))])
  calc=lambda mat,w:np.einsum('nij,nj->ni',mat,v)
  m4=np.einsum('ni,nijk->njk',packed[:,4:8]/255.,m[packed[:,:4]])
  mm=np.einsum('ni,ijk->njk',parts['W'],m)
  err=np.linalg.norm(calc(m4,None)-calc(mm,None),axis=1)*1750.
  print('skin',name,'q50/q95/q99/max mm',np.round(np.percentile(err,[50,95,99,100]),3),flush=True)
if __name__=='__main__':poses();spray();test()

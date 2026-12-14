"""Pack Blender's relief, its light atlas and instanced woods for the walking tour.

The custom delta stream preserves the height of every other radial row to
five centimetres. The light is indexed in the same log-polar chart as the
vertices. The file contains no image of a mountain silhouette.
"""
import struct,sys,json,gzip,io,math
import numpy as np,cv2 as cv
from pathlib import Path
from PIL import Image
from reduce import simple_indexes,gather,normalize
root=Path(__file__).resolve().parents[3]/'work/v4'
p=root/'raw/country'
out=root/'district/world'
def dump(name,b):
 c=gzip.compress(b,compresslevel=8,mtime=0)
 (out/(name+'.bin')).write_bytes(c)
 print(name,len(b),'→',len(c))
def terrain():
 raw=np.load(p/'relief.npy')
 z=raw[::2,:,2]
 nr,nc=z.shape
 lo=-31.;step=.0475
 assert z.min()>lo and z.max()<lo+65535*step
 a=np.rint((z-lo)/step).astype('<u2')
 # The same two integrations run on the client (modulo 65536).
 b=np.diff(a,axis=1,prepend=np.zeros((nr,1),'<u2'))
 b=np.diff(b,axis=0,prepend=np.zeros((1,nc),'<u2'))
 assert np.array_equal(b.cumsum(0).cumsum(1).astype('u2'),a)
 header=struct.pack('<IIffff',nc,nr,185.,16932.,lo,step)
 dump('relief',header+b.tobytes())
def geometry(k):
 tree=k<12
 d=np.load(p/(str(k)+'.npz'))
 v,t,col=d['v'],d['t'],d['color'][d['m']]
 if tree:
  # Retain the 6-sided tapered trunk, whatever the allowed screen error
  # for the crown. Otherwise decimation leaves detached floating crowns.
  rgb=np.clip(col*.7,0,1);rgb[d['m']==0]=(.071,.042,.019)
  t=np.concatenate((t[:12],simple_indexes(t[12:],v,168 if len(t)>2000 else 112,.312,flags=40)))
 else:
  rgb=col.copy()
  rgb*=np.minimum(1.,.192/np.maximum(.0001,rgb.max(axis=1)))[:,None]
 # All source faces have their own vertices except for the second half
 # of a quad. Use source colour when an edge has been collapsed.
 face=np.zeros((len(v),3),'f');face[d['t'].reshape(-1)]=np.repeat(rgb,3,axis=0)
 idx,src=gather(t)
 q=v[src]
 xyz=q[idx]
 fn=np.cross(xyz[:,1]-xyz[:,0],xyz[:,2]-xyz[:,0])
 n=np.zeros_like(q)
 for j in idx.T:np.add.at(n,j,fn)
 n=normalize(n)
 base=face[src]
 if tree:
  # Vertical and radial component to give each crown a continuous shape.
  h=np.clip((q[:,2]-2.5)/(np.ptp(v[:,2])*.632),.0,1.)
  centers=q.copy();centers[:,2]=(h-.42)*4.31
  n=normalize(n*.4+normalize(centers)*.6)
  base*=np.expand_dims(.51+h*.54,-1)
 else:
  base*=np.array([.85,.87,.91],'f')
 assert idx.max()<65536
 return np.c_[q,n,base].astype('<f'),idx.astype('<H')
def forest():
 b=io.BytesIO()
 scatter=json.loads((p/'scatter.json').read_text())
 b.write(struct.pack('<II',len(scatter),1))
 for record in scatter.values():
  k=record['id']
  v,f=geometry(k)
  pack=np.asarray(record['instances'],'f')
  turns=np.round(np.arctan2(pack[:,1],pack[:,0])*72)
  order=np.lexsort([np.hypot(pack[:,0],pack[:,1]),turns])
  loc=pack[order]
  yaw=(loc[:,3]+np.pi)%(2.*np.pi)-np.pi
  positions=np.column_stack([loc[:,:3]*16,yaw*10000,loc[:,4:]*10000])
  assert np.abs(positions).max()<32767
  b.write(struct.pack('<IIII',len(v),len(f),len(loc),int(k<12)))
  b.write(v.tobytes());b.write(f.tobytes())
  if len(f)&1:b.write(bytes(2))
  b.write(np.rint(positions).astype('<i2').tobytes())
  if len(loc)&1:b.write(bytes(2))
 dump('woods',b.getvalue())
def atlas(src):
 rgb=np.load(p/('country-'+src+'.npy'))
 cv.setNumThreads(3);h,w=rgb.shape[:2]
 rgb=np.maximum(rgb,0.)**.469/(2.85**.469)
 # A short cross-bilateral pass preserves gradients on ridgelines and
 # still removes outlying samples in low-sun areas.
 pad=np.pad(rgb,[(0,0),(3,3),(0,0)],mode='wrap')
 den=cv.bilateralFilter(pad,5,.059,1.8)[:,3:-3]
 mix=rgb*.22+den*.78
 for suffix,target,quality in [('',6144,91),('-s',3072,84)]:
  n=min(target,w)
  dst=cv.resize(mix,(n,n//4),interpolation=cv.INTER_AREA)
  dest=out/('land'+suffix+'.webp')
  Image.fromarray(np.rint(np.clip(dst*255,0,255)).astype('uint8')).save(dest,quality=quality,method=5)
  print(dest.name,n,dest.stat().st_size)
if __name__=='__main__':
 if '--light' not in sys.argv:terrain();forest()
 if '--data' not in sys.argv:atlas(sys.argv[1] if len(sys.argv)>1 else '8192-24')


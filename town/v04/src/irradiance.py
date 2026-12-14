"""Bake scene-linear directional diffuse transport in the district.
The world grid is densest around the pedestrian routes and under the eaves.
Every position has six independent cosine responses. The fine surface atlas
retains contact with the pavement, small occluders and the penumbra of the sun.
"""
from daylight_bake import *
from PIL import Image
import cv2 as cv
from scipy.ndimage import gaussian_filter
import sys
from functools import lru_cache
cv.setNumThreads(2)
out=Path(os.getenv('DISTRICT',str(W/'district')))/'world'
work=Path(os.getenv('BOUNCE_CACHE',str(W/'illumination')));work.mkdir(exist_ok=True,parents=True)
out.mkdir(exist_ok=True,parents=True)
def tex(path,img,q):
 f=out/path
 a=np.uint8(np.nan_to_num(img*255.+.5).clip(0.,255.))
 Image.fromarray(a).save(f,quality=q,method=4,exact=True)
 print('stored',path,img.shape,f.stat().st_size,flush=True)
def xgrid(n):
 x=((.5+np.arange(n))/n-.5)*256.;a=np.abs(x)
 return np.sign(x)*(np.minimum(a,96.)*.767+np.maximum(0.,a-96.)*2.62)
def streets(x,y):
 # Four disjoint 26 x 26 corner tiles are outside the original probe
 # disc. Use them for the two end courts, north avenue and orchard bridge.
 # The colour volume has exactly the same footprint in phone memory.
 axis=(np.arange(x.shape[0])+.5)*256./x.shape[0]-128.
 u,v=np.meshgrid(axis,axis)
 use=(np.abs(u)>102.)&(np.abs(v)>102.)
 for sx,sy,start,step,width in ((1,1,134.,4.,1.51),(-1,1,137.,2.6,1.51),
                              (1,-1,136.,3.62,1.879),(-1,-1,207.,6.,1.56)):
  mask=(sx*u>102.)&(sy*v>102.)
  along=start+step*(sx*u[mask]-102.)
  across=width*(sy*v[mask]-115.)
  if sy>0:x[mask],y[mask]=sx*along,across
  else:x[mask],y[mask]=across,along
 return use
def zgrid(s):
 i=(s+.5)*40./int(os.getenv('LAYERS',40))-.5
 return .184+.655*min(18,i)+1.202*np.clip(i-18.,0.,12.)+3.18*max(i-30,0)
@lru_cache(maxsize=1)
def gardens():
 import json
 obj=json.loads((raw/'set.json').read_text())['objects']
 return [v['p'][:2] for o in obj if o['type']=='V02' for v in o['places']]
def monument_probes(pts):
 # As elsewhere, keep the grid address fixed. Collect radiance just
 # outside an opaque shell rather than in the inaccessible solid.
 p=pts.copy()
 x,y,z=p.T
 radius=np.maximum(abs(x),abs(y))
 band=(radius>2.36)&(radius<3.74)&(z<20.12)&(z>.58)
 p[band,:2]*=(3.822/radius[band])[:,None]
 # Protect the open belfry above the dials, and the shallow landings
 # below. The radial stairs are at most 0.62 m above the square.
 stairs=(np.hypot(x,y)<8.89)&(z<.66)
 z[stairs]=np.interp(np.hypot(x[stairs],y[stairs]),[7.33,7.88,8.4,8.89],[.72,.578,.427,.281])
 if np.any(z<1.1):
  for u,v in gardens():
   dx=x-u;dy=y-v;r2=dx*dx+dy*dy
   rim=(z<1.1)&(r2>1.89**2)&(r2<2.72**2)
   scale=2.73/np.sqrt(r2[rim])
   x[rim]=u+dx[rim]*scale;y[rim]=v+dy[rim]*scale
 return p
def street_probes(pts):
 import termini
 p=pts.copy()
 x,y,z=p.T
 for center in (termini.EAST,termini.WEST):
  side=np.sign(center)
  s=side*(center-x)
  # The solid drum hides samples behind its portal from any street camera.
  # Move the probes in the hidden band out through the matching reveal.
  h=1.34 if center>0 else 1.546
  drum=1.931*np.interp((z+.63)/h,[0,.917,1.741,2.21,7.878],[3.75,3.75,3.426,3.284,3.26])+.48
  cut=np.sqrt(np.maximum(.0,drum**2-y**2))
  edge=np.where(abs(y)<1.36,7.889,np.where(abs(y)<2.48,8.066,cut))
  bound=np.where(z<=4.42,edge,np.where((z<=4.86)&(abs(y)<2.48),8.044,cut))
  selected=(abs(y)<6.23)&(s<bound)&(s>-.28)&(z<9.)
  x[selected]=center-side*bound[selected]
 # At the north gate the grid is coarser than the thickness of the
 # arch mouldings. Probes inside the masonry otherwise leak darkness
 # into both facades. Leave the archway itself open to the real sky.
 ax=abs(x)
 opening=np.sqrt(np.maximum(0.,7.36**2-np.maximum(z-6.79,0.)**2))
 solid=(ax>=opening)&(ax<13.88)&(z<24.7)
 front=np.where(z<1.9,3.67,np.where(z<7.1,3.56,3.42))
 drum=np.sqrt(np.maximum(0.,3.18**2-(ax-10.633)**2))
 along=y-143.
 edge=np.where(along<0.,-np.maximum(front,.48+drum),np.maximum(3.33,drum-.21))
 embedded=solid&(np.abs(along)<np.abs(edge))
 y[embedded]=143.+edge[embedded]
 return p
def volume(light):
 n=int(os.getenv('HORIZONTAL',256));depth=int(os.getenv('LAYERS',40));ns=int(os.getenv('PROBE_RAYS',464))
 cache=work/('monuments-%d-%d-%d'%(n,depth,ns));cache.mkdir(exist_ok=True)
 axis=xgrid(n);x,y=np.meshgrid(axis,axis)
 active=((np.hypot(x,y)<126.)|((y>=0.)&(np.abs(x)<48.))|(np.abs(y)<39.))
 active|=streets(x,y)
 t0=time.perf_counter()
 print('lights',n,depth,ns,active.sum(),'points per layer',flush=True)
 for j in range(depth):
  filename=cache/('s-%02d.npy'%j)
  if filename.is_file():continue
  z=zgrid(j)
  pts=np.stack([x[active],y[active],np.full(int(active.sum()),z)],axis=1)
  sample=light.probes(monument_probes(street_probes(pts)),ns,j*n*n)
  result=np.zeros((n,n,6,3),'f');result[active]=sample
  exterior=(np.abs(np.hypot(x,y)-119.)<4.5)&active
  result[~active]=np.mean(result[exterior],axis=0)
  np.save(filename,result)
  print('layer %2d at z%6.2f, %.1f seconds'%(j,z,time.perf_counter()-t0),np.round(np.mean(sample,axis=(0,1)),3),flush=True)
 convert_volume(cache,n,depth)
def smooth_field(a):
 # Neighbours behind an occupied wall should not brighten an interior.
 # Work in a compressed domain and only combine closely matching responses.
 b=np.log2(1.+8.*np.maximum(a,0.))
 data=b.copy();weight=np.ones(b.shape[:-1]+(1,),'f')
 for axis in [0,1,2]:
  for offset in [-1,1]:
   neigh=np.take(b,np.clip(np.arange(len(b.swapaxes(0,axis)))+offset,0,b.shape[axis]-1),axis=axis)
   err=np.mean(np.square(neigh-b),axis=-1,keepdims=True)
   w=np.exp(-err/.106)*(.394 if axis else .279)
   data+=neigh*w;weight+=w
 return np.clip(data/weight/5.08,0.,1.)
def convert_volume(cache,n=256,depth=40):
 a=np.stack([np.load(cache/('s-%02d.npy'%j)) for j in range(depth)])
 a=smooth_field(a)
 for tag,size in [('indirect',n),('indirect-s',n//2)]:
  # Six columns per layer. Adjacent pairs share a row to fit in a WebP.
  packed=a.transpose(0,3,1,2,4).reshape(depth//2,12,n,n,3).transpose(0,2,1,3,4).reshape(depth//2*n,n*12,3)
  if size!=n:packed=cv.resize(packed,(12*size,depth//2*size),interpolation=cv.INTER_AREA)
  tex(tag+'.webp',packed,88)
def floor_xy(rows,n):
 # Core is 150.4 m square. Below are the north road, and the west/east
 # streets in two bands. Wider gutters at either end allow trilinear mips.
 x,y=np.meshgrid((np.arange(n)+.5)/n,(rows+.5)/n)
 a=(x-.5)*150.4;b=(y-.5)*150.4
 take=(np.hypot(a,b)<71.9)|((np.abs(b)<14.5)&(np.abs(a)<76))|((np.abs(a)<24.)&(np.abs(b)<76.))
 fore=(y>=1.)&(x<.5);side=(y>=1.)&(x>=.5)
 a[fore]=(y[fore]-1.125)*147.2;b[fore]=x[fore]*308.+68.
 west=(y<1.125)&side
 b[side]=(y[side]-np.where(west[side],1.0625,1.1875))*179.2
 a[side]=(68.+(x[side]-.5)*np.where(west[side],258.,334.))*np.where(west[side],-1.,1.)
 take[fore|side]=True
 z=.0289+.000009*np.sin(a*4.99+b*.84)
 return np.stack([a,b,z],axis=2),take
def paving(light):
 n=int(os.getenv('PAVE',4096));h=n*5//4;step=48 if n%192==0 else 32
 ns=int(os.getenv('FLOOR_RAYS',108));direct=int(os.getenv('SUN_RAYS',60))
 cache=work/('extended-%d-%d-%d'%(n,ns,direct));cache.mkdir(exist_ok=True)
 t0=time.perf_counter();total=0
 for j in range(0,h,step):
  file=cache/('f-%04d.npy'%j)
  if file.is_file():continue
  xyz,mask=floor_xy(np.arange(j,min(h,j+step)),n)
  count=np.sum(mask)
  data=np.zeros((*mask.shape,4),'f')
  data[~mask]=[.324,.365,.397,0.]
  s=light.irradiance(xyz[mask],ns,direct,j*n)
  data[mask]=s;total+=count
  np.save(file,data.astype(np.float16))
  dt=time.perf_counter()-t0
  print('floor',j,'of',h,round(dt,1),'rate',int(total/dt),np.round(s.mean(axis=0),3),flush=True)
 convert_ground(cache,n,step)
def convert_ground(cache,n=4096,step=32):
 h=n*5//4
 a=np.empty((h,n,4),'f')
 for j in range(0,h,step):a[j:j+step]=np.load(cache/('f-%04d.npy'%j))
 rgb=np.log2(1.+a[:,:,:3]*5.)/4.24
 light=a[:,:,3].copy()
 # Source radiance is much smoother than direct shadowing. Remove
 # remaining Monte Carlo noise only within a photometric neighbourhood.
 rgb=cv.bilateralFilter(rgb.copy(),9,.109,2.03)
 rgb=cv.bilateralFilter(rgb,7,.051,1.68)
 s=cv.GaussianBlur(light,(5,5),.786)
 s=cv.bilateralFilter(s,5,.149,1.75)
 shade=light*.314+.686*s
 rgb=np.minimum(rgb,.996)
 for k,size in [('',n),('-s',n//2)]:
  ao=rgb if size==n else cv.resize(rgb,(size,size*5//4),interpolation=cv.INTER_AREA)
  sun=shade if size==n else cv.resize(shade,(size,size*5//4),interpolation=cv.INTER_AREA)
  # Visibility is independent of diffuse colour. Some image decoders
  # round-trip through premultiplied 8-bit RGB even with straight alpha
  # requested. Keep at least 165 values for each colour in full shade.
  alpha=(165.+3.*np.rint(sun*30.))/255.
  tex('stone-light'+k+'.webp',np.concatenate([ao,alpha[:,:,None]],axis=2),89)
if __name__=='__main__':
 for task in sys.argv[1:] or ['volume','paving']:
  with Light() as light:globals()[task](light)

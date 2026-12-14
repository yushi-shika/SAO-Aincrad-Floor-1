"""Distant landscape, photographic sky, and display calibration for WebGL.
Projection is longitudinal, north at the centre, +Z up. Each column of
the horizon strip carries the measured ranges of those ridges. All foreground
surfaces and the architecture in front of these ridges remain separate meshes.
"""
import os,sys,cv2 as cv,json,struct,gzip
from pathlib import Path
import numpy as np,OpenEXR
from PIL import Image
from scipy.ndimage import gaussian_filter,minimum_filter1d,map_coordinates,gaussian_filter1d
D=Path(__file__).resolve().parent;W=D.parents[2]/'work/v4'
raw=W/'raw';out=Path(os.getenv('DISTRICT',str(W/'district')))/'world';out.mkdir(parents=True,exist_ok=True)
cv.setNumThreads(3)
def exr(name):
 info=json.loads((raw/(name+'.json')).read_text())
 f=OpenEXR.File(str(raw/(name+'.exr')))
 col=next(iter(f.parts[0].channels.values())).pixels[:,:,:3]
 dep=next(iter(f.parts[1].channels.values())).pixels
 assert len(dep)==info['height'] and len(dep[0])==info['width']
 return info,col,dep
def write_bin(name,a):
 with (out/name).open('wb') as st:
  with gzip.GzipFile(filename='',fileobj=st,mode='wb',mtime=0,compresslevel=8) as z:z.write(a)
def save(path,arr,q=94):
 Image.fromarray(np.uint8(np.clip(arr*255+.5,0,255))).save(out/path,quality=q,method=5)
 print(path,(out/path).stat().st_size,flush=True)
def lut():
 a=cv.imread(str(raw/'calibration.png'),-1)[::-1,:,::-1]
 n=len(a);p=np.float32(a).reshape(n,n,n,3)/65535.
 assert p[0,0,0].max()<.01 and p[-1,-1,-1].min()>.99
 assert p[12,16,23,0]>p[12,16,23,2] and p[23,16,12,0]<p[23,16,12,2]
 a=np.uint8((p*255.+.5).clip(0,255));v=np.diff(a.reshape(-1,3),prepend=np.uint8([[0,0,0]]),axis=0)
 write_bin('display.bin',struct.pack('<I',n)+v.tobytes())
def sky():
 info,col,z=exr('clear')
 bright=np.unravel_index(np.nanargmax(col[:,:,0]),z.shape)
 sun=np.asarray(info['solar']);sx=info['width']*(np.arctan2(*sun[:2])/(2*np.pi)+.5);sy=info['width']*(.25-np.arcsin(sun[2])/(2*np.pi))
 assert np.hypot(sx-bright[1],sy-bright[0])<12
 for name,w in [('sky',5120),('sky-s',2560)]:
  linear=cv.resize(col.astype('f'),(w,round(w*.3)),interpolation=cv.INTER_AREA)
  # Camera highlights extend to ~80. A log curve retains radiance through
  # the mip chain. Add no grain or dark vignette to the sky.
  enc=np.log2(1.+np.maximum(0.,linear)*6.3)/9.1
  save(name+'.webp',enc,96)
 np.save(raw/'sky_linear.npy',cv.resize(col.astype('f'),(960,288),interpolation=cv.INTER_AREA))
def terrain():
 info,col,z=exr('horizon')
 ref=info['width'];j0=int(round(ref*.2109375));j1=int(round(ref*.27734375))
 mask=np.float32(z<17660)
 skyline=np.argmax(mask,axis=0).astype('f')
 top=skyline.min()
 print('crest',top,j0,j1,flush=True)
 if top<j0+5:raise ValueError('crest')
 z=z[j0:j1];a=mask[j0:j1]
 c=col[j0:j1].astype('f')
 a=gaussian_filter(a,(.63,.74),mode=('nearest','wrap'))
 # The first couple of samples above a ridge are the same pure sky as
 # outside the strip. Feather that narrow fringe, not the detailed ridge.
 t=np.clip((1.45*a+.37),0,1)
 margin=np.arange(j0,j1)[:,None]+.5-skyline[None,:]
 alpha=np.where(margin>-1.,1.,((margin+3.85)*.35).clip(0.,1.)*t)
 enc=np.power(c.clip(0.,2.85)/2.85,.469)
 level=np.concatenate([enc,alpha[:,:,None]],axis=2)
 for tag,w in [('far',8192),('far-s',4096)]:
  data=cv.resize(level,(w,round(w*(j1-j0)/ref)),interpolation=cv.INTER_AREA)
  save(tag+'.webp',data,93)
 y,x=np.indices(z.shape,dtype='f')
 distance=z.clip(121.,16800)
 # The image plane has discontinuities at the ridges. Smooth inverse
 # ranges as the observer will be no more than 150 metres from the origin.
 v=np.float32(z<17660)
 def gauss(p,sigma):return gaussian_filter(p,(sigma,sigma),mode=('nearest','wrap'))
 def kappa(s):return gauss(v/distance,s)/np.maximum(.0000001,gauss(v,s))
 inv=kappa(3.2);b=kappa(13.1);breathe=np.clip((inv-1/1442.)*470,0.,1.)
 inv=inv*(1.-breathe)+b*breathe
 nx=2048;ny=77
 across=np.arange(nx,dtype='f')*ref/nx
 bound=minimum_filter1d(skyline,13,mode='wrap')
 y0=gaussian_filter1d(bound,2.,mode='wrap')[np.rint(across).astype('i')]-5
 p=np.linspace(0.,1.,ny,dtype='f')[:,None]
 rows=y0*(1.-p)+(j1-3.)*p
 xx=np.broadcast_to(across,rows.shape)
 yy=np.maximum(y0+11.,rows)-j0
 rng=map_coordinates(inv,(yy,xx),order=1,mode='grid-wrap').clip(1/15100.,1/134.)
 hdr=struct.pack('<IIffff',nx,ny,j0/ref,j1/ref,float(info['origin'][2]),136.)
 # Delta code rows azimuthally. The seam is repeated by the runtime.
 data=np.stack([(rows-j0)/(j1-j0),np.minimum(1.,rng*136.)],axis=2)
 a=np.uint16(np.rint(data*65535.));a=np.diff(a,axis=1,prepend=np.zeros((ny,1,2),'uint16'))
 write_bin('ridges.bin',hdr+a.tobytes())
 print('ridges',(out/'ridges.bin').stat().st_size,'display',(out/'display.bin').stat().st_size,flush=True)
if __name__=='__main__':
 lut();sky();terrain()

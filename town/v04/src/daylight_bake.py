"""Python interface to the multi-threaded static daylight integrator."""
import ctypes as ct,json,math,time,os
from pathlib import Path
import numpy as np
D=Path(__file__).resolve().parent;W=D.parents[2]/'work/v4';raw=W/'raw'
F=ct.c_float;P=ct.c_void_p;I=ct.c_int
def func(n,args,res=None):
 f=getattr(backend,'bake_'+n);f.argtypes=args;f.restype=res;return f
backend=ct.CDLL(os.getenv('ILLUMINATOR',str(W/'libdaylight.dylib')))
build=func('open',[ct.c_char_p,I],P)
destroy=func('close',[P])
lookup=func('key',[P,I],I)
sample=func('probe',[P,I,P,P,I,I,I])
floor=func('floor',[P,I,P,P,I,I,I,I])
ambient=func('ambient',[P,I,I,P,P,P,I,F,I])
reflection=func('reflect',[P,I,P,P,P,I,I])
def coords(a):return np.ascontiguousarray(a,'f').reshape(-1,3)
def check(data):
 if not np.isfinite(data).all() or data.min()<-1.e-6:raise ValueError(('irradiance',np.nanmin(data),np.nanmax(data)))
 return data
class Light:
 def __init__(self,threads=None):
  self.workers=int(threads or os.getenv('JOBS','4'))
  t=time.perf_counter()
  self.world=build(os.fsencode(raw/'geometry.rtc'),self.workers)
  if not self.world:raise RuntimeError('initialization')
  print('BVH ready in %.2f s'% (time.perf_counter()-t),self.workers,'threads',flush=True)
 def __enter__(self):return self
 def __exit__(self,*args):destroy(self.world);self.world=None
 def probes(self,pos,n=128,seed=0):
  a=coords(pos);dst=np.empty((len(a),6,3),'f')
  sample(self.world,len(a),a.ctypes.data,dst.ctypes.data,n,seed,self.workers)
  return check(dst)
 def irradiance(self,pos,n=32,nd=36,seed=0):
  a=coords(pos);dst=np.empty((len(a),4),'f')
  floor(self.world,len(a),a.ctypes.data,dst.ctypes.data,n,nd,seed,self.workers)
  return check(dst)
 def accessibility(self,model,pos,normals,n=27,radius=.35):
  index=lookup(self.world,model)
  if index<0:return np.ones(len(pos),'f')
  a=coords(pos);b=coords(normals);assert a.shape==b.shape
  dst=np.empty(len(a),'f')
  ambient(self.world,index,len(a),a.ctypes.data,b.ctypes.data,dst.ctypes.data,n,radius,self.workers)
  return check(dst)
 def reflected(self,pos,dirs,n=4):
  a=coords(pos);b=coords(dirs);assert a.shape==b.shape
  dst=np.empty((len(a),3),'f')
  reflection(self.world,len(a),a.ctypes.data,b.ctypes.data,dst.ctypes.data,n,self.workers)
  return check(dst)
if __name__=='__main__':
 with Light() as light:
  landmarks=[[6,18,1.62],[-34,52,1.37],[-26.3,57.61,1.63],[-51.,18.,1.74],[-94.,1.5,1.6],[0,20,55]]
  for pt,q in zip(landmarks,light.probes(landmarks,256)):
   print(pt,'faces',q.mean(axis=1).round(3),'up',q[4].round(3),flush=True)
  a=np.linspace(-69,69,91);y,x=np.meshgrid(a,a);p=np.stack([x,y,np.full_like(x,1.625)],axis=2)
  kw=light.probes(p,13)
  t=time.perf_counter();res=light.probes(p,192)
  print('probes',len(res),'time',time.perf_counter()-t,'range',np.percentile(res,[0,10,50,90,98,99.95,100]),flush=True)
  p[:,:,2]=.029
  t=time.perf_counter();s=light.irradiance(p,64,36)
  print('floor',len(s),'time',time.perf_counter()-t,'range',np.percentile(s[:,:3],[.1,10,50,90,99.99]),'coverage',np.mean(s[:,3]),flush=True)
  x=np.load(raw/'0001.npz');k=x['t'].ravel()[:3000];l=x['c'].ravel()[:3000]
  print('prototype AO',np.percentile(light.accessibility(1,x['v'][k],x['n'][l]),[0,10,25,50,75,100]))

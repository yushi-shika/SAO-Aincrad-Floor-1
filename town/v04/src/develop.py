"""Short symmetric integration of the native frames within a camera take.
Generate only requested frames and retain sixteen bits until encoding.
Build temporal.cpp as a shared library before running. No frame is interpolated.
"""
from pathlib import Path
import numpy as np,cv2,ctypes as ct,os,sys,time,math,json
import route
W=Path(__file__).resolve().parents[3]/'work/v4'
lib=ct.CDLL(os.getenv('ESTIMATOR',str(W/'libtemporal.dylib')))
integrate=lib.integrate;ptr=ct.c_void_p
integrate.argtypes=[ptr,ptr,ptr,ptr]+[ct.c_int]*5+[ct.c_float]*3
integrate.restype=None
T=int(os.getenv('WORKERS','4'));cv2.setNumThreads(T)
def gray(img):
 h,w=img.shape[:2]
 return cv2.convertScaleAbs(cv2.cvtColor(cv2.resize(img,(w//2,h//2),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2GRAY),alpha=1./257.)
def solve(a,b):
 if os.getenv('FLOW','dis')=='fb':
  return cv2.calcOpticalFlowFarneback(a,b,None,.5,5,17,4,5,1.21,0)
 solver=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
 solver.setFinestScale(0);solver.setGradientDescentIterations(14);solver.setVariationalRefinementIterations(4)
 return solver.calc(a,b,None)
def pointers(rows):
 return (ptr*len(rows))(*[row.ctypes.data for row in rows])
def integrate_take(inp,out,target,fn,allframes):
 buf={};g={};flows={};elapsed=[];lo=allframes[0];hi=allframes[-1]
 profile=json.loads(os.getenv('DENOISE','{}')).get(target,{})
 blend=float(profile.get('blend',os.getenv('BLEND',1.)))
 sigma=float(profile.get('tuning',os.getenv('TUNING',1.)))
 gate=float(profile.get('gate',os.getenv('GATE',.058)))
 r=int(profile.get('radius',os.getenv('RADIUS',2)))
 for f in fn:
  t=time.perf_counter();final=out/f'{f:05d}.png'
  if os.getenv('RESUME')=='1' and final.exists():continue
  ns=list(range(max(lo,f-r),min(hi,f+r)+1))
  if any(not (inp/f'{j:05d}.png').is_file() for j in ns):raise FileNotFoundError(ns)
  for j in list(buf):
   if j not in ns:del buf[j],g[j]
  for j in list(flows):
   if j not in ns[:-1]:del flows[j]
  for j in ns:
   if j in buf:continue
   frame=cv2.imread(str(inp/f'{j:05d}.png'),-1)
   assert frame.dtype==np.uint16 and frame.shape[2]==3 and frame.flags.c_contiguous
   buf[j]=frame;g[j]=gray(frame)
  for j in ns[:-1]:
   if j not in flows:flows[j]=(solve(g[j],g[j+1]),solve(g[j+1],g[j]))
  h,w=buf[f].shape[:2];assert h%2==0 and w%2==0
  result=np.empty_like(buf[f]);imgs=pointers([buf[j] for j in ns])
  nexts=pointers([flows[j][0] for j in ns[:-1]])
  prevs=pointers([flows[j][1] for j in ns[:-1]])
  integrate(result.ctypes.data,imgs,nexts,prevs,w,h,len(ns),ns.index(f),T,blend,sigma,gate)
  temp=final.with_name('.tmp-'+final.name)
  assert cv2.imwrite(str(temp),result,[cv2.IMWRITE_PNG_COMPRESSION,int(os.getenv('COMPRESSION','1'))])
  temp.replace(final);elapsed.append(time.perf_counter()-t)
  print(target,f,'s',round(elapsed[-1],3),'avg',round(sum(elapsed)/len(elapsed),3),flush=True)
def develop(inp,out):
 out.mkdir(parents=True,exist_ok=True)
 group={}
 for f in sorted(inp.glob('[0-9]*.png')):
  k=int(f.stem);seg=route.from_frame(k)[0]
  group.setdefault(seg['id'],[]).append(k)
 for name,frames in group.items():
  take=route.find(name)
  choose=[n for n in frames if int(os.getenv('FROM','1'))<=n<=int(os.getenv('TO','1050'))]
  if not choose:continue
  if os.getenv('FULL')=='1':frames=list(range(take['start'],take['end']+1))
  integrate_take(inp,out,name,choose,frames)
if __name__=='__main__':develop(Path(sys.argv[1]),Path(sys.argv[2]))

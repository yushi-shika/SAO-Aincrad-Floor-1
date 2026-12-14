"""Generate relief and absorption maps for the lamina and corolla shaders.
Each uses its natural UV coordinates, from petiole to tip or claw to edge.
Call with a separate Python installation that includes NumPy and OpenCV.
"""
from pathlib import Path
import numpy as np
import cv2
D=Path(__file__).resolve().parents[3]/'work/v4/library/lamina'
D.mkdir(exist_ok=True,parents=True)
def noise(r,n,x,y=None):
 return cv2.resize(r.normal(size=(y or x,x)).astype('f'),(n,n),interpolation=cv2.INTER_CUBIC)
def maps(kind,n=1536):
 r=np.random.default_rng(773431+int(kind=='petal'));cv2.setNumThreads(2)
 v,u=np.mgrid[0:n,0:n].astype('f')/(n-1)
 s=np.abs(u-.5)*2;angle=2*np.pi
 low=noise(r,n,5,8);mid=noise(r,n,23,36);small=noise(r,n,137,156);fine=noise(r,n,622,736)
 # Warp the distal ends of veins so that the finest lines meander together.
 def unsteady():
  return .0043*noise(r,n,6,12)+.0025*noise(r,n,15,20)+.00131*noise(r,n,46,51)+.00074*noise(r,n,96,108)+.00042*noise(r,n,241,242)
 du=unsteady();dv=unsteady()
 prim=np.zeros_like(s);net=np.zeros_like(s);wedges=np.zeros_like(s)
 def segment(mask,points,density,thick):
  pts=np.asarray(points,'f')*n
  cv2.polylines(mask,[np.int32(pts)],False,float(density),thick)
 def warp(im):
  return cv2.remap(im,(u+du*np.minimum(s*4,1))*n,(v+dv*np.minimum(s*4,1))*n,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
 if kind=='leaf':
  for side in [-1,1]:
   for i in range(13):
    root=(i+r.uniform(.43,.77))/13.;finish=min(1.012,root+r.uniform(.154,.232))
    def pos(t):return (.5+side*.5*t,root+(finish-root)*(.38*t+.62*t**1.69))
    pts=[pos(t) for t in np.linspace(0,1,36)]
    segment(prim,pts,r.uniform(.75,1),3)
    for j in range(2):
     for k in range(2,14):
      a=r.uniform(k-.33,k+.27)/15
      x,y=pos(a);ex=x+side*r.uniform(.0147,.093);ey=y+(1 if j else -1)*r.uniform(.041,.075)
      segment(net,[(x,y),((x+ex)/2,(y+ey)/2+.006),(ex,ey)],r.uniform(.42,.93),1 if k%3 else 2)
  for i in range(10200):
   x,y=r.uniform(0,1,2)
   segment(net,[(x,y),(x+r.uniform(-.016,.016),y+r.uniform(-.017,.017))],r.uniform(.14,.43),1)
  def gaussian(img,l):return cv2.GaussianBlur(img,(0,0),l)
  lam=warp(prim);fibre=gaussian(lam,1.86)+.746*gaussian(lam,6.);veins=gaussian(warp(net),.94)
  spine=np.exp(-np.square((u-.5)/(.0019+.0062*(1.-v))))
  dist=np.abs(np.sin(angle*5.7*(v+dv-.132*s)))
  blister=np.maximum(.0,dist-.312)*(.48+.52*s)*v
  stain=low*.043+mid*.045+small*.016+fine*.013
  thickness=.59+stain+blister*.051
  color=np.stack([thickness-.05,thickness+.013,thickness-.071],axis=-1)
  ribs=spine+.568*fibre+.43*veins
  color+=ribs[:,:,None]*np.float32([.45,.343,.17])
  margin=np.clip((s-.932+mid*.033+small*.007)*11.,0.,1.)
  age=np.clip((.52*low+.342*mid+.22*small-1.004)*3,0,1)
  spot=np.clip((.315*mid+.6*small+.13*fine-1.09)*2.64,0,1)
  color+=(.473*age+.733*spot+.417*margin)[:,:,None]*np.float32([.387,.065,-.153])
  bump=.26+blister*.13+mid*.024+small*.023+fine*.017+.447*spine+.257*fibre+.148*veins-.042*spot
  rough=.34+stain*.97+fibre*.093+spine*.103+age*.066+spot*.088
 else:
  # Fan and dividing capillaries, terminating before the very lip.
  for i in range(59):
   j0=(i+r.uniform(-.45,.45))/59;phi=r.uniform(-np.pi,np.pi)
   def stalk(t):return (j0+(j0-.5)*(.031*t+.018*np.sin(t*4.7+phi))+.009*np.sin(6*t+phi),t)
   t0=r.uniform(.691,.995)
   pts=[stalk(t) for t in np.linspace(.006,t0,29)]
   segment(prim,pts,r.uniform(.51,.92),r.choice([1,2,2,3]).item())
   for j in range(16):
    t=r.uniform(.0,t0);x,y=stalk(t)
    off=r.uniform(.004,.035)*(-1 if j%2 else 1);reach=r.uniform(.048,.251)
    segment(net,[(x,y),(x+.692*off,y+.407*reach),(x+off,y+reach)],r.uniform(.44,.98),1)
  prim=cv2.GaussianBlur(warp(prim),(0,0),1.33)
  net=cv2.GaussianBlur(warp(net),(0,0),.734)
  grooves=warp(noise(r,n,114,6))
  fibres=warp(noise(r,n,613,19))
  thinner=warp(noise(r,n,28,7))
  grain=noise(r,n,n,n)
  wave=.051*low+.023*mid+.028*grooves+.014*fibres+.019*thinner+.012*small+.013*fine+.01*grain
  tone=np.clip(.685+wave+.128*prim+.11*net,0,1.)
  edge=np.clip((v-.981+.008*mid-.009*small)*38,0,1.)
  tip=np.clip((v-.834+wave*.91)*5.,0.,1.)
  color=np.stack([tone+.011+.014*edge,tone+.129*tip+.037*low,tone+.1*tip+.013*low],axis=-1)
  color+=np.clip((.187*mid+.303*small+.105*fine-.724)*4.3,0,1)[:,:,None]*np.float32([.029,-.235,-.24])
  bump=.41+.056*thinner+.025*small+.044*grooves+.037*fibres+.151*prim+.143*net+.022*fine+.022*grain
  rough=.461+wave+.114*net+.07*prim-.061*tip+.021*low
 # Non-colour maps. Preserve the shadow side of each rib in the height field.
 for tag,img in [('tone',color),('micro',np.stack([bump,rough,v],axis=-1))]:
  data=np.clip(255.*img[::-1,:,::-1]+.5,0,255).astype(np.uint8)
  assert cv2.imwrite(str(D/f'{kind}_{tag}.png'),data,[cv2.IMWRITE_PNG_COMPRESSION,5])
 print(kind,n)
if __name__=='__main__':maps('leaf');maps('petal')

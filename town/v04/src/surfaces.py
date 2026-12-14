"""Build PBR inputs (opaque, cutout and roughness), retaining independent geometry UVs."""
import sys,os,math,json,hashlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import OpenEXR,numpy as np,cv2 as cv
from PIL import Image
D=Path(__file__).resolve().parents[1]
W=D.parents[1]/'work/v4'
L=W/'library';L.mkdir(exist_ok=True)
cv.setNumThreads(1)
def read(file):
 if file.suffix=='.exr':
  ch=OpenEXR.File(str(file)).channels()
  pix=next(iter(ch.values())).pixels
  a=np.uint8(np.clip(pix.astype('f')*255.+.5,0,255))
 else:a=np.asarray(Image.open(file).convert('RGB'))
 return a
def write(file,a,q=95):
 if file.suffix=='.png':Image.fromarray(a).save(file,compress_level=3)
 else:Image.fromarray(a).save(file,quality=q,subsampling=0)
def resize(a,n):
 return cv.resize(a,(n,n),interpolation=cv.INTER_AREA if len(a)>n else cv.INTER_LINEAR)
def create(asset):
 d=asset/'textures';key=asset.name
 if not d.is_dir():return
 for original in sorted(d.glob('*_diff_*')):
  k=original.name.split('_diff_')[0];rg=L/k;rg.mkdir(exist_ok=True)
  if (rg/'complete').exists():continue
  def channel(token):
   file=next(d.glob(k+'_'+token+'_*'),None)
   return read(file) if file else None
  alpha=channel('alpha')
  if alpha is None:alpha=channel('opacity')
  n=channel('nor_gl');rough=channel('rough')
  rgb=read(original).copy();size=2048 if key.startswith(('fir_tree','pine_tree','shrub','tree_small','flower','bark','periwinkle','monastery','jacaranda','wicker','woven','large','white_','old_','sandstone','wood_table','worn_','stone_tiles','grass_','fern','roof')) else 1024
  if alpha is not None:
   if alpha.ndim==3:alpha=alpha[:,:,0]
   # Extend colour through transparent texels so minification preserves edges.
   mask=(alpha>64);di,lab=cv.distanceTransformWithLabels(np.uint8(~mask),cv.DIST_L2,3,labelType=cv.DIST_LABEL_PIXEL)
   fix=(~mask)&(di<=62);rgb[fix]=rgb[mask][lab[fix]-1]
   write(rg/'alpha.png',resize(alpha,size))
  write(rg/'colour.jpg',resize(rgb,size),94)
  if n is not None:write(rg/'normal.jpg',resize(n[:,:,:3],size),95)
  if rough is not None:
   if rough.ndim==3:rough=rough[:,:,0]
   write(rg/'rough.jpg',resize(rough,min(size,1024)),91)
  (rg/'complete').write_text(original.name)
  print(k,flush=True)
if __name__=='__main__':
 with ThreadPoolExecutor(max_workers=4) as pool:list(pool.map(create,sorted((W/'assets').iterdir())))

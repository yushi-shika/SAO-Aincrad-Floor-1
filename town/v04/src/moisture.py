"""Compress the non-tiling rain field, preserving the same intersections
between the paving joints and the leading edge of a puddle in both versions.
"""
import os,OpenEXR,cv2 as cv
from PIL import Image
from pathlib import Path
import numpy as np
W=Path(__file__).resolve().parents[3]/'work/v4'
out=W/'district/world'
cv.setNumThreads(3)
a=OpenEXR.File(str(W/'raw/rain.exr')).channels()['RGB'].pixels[::-1].astype('f')
Y,X=np.ogrid[-75.2+.0375:140.8:.075,-129.6+.0375:129.6:.075]
plot=(X*X+Y*Y)<73.2**2
plot|=(np.abs(Y)<15.)&(np.abs(X)<124.)
plot|=(np.abs(X)<24.)&(Y>60.)
plot|=(np.abs(X)<29.)&(Y<0.)
mask=a[:,:,0]+.119*(a[:,:,1]-.5)
gray=np.where(plot,np.clip(.5+3.713*(mask-.5),0,1),.5)
for scale,suffix,quality in [(1,'',83),(.5,'-s',71)]:
 p=out/('rain'+suffix+'.webp')
 small=cv.resize(gray,None,fx=scale,fy=scale,interpolation=cv.INTER_AREA)
 q=np.rint(small*255).astype('B')
 Image.fromarray(q).save(p,quality=quality,method=5)
 restored=cv.imread(str(p),0)
 e=np.abs((restored.astype('f')-q)/255./3.713)
 print(p.name,p.stat().st_size, np.percentile(e,[50,90,95,99,100]).round(4))


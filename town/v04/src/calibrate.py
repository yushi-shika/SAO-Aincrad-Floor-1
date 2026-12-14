"""Sample Blender's display transform on a log-encoded linear RGB lattice."""
from pathlib import Path
import bpy as b,numpy as np,os
D=Path(__file__).resolve().parent;W=D.parents[2]/'work/v4'
S=b.context.scene;R=S.render
n=int(os.getenv('LATTICE','56'))
R.dither_intensity=0.;R.image_settings.file_format='PNG';R.image_settings.color_mode='RGB';R.image_settings.color_depth='16'
S.view_settings.view_transform='AgX';S.view_settings.look='None';S.view_settings.exposure=.339;S.view_settings.gamma=1.
grid=b.data.images.new('Display check',n*n,n,float_buffer=True,alpha=True)
x=(2.**(np.linspace(0.,12.,n,dtype='f'))-1.)/96.
p=np.ones((n,n,n,4),dtype='f')
p[:,:,:,2],p[:,:,:,1],p[:,:,:,0]=np.meshgrid(x,x,x,indexing='ij')
grid.pixels.foreach_set(p.reshape(-1));grid.update()
grid.save_render(str(W/'raw'/'calibration.png'),scene=S)
print(S.view_settings.view_transform,S.view_settings.look,S.view_settings.exposure,grid.colorspace_settings.name,n)

"""Directional incident radiance for the compact wet-surface shader.

The walk and this transport cache share metre coordinates. A tile contains
the square, the north/west/east streets and a close cell for each basin.
A second dimension encodes azimuth and elevation, with 24 azimuths per row.
"""
import time, math, os
from pathlib import Path
import numpy as np
from daylight_bake import Light,W
from irradiance import tex

side,rows,azimuths=104,160,24

def sites():
    j,i=np.indices((rows,side),dtype='f')
    u=i+.5; v=j+.5
    x=(u-52)*1.5; y=(v-52)*1.5
    z=x*0+.038; width=x*0+1.
    live=(x*x+y*y<75.5**2)|(abs(x)<22.)|(abs(y)<14.)
    north=slice(104,120)
    x[north]=(v[north]-112.)*2.25
    y[north]=65.+u[north]*1.54
    live[north]=True
    for base,step in [(120,-1.31),(132,1.66)]:
        region=slice(base,base+12)
        x[region]=math.copysign(65.,step)+u[region]*step
        y[region]=(v[region]-base-6.)*2.1
        live[region]=True
    for k in range(4):
        region=(slice(144,160),slice(16*k,16*k+16))
        x[region]=math.copysign(12.85/math.sqrt(2),1 if k&1 else -1)+(u[region]-16*k-8.)*.21
        y[region]=math.copysign(12.85/math.sqrt(2),1 if k&2 else -1)+(v[region]-152.)*.21
        live[region]=True;z[region]=.745;width[region]=.121
    live[144:,64:]=False
    return np.stack([x,y,z],axis=2)[live],width[live],live

def sample(rays):
    pos,width,live=sites()
    rng=np.random.default_rng(1295)
    grid=np.zeros((4,azimuths,rows,side,3),'f')
    t=time.monotonic()
    with Light(int(os.environ.get('JOBS','6'))) as light:
        n=len(pos)
        for band in range(4):
            for heading in range(azimuths):
                jitter=rng.random((n,rays,4),dtype='f')-.5
                p=np.repeat(pos,rays,axis=0)
                p[:,:2]+=(width[:,None,None]*jitter[:,:,:2]*.975).reshape(-1,2)
                angle=(jitter[:,:,2]*.894+heading)*(math.tau/azimuths)
                rise=np.square(.226+.192*(band+.785*jitter[:,:,3]))
                horizontal=np.sqrt(1.-rise*rise)
                d=np.stack((horizontal*np.cos(angle),horizontal*np.sin(angle),rise),axis=2)
                light_in=light.reflected(p,d,1).reshape(n,rays,3)
                grid[band,heading,live]=light_in.mean(axis=1)
            print('angular band',band,'elapsed',round(time.monotonic()-t,1),flush=True)
    # Adjacent charts have gutters for bilinear sampling. Only cells
    # unused by any street are blank. Fill their immediate neighbours.
    for shift in [1,-1]:
        for axis in [2,3]:
            take=(~live)&np.roll(live,shift,axis=axis-2)
            grid[:,:,take]=np.roll(grid,shift,axis=axis)[:,:,take]
            live[take]=True
    return grid

def write(cache,q):
    val=np.load(cache,allow_pickle=False)
    assert val.shape==(4,azimuths,rows,side,3) and np.isfinite(val).all()
    # Avoid unstable fluctuations at the width of an angular texel.
    val=.798*val+.101*(np.roll(val,1,axis=1)+np.roll(val,-1,axis=1))
    packed=np.log2(1.+12.*np.clip(val,0.,4.46))/5.77
    atlas=packed.reshape(8,12,rows,side,3).transpose(0,2,1,3,4)
    tex('rain-light.webp',atlas.reshape(rows*8,side*12,3),q)

if __name__=='__main__':
    cache=Path(os.getenv('RAIN_CACHE',str(W/'rainlight.npy')))
    if not cache.is_file():
        data=sample(int(os.environ.get('RAYS','14')))
        with cache.open('xb') as f:np.save(f,data,allow_pickle=False)
    write(cache,int(os.environ.get('Q','82')))

"""Cut the early moving studies without retiming or synthetic in-betweens."""
from pathlib import Path
import sys,subprocess,math,os,json
from functools import lru_cache
import numpy as np,cv2 as cv
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
from scipy.io import wavfile
import route
D=Path(__file__).resolve().parents[1]
W=D.parents[1]/'work/v4'
cut=W/'cut';canvas=(1152,576)
film=D/'film';rate=48000
cv.setNumThreads(2)
def levels(paths,target):
 # Return counts, exposure and scene contrast as a check on each actual take.
 src=np.asarray([cv.resize(cv.imread(str(f),cv.IMREAD_GRAYSCALE),(144,72),interpolation=cv.INTER_AREA) for f in paths],dtype='f')
 rms=np.std(src,axis=(1,2));diff=np.mean(np.abs(np.diff(src,axis=0)),axis=(1,2))
 if np.min(diff)<.011:raise ValueError('stalled exposure in '+target)
 print(target,len(src),'adjacent MAE',np.round([np.min(diff),np.median(diff),np.max(diff)],2),'contrast',round(float(np.mean(rms)),2),flush=True)
ranges={'arch':(55,78),'street':(522,552),'glint':(690,725),'birds':(160,186),'city':(954,995),'gallery':(248,280),'rose':(344,378),'fruit':(438,463),'water':(615,648),'clock':(796,837)}
def scenes(name):
 if name=='preview':return ['arch','street','glint']
 if name=='walk':return ['arch','street']
 if name=='reel':return ['arch','street','birds','glint','city']
 if name=='teaser':return ['arch','birds','gallery','rose','fruit','street','water','glint','clock','city']
 raise ValueError(name)
def clips(name):
 total=0;shots=[]
 for s in scenes(name):
  a,b=ranges[s]
  folder=W/'qa/extended' if s=='arch' else cut/'clean'
  paths=[folder/f'{f:05d}.png' for f in range(a,b+1)]
  assert all(f.exists() for f in paths),s
  levels(paths,s)
  shots.append((s,a,total,paths));total+=len(paths)
 return shots,total
def filter_(x,lo,hi):
 return sosfilt(butter(2,[lo,hi],btype='bandpass',fs=rate,output='sos'),x,axis=0).astype('f')
@lru_cache()
def source(ident):
 src=W/'sound'/f'{ident}.mp3'
 assert json.loads(src.with_suffix('.json').read_text())['license']=='CC0'
 pcm=subprocess.check_output(['ffmpeg','-v','error','-nostdin','-i',str(src),'-ar',str(rate),'-ac','2','-f','f32le','-'])
 return np.frombuffer(pcm,'f').copy().reshape(-1,2)
def norm(a,target):
 return a*(10**(target/20)/max(np.std(a),1e-6))
def pan(x,p):
 mono=x.mean(axis=1)
 return mono[:,None]*np.sqrt([1.-p,1.+p])
def reverb(x,seed,decay=.83):
 r=np.random.default_rng(seed);x=np.ascontiguousarray(x)
 delay=round(rate*(decay+.02));u=np.arange(delay)/rate
 tone=np.exp(-u*6.91/decay)*np.minimum(1.,u*33)
 c=r.standard_normal((delay,2))*tone[:,None];c[:int(rate*.021)]=0
 c=filter_(c,147,5840);c/=np.sqrt(np.sum(c*c,axis=0))
 for i,(t,a,p) in enumerate([(.023,.47,.28),(.038,.34,-.31),(.074,.371,.58),(.097,.148,-.65),(.143,.12,.07)]):
  c[round(rate*t)]+=np.sqrt([1-p,1+p])*a
 return fftconvolve(x,c,axes=0)[:len(x)]
def effects(name,shots,n,tail=0):
 rng=np.random.default_rng(1852)
 N=(n+tail)*2000; t=np.arange(N,dtype='f')/rate
 out=np.zeros((N,2),'f');direct=out.copy();ref=set()
 def get(k):ref.add(k);return source(k)
 def part(k,at):
  x=get(k);i=round(at*rate);assert len(x)-i>=N,k
  return x[i:i+N]
 def blur(u):x=u.clip(0.,1.);return x*x*(3.-2.*x)
 def db(y):return 10**(y/20.)
 def gain(a,b,w=.21):
  ret=blur((t-(a-w))/(w*2)) if a>.01 else 1.
  end=1.-blur((t-(b-w))/(w*2)) if b<n/24.-.01 else 1.
  return ret*end
 def add(seg,start):
  i=round(start*rate);lo,hi=max(0,i),min(N,i+len(seg))
  if hi>lo:direct[lo:hi]+=seg[lo-i:hi-i]
 def pick(k,sec,duration):
  x=get(k);i=round(sec*rate);d=x[i:i+round(duration*rate)].copy()
  fade=round(.015*rate);d[:fade]*=np.linspace(0,1,fade)[:,None];d[-fade:]*=np.linspace(1,0,fade)[:,None]
  return d
 square=norm(filter_(part(861594,15.13),151.,2041.),0.)
 far=part(861594,.65)[:,::-1];far=norm(filter_(far,230,1244),0.)
 stream=norm(filter_(part(863058,9.781),82.,12972.),0.)
 pool=norm(filter_(part(863058,26.126)[:,::-1],164.,6431.),0.)
 wind=np.ones((N,2),'f')
 for k,a,l,h in [(0,-34,46,267),(1,-43,438,2510),(2,-50,3351,8916)]:
  air=filter_(rng.standard_normal(out.shape),l,h)
  ripples=1.+.086*np.sin(t*3.83-k)+.159*np.sin(1.215*t+.612*k)
  out+=norm(air,a)*ripples[:,None]
 world=json.loads((W/'raw/set.json').read_text())
 walkers=[o for m in world['objects'] if m['type']=='C01' for o in m['places'] if o['props'].get('role')=='walk']
 for k,(s,frame,f0,paths) in enumerate(shots):
  a=f0/24;b=a+len(paths)/24.;g=gain(a,b)
  voice=dict(arch=-30,street=-35,glint=-34,birds=-34,city=-38,gallery=-28,fruit=-26,rose=-34,water=-38,clock=-39)[s]
  water=dict(arch=-33,street=-42,glint=-22.5,birds=-31,city=-41,gallery=-37,fruit=-36,rose=-37,water=-23.5,clock=-35)[s]
  out+=(.76*square+.5*far)*db(voice)*g[:,None]
  out+=(stream+.497*pool)*db(water)*g[:,None]
  # Individual heel landings from each signed path and each pose clock.
  if s not in ('arch','street','birds','gallery','fruit'):continue
  for j,o in enumerate(walkers):
   q=o['props'];t0=(frame-1)/24.;start=t0-.127
   x,y,z,h=q['bind'];ang=math.atan2(y,x);r=math.hypot(x,y)
   beat=q['beat'];offset=q['offset']/math.tau;phase=math.ceil(2*(start/beat+offset))
   for i in range(phase,phase+10):
    actual=(.5*i-offset)*beat
    at=a+(actual-t0)
    if at>b+.02:break
    if q.get('roadwalk'):xp,yp=x+q['roadwalk'][0]*q['pace']*actual,y
    else:xp,yp=r*math.cos(ang+q['pace']*actual/r),r*math.sin(ang+q['pace']*actual/r)
    pose=route.from_frame(min(frame+len(paths)-1,max(frame,actual*24+1)))[1]
    dx,dy=xp-pose[0],yp-pose[1];d=math.sqrt(dx*dx+dy*dy+pose[2]**2)
    if d>13.:continue
    theta=math.atan2(dx,dy)-math.radians(pose[3])
    stereo=.8*math.sin(theta)
    cycle=[.29,.78,1.3,1.82,2.33,3.87,4.40,4.95,5.91]
    step=pick(462179,cycle[(i+3*j)%len(cycle)]-.077,.416)
    step=resample_poly(step,100,int(rng.uniform(89,111)),axis=0)
    step=filter_(step,72,7000/(1+d*.086))
    amp=-17.5-18*math.log10(max(1.,d*.50))+rng.uniform(-1.6,.93)
    contact=at-.059+d/343
    signal=pan(norm(step,amp),stereo)
    local=contact+np.arange(len(signal))/rate
    edge=blur((local-a+.07)/.11)*blur((b+.13-local)/.16)
    add(signal*edge[:,None],contact)
  if s=='birds' and (W/'sound/826345.mp3').exists():
   coo=filter_(pick(826345,1.67,1.616),255,1703);add(norm(coo,-35),a-.14)
 if 'clock' in [s for s,*_ in shots]:
  for s,f,st,p in shots:
   if s!='clock':continue
   at=(st-(f-1))/24.+33
   if at<0:continue
   u=np.arange(round(rate*6.))/rate
   for pitch,power,decay in [(197.,.37,3.85),(394.33,.69,2.86),(470.72,.45,1.86),(582.8,.154,1.49),(793.3,.74,1.88),(1182.62,.29,1.29),(1710.41,.162,.81),(2226.37,.155,.73),(2811.15,.076,.29),(3293.94,.073,.21)]:
    ton=power*np.exp(-u*2.18/decay)*np.minimum(1.,u/.008)
    rhythm=.9*np.sin(2*math.pi*pitch*u+rng.uniform(0,6.28))+.37*np.sin(2*math.pi*pitch*1.00123*u)
    add(.141*pan(np.repeat((ton*rhythm)[:,None],2,axis=1),-.18),at+.037)
 out+=direct+.267*reverb(direct,213,.92)+.118*reverb(direct,563,1.851)
 out*=blur(t/.134)[:,None]*blur((min(N/rate,n/24.+1.13)-t)/(.30 if not tail else 1.243))[:,None]
 x=norm(out,-23.6)
 x=np.tanh(x*.97)*.857
 dest=cut/(name+'.wav');wavfile.write(dest,rate,np.float32(x))
 print('mix',dest,sorted(ref),'rms/peak',np.round(20*np.log10([np.std(x),np.max(np.abs(x))]),2))
 return dest,ref
def make(name,card=False):
 shots,n=clips(name);tail=66 if card else 0
 snd,ref=effects(name,shots,n,tail)
 credits='SWISSIMAGE ©swisstopo. EU-DEM, USGS, Mapzen. Audio CC0. See SOUND.txt.'
 lines=[]
 for key in sorted(ref):
  rec=json.loads((W/'sound'/f'{key}.json').read_text());lines.extend([rec['name'],rec['url']])
 title=dict(walk='Archway',preview='After Rain',reel='Early Scenes',teaser='Ten Scenes')[name]
 print('running time',n/24)
 target=(film/('02_'+name+'.mp4') if card else cut/(name+'.mp4'))
 if card:
  (film/('02_'+name+'.txt')).write_text('雨上がりの広場　試写版\n\n音響　CC0　Freesound\nhttps://creativecommons.org/publicdomain/zero/1.0/\n'+'\n'.join(lines)+'\n\n'+(D/'CREDITS.txt').read_text())
 # Keep the editing path at 16 bits until final conversion to Rec.709.
 args=['ffmpeg','-v','error','-nostdin','-y','-f','rawvideo','-pix_fmt','bgr48le','-s','1152x576','-framerate','24','-i','-','-i',str(snd),'-vf','scale=out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vcodec','libx264','-preset','medium','-crf',('15' if card else '18'),'-acodec','aac','-b:a','192k','-metadata','title=雨上がりの広場　'+title,'-metadata','comment='+credits.replace('SOUND.txt','02_'+name+'.txt'),'-movflags','+faststart',str(target)]
 p=subprocess.Popen(args,stdin=subprocess.PIPE)
 for s,frame,f0,paths in shots:
  for f in paths:
   a=cv.imread(str(f),-1);assert a.dtype==np.uint16
   if a.shape[:2]!=canvas[::-1]:a=cv.resize(a,canvas,interpolation=cv.INTER_AREA)
   p.stdin.write(a.tobytes())
 if tail:
  end=np.uint16(cv.imread(str(cut/'credit-1152.png')))*257
  for i in range(tail):p.stdin.write(end.tobytes())
 p.stdin.close()
 assert p.wait()==0
 print(target,target.stat().st_size,flush=True)
if __name__=='__main__':
 name=sys.argv[1];make(name)
 if name!='walk':make(name,True)

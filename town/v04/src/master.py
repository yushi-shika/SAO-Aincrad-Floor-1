"""Finish the native film one complete shot at a time. A change to any
corrected source invalidates that shot in every delivery specification."""
from pathlib import Path
import os,sys,subprocess,json,time,hashlib
import route
ROOT=Path(__file__).resolve().parents[3]
D=ROOT/'town/v04';W=ROOT/'work/v4';C=W/'cut';F=W/'corrected';DST=D/'film'
REELS=C/'reels';REELS.mkdir(exist_ok=True,parents=True)
FF=['ffmpeg','-nostdin','-hide_banner','-v','error','-y']
colour='-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv'.split()
outputs={
 'native':('04_Apres_la_pluie_4K.mp4',3840,'yuv420p10le','-c:v hevc_videotoolbox -profile:v main10 -tag:v hvc1 -g 36 -b:v 110M','320k'),
 'portable':('04_Apres_la_pluie_4K_web.mp4',3840,'yuv420p10le','-c:v libx265 -profile:v main10 -tag:v hvc1 -g 96 -preset medium -crf 15 -x265-params pools=4:frame-threads=2:log-level=error:aq-mode=3:vbv-maxrate=16600:vbv-bufsize=8600:vbv-init=0.62:keyint=96:open-gop=0','256k'),
 'hd':('04_Apres_la_pluie_HD.mp4',1920,'yuv420p','-c:v libx264 -preset fast -crf 15 -g 72 -threads 6','256k'),
 'small':('player.mp4',1152,'yuv420p','-c:v libx264 -preset fast -crf 19 -g 72 -threads 5 -maxrate 2350k -bufsize 3200k','144k')}
allcuts=route.sequence+[dict(id='credit',frames=72,start=1051,end=1122)]
def execute(ops):
 subprocess.run(FF+list(map(str,ops)),check=True)
def checked(path,n,width):
 t=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=nb_frames,avg_frame_rate,width,height,duration,pix_fmt','-of','json',str(path)]))['streams'][0]
 assert int(t['nb_frames'])==n and t['avg_frame_rate']=='24/1' and t['width']==width and t['height']==width//2 and abs(float(t['duration'])-n/24)<1e-4,t
 assert t['pix_fmt']==('yuv420p10le' if width==3840 else 'yuv420p')
def inputs(cut):
 if cut['id']=='credit':return [C/'credit-3840.png']
 return [F/f'{n:05}.png' for n in range(cut['start'],cut['end']+1)]
def part(fmt,cut):
 prefix=fmt+'-'+cut['id']
 dest=REELS/(prefix+'.mp4');meta=dest.with_suffix('.sha')
 frames=inputs(cut)
 if not all(f.exists() for f in frames):return
 name,w,pix,encoder,abr=outputs[fmt];n=cut['frames']
 spec=str([(f.stat().st_mtime_ns,f.stat().st_size) for f in frames])+str(outputs[fmt])+'1.0'
 key=hashlib.sha256(spec.encode()).hexdigest()
 if dest.exists() and meta.is_file() and meta.read_text()==key:return dest
 source=['-framerate',24,'-start_number',cut['start'],'-i',F/'%05d.png'] if cut['id']!='credit' else ['-loop',1,'-framerate',24,'-i',frames[0]]
 vf='scale=%s:%s:in_range=pc:out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=%s'%(w,w//2,pix)
 temp=REELS/(prefix+'.writing.mp4')
 start=time.monotonic()
 execute(['-threads',4]+source+['-frames:v',n,'-an','-filter_threads',4,'-vf',vf]+colour+encoder.split()+['-video_track_timescale',24000,temp])
 checked(temp,n,w)
 temp.replace(dest);meta.write_text(key)
 print(fmt,cut['id'],n,round(dest.stat().st_size/1.e6,2),'MB',round(time.monotonic()-start,2),'s',flush=True)
 return dest
def publish(fmt,reels):
 name,w,_,_,abr=outputs[fmt]
 f=REELS/(fmt+'.ffconcat')
 f.write_text('ffconcat version 1.0\n'+''.join("file '%s'\n"%p.name for p in reels))
 temp=REELS/('assembly-'+name)
 out=(C if fmt=='small' else DST)/name
 # Correct both the MP4 description and the encoded VUI. Recent versions
 # of the RGB -> YUV scale filter can reset transfer and primary tags.
 fmt_tag,tag=('hevc','hvc1') if w==3840 else ('h264','avc1')
 vui=fmt_tag+'_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0'
 execute(['-f','concat','-safe',1,'-i',f,'-i',DST/'soundtrack.wav',
  '-map','0:v:0','-map','1:a:0','-c:v','copy','-bsf:v',vui,
  '-c:a','aac','-b:a',abr,'-ar',48000,'-movflags','+faststart',
  '-video_track_timescale',24000,'-metadata','title=雨上がりの広場　Après la pluie',
  '-metadata','comment=SWISSIMAGE ©swisstopo. EU-DEM, USGS, Mapzen. See end credits and accompanying source list.',
  '-tag:v',tag]+colour+[temp])
 checked(temp,1122,w)
 meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
      '-of','json','-show_entries','stream=codec_tag_string,color_space,color_transfer,color_primaries,color_range',str(temp)]))['streams'][0]
 assert meta==dict(codec_tag_string=tag,color_space='bt709',color_transfer='bt709',color_primaries='bt709',color_range='tv'),meta
 subprocess.run([sys.executable,str(D/'src/inspect_cut.py'),str(temp),str(72)],check=True)
 temp.replace(out)
 print(out,out.stat().st_size,flush=True)
 if fmt=='small':
  execute(['-ss','0.7','-i',out,'-frames:v',1,'-q:v',2,C/'poster.jpg'])
  subprocess.run([sys.executable,str(W/'player.py'),'雨上がりの広場　全編 46.75秒　音声あり','film'],check=True)
 else:
  (DST/'04_CREDITS.txt').write_text((D/'CREDITS.txt').read_text().strip()+'\n\n'+(D/'src/sound-credits.txt').read_text())
if __name__=='__main__':
 for fmt in (sys.argv[1:] or list(outputs)):
  reels=[part(fmt,cut) for cut in allcuts]
  if all(reels):publish(fmt,reels)
  else:print(fmt,'assembled',sum(bool(r) for r in reels),'of',len(reels),flush=True)

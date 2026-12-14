"""Inspect the encoded delivery, including its timestamps, audio and order.
Retain a miniature sample grid outside the delivered files for quick checks."""
from pathlib import Path
import json,os,subprocess,sys
import numpy as np,cv2 as cv
import route
D=Path(__file__).resolve().parents[1];W=D.parents[1]/'work/v4'
def probe(path,stream='v:0'):
 s=subprocess.check_output(['ffprobe','-v','error','-select_streams',stream,'-show_entries','stream=width,height,codec_name,pix_fmt,avg_frame_rate,nb_frames,duration,sample_rate:packet=pts_time,duration_time','-of','json',str(path)])
 return json.loads(s)
def video(path,n,which='final',card=None):
 report=probe(path);v=report['streams'][0];p=report['packets']
 err=np.abs(np.arange(len(p))/24.-np.sort([float(pkt['pts_time']) for pkt in p]))
 assert err.max()<1.e-5 and n<=len(p),(len(p),n,err.max())
 if card is not None:assert n+card==len(p)
 assert v['avg_frame_rate']=='24/1' and v['width']==2*v['height']
 audio=probe(path,'a:0')['streams'][0];assert np.abs(float(audio['duration'])-len(p)/24.)<=.032,audio
 cmd=['ffmpeg','-nostdin','-v','error','-xerror','-i',str(path),'-vn','-f','null','-','-an','-vf','scale=384:192:flags=area:in_color_matrix=bt709','-pix_fmt','bgr24','-f','rawvideo','-']
 buf=subprocess.check_output(cmd)
 frames=np.frombuffer(buf,dtype='B').reshape(-1,192,384,3)
 assert len(frames)==len(p)
 if which=='final':segments=[(q['id'],q['frames']) for q in route.sequence]
 else:
  import rushes
  segments=[(k,rushes.ranges[k][1]-rushes.ranges[k][0]+1) for k in rushes.scenes(which)]
 offset=0;out=[]
 detail={}
 for take,count in segments:
  seq=frames[offset:offset+count]
  prev=seq[0];assert len(seq)==count
  lums=np.stack([cv.cvtColor(x,cv.COLOR_BGR2GRAY) for x in seq])
  change=np.mean(np.abs(np.diff(np.float32(lums),axis=0)),axis=(1,2))
  luminance=np.mean(lums,axis=(1,2))
  assert change.min()>.035,(take,'freeze')
  assert np.std(lums,axis=(1,2)).min()>5.,(take,'blank')
  s=dict(count=count,first=offset+1,mean=luminance.mean(),maxJump=float(abs(np.diff(luminance)).max()),motion=np.round(np.percentile(change,[0,50,100]),3).tolist())
  print(take,count,s['motion'],round(s['maxJump'],4),flush=True)
  out.append(seq[count//2]);detail[take]=s
  offset+=count
 assert offset==n
 f=W/'qa'/(path.stem+'-audit.jpg')
 if len(out)%2:out.append(frames[-1])
 cv.imwrite(str(f),np.vstack([np.column_stack(out[j:j+2]) for j in range(0,len(out),2)]),[cv.IMWRITE_JPEG_QUALITY,95])
 result=dict(width=v['width'],height=v['height'],frameRate=24,motion=n,total=len(p),duration=len(p)/24.,bytes=path.stat().st_size,audio=audio,video=v,detail=detail)
 print(path.name,n,len(p),v,audio)
 (W/'qa'/(path.stem+'-audit.json')).write_text(json.dumps(result,indent=2))
 return result
if __name__=='__main__':
 target=Path(sys.argv[1]);short='teaser' in target.name
 video(target,330 if short else 1050,'teaser' if short else 'final',int(sys.argv[2]) if len(sys.argv)>2 else None)

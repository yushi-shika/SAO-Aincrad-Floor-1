"""Inspect radiance and sun angle for different atmospheres, in scene-linear colour."""
from assets import get,base
import json,sys,math,numpy as np,cv2,os
from concurrent.futures import ThreadPoolExecutor
folder=base/'skies'
folder.mkdir(parents=True,exist_ok=True)
size=os.getenv('SIZE','1k')
ask=sys.argv[1:] or ('aristea_wreck citrus_orchard farm_field hilly_terrain_01 lonely_road_afternoon mpumalanga_veld qwantani_late_afternoon qwantani_afternoon syferfontein_18d_clear rustig_koppie table_mountain_1 table_mountain_2 kloppenheim_05 kloppenheim_07 quarry_01 drakensberg_solitary_mountain').split()
def inspect(key):
 nm=key+'_puresky';loc=folder/(key+'.json')
 get(loc,'https://api.polyhaven.com/files/'+nm);doc=json.loads(loc.read_text());r=doc['hdri'][size]['hdr']
 path=folder/(key+'_'+size+'.hdr')
 get(path,r['url'],r['md5'])
 im=cv2.imread(str(path),-1);h,w=im.shape[:2];v=im.mean(2);py,px=np.unravel_index(v.argmax(),v.shape)
 a=(.5-(px+.5)/w)*360;o=(.5-(py+.5)/h)*180
 avg=np.percentile(v[:h//2],[25,50,85,95,99,99.97])
 direct=(v*(v>avg[1]*26)).sum()*2*np.pi*np.pi*np.cos(np.radians(o))/(w*h)
 data=dict(direction=[a,o],radiance=avg.tolist(),sun=float(direct),component=im[py,px,::-1].tolist())
 (folder/(key+'_'+size+'.json')).write_text(json.dumps(data,indent=1))
 print(key,round(o,2),round(avg[1],3),round(direct,3),flush=True)
 if size!='1k':return
 im=np.roll(im[:h//2],int(w*.5-px),axis=1);q=im/(avg[1]*2.9)
 tone=np.uint8(255*(q/(1+q))**.46);tone=cv2.resize(tone,(510,130),interpolation=cv2.INTER_AREA)
 cv2.putText(tone,key+" %.1f / %.3f"%(o,direct),(10,21),cv2.FONT_HERSHEY_SIMPLEX,.48,(40,40,40),3,cv2.LINE_AA)
 cv2.putText(tone,key+" %.1f / %.3f"%(o,direct),(10,21),cv2.FONT_HERSHEY_SIMPLEX,.48,(255,255,255),1,cv2.LINE_AA)
 return tone
with ThreadPoolExecutor(max_workers=4) as pool:views=list(pool.map(inspect,ask))
if size=='1k' and len(views)%2==0:cv2.imwrite(str(folder/'index.jpg'),np.vstack([np.hstack(views[k:k+2]) for k in range(0,len(views),2)]))

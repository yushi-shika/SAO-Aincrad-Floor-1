"""The local articulated poses are independent of the renderer. Positions
and step lengths are normalised to the adult's height. Feet roll about the
ball and the heel. A small two-segment IK solver closes the legs and arms.
"""
import numpy as np, math
from pathlib import Path
from functools import lru_cache
from math import cos,sin,pi,sqrt
@lru_cache(maxsize=16)
def costume(name):
 path=Path(__file__).resolve().parents[3]/'work/v4/people/fitting'/(name+'.npz')
 with np.load(path) as data:r={k:data[k] for k in data.files}
 r['bones']={s:i for i,s in enumerate(r['label'])}
 r['ranges']={s:slice(i,k) for i,k,s in zip(r['starts'],[*r['starts'][1:],len(r['v'])],r['roles'])}
 return r
def rotation(x=.0,y=.0,z=.0):
 a,b,c,d,e,f=cos(x),sin(x),cos(y),sin(y),cos(z),sin(z)
 return np.array([[e*c,e*d*b-f*a,e*d*a+f*b],[f*c,f*d*b+e*a,f*d*a-e*b],[-d,c*b,c*a]],'f')
def unit(v):
 return v/(np.linalg.norm(v)+1.e-12)
def orient(u,v):
 u=unit(u);v=unit(v);x,y,z=np.cross(u,v);m=np.asarray([[0,-z,y],[z,0,-x],[-y,x,0]],'f')
 return np.eye(3,dtype='f')+m+m@m/(1.+np.dot(u,v)+1.e-9)
def hinge(A,B,C,base,tip,pole):
 d=C-B;e=B-A;l=np.linalg.norm(e);r=np.linalg.norm(d)
 v=tip-base;D=np.clip(np.linalg.norm(v),abs(r-l)+.0002,l+r-.000025)
 w=unit(v)
 axial=(D*D+l*l-r*r)/(2.*D);rad=sqrt(max(0.,l*l-axial*axial))
 f=unit(pole-w*(w@pole));mid=base+w*axial+f*rad
 shoulder=orient(e,mid-base)
 wrist=orient(shoulder@d,tip-mid)@shoulder
 return mid,shoulder,wrist
def footarc(u,stride):
 u=u%1.
 span=.586
 a=(u-span)/(1.-span)
 if u<span:offset=u-span*.5
 else:
  blend=a*a*(3.-2.*a)
  offset=(u-span*.5)-blend
 # Heel contact, midstance, heel lift, toe-off, then return under the pelvis.
 def phase(k):return min(1.,max(0.,k))
 heel=phase((u-.424)/.197);strike=phase((.116-u)/.116)
 pitch=-.167*strike*strike+.519*heel*heel
 lift=0.
 if u>span:
  pitch=.355*cos(a*pi)-.095*sin(2*pi*a)+.188*a
  lift=.033*max(.0,sin(pi*a))**1.28
 return offset*stride,lift,pitch
def adult(name,t,period,ratio=0.,role='wait',variant=0.,return_rig=False,blink=0.):
 parts=costume(name);idx=parts['bones'];V=parts['v'];W=parts['W'];joints=parts['J'];ranges=parts['ranges']
 mtx=np.zeros((len(idx),3,4),'f');u=t/(2.*pi);walking=abs(ratio)>.001
 seated=role in ['sit','talk','read','listen']
 walking_gown=name in ('wicker','jar','umbrella','damask','verger','linen')
 def j(k):return joints[idx[k]]
 def ob(k):return mtx[idx[k]]
 def at(k,p):return (ob(k)[:,:3]@p)+ob(k)[:,3]
 def put(k,center,rmat):
  a=ob(k);a[:,:3]=rmat;a[:,3]=center-rmat@j(k)
 def direction(k):return ob(k)[:,:3]
 def bone(k,parent,rot):put(k,at(parent,j(k)),direction(parent)@rot)
 pelvis=j('pelvis');ankle=j('foot_l');leg=pelvis[2]-ankle[2]
 warm=sin(t+.057);other=cos(t*2.+.816)
 tag=sum(map(ord,name));sgn=1. if tag%2 else -1.
 if walking:
  side=.0185*sin(t-.11);breathe=.0018*sin(t*2)
  turn=-.083*cos(t-.199)
  height=-.020-.0178*cos(2.*t-.316)
  tilt=.013*sin(t*2+.22)
  correction=.079*max(0.,abs(ratio)-.68)
  move=np.array([side,-.0042*sin(2*t),height-correction],'f')
  cant=.022*sin(t+.37)
 else:
  side=sgn*(.011+.003*sin(t));breathe=.0026*sin(t+.6)+.0011*cos(2.*t+.733)
  turn=.04*sgn+.014*cos(t+.717)
  tilt=.012*sin(t+1.783)
  move=np.array([side,.002*cos(t),-.0095+breathe*.43],'f')
  cant=.028*sgn
 if seated:
  lean=.171 if role=='talk' else .225 if role=='read' else .139+.052*sgn
  # Seat 526 mm above the base. Heel-ground contact is still solved in
  # the ankle frame. The ischial region is given its own support below.
  move[1]=.006+sin(t+.61)*.003
  move[2]=.362-pelvis[2]+.001*breathe
  cant=.012*sgn
  turn=(.11 if role=='talk' else -.106 if role=='listen' else .036*sgn)+.016*cos(t-.32)
  tilt=lean
 put('Root',j('Root'),rotation())
 put('pelvis',pelvis+move,rotation(tilt,cant,turn))
 bone('spine_01','pelvis',rotation(.018,-.55*cant,-.56*turn))
 bone('spine_02','spine_01',rotation(.006+tilt*.25,-.38*cant,-.56*turn))
 bone('spine_03','spine_02',rotation(-.017+breathe,-cant*.6,-.825*turn))
 for lr in ('l','r'):
  bone('clavicle_'+lr,'spine_03',rotation(.0025*breathe,.066 if lr=='l' else -.066,0.))
  ob('clavicle_'+lr)[2,3]+=breathe
 if walking:
  look=.071*sgn+.028*cos(t-.381);nod=.014*cos(t*2+.467)+.026
 elif seated:
  look=(.62 if role=='talk' else -.717 if role=='listen' else .152*sgn)+.121*sin(t-.81)+.049*sin(2*t)
  nod=(.243 if role=='read' else -.122 if role=='talk' else -.053)+.047*warm+.029*cos(t*2)
 elif role=='counter':
  look=.08*sgn+.167*sin(t+.213)+.067*sin(2*t);nod=.056+.075*warm-.024*cos(t*2)
 else:
  look=.057*sgn+.113*sin(t-.512)+.054*cos(t*2-.453);nod=.021+.027*warm+.018*cos(t*2)
 bone('neck_01','spine_03',rotation(nod*.31,-.011*sgn,look*.34))
 bone('head','neck_01',rotation(nod*.63,.012*warm,look*.66))
 for side,lr in [(1,'l'),(-1,'r')]:
  loin='thigh_'+lr;knee='calf_'+lr;foot='foot_'+lr;start=at('pelvis',j(loin));boot=j(foot)
  heel,shoe,pitch=footarc(u if side==1 else u+.5,ratio) if walking else (sgn*side*.0335,0.,0.)
  roll=rotation(pitch,.0,side*(.033 if walking else .091))
  pro=V[ranges['boot']];verts=pro[pro[:,0]*side>0.]
  heelbase=-((verts-boot)@roll[2,:]).min()
  tip=np.float32([(.043 if walking else .069)*side,boot[1]+heel,heelbase+shoe+.0011])
  if seated:
   tip[0]=.092*side+.013*sgn
   tip[1]=-.279-.035*sgn*side
  mid,thigh,shin=hinge(j(loin),j(knee),boot,start,tip,np.asarray([side*.106,-1.,.0]))
  put(loin,start,thigh);put(knee,mid,shin);put(foot,tip,roll)
  bone('ball_'+lr,foot,rotation())
  # The leading leg and the opposite hand advance together.
  top='upperarm_'+lr;elbow='lowerarm_'+lr;palm='hand_'+lr
  shoulder=at('clavicle_'+lr,j(top))
  arm_length=np.linalg.norm(j(top)-j(elbow))+np.linalg.norm(j(elbow)-j(palm))
  swing=cos(t-.158)*side if walking else .0
  def bend(pos,flex,fore):
   return shoulder+np.asarray([pos*side,fore,-sqrt(max(.002,(arm_length-flex)**2-pos**2-fore**2))])
  if seated:
   support=mid.copy()
   # The palms turn inwards and settle across the upper side of each
   # thigh. Only the speaker opens a hand toward their neighbour.
   hand=support+np.float32([.017*side,.063-.004*side,.0895+.0015*sin(t+.8)])
   if role=='talk' and side==-1.:
    hand=np.float32([-.043+.024*cos(t),-.214+.016*sin(2*t),.474+.041*sin(t-.27)+.018*cos(2*t)])
   if role=='read':hand[1]=-.237;hand[2]=.448
  elif role=='counter':
   if side==sgn:hand=shoulder+np.float32([.01*side,-.212+.022*sin(t+side),-.142+.012*sin(t-side)])
   else:hand=bend(.017,.024,-.106+.015*sin(t-.561))
  elif walking:
   dist=.044 if walking_gown else .03
   hand=bend(dist+.005*sin(t*2),.009+.0073*max(.0,-swing),swing*.083-.031)
   if name=='linen' and side<0.:
    # Carry weight away from the skirt, with less excursion on this side.
    hand=bend(.109+.0045*sin(t*2.),.017+.0043*max(.0,-swing),swing*.045-.044)
  else:
   if tag%3==1 and side==sgn and not walking_gown:hand=bend(.007,.061,-.14+.014*cos(t+.419))
   else:hand=bend((.054 if walking_gown else .032)+.0076*side,.009,.014*side-.051+.012*sin(t-.5*side))
  if seated:
   armvec=hand-shoulder
   D0=np.linalg.norm(armvec)
   if D0>arm_length-.0015:hand=shoulder+(arm_length-.0015)*armvec/D0
  mid,arm,fore=hinge(j(top),j(elbow),j(palm),shoulder,hand,np.array([.172*side,1.,0.]))
  put(top,shoulder,arm);put(elbow,mid,fore)
  put(palm,hand,rotation(.111,.076*side,.13*side)@fore)
  if seated:
   if role=='talk' and side==-1.:put(palm,hand,rotation(.31,.081,.118)@fore)
   else:
    atip=np.float32([.015*side,-.052,-.049])
    aim=np.float32([.002*side,-.065,-.046])
    align=orient(fore@atip,aim)
    put(palm,hand,align@fore)
 if return_rig:return mtx
 # Linear blend skinning for fitted sections. A separate hem envelope keeps
 # the skirts open over the knees and accommodates the stance of both legs.
 if blink:V=V+blink*parts['blink']
 TR=np.einsum('ij,jkl->ikl',W,mtx,optimize=False);result=np.einsum('ijk,ik->ij',TR[:,:,:3],V)+TR[:,:,3]
 for key in ('skirt','bib','strap'):
  if key not in ranges:continue
  sl=ranges[key];v=V[sl]
  a=ob('spine_01' if key=='strap' else 'pelvis')
  p=v@a[:,:3].T+a[:,3]
  if key=='bib' or key=='strap':
   top=np.clip((v[:,2]-pelvis[2]-.044)/.154,0.,1.)[:,None]
   b=ob('spine_03')
   spine=v@b[:,:3].T+b[:,3];p=p*(1.-top)+spine*top
   if key=='bib':p[:,1]-=.012*(1.-top[:,0])
  fall=np.clip((pelvis[2]+.077-v[:,2])/.48,0,1)
  if key=='bib' and walking_gown:p[:,1]+=.014*fall
  if walking:
   p[:,2]+=fall*(.014+.011*np.sin(t*2.+2.66*v[:,0]))
   p[:,0]+=fall*(.019*sin(t-.924)+.012*np.sin(t+v[:,1]*33.18))
   axis=np.clip(-v[:,1]*8.+.05,-1.,1.)
   p[:,1]+=fall*(-.039+.025*sin(t*2.-.268)-axis*(.011+.046*abs(cos(t+.013)))+.016*np.cos(20*v[:,0]+2*t))
   if not walking_gown and key=='bib':p[:,1]-=.042*fall
  else:p[:,1]+=fall*(.007*sin(t)+.004*np.sin(2*t+7*v[:,0]))
  result[sl]=p
 if seated:
  # Cloth compresses against the slats. Blend between the planted seat
  # and the natural curve under the knee, never translating the boots.
  for key in ['breeches','suit','body','skin','shirt']:
   if key not in ranges:continue
   r=result[ranges[key]]
   # The milled lip peaks at 528.33 mm. Use the identical seated fold
   # and the same soft bend above the calf as the real-time deformation.
   z=V[ranges[key],2]
   k=np.clip((np.abs(z-.264)-.007)/.039,0,1)
   r[:,1]-=.0032*(1.-k*k*(3.-2.*k))
   mask=(z>.278)&(z<.629)&(r[:,1]>-.224)
   d=np.clip((r[:,1]+.224)/.035,0,1)*np.clip((.39-r[:,2])/.076,0,1)
   r[mask,2]+=d[mask]*np.maximum(.29285-r[mask,2],0.)
   r[mask,1]=np.minimum(r[mask,1],.081+.064*(r[mask,2]-.285))
 return np.ascontiguousarray(result,'f')

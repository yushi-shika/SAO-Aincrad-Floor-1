"""A walk after rain. Coordinates in metres, angles in degrees clockwise
from the north. Keep the camera path independent of the application so the
same blocks can be audited and used for location jumps in the browser.
Each take has a starting, middle and ending key. All dolly moves and focus
pulls continue over the shutter interval, even across a cut."""
from math import *
fps=24
sequence=[]
def shot(id,title,frames,first,mid,last):
 key=sum(s['frames'] for s in sequence)+1
 sequence.append(dict(id=id,title=title,frames=frames,start=key,end=key+frames-1,keys=[first,mid,last]))
# x, y, z, heading, pitch, focal length, focus distance, T-stop, lens shift.
shot('arch','雨上がりの広場',132,
 (-35.13,54.683,1.374,145.29,4.8,24.8,41.,6.3,.067),
 (-33.812,52.768,1.53,145.31,5.38,24.8,45.,6.3,.068),
 (-32.363,50.537,1.734,145.398,5.981,24.8,48.,6.3,.07))
shot('birds','水たまり',86,
 (-21.896,33.913,.278,138.11,-1.77,39.,2.82,4.9,0.),
 (-21.407,34.068,.28,147.84,-1.82,39.,2.883,4.9,0.),
 (-20.976,34.19,.281,156.24,-1.856,39.,2.957,4.9,0.))
shot('gallery','回廊をゆく',110,
 (-23.713,58.76,1.466,-127.14,1.63,27.8,9.36,4.2,.01),
 (-26.392,57.617,1.447,-130.298,1.606,27.8,10.71,4.2,.01),
 (-29.072,56.282,1.417,-133.25,1.421,27.8,12.06,4.2,.01))
shot('rose','葉先のしずく',78,
 (38.507,-38.676,1.317,-94.62,-11.89,85.,1.234,5.7,0.),
 (38.395,-38.567,1.263,-101.82,-10.034,85.,1.139,5.7,0.),
 (38.288,-38.495,1.225,-107.56,-9.166,85.,1.052,5.7,0.))
shot('fruit','青果商',88,
 (-51.414,17.711,1.547,-30.314,-9.19,55.,1.957,3.13,0.),
 (-51.023,18.307,1.523,-39.713,-9.62,55.,1.679,3.13,0.),
 (-50.851,18.919,1.502,-53.761,-9.817,55.,1.405,3.13,0.))
shot('street','商家の通り',99,
 (-97.331,2.014,1.504,78.24,3.039,34.,17.,5.6,.022),
 (-94.827,1.49,1.453,80.017,3.241,34.,24.,5.6,.022),
 (-92.159,1.086,1.396,81.747,3.483,34.,33.,5.6,.022))
shot('water','水音',78,
 (-10.873,10.163,1.021,136.243,-5.89,46.,1.194,5.1,0.),
 (-10.643,10.335,.925,146.15,-1.66,46.,1.096,5.1,0.),
 (-10.407,10.449,.885,157.479,1.723,46.,1.071,5.1,0.))
shot('glint','斜光',92,
 (-14.031,7.661,1.208,72.436,9.176,24.5,4.872,4.5,.022),
 (-13.825,8.666,1.168,84.614,9.431,24.5,4.752,4.5,.022),
 (-13.48,9.734,1.134,96.821,9.625,24.5,4.504,4.5,.022))
shot('clock','四時四十五分',136,
 (-6.142,19.715,16.75,168.26,-1.268,44.,18.72,7.1,.003),
 (-9.247,19.611,18.458,164.025,-2.82,44.,23.61,7.1,.003),
 (-12.493,19.311,20.584,159.961,-4.037,44.,48.913,7.1,.003))
shot('city','ドームと遠い山',151,
 (-40.573,60.881,23.973,153.71,-2.536,29.,75.,7.1,.004),
 (-35.821,63.793,27.086,155.227,-4.711,29.,74.,7.1,.004),
 (-31.279,66.189,29.301,156.984,-6.19,29.,74.,7.1,.004))
def sample(shot,t):
 # A single differentiable quadratic per control, paced through its centre.
 # Keep velocity on the first/last frame for a natural edit through motion.
 f=t-.061*sin(2*pi*t)/(2.*pi)
 A,B,C=shot['keys']
 return tuple(b+(c-a)*(f-.5)+(2.*(c+a)-4.*b)*(f-.5)**2 for a,b,c in zip(A,B,C))
def find(name):
 return next(item for item in sequence if item['id']==name)
def from_frame(frame):
 s=next((q for q in sequence if q['end']>=frame),sequence[-1])
 t=(frame-s['start'])/(s['frames']-1.)
 return s,sample(s,t)
if __name__=='__main__':
 for q in sequence:print(q['start'],q['end'],round((q['start']-1)/fps,2),q['id'])

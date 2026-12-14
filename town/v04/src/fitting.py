"""QA cast on the actual set, in daylight. Never included in the finished file."""
assert os.getenv('SAVE','0')=='0'
for group in [0,1]:
 v=[['wicker','apron','verger','fish','damask'],['jar','weaver','linen','umbrella','tallhat']][group]
 for index,key in enumerate(v):
  s=name_table[key][1]
  me=actor(key);x=(-2+index)*.946+group*8.
  pose=os.getenv('FIT','')
  if pose:
   me=me.copy()
   is_walk='walk' in pose
   data=anatomy.adult(key,(index+1.1)*.849 if is_walk else 2.391,1.,.619 if is_walk else 0.,role='walk' if is_walk else 'counter',blink=1. if pose=='blink' else .0)
   me.vertices.foreach_set('co',data.ravel());me.update()
  instance(people,me,'test • '+key,(x,27.,.02),.285-.143*index+(1.309 if pose=='walk' else -.583 if pose=='shop' else 0.),s)

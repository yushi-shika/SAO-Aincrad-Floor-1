"""Re-tessellate the blossoms along the close-focus move. Keeping lower
polygon counts for the rest of the beds makes the city much easier to edit.
Persist the source prototype for the interactive level of detail."""
def specimens():
 refined={}
 for o in objects('G06')+objects('G07'):
  x,y,z=o.location
  if ((x-37.307)/.561)**2+((y+38.758)/.549)**2>1.:continue
  low=o.data
  if low not in refined:
   if low in roses:
    i=roses.index(low)
    hi=rose(i,rose_palette[i],True)
   elif low in spires:hi=spike([0,1,3][spires.index(low)],True)
   else:continue
   hi['prototype']=low.name;hi.name='Herbier / '+low.name
   hi['botanical_study']=True
   refined[low]=hi
  o.data=refined[low]
 print('macro doubles',len(refined))
specimens()
def neighbours():
 # The high stems overhanging the open flower also fall inside the macro
 # lens' depth of field. Thin them by the same amount as a light pruning.
 clipped={}
 for o in objects('G01')+objects('G02')+objects('G06'):
  x,y,z=o.location
  if (x-37.15)**2+(y+38.842)**2>1.5**2:continue
  if o.data in bushes:
   if o.data not in clipped:
    h=bush([33,88][bushes.index(o.data)],True)
    h['prototype']=o.data.name;clipped[o.data]=h
   o.data=clipped[o.data]
   o.scale.z*=1.21 if hypot(x-36.53453,y+39.27415)<.012 else 1.01
  elif o.data in violet:
   key=['02','04','06'][violet.index(o.data)]
   low=o.data;o.data=sample('periwinkle_plant',key+'_LOD0')
   o.data['prototype']=low.name
  elif hypot(x-37.20956,y+38.5675)<.009:
   o.location.x-=.064;o.location.y+=.049;o.scale*=.919
  elif hypot(x-37.13526,y+38.73768)<.009:
   o.location.x-=.038;o.location.y+=.083;o.rotation_euler.z+=.265
neighbours()

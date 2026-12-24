"""Which finished people and animals cut through each other: triangles that cross, worst first.  tools/bl.sh tools/touch.py"""
import bpy; import numpy as np; from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath='data/qingming.blend'); bpy.context.view_layer.update(); T=[]
import re
for o in bpy.data.objects:
    if o.type!='MESH' or not re.match(r'(p|a)\d+ ',o.name) and o.data.name != 'x': continue
    n=len(o.data.vertices); q=np.zeros(n*3,np.float32); o.data.vertices.foreach_get('co',q); M=np.array(o.matrix_world); q=q.reshape(-1,3)@M[:3,:3].T+M[:3,3]
    T.append((o.name.split()[0],o.data.name,q,o,q.min(0),q.max(0)))
B={}
def tree(i):
    if i not in B: B[i]=BVHTree.FromPolygons(T[i][2].tolist(),[p.vertices[:] for p in T[i][3].data.polygons])
    return B[i]
R=[]
for i in range(len(T)):
    for j in range(i):
        if (T[i][4]<T[j][5]).all() and (T[j][4]<T[i][5]).all():
            k=len(tree(i).overlap(tree(j)))
            if k: R.append((k,T[i][0],T[i][1],T[j][0],T[j][1]))
print('PAIRS',len(T),len(R)); [print('HIT',*r) for r in sorted(R,reverse=True)[:45]]

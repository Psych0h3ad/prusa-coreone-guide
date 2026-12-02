# SPDX-License-Identifier: GPL-2.0-only
"""Assembly Lab fan guard. Open grille and nine functional interfaces in printer coordinates (mm)."""
import argparse,base64,json
from pathlib import Path
import numpy as np
from shapely.geometry import box,Point
from shapely.geometry.polygon import orient
from shapely.ops import unary_union
from manifold3d import CrossSection

screw_centres=[(-57.499,361.745),(56.501,361.745),(-7.499,411.745),(6.501,411.745)]
probe_centres=[(-.737,396.02),(-.334,386.60),(-.141,376.947)]
tie_centres=[(-.026,353.041),(7.341,353.291)]
def rounded(x0,y0,x1,y1,r):
    return box(x0+r,y0+r,x1-r,y1-r).buffer(r,quad_segs=8)
def slab(p,y0,y1):
    p=orient(p,sign=1.)
    rings=[(np.array(r.coords)[:-1]*[1,-1])[::-1] for r in [p.exterior,*p.interiors]]
    return CrossSection(rings).extrude(y1-y0).rotate((-90,0,0)).translate((0,y0,0))
outside=rounded(-65.2,354.55,64.2,418.95,1.9)
inside=rounded(-63.55,356.10,62.55,417.40,1.15)
plate=outside.union(rounded(-3.15,349.85,10.50,358,1.35))
holes=[Point(p).buffer(1.98,quad_segs=12) for p in screw_centres]
holes.extend(rounded(x-1.72,z-1.98,x+1.72,z+1.98,1.57) for x,z in probe_centres)
holes.extend(rounded(x-1.65,z-1.90,x+1.65,z+1.90,1.4) for x,z in tie_centres)
# Straight rounded ventilation slots remain within the two fan apertures.
# Keep a boss at each screw and an uninterrupted strip under the probe cable.
bosses=unary_union([Point(p).buffer(4.4) for p in screw_centres])
for cx in [-32.5,31.5]:
    aperture=Point(cx,386.75).buffer(27,quad_segs=16)
    for offset in range(-20,21,8):
        slot=rounded(cx-27,386.75+offset-2.6,cx+27,386.75+offset+2.6,2.4)
        slot=slot.intersection(aperture).difference(bosses)
        holes.append(slot)
face=plate.difference(unary_union(holes))
rim=outside.difference(inside)
open_rim=rim.difference(box(-18,348,13,356.5))
divider=rim.intersection(box(-4.9,348,-3.8,356.5))
def build(target):
    solid=slab(face,178.300,180.280)+slab(open_rim,180.279,201)+slab(divider,180.279,182.65)
    assert solid.status().name=='NoError' and len(solid.decompose())==1
    mesh=solid.to_mesh()
    v=np.asarray(mesh.vert_properties[:,:3],dtype='<f4')
    assert len(v)<65536
    t=np.asarray(mesh.tri_verts,dtype='<u2')
    encode=lambda a:json.dumps(base64.b64encode(a.tobytes()).decode())
    target.write_bytes(('// Assembly Lab nominal fan guard. GPL-2.0-only. Millimetres.\nexport const vertices='+encode(v)+';\nexport const triangles='+encode(t)+';\n').encode())
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    build(parser.parse_args().output)

# SPDX-License-Identifier: GPL-2.0-only
"""Convert the original nominal fitted pad to indexed local-mm vertices for the deformable viewer."""
import argparse,base64,json,struct
from pathlib import Path
def build(source,target):
    glb=source.read_bytes()
    size=struct.unpack_from('<I',glb,12)[0]
    head=json.loads(glb[20:20+size])
    raw=memoryview(glb)[28+size:]
    prim=head['meshes'][0]['primitives'][0]
    def data(i,element):
        a=head['accessors'][i];v=head['bufferViews'][a['bufferView']]
        start=v.get('byteOffset',0)+a.get('byteOffset',0)
        stride=v.get('byteStride',element.size)
        return [element.unpack_from(raw,start+t*stride) for t in range(a['count'])]
    coords=data(prim['attributes']['POSITION'],struct.Struct('<3f'))
    if 'indices' in prim:
        a=head['accessors'][prim['indices']]
        order=data(prim['indices'],struct.Struct({5121:'<B',5123:'<H',5125:'<I'}[a['componentType']]))
        coords=[coords[i] for i, in order]
    # The contact patch under the screw head is smaller than one face of the stock
    # pad. Split intersected faces at the knots of the viewer's rubber deformation.
    # This introduces interpolation vertices on the original faces without cutting rubber.
    def crossing(a,b,axis,at):
        if a[axis]>b[axis]: a,b=b,a
        w=(at-a[axis])/(b[axis]-a[axis])
        result=[a[k]+w*(b[k]-a[k]) for k in range(3)];result[axis]=at
        return struct.unpack('<3f',struct.pack('<3f',*result))
    faces=[coords[i:i+3] for i in range(0,len(coords),3)]
    for axis,planes in [(0,[16.30,16.85,17.05]),(1,[-1.43,-.78,.05,.88,1.53]),(2,[.80])]:
        for at in planes:
            at=struct.unpack('<f',struct.pack('<f',at))[0]
            next_faces=[]
            for poly in faces:
                vs=[p[axis] for p in poly]
                if min(vs)>=at or max(vs)<=at:
                    next_faces.append(poly);continue
                lower=[];upper=[]
                for a,b in zip(poly,poly[1:]+poly[:1]):
                    if a[axis]<=at: lower.append(a)
                    if a[axis]>=at: upper.append(a)
                    if (a[axis]-at)*(b[axis]-at)<0:
                        p=crossing(a,b,axis,at);lower.append(p);upper.append(p)
                next_faces.extend([lower,upper])
            faces=next_faces
    coords=[p for poly in faces for i in range(1,len(poly)-1) for p in (poly[0],poly[i],poly[i+1])]
    distinct=list(dict.fromkeys(coords));lookup={p:i for i,p in enumerate(distinct)}
    assert len(distinct)<65536 and len(coords)%3==0
    positions=b''.join(struct.pack('<3f',*p) for p in distinct)
    indices=b''.join(struct.pack('<H',lookup[p]) for p in coords)
    enc=lambda b:json.dumps(base64.b64encode(b).decode())
    target.write_bytes(('// Assembly Lab nominal ribbed elastomer, GPL-2.0-only. Local millimetres.\nexport const positions='+enc(positions)+';\nexport const indices='+enc(indices)+';\n').encode())
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('glb',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
    build(a.glb,a.output)

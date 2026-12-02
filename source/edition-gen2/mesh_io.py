# SPDX-License-Identifier: GPL-2.0-only
from pathlib import Path
import json,struct
import numpy as np

def read_glb(path):
 b=Path(path).read_bytes();assert b[:4]==b'glTF';n,kind=struct.unpack_from('<II',b,12);assert kind==0x4e4f534a;j=json.loads(b[20:20+n]);offset=20+n;n,kind=struct.unpack_from('<II',b,offset);assert kind==0x004e4942;return j,memoryview(b)[offset+8:offset+8+n]

def accessor(j,raw,index):
 a=j['accessors'][index];v=j['bufferViews'][a['bufferView']];dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']];size={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];start=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',np.dtype(dtype).itemsize*size)
 return np.ndarray((a['count'],size),dtype=dtype,buffer=raw,offset=start,strides=(stride,np.dtype(dtype).itemsize)).copy()

def mesh(j,raw,index):
 p=[];n=[];ix=[];at=0
 for primitive in j['meshes'][index]['primitives']:
  a=accessor(j,raw,primitive['attributes']['POSITION']);p.append(a);n.append(accessor(j,raw,primitive['attributes']['NORMAL']));indices=accessor(j,raw,primitive['indices']).ravel().reshape(-1,3);ix.append(indices+at);at+=len(a)
 return np.concatenate(p),np.concatenate(n),np.concatenate(ix)

def read_stl(path):
 b=Path(path).read_bytes();count=struct.unpack_from('<I',b,80)[0];assert len(b)==84+count*50;dtype=np.dtype([('n','<f4',(3,)),('v','<f4',(3,3)),('attribute','<u2')]);a=np.frombuffer(b,dtype=dtype,offset=84,count=count);return a['v'].copy(),a['n'].copy()

def write_glb(path,triangles,normals,name,extras):
 positions=triangles.reshape(-1,3).astype('<f4');normal=np.repeat(normals,3,axis=0).astype('<f4');pb=positions.tobytes();nb=normal.tobytes();raw=pb+nb;j=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name=name,mesh=0,scale=[.001,.001,.001],extras=extras)],meshes=[dict(primitives=[dict(attributes=dict(POSITION=0,NORMAL=1),mode=4,material=0)])],materials=[dict(name='Official printed-part display',pbrMetallicRoughness=dict(baseColorFactor=[.18,.19,.2,1],metallicFactor=0,roughnessFactor=.75),doubleSided=False)],buffers=[dict(byteLength=len(raw))],bufferViews=[dict(buffer=0,byteOffset=0,byteLength=len(pb),target=34962),dict(buffer=0,byteOffset=len(pb),byteLength=len(nb),target=34962)],accessors=[dict(bufferView=0,componentType=5126,count=len(positions),type='VEC3',min=positions.min(0).tolist(),max=positions.max(0).tolist()),dict(bufferView=1,componentType=5126,count=len(normal),type='VEC3')]);jb=json.dumps(j,separators=(',',':'),ensure_ascii=True).encode();jb+=b' '*((-len(jb))%4);raw+=b'\0'*((-len(raw))%4);data=struct.pack('<4sII',b'glTF',2,12+8+len(jb)+8+len(raw))+struct.pack('<II',len(jb),0x4e4f534a)+jb+struct.pack('<II',len(raw),0x004e4942)+raw;Path(path).write_bytes(data)

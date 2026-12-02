# SPDX-License-Identifier: GPL-2.0-only
"""Rebuild the complete official source-mesh models and nominal spacer locally."""
from pathlib import Path
import argparse,json,hashlib
import numpy as np
from mesh_io import read_stl,write_glb
H=Path(__file__).resolve().parent

def nominal(p):
 out=[];N=p['circumferenceSegments'];ro=p['outerDiameterMM']/2;ri=p['nominalBoreDiameterMM']/2;h=p['heightMM']
 for i in range(N):
  a=i*2*np.pi/N;b=((i+1)%N)*2*np.pi/N;ring=lambda r,z,t:[r*np.cos(t),r*np.sin(t),z];A=ring(ro,0,a);B=ring(ro,0,b);C=ring(ro,h,b);E=ring(ro,h,a);U=ring(ri,0,a);V=ring(ri,0,b);W=ring(ri,h,b);X=ring(ri,h,a);out.extend([[A,B,C],[A,C,E],[U,X,W],[U,W,V],[E,C,W],[E,W,X],[A,V,B],[A,U,V]])
 return np.asarray(out,dtype='<f4')

def build(output):
 output.mkdir(parents=True,exist_ok=True)
 if any(output.iterdir()):raise RuntimeError('Choose an empty output directory')
 index=json.loads((H/'source-index.json').read_text(encoding='utf-8'))
 for r in index['officialSources']+[index['nominalSpacer']]:
  if r['sourceFilename']:
   path=H/'official-gpl'/r['sourceFilename'];assert hashlib.sha256(path.read_bytes()).hexdigest()==r['sourceSHA256'];t,_=read_stl(path)
  else:t=nominal(json.loads((H/'spacer-parameters.json').read_text(encoding='utf-8')))
  cross=np.cross(t[:,1].astype(float)-t[:,0],t[:,2].astype(float)-t[:,0]);length=np.linalg.norm(cross,axis=1);assert np.all(length>0);n=(cross/length[:,None]).astype('<f4');write_glb(output/r['asset'],t,n,r['name'],r['extras'])
 (output/'manifest.json').write_bytes((H/'manifest-template.json').read_bytes())
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output-dir',type=Path,required=True);build(p.parse_args().output_dir)

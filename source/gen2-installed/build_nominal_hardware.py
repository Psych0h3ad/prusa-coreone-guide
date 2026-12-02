# SPDX-License-Identifier: GPL-2.0-only
"""Original nominal teaching shapes. These are not manufacturer CAD or fit gauges.

Requires NumPy and OCP. All dimensions and their separate evidence/assumption
records are in nominal-hardware.json. No network, supplier CAD, native mesh,
private receipt, STEP, Git checkout or design-history input is used.
"""
from pathlib import Path
import argparse, json, math, hashlib
import numpy as np
from OCP.gp import gp_Pnt, gp_Dir, gp_Ax2, gp_Vec
from OCP.BRepPrimAPI import BRepPrimAPI_MakeBox, BRepPrimAPI_MakeCylinder, BRepPrimAPI_MakeCone, BRepPrimAPI_MakePrism
from OCP.BRepBuilderAPI import BRepBuilderAPI_MakePolygon, BRepBuilderAPI_MakeFace
from OCP.BRepAlgoAPI import BRepAlgoAPI_Fuse, BRepAlgoAPI_Cut
from OCP.BRepCheck import BRepCheck_Analyzer
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.BRep import BRep_Tool
from OCP.TopExp import TopExp_Explorer
from OCP.TopAbs import TopAbs_FACE, TopAbs_REVERSED, TopAbs_SOLID
from OCP.TopoDS import TopoDS
from OCP.TopLoc import TopLoc_Location
from OCP.GProp import GProp_GProps
from OCP.BRepGProp import BRepGProp
from mesh_io import write_glb, read_glb
H=Path(__file__).resolve().parent
TAU=2*math.pi
def box(x,y,z,a,b,c):return BRepPrimAPI_MakeBox(gp_Pnt(x,y,z),a,b,c).Shape()
def cylinder(r,h,origin=(0,0,0),axis=(0,0,1)):return BRepPrimAPI_MakeCylinder(gp_Ax2(gp_Pnt(*origin),gp_Dir(*axis)),r,h).Shape()
def fuse(a,b):return BRepAlgoAPI_Fuse(a,b).Shape()
def cut(a,b):return BRepAlgoAPI_Cut(a,b).Shape()
def extrude(points,vector):
 w=BRepBuilderAPI_MakePolygon()
 for p in points:w.Add(gp_Pnt(*p))
 w.Close();return BRepPrimAPI_MakePrism(BRepBuilderAPI_MakeFace(w.Wire()).Face(),gp_Vec(*vector)).Shape()
def rounded_rect(width,height,r):
 p=[]
 for x,z,start in [(width/2-r,height-r,0),(-width/2+r,height-r,90),(-width/2+r,r,180),(width/2-r,r,270)]:
  for deg in np.linspace(start,start+90,13)[:-1]:
   a=math.radians(deg);p.append((x+r*math.cos(a),0,z+r*math.sin(a)))
 return p
def shift(points,delta):return [tuple(np.asarray(p)+delta)for p in points]
def annulus(od,id,h):return cut(cylinder(od/2,h),cylinder(id/2,h+2,(0,0,-1)))
def torx_display(radius,z,height):
 # Independent six-lobed illustration. Not an ISO/Acument/T8 fitted profile.
 return extrude([(radius*(.88+.12*math.cos(6*a))*math.cos(a),radius*(.88+.12*math.cos(6*a))*math.sin(a),z)for a in np.arange(96)*TAU/96],(0,0,height))
def shape(kind,p):
 if kind=='pulley':
  pr=p['teeth']*p['pitchMM']/TAU;lo=pr-p['inferredRootOffsetMM'];hi=pr-p['inferredCrestOffsetMM'];N=p['teeth']*16
  ring=[((lo+(hi-lo)*(.5+.5*math.cos(p['teeth']*a)))*math.cos(a),(lo+(hi-lo)*(.5+.5*math.cos(p['teeth']*a)))*math.sin(a),p['bandStartMM'])for a in np.arange(N)*TAU/N]
  a=extrude(ring,(0,0,p['bandLengthMM']))
  a=fuse(a,cylinder(p['inferredHubRadiusMM'],p['bandStartMM']))
  for z in [p['bandStartMM']-.6,p['bandStartMM']+p['bandLengthMM']]:a=fuse(a,cylinder(p['inferredFlangeRadiusMM'],.6,(0,0,z)))
  a=cut(a,cylinder(p['retainedShaftDiameterMM']/2,p['bandStartMM']+p['bandLengthMM']+3,(0,0,-1)))
  for axis in [(1,0,0),(0,1,0)]:a=cut(a,cylinder(p['inferredSetScrewDiameterMM']/2,p['inferredHubRadiusMM']+1,(0,0,p['inferredSetScrewAxialMM']),axis))
  return a
 if kind=='grub':
  a=cylinder(p['diameterMM']/2,p['lengthMM']);hexr=p['inferredSocketAcrossFlatsMM']/math.sqrt(3)
  return cut(a,extrude([(hexr*math.cos(a),hexr*math.sin(a),p['lengthMM']-.9)for a in np.arange(6)*TAU/6],(0,0,2)))
 if kind=='joint':
  w,d,h,t=p['inferredWidthMM'],p['inferredDepthMM'],p['inferredHeightMM'],p['inferredWallMM'];r=p['inferredBendRadiusMM']
  a=extrude(shift(rounded_rect(w,h,r),(0,-d/2,0)),(0,d,0))
  a=cut(a,extrude(shift(rounded_rect(w-2*t,h-2*t,r-t),(0,-d/2-1,t)),(0,d+2,0)))
  # Bottom open-ended slot, closed top screw port. This permits the source's
  # lateral entry between two washers instead of depicting a solid old block.
  rr=p['inferredSlotMM']/2
  a=cut(a,box(-rr,-d/2-1,-1,2*rr,d/2+1,t+2));a=cut(a,cylinder(rr,t+2,(0,0,-1)))
  return cut(a,cylinder(p['nominalTopPortMM']/2,t+2,(0,0,h-t-1)))
 if kind=='shoulder':
  th,sh,hh=p['inferredThreadLengthMM'],p['inferredShoulderLengthMM'],p['inferredHeadHeightMM']
  a=cylinder(p['inferredThreadDiameterMM']/2,th,(0,0,-th));a=fuse(a,cylinder(p['inferredShoulderDiameterMM']/2,sh));a=fuse(a,cylinder(p['inferredHeadDiameterMM']/2,hh,(0,0,sh)))
  return cut(a,torx_display(p['inferredRecessRadiusMM'],sh+hh-.8,1.5))
 if kind=='washer':return annulus(p['inferredOuterDiameterMM'],p['inferredBoreMM'],p['inferredThicknessMM'])
 if kind=='countersunk':
  hh=p['inferredHeadHeightMM'];L=p['lengthIncludingHeadMM'];a=cylinder(p['nominalDiameterMM']/2,L-hh,(0,0,-L));a=fuse(a,BRepPrimAPI_MakeCone(gp_Ax2(gp_Pnt(0,0,-hh),gp_Dir(0,0,1)),p['nominalDiameterMM']/2,p['inferredHeadDiameterMM']/2,hh).Shape())
  return cut(a,torx_display(p['inferredRecessRadiusMM'],-.9,1.5))
 if kind=='button':
  a=cylinder(p['nominalDiameterMM']/2,p['underHeadLengthMM'],(0,0,-p['underHeadLengthMM']));a=fuse(a,cylinder(p['inferredHeadDiameterMM']/2,p['inferredHeadHeightMM']));r=p['socketAcrossFlatsMM']/math.sqrt(3)
  return cut(a,extrude([(r*math.cos(a),r*math.sin(a),.6)for a in np.arange(6)*TAU/6],(0,0,3)))
 if kind=='latch':
  w,L,t=p['inferredWidthMM'],p['inferredLengthMM'],p['inferredBaseThicknessMM']
  a=box(-5,-w/2,0,L,w,t);a=cut(a,box(7,-p['inferredFlexSlotMM']/2,-1,L-14,p['inferredFlexSlotMM'],t+2));a=cut(a,cylinder(p['nominalM3ClearanceMM']/2,t+2,(0,0,-1)))
  # Through-cover orientation key near the screw, and two independent flex arms
  # with underside ramps. No claim that these inferred snap dimensions fit OEM.
  a=fuse(a,box(5,-w/2,-p['retainedCoverThicknessMM']-1,1.8,w,p['retainedCoverThicknessMM']+1.1))
  for yy in [-w/2,w/2-1.8]:a=fuse(a,extrude([(L-12,yy,0),(L-7,yy,-p['inferredHookDropMM']),(L-5,yy,-p['inferredHookDropMM']),(L-5,yy,.2)],(0,1.8,0)))
  return a
 if kind in ['pad','film']:
  L,w=p['inferredLengthMM'],p['inferredWidthMM'];r=p['inferredRoundedEndRadiusMM'];points=[(-L/2,-w/2,0),(L/2-r,-w/2,0)]
  for aa in np.linspace(-math.pi/2,0,9)[1:]:points.append((L/2-r+r*math.cos(aa),-w/2+r+r*math.sin(aa),0))
  points.append((L/2,w/2-r,0))
  for aa in np.linspace(0,math.pi/2,9)[1:]:points.append((L/2-r+r*math.cos(aa),w/2-r+r*math.sin(aa),0))
  points.append((-L/2,w/2,0))
  if p.get('roundedLongSide'):
   points=[(-L/2,w/2,0),(-L/2,-w/2+r,0)]
   for aa in np.linspace(math.pi,math.pi*1.5,17)[1:]:points.append((-L/2+r+r*math.cos(aa),-w/2+r+r*math.sin(aa),0))
   for aa in np.linspace(math.pi*1.5,math.pi*2,17):points.append((L/2-r+r*math.cos(aa),-w/2+r+r*math.sin(aa),0))
   points.append((L/2,w/2,0))
  a=extrude(points,(0,0,p['inferredFilmThicknessMM'] if kind=='film' else p['inferredBaseThicknessMM']))
  if kind=='film':return a
  # A continuous backing remains beneath all independent rib slots.
  for x in np.arange(-L/2+.4,L/2-.5,p['inferredRibPitchMM']):
   rib=box(float(x),-w/2,0,p['inferredRibWidthMM'],w,p['inferredBaseThicknessMM']+p['inferredRibHeightMM']);rib=cut(rib,box(L/2-r,-w/2-1,-1,r+1,w+2,5)) if x>L/2-r else rib
   # Intersection with a tall footprint preserves the one rounded end.
   from OCP.BRepAlgoAPI import BRepAlgoAPI_Common
   rib=BRepAlgoAPI_Common(rib,extrude(points,(0,0,5))).Shape();a=fuse(a,rib)
  return a
 raise ValueError(kind)
def tessellate(s):
 assert BRepCheck_Analyzer(s).IsValid()
 props=GProp_GProps();BRepGProp.VolumeProperties_s(s,props);assert props.Mass()>0
 solids=TopExp_Explorer(s,TopAbs_SOLID);count=0
 while solids.More():count+=1;solids.Next()
 assert count==1,('Expected one connected solid',count)
 BRepMesh_IncrementalMesh(s,.025,False,.12,False).Perform();e=TopExp_Explorer(s,TopAbs_FACE);tri=[]
 while e.More():
  f=TopoDS.Face_s(e.Current());loc=TopLoc_Location();m=BRep_Tool.Triangulation_s(f,loc);tr=loc.Transformation()
  for i in range(1,m.NbTriangles()+1):
   ids=list(m.Triangle(i).Get());ids=ids[::-1] if f.Orientation()==TopAbs_REVERSED else ids
   tri.append([tuple(m.Node(k).Transformed(tr).Coord())for k in ids])
  e.Next()
 t=np.asarray(tri,dtype='<f4');c=np.cross(t[:,1].astype(float)-t[:,0],t[:,2].astype(float)-t[:,0]);d=np.linalg.norm(c,axis=1);assert np.all(d>0);n=(c/d[:,None]).astype('<f4')
 return t,n,dict(validBREP=True,connectedSolids=count,analyticVolumeMM3=props.Mass(),triangles=len(t))
def build(output):
 output.mkdir(parents=True,exist_ok=True)
 if any(output.iterdir()):raise RuntimeError('Choose an empty output directory')
 doc=json.loads((H/'nominal-hardware.json').read_text(encoding='utf-8'));records=[]
 for r in doc['parts']:
  t,n,proof=tessellate(shape(r['kind'],r['parameters']));asset=r['key']+'.glb';extras=dict(component='gen2-'+r['key'],componentOnly=True,manufacturerCAD=False,sourceKind='independently-authored-nominal',license='GPL-2.0-only',units='Original mm; node scale0.001 gives metres',parameterSource='nominal-hardware.json',fitQualified=False,profileQualified=False)
  path=output/asset;write_glb(path,t,n,extras['component'],extras)
  # Assign separate neutral presentation materials without implying original STL
  # or manufacturer material colour. Repack JSON; binary vertices stay literal.
  import struct
  b=path.read_bytes();jl=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+jl]);raw=b[20+jl:];mat=j['materials'][0];mat['name']='Original nominal teaching material';mat['pbrMetallicRoughness']['baseColorFactor']=r['displayColor'];mat['pbrMetallicRoughness']['metallicFactor']=r.get('displayMetallic',0)
  jb=json.dumps(j,separators=(',',':'),ensure_ascii=True).encode();jb+=b' '*((-len(jb))%4);b=struct.pack('<4sII',b'glTF',2,20+len(jb)+len(raw))+struct.pack('<II',len(jb),0x4e4f534a)+jb+raw;path.write_bytes(b)
  records.append(dict(key=r['key'],component=extras['component'],file='./'+asset,manufacturerCAD=False,license='GPL-2.0-only',assetSHA256=hashlib.sha256(path.read_bytes()).hexdigest()))
 (output/'nominal-manifest.json').write_bytes((json.dumps(dict(parts=records),ensure_ascii=False,indent=2)+'\n').encode())
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--output-dir',type=Path,required=True);build(p.parse_args().output_dir)

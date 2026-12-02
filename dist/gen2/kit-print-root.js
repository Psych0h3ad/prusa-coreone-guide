// SPDX-License-Identifier: MIT
import {Matrix4, Quaternion, Vector3, MathUtils} from 'three';
import {FLOWS} from '../data.js';
import {canWriteLoadedCurvedPort} from '../loaded-curved-port.js';

// CAD 834 blower scroll. Barycentric coordinates and vertex IDs are generated
// from the existing seated outlet datum by derive.py. All dimensions are mm.
const face=[17479,17472,17471],along=[17471,17480];
const weights=[[.08853655925474002,.015428831347549719,.8960346093977103],
 [.0527470810565388,.051218198859970775,.8960347200834904],
 [.016957602858333476,.08700756637240034,.8960348307692662]];
function outlet(fan,lead){
 fan.updateWorldMatrix(true,false);lead.updateWorldMatrix(true,false);
 const M=new Matrix4().makeScale(1000,1000,1000).multiply(lead.matrixWorld.clone().invert()).multiply(fan.matrixWorld);
 const points=fan.geometry.attributes.position,ix=fan.geometry.index.array;
 if(!face.every((v,i)=>ix[23473*3+i]===v)||ix[23474*3+2]!==along[1])throw Error('Changed print blower outlet face');
 const point=id=>new Vector3().fromBufferAttribute(points,id).applyMatrix4(M);
 const [a,b,c]=face.map(point);
 const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
 const across=point(along[1]).sub(point(along[0])).projectOnPlane(normal).normalize();
 return {centres:weights.map(([wa,wb,wc])=>a.clone().multiplyScalar(wa).addScaledVector(b,wb).addScaledVector(c,wc)),normal,across};
}

const divisions=768,straight=.94;
// Shortest feasible guide and a rotating lane frame shared by the three wires.
// A nearly taut exit changes direction over a shorter span. The clamped
// fan-to-chord alignment sets the bend length independently of playback time.
function outletGuides(source,datum){
 // Rejoin as early as the source arc has enough slack for three finite-OD
 // leads. Chord deficit is monotone in arc distance. At the taut parked
 // pose the available material can extend to the existing bank boundary.
 const starts=datum.centres.map(p=>p.clone().addScaledVector(datum.normal,straight));
 let first=0,last=1;
 for(let j=0;j<18;j++){
  const u=(first+last)/2;
  const spare=Math.min(...source.map((c,w)=>u*c.prefixMM-straight-c.getPointAt(u*c.prefixMM/c.getLength()).distanceTo(starts[w])));
  if(spare<.7)first=u;else last=u;
 }
 const guides=source.map((c,w)=>{
  const start=datum.centres[w].clone().addScaledVector(datum.normal,straight);
  const join=c.prefixMM*last;
  const end=c.getPointAt(join/c.getLength()),tangent=c.getTangentAt(join/c.getLength());
  const chord=end.clone().sub(start),span=chord.length(),axis=chord.clone().normalize();
  return {join,start,end,tangent,chord,span,axis,entry:datum.normal.clone().sub(axis),exit:tangent.clone().sub(axis)};
 });
 const expo=8+32*MathUtils.smoothstep(datum.normal.dot(guides[0].axis),.57,.77);
 const centre=guides[1];
 const acrossAtBank=guides[0].end.clone().sub(guides[2].end).projectOnPlane(centre.tangent).normalize();
 const transported=datum.across.clone().applyQuaternion(new Quaternion().setFromUnitVectors(datum.normal,centre.tangent));
 const twist=Math.atan2(centre.tangent.dot(transported.clone().cross(acrossAtBank)),transported.dot(acrossAtBank));
 const sections=[];
 for(let i=0;i<=divisions;i++){
  const u=i/divisions,v=1-u,front=u*v**expo,rear=-v*u**expo;
  const axis=centre.chord.clone()
   .addScaledVector(centre.entry,centre.span*(v**expo-expo*u*v**(expo-1)))
   .addScaledVector(centre.exit,centre.span*(u**expo-expo*v*u**(expo-1))).normalize();
  const wide=datum.across.clone().applyQuaternion(new Quaternion().setFromUnitVectors(datum.normal,axis))
   .applyAxisAngle(axis,twist*MathUtils.smootherstep(u,0,1));
  const mid=centre.start.clone().addScaledVector(centre.chord,u).addScaledVector(centre.entry,centre.span*front).addScaledVector(centre.exit,centre.span*rear);
  sections.push({u,front,rear,axis,wide,mid,bow:axis.clone().cross(wide),weight:64*u**3*v**3});
 }
 return {guides,sections};
}

function rootCurve(source,origin,normal,guide,sections,lane){
 const stock=source.getLength(),join=guide.join;
 if(!(join>straight+5&&join<stock))throw Error('Expected original protected print-fan material prefix');
 const length=join-straight,endT=guide.tangent;
 const points=[],offsets=[],deltas=[],changes=[];
 for(let i=0;i<=divisions;i++){
  const {u,front,rear,axis,wide,mid,bow,weight}=sections[i],s=u*length;
  const p=guide.start.clone().addScaledVector(guide.chord,u).addScaledVector(guide.entry,guide.span*front).addScaledVector(guide.exit,guide.span*rear);
  const transverse=p.clone().sub(mid).projectOnPlane(axis);
  const spacing=.68+.30*MathUtils.smoothstep(s,0,5);
  const carry=MathUtils.smoothstep(s,0,.25)*MathUtils.smootherstep(length-s,0,2);
  p.addScaledVector(wide,(1-lane)*spacing*carry).addScaledVector(transverse,-carry);
  const direction=bow.clone().addScaledVector(wide,.70*(1-lane)).multiplyScalar(weight);
  points.push(p);offsets.push(direction);
  if(i){deltas.push(p.clone().sub(points[i-1]));changes.push(direction.clone().sub(offsets[i-1]));}
 }
 const measure=(a,arc)=>{
  let total=0;
  for(let i=0;i<divisions;i++){
   const d=deltas[i],v=changes[i];
   total+=Math.hypot(d.x+a*v.x,d.y+a*v.y,d.z+a*v.z);
   if(arc)arc[i+1]=total;
  }
  return total;
 };
 let lo=0,hi=1;
 if(measure(0)>length+1e-7)throw Error('Insufficient prefix stock at the native blower outlet');
 while(measure(hi)<length){hi*=2;if(hi>64)throw Error('Degenerate blower prefix rails');}
 for(let i=0;i<33;i++){const mid=(lo+hi)/2;if(measure(mid)>length)hi=mid;else lo=mid;}
 const a=(lo+hi)/2,arc=new Float64Array(divisions+1),total=measure(a,arc);
 points.forEach((p,i)=>p.addScaledVector(offsets[i],a));
 function locate(s){let l=0,h=divisions;while(h-l>1){const m=(l+h)>>1;if(arc[m]<s)l=m;else h=m;}return l;}
 // Keep the source bank and curve API available to the following kit writer.
 const c=Object.create(source);
 c.getPointAt=(u,out=new Vector3())=>{
  const s=MathUtils.clamp(u,0,1)*stock;
  if(s<=straight)return out.copy(origin).addScaledVector(normal,s);
  if(s>=join)return source.getPointAt(u,out);
  const d=s-straight,i=locate(d);
  return out.lerpVectors(points[i],points[i+1],(d-arc[i])/(arc[i+1]-arc[i]));
 };
 c.getTangentAt=(u,out=new Vector3())=>{
  const s=u*stock;
  if(s<=straight)return out.copy(normal);
  if(s>=join)return source.getTangentAt(u,out);
  const ds=Math.min(.025,s-straight,join-s);
  return ds<1e-8?out.copy(s<(straight+join)/2?normal:endT):out.copy(c.getPointAt((s+ds)/stock)).sub(c.getPointAt((s-ds)/stock)).normalize();
 };
 c.outletLengthMM=join;
 c.measuredMM=source.measuredMM+straight+total-join;
 return c;
}

function writePrefix(e,r,curves,datum){
 const p=e.geometry.attributes.position,n=e.geometry.attributes.normal;
 const {samples:N,sides:S,layouts,winding}=r.layout;
 const point=new Vector3(),up=new Vector3(),radial=new Vector3(),turn=new Quaternion();
 const set=(index,centre,dir,R,sign)=>{
  point.copy(centre).addScaledVector(dir,R).multiplyScalar(.001);
  p.setXYZ(index,point.x,point.y,point.z);n.setXYZ(index,sign*dir.x,sign*dir.y,sign*dir.z);
 };
 curves.forEach((c,w)=>{
  const l=layouts[w],jacket=c.getLength()-1.7,limit=c.outletLengthMM;
  const grid=c.materialGrid?.(jacket,N)??Array.from({length:N+1},(_,i)=>jacket*i/N);
  const boundary=grid.findIndex(s=>s>=limit);if(boundary<2)throw Error('Invalid blower prefix boundary');
  const frames=[],tangents=[],seed=datum.across.clone();
  for(let i=0;i<=boundary;i++){
   const t=c.getTangentAt(grid[i]/c.getLength());tangents.push(t);
   if(i)seed.applyQuaternion(turn.setFromUnitVectors(tangents[i-1],t));
   seed.projectOnPlane(t).normalize();frames.push(seed.clone());
  }
  const last=boundary,target=new Vector3().fromBufferAttribute(n,l.outer+last*(S+1)).projectOnPlane(tangents[last]).normalize();
  const roll=Math.atan2(tangents[last].dot(up.crossVectors(frames[last],target)),frames[last].dot(target));
  for(let i=0;i<boundary;i++){
   const s=grid[i],centre=c.getPointAt(s/c.getLength()),t=tangents[i];
   const row=frames[i].applyAxisAngle(t,roll*MathUtils.smootherstep(s,straight,grid[last]));
   up.crossVectors(t,row).multiplyScalar(winding);
   for(let j=0;j<=S;j++){
    const phase=j/S*2*Math.PI,k=i*(S+1)+j;
    radial.copy(row).multiplyScalar(Math.cos(phase)).addScaledVector(up,Math.sin(phase));
    set(l.outer+k,centre,radial,r.radiiMM[w],1);set(l.inner+k,centre,radial,r.coreRadiusMM,-1);set(l.core+k,centre,radial,r.coreRadiusMM,1);
    if(i===0){
     for(const [idx,R] of [[l.jacketCaps+j,r.radiiMM[w]],[l.jacketCaps+S+1+j,r.coreRadiusMM],[l.coreCaps+j,r.coreRadiusMM]]){
      set(idx,centre,radial,R,1);n.setXYZ(idx,-t.x,-t.y,-t.z);
     }
    }
   }
   if(i===0){point.copy(centre).multiplyScalar(.001);p.setXYZ(l.coreCaps+S+1,point.x,point.y,point.z);n.setXYZ(l.coreCaps+S+1,-t.x,-t.y,-t.z);}
  }
 });
 p.needsUpdate=true;n.needsUpdate=true;e.geometry.computeBoundingBox();e.geometry.computeBoundingSphere();
}

export function createKitPrintRoot(viewer){
 let enabled=false,last=null,fan=null;
 const start=FLOWS.build.steps.findIndex(s=>s.officialId===1130653);
 function restore(){
  if(!last)return;
  const {e,r,curves,source}=last;last=null;
  if(e.loadedCurved!==r||r.curves!==curves||!canWriteLoadedCurvedPort(e))return;
  r.curves=source;const q=e.mesh.userData.flexState;
  if(q){e.lastKey='';e.update(q.from,q.to,q.t);}
 }
 return {
  sync(state){
   const on=state.flow==='build'&&FLOWS.build.manualID===2454&&state.index>=start&&!state.explore&&state.comparison!=='before';
   if(enabled&&!on)restore();enabled=on;
  },
  follow(){
   if(!enabled||viewer.disposed)return;
   const e=viewer.fasteners.entities.get('servicePrintLead'),r=e?.loadedCurved;
   if(!e?.mesh.visible||!r||!canWriteLoadedCurvedPort(e)){restore();return;}
   fan??=viewer.meshes.find(m=>m.userData.cadIndex===834);
   if(!fan?.visible){restore();return;}
   const datum=outlet(fan,e.mesh);
   if(last?.r===r&&r.curves===last.curves&&e.geometry.attributes.position.version===last.version&&
      datum.centres.every((p,i)=>p.distanceToSquared(last.datum.centres[i])<1e-18)&&datum.normal.distanceToSquared(last.datum.normal)<1e-22)return;
   const source=last?.r===r&&r.curves===last.curves?last.source:r.curves;
   const {guides,sections}=outletGuides(source,datum);
   const curves=source.map((c,i)=>rootCurve(c,datum.centres[i],datum.normal,guides[i],sections,i));
   writePrefix(e,r,curves,datum);
   // Keep the upstream owner's object identity; each new write supplies a
   // fresh source. Position/normal writes terminate before its free bank.
   r.curves=curves;r.sourceStartsMM=datum.centres.map(p=>p.toArray());r.measuredMM=curves.map(c=>c.measuredMM);
   last={e,r,source,curves,datum,version:e.geometry.attributes.position.version};
  },
  retire(){restore();enabled=false;fan=null;}
 };
}


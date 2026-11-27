import {FLOWS} from './data.js?v=20261112-113';
import {dressChannel,clearFold,channelPoint} from './main-loom-channel.js';
import * as T from 'three';
import {createNativeMainPacket615}from './native-main-packet.js';
import {sampleGlobalJ615,globalJacketTranslation615}from './main-global-j-route.js';
const owners=new WeakMap(),N=22*81*7;
export function retireMainLoomNative615(viewer){owners.get(viewer)?.retire();}
export function installMainLoomNative615(viewer){
 const previous=owners.get(viewer);if(previous?.active&&viewer.mainLoomNative615===previous)return previous;if(viewer.mainLoomNative615)throw Error('615 main assembly belongs to another owner');
 const assembly=viewer.mainLoom,model=assembly.model,lead=model.lead,mesh=lead.mesh,descriptors=assembly.entities,original={update:model.update,geometry:lead.geometry,curve:lead.curve,currentWire:model.current.wire,descriptors:descriptors.map(e=>({update:e.update,guide:e.guide})),metadata:{...mesh.userData}},packet=createNativeMainPacket615(),geometry=packet.geometry,attrs={p:geometry.attributes.position,n:geometry.attributes.normal,index:geometry.index},jacket=model.jacketMesh,jacketGeometry=jacket.geometry,settledPosition=attrs.p.array.slice(),settledNormal=attrs.n.array.slice();
 let active=true,installing=true,expectedCurve=lead.curve,referenceCurve=lead.curve,sourcePoints=lead.packedStrands.map(a=>a.map(p=>p.clone())),prefixPosition=original.geometry.attributes.position.array.slice(),prefixNormal=original.geometry.attributes.normal.array.slice(),sourceJacket=jacketGeometry.attributes.position.array.slice(),lastAmount=null,current;
 const owns=()=>active&&!viewer.disposed&&(installing||viewer.loaded)&&viewer.mainLoom===assembly&&viewer.mainLoomNative615===api&&model.update===update&&lead.mesh===mesh&&lead.geometry===geometry&&mesh.geometry===geometry&&lead.curve===expectedCurve&&geometry.attributes.position===attrs.p&&geometry.attributes.normal===attrs.n&&geometry.index===attrs.index&&descriptors.every((e,i)=>e.update===wrappedUpdates[i]&&e.guide===wrappedGuides[i]);
 const originalSide=jacket.material.side;
 function plusBenchStep(){
  const state=viewer.state;
  return state?.flow==='build'&&!state.explore ? FLOWS.build.steps[state.index]?.officialId : undefined;
 }
 function guidingPlusLoom(){return plusBenchStep()===994369 && viewer.state.comparison!=='before';}
 function setSleeveSide(side){
  if(jacket.material.side===side)return;
  jacket.material.side=side;jacket.material.needsUpdate=true;
 }
 function sample(base,amount){return sampleGlobalJ615(base,amount,packet);}
 function write(strands){
  const p=attrs.p,n=attrs.n,row=new T.Vector3(),up=new T.Vector3(),normal=new T.Vector3(),point=new T.Vector3();
  for(let w=0;w<22;w++){
   const a=strands[w].points;for(let i=0;i<=23;i++)for(let j=0;j<7;j++){const k=w*81*7+i*7+j;p.setXYZ(k,prefixPosition[k*3]+(a[i].x-sourcePoints[w][i].x)*.001,prefixPosition[k*3+1]+(a[i].y-sourcePoints[w][i].y)*.001,prefixPosition[k*3+2]+(a[i].z-sourcePoints[w][i].z)*.001);n.setXYZ(k,...prefixNormal.subarray(k*3,k*3+3));}
   row.fromArray(prefixNormal,(w*81*7+23*7)*3);let prev=a[23].clone().sub(a[22]).normalize();
   for(let i=24;i<=80;i++){const tangent=i===80?new T.Vector3(0,1,0):a[Math.min(80,i+1)].clone().sub(a[i-1]).normalize();row.applyQuaternion(new T.Quaternion().setFromUnitVectors(prev,tangent));row.addScaledVector(tangent,-row.dot(tangent)).normalize();up.crossVectors(tangent,row);prev=tangent;
    for(let j=0;j<=6;j++){const k=w*81*7+i*7+j,angle=j/6*Math.PI*2;normal.copy(row).multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle));point.copy(a[i]).addScaledVector(normal,.26).multiplyScalar(.001);p.setXYZ(k,point.x,point.y,point.z);n.setXYZ(k,normal.x,normal.y,normal.z);}}
  }
  packet.writer.write(p,n,{offset:N,packet:packet.state.packet});p.needsUpdate=n.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();
 }
 function update(amount){if(!owns())return;
  const step=plusBenchStep();
  // The camera can look into the open textile tube during bench handling.
  setSleeveSide(step===994323||step===994369||step===994423?T.DoubleSide:originalSide);
  if(lastAmount===amount)return;const before=lead.packedStrands;jacketGeometry.attributes.position.array.set(sourceJacket);original.update.call(model,amount);
  if(lead.curve!==expectedCurve)referenceCurve=lead.curve;if(lead.packedStrands!==before){sourcePoints=lead.packedStrands.map(a=>a.map(p=>p.clone()));prefixPosition=attrs.p.array.slice(0,N*3);prefixNormal=attrs.n.array.slice(0,N*3);}sourceJacket=jacketGeometry.attributes.position.array.slice();
  const strands=sample(sourcePoints,amount),delta=globalJacketTranslation615(amount,sourcePoints,packet);
  const guiding=guidingPlusLoom();
  if(guiding && amount>3 && amount<4)delta.add(dressChannel(amount,strands,sourceJacket,delta));
  if(amount===4){attrs.p.array.set(settledPosition);attrs.n.array.set(settledNormal);attrs.p.needsUpdate=attrs.n.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();}else write(strands);const jp=jacketGeometry.attributes.position;for(let i=0;i<jp.count;i++)jp.setXYZ(i,sourceJacket[i*3]+delta.x,sourceJacket[i*3+1]+delta.y,sourceJacket[i*3+2]+delta.z);jp.needsUpdate=true;jacketGeometry.computeBoundingBox();jacketGeometry.computeBoundingSphere();
  if(guiding && amount>1.22 && amount<1.34)clearFold(amount,strands,geometry,jacketGeometry);
  current={amount,strands,referenceCentreMM:171.54146529311816,packet:packet.state.packet,earlyMouthRadialOffsetMM:0,qualification:'Current sourceclock with materialframe residual; original22stocks/nativeports/gauges preserved; finite qualification only'};
  const centres=Array.from({length:81},(_,i)=>strands.reduce((s,w)=>s.add(w.points[i]),new T.Vector3()).multiplyScalar(1/22)),lengths=[0];for(let i=1;i<=80;i++)lengths.push(lengths.at(-1)+centres[i].distanceTo(centres[i-1]));
  const curve={getLength:()=>lengths[80],getPointAt(t,out=new T.Vector3()){const x=Math.max(0,Math.min(1,t))*lengths[80];let i=0;while(i<79&&lengths[i+1]<x)i++;return out.copy(centres[i]).lerp(centres[i+1],(x-lengths[i])/Math.max(1e-12,lengths[i+1]-lengths[i]));},getTangentAt(t,out=new T.Vector3()){return this.getPointAt(Math.min(1,t+.001),out).sub(this.getPointAt(Math.max(0,t-.001))).normalize();}};
  expectedCurve=lead.curve=curve;model.current={...model.current,wire:curve};lastAmount=amount;
 }
 const wrappedUpdates=descriptors.map((e,i)=>function(from,to,t){if(!owns())return;original.descriptors[i].update.call(e,from,to,t);});
 const wrappedGuides=descriptors.map((e,i)=>function(to,from=0){if(!owns())return[];const points=original.descriptors[i].guide.call(e,to,from);if(i===0&&from===3&&to===4&&guidingPlusLoom()){
  const axis=new T.Vector3(1,0,0),pivot=new T.Vector3(9,-24.6,408);
  for(let j=0;j<points.length;j++)points[j].copy(channelPoint(j/(points.length-1))).sub(pivot).applyAxisAngle(axis,Math.PI/2).add(pivot).multiplyScalar(.001);
  return points;
 }if(i===0)for(let j=0;j<points.length;j++){const amount=T.MathUtils.lerp(from,to,j/(points.length-1)),s=model.shape(amount),delta=globalJacketTranslation615(amount).multiplyScalar(.001).applyAxisAngle(new T.Vector3(1,0,0),T.MathUtils.degToRad(s.unitRotationXDeg));points[j].add(delta);}return points;});
 function retire(notification){if(!active)return;setSleeveSide(originalSide);const handBack=owns()&&!notification;active=false;if(owners.get(viewer)===api)owners.delete(viewer);original.geometry.removeEventListener('dispose',sourceDisposed);geometry.removeEventListener('dispose',ownDisposed);if(model.update===update)model.update=original.update;for(let i=0;i<descriptors.length;i++){if(descriptors[i].update===wrappedUpdates[i])descriptors[i].update=original.descriptors[i].update;if(descriptors[i].guide===wrappedGuides[i])descriptors[i].guide=original.descriptors[i].guide;}if(lead.geometry===geometry)lead.geometry=original.geometry;if(mesh.geometry===geometry)mesh.geometry=original.geometry;if(lead.curve===expectedCurve)lead.curve=referenceCurve;if(model.current?.wire===expectedCurve)model.current={...model.current,wire:referenceCurve};if(viewer.mainLoomNative615===api)delete viewer.mainLoomNative615;if(mesh.userData.nativeMainOwner615===api){for(const k of ['component','manufacturerPart','nativeSourceFaces','geometryOrigin','manufacturerCAD','sourceMeshSHA256','allFacesRetained','sourceGeometry','illustrationRegistration','serviceTask']){if(Object.hasOwn(original.metadata,k))mesh.userData[k]=original.metadata[k];else delete mesh.userData[k];}delete mesh.userData.nativeMainOwner615;}if(handBack&&model.update===original.update&&lead.geometry===original.geometry&&mesh.geometry===original.geometry){model.amount=NaN;model.geometryAmount=NaN;original.update.call(model,lastAmount??4);}if(!viewer.disposed&&notification!==geometry)geometry.dispose();packet.route.dispose();packet.canonical.geometry.dispose();}
 function sourceDisposed(){retire(original.geometry);}function ownDisposed(){retire(geometry);}
 const api={get active(){return active;},get current(){return current;},owns,retire,sourceGeometry:original.geometry,geometry,model};owners.set(viewer,api);viewer.mainLoomNative615=api;lead.geometry=mesh.geometry=geometry;model.update=update;for(let i=0;i<descriptors.length;i++){descriptors[i].update=wrappedUpdates[i];descriptors[i].guide=wrappedGuides[i];}
 Object.assign(mesh.userData,{component:'assemblyMainLead',manufacturerPart:'5031492200',nativeSourceFaces:packet.writer.sourceFaces,geometryOrigin:packet.writer.geometryOrigin,manufacturerCAD:packet.writer.manufacturerCAD,sourceMeshSHA256:packet.writer.sourceMeshSHA256,allFacesRetained:true,sourceGeometry:original.geometry,nativeMainOwner615:api,illustrationRegistration:true});delete mesh.userData.serviceTask;
 original.geometry.addEventListener('dispose',sourceDisposed);geometry.addEventListener('dispose',ownDisposed);const amount=model.amount;lastAmount=null;update(amount);installing=false;return api;
}

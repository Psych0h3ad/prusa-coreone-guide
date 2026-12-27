import {captureLead,isBedLead,settleBedLeads} from './heatbed-free-span.js';
import * as T from 'three';
import {FLOWS} from './data.js?v=20261112-113';
// The bundle is disconnected from the box during the handover. The source
// bed frame still translates rigidly while the flexible span redistributes.
// In One+ 4.23 the heatbed is lifted onto the carrier before the box is wired.
// Its RGB lead belongs to the carrier, independently of the moving bed.
const plusBedMount=v=>v.state?.flow==='build'&&v.operationScene?.plan.workspace==='carrier'&&FLOWS.build.steps[v.state.index]?.officialId===988016;
const viewerBedOnly=v=>v.operationScene?.plan.originalHeatbedMountAssembly===true||plusBedMount(v);
// The three trapezoidal nuts are fitted before the loose leads are
// threaded through the grommet. Keep the seated pose across those steps.
const sourceId=v=>v.operationScene?.plan.gen2Source?.stepID??v.operationScene?.plan.originalSource?.stepID??FLOWS.build.steps[v.state.index]?.officialId;
const resting=v=>v.state?.flow==='build'&&!v.state.explore&&v.state.comparison!=='before'&&
 [842888,842942,842988,988376,988454,988500,1123740,1123818,1123872].includes(sourceId(v));
const selected=v=>!v.operationScene?.full&&(v.operationScene?.plan.detachedBedPacket===true||plusBedMount(v)||resting(v));
function toPrinter(v,node){const m=new T.Matrix4();for(;node&&node!==v.printer;node=node.parent){if(node.matrixAutoUpdate)node.updateMatrix();m.premultiply(node.matrix);}if(node!==v.printer)throw Error('Detached bed must remain in printer hierarchy');return m;}
function authored(v,bed){return toPrinter(v,bed.parent).multiply(new T.Matrix4().compose(bed.userData.sceneRestPosition,bed.userData.sceneRestQuaternion,bed.scale));}
const looseTransfer=v=>v.state?.flow==='build'&&[1123678,842794,988314].includes(sourceId(v));
// The moving plate is highlighted orange. Preserve cable and connector
// colours so thin leads remain legible against it on a phone.
export function keepLeadColour(v,mesh){
 return v.operationScene?.plan?.detachedBedPacket&&looseTransfer(v)&&!v.operationScene.full&&
  (isBedLead(mesh)||['xbBedPlusLug','xbBedMinusLug'].includes(mesh.userData.component));
}
const loosePackets=new WeakMap();
const lugNames=new Set(['xbBedMinusLug','xbBedPlusLug','xbBedMinusFixedLug','xbBedPlusFixedLug']);
function restoreLoosePacket(v){
 const packet=loosePackets.get(v);
 if(!packet)return;
 for(const row of packet){
  const {geometry,source,folded}=row,attrs=geometry.attributes;
  for(const key of ['position','normal']){
   if(attrs[key].array!==folded[key])continue;
   attrs[key].array=source[key];
   attrs[key].needsUpdate=true;
   if(key==='position'){
    row.version=attrs.position.version;
    geometry.boundingBox=source.box;geometry.boundingSphere=source.sphere;
   }else row.normalVersion=attrs.normal.version;
  }
 }
 if(!(looseTransfer(v)||resting(v))||!selected(v))loosePackets.delete(v);
}

function currentSource(row){
 const {geometry,position,normal,source}=row;
 return row.mesh.geometry===geometry&&geometry.attributes.position===position&&geometry.attributes.normal===normal&&
  position.array===source.position&&normal.array===source.normal&&position.version===row.version&&normal.version===row.normalVersion;
}
function foldLoosePacket(v,height,leads){
 let packet=loosePackets.get(v);
 if(!packet||packet.length!==leads.length||packet.some((row,i)=>row.mesh!==leads[i]||!currentSource(row))){
  const previous=packet;
  packet=leads.map(mesh=>{
   const row=previous?.find(r=>r.mesh===mesh);
   return row&&currentSource(row)?row:captureLead(mesh);
  });
  loosePackets.set(v,packet);
 }
 if(!packet.some(row=>row.id==='bedWire')||packet.some(row=>!row.ready))return null;
 settleBedLeads(packet,height,!!v.operationScene.plan.gen2Source,sourceId(v)===988314);
 for(const {geometry,folded} of packet){
  for(const key of ['position','normal']){
   geometry.attributes[key].array=folded[key];
   geometry.attributes[key].needsUpdate=true;
  }
  if(!folded.box){
   geometry.boundingBox=null;geometry.boundingSphere=null;
   geometry.computeBoundingBox();geometry.computeBoundingSphere();
   folded.box=geometry.boundingBox;folded.sphere=geometry.boundingSphere;
  }
  geometry.boundingBox=folded.box;geometry.boundingSphere=folded.sphere;
 }
 return packet;
}
export function detachedBedDatum(v,bed,box){
 restoreLoosePacket(v);
 if(!selected(v)||resting(v))return null;
 if(!bed.geometry.boundingBox)bed.geometry.computeBoundingBox();
 box.copy(bed.geometry.boundingBox).applyMatrix4(authored(v,bed));
 return box.max.z*1000+(205.2-204.59941577673532);
}
export function followDetachedBedPacket(v){
 if(!selected(v))return;
 const bedOnly=viewerBedOnly(v),leads=[],members=[];
 let bed;
 for(const mesh of v.meshes){
  const {cadIndex,component,flexId}=mesh.userData;
  if(!bed&&cadIndex===659)bed=mesh;
  if(isBedLead(mesh)){
   leads.push(mesh);
   if(!bedOnly||flexId!=='rgbWire')members.push(mesh);
  }else if(lugNames.has(component))members.push(mesh);
 }
 const now=toPrinter(v,bed),sourceFrame=authored(v,bed);
 // This source primitive translates the complete carrier along its insertion
 // axis. Copy its authored linear frame; do not manufacture tiny rotations by
 // multiplying a matrix by a numerically computed inverse of that same frame.
 for(const i of[0,1,2,3,4,5,6,7,8,9,10,11,15])if(!Object.is(now.elements[i],sourceFrame.elements[i]))throw Error('Detached bed packet requires its audited translation-only carrier primitive');
 const delta=new T.Matrix4().makeTranslation(now.elements[12]-sourceFrame.elements[12],now.elements[13]-sourceFrame.elements[13],now.elements[14]-sourceFrame.elements[14]);
 const loosePose=(looseTransfer(v)||resting(v))?foldLoosePacket(v,delta.elements[14]*1000,leads):null;
 for(const mesh of members){
  const skin=isBedLead(mesh),lug=lugNames.has(mesh.userData.component);
  const parent=toPrinter(v,mesh.parent),source=skin?new T.Matrix4().compose(mesh.userData.restPosition,mesh.userData.restQuaternion,mesh.scale):mesh.matrix.clone();
  if(lug){mesh.updateMatrix();source.copy(mesh.matrix);}
  if(loosePose&&lug&&!mesh.userData.component.endsWith('FixedLug')){
   const tip=loosePose.find(row=>row.id+'Lug'===mesh.userData.component)?.terminal;
   if(tip)source.premultiply(parent).premultiply(tip).premultiply(parent.clone().invert());
  }
  // This audited primitive is a translation. Preserve the actual writer's
  // quaternion/scale; repeated affine decomposition drifts borrowed lug frames.
  if(bedOnly){
  const localDelta=new T.Vector3(delta.elements[12],delta.elements[13],delta.elements[14]).applyMatrix3(new T.Matrix3().setFromMatrix4(parent.clone().invert()));
  if(skin){mesh.position.copy(mesh.userData.restPosition);mesh.quaternion.copy(mesh.userData.restQuaternion);}
  mesh.position.add(localDelta);
  }else parent.clone().invert().multiply(delta).multiply(parent).multiply(source).decompose(mesh.position,mesh.quaternion,mesh.scale);
 }
 const plan=v.operationScene.plan,step=FLOWS[v.state?.flow]?.steps[v.state?.index];
 v.originalBedTransferReceipt={sourceStepID:plan.originalSource?.stepID??plan.sourceStepID??step?.officialId,programStepID:plan.programOfficialId??step?.programOfficialId??step?.officialId,connectedToBox:false,rigidDelta:delta.elements.slice(),stockUnchanged:true};
}

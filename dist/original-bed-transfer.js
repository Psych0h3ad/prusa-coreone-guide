import * as T from 'three';
import {FLOWS} from './data.js?v=20261112-113';
// During the source-marked handover, the carrier/packet is disconnected from
// the box. Its staging translation is a rigid handover, not extra wire stock.
// In One+ 4.23 the heatbed is lifted onto the carrier before the box is wired.
// Its RGB lead belongs to the carrier, independently of the moving bed.
const plusBedMount=v=>v.state?.flow==='build'&&v.operationScene?.plan.workspace==='carrier'&&FLOWS.build.steps[v.state.index]?.officialId===988016;
const viewerBedOnly=v=>v.operationScene?.plan.originalHeatbedMountAssembly===true||plusBedMount(v);
const selected=v=>!v.operationScene?.full&&(v.operationScene?.plan.detachedBedPacket===true||plusBedMount(v));
function toPrinter(v,node){const m=new T.Matrix4();for(;node&&node!==v.printer;node=node.parent){if(node.matrixAutoUpdate)node.updateMatrix();m.premultiply(node.matrix);}if(node!==v.printer)throw Error('Detached bed must remain in printer hierarchy');return m;}
function authored(v,bed){return toPrinter(v,bed.parent).multiply(new T.Matrix4().compose(bed.userData.sceneRestPosition,bed.userData.sceneRestQuaternion,bed.scale));}
// During insertion the free ends are on the chamber side of the rear panel.
// The One+ build uses the base flow directly, without a source-plan adapter.
const looseTransfer=v=>v.state?.flow==='build'&&[1123678,842794,988314].includes(
 v.operationScene?.plan.gen2Source?.stepID??v.operationScene?.plan.originalSource?.stepID??FLOWS.build.steps[v.state.index]?.officialId
);
const loosePackets=new WeakMap();
const looseSkins=new Set(['bedWire','rgbWire','bedNtcAssembly','xbBedMinus','xbBedPlus']);
const bendEnd=new T.Vector3(.09100061307,.145,.27054599205);
const tailOffsetY=-.015;
const tailPose=new T.Matrix4().makeTranslation(0,bendEnd.y+tailOffsetY,bendEnd.z)
 .multiply(new T.Matrix4().makeRotationX(Math.PI))
 .multiply(new T.Matrix4().makeTranslation(0,-bendEnd.y,-bendEnd.z));
const ramp=(a,b,x)=>T.MathUtils.smoothstep(x,a,b);

function restoreLoosePacket(v){
 const packet=loosePackets.get(v);
 if(!packet)return;
 for(const row of packet){
  const {geometry,source,folded}=row,attrs=geometry.attributes;
  if(attrs.position.array!==folded.position)continue;
  for(const key of ['position','normal']){
   attrs[key].array=source[key];
   attrs[key].needsUpdate=true;
  }
  row.version=attrs.position.version;
  geometry.boundingBox=source.box;geometry.boundingSphere=source.sphere;
 }
 if(!looseTransfer(v)||!selected(v))loosePackets.delete(v);
}

function looseSkin(mesh,upper){
 const geometry=mesh.geometry,{position,normal}=geometry.attributes;
 const source={position:position.array,normal:normal.array,box:geometry.boundingBox,sphere:geometry.boundingSphere};
 const folded={position:position.array.slice(),normal:normal.array.slice()};
 const sleeve=mesh.userData.flexId==='bedWire',stride=sleeve?33:17,jacketEnd=513*stride;
 let passedBend=false,c=1,s=0,pivot=bendEnd,dy=0,dz=0;
 for(let i=0;i<position.count;i++){
  // The first 513 rings run from the bed to the free end. Plug housings,
  // breakouts and the end cap beyond those rings follow the final rigid pose.
  if(i<jacketEnd&&i%stride===0){
   const opposite=i+(stride-1)/2;
   const x=(position.getX(i)+position.getX(opposite))/2;
   const y=(position.getY(i)+position.getY(opposite))/2;
   const z=(position.getZ(i)+position.getZ(opposite))/2;
   if(!passedBend&&x>.05&&x<.085&&z>.18)passedBend=true;
   if(!passedBend){
    const rear=ramp(-.085,-.035,x)*(1-ramp(.016,.045,x))*Number(Math.abs(y-.148)<.009&&z<.058);
    dy=.0045*rear;dz=.012*rear;
   }
   if(passedBend&&c!==-1){
    const amount=ramp(.055,.09,x),angle=Math.PI*amount;
    const right=upper.findIndex(p=>p.x>=x);
    pivot=bendEnd;
    if(amount<1&&right>0){
     const a=upper[right-1],b=upper[right];
     pivot=a.clone().lerp(b,(x-a.x)/(b.x-a.x));
    }
    c=Math.cos(angle);s=Math.sin(angle);dy=tailOffsetY*amount;dz=0;
   }
  }
  if(!sleeve&&i===jacketEnd)continue; // bed-side cap
  const k=i*3,y=source.position[k+1]-pivot.y,z=source.position[k+2]-pivot.z;
  folded.position[k+1]=pivot.y+c*y-s*z+dy;
  folded.position[k+2]=pivot.z+s*y+c*z+dz;
  folded.normal[k+1]=c*source.normal[k+1]-s*source.normal[k+2];
  folded.normal[k+2]=s*source.normal[k+1]+c*source.normal[k+2];
 }
 return {mesh,geometry,source,folded,version:position.version};
}

function foldLoosePacket(v){
 let packet=loosePackets.get(v);
 if(!packet||packet.some(row=>row.mesh.geometry!==row.geometry||row.geometry.attributes.position.array!==row.source.position||row.geometry.attributes.position.version!==row.version)){
  const upper=[],sleeve=v.bedFamily15.materialFrames.sleeve;
  for(let k=0;k<=512;k++){
   const p=sleeve.getPointAt(k/512).multiplyScalar(.001);
   if(p.x>.045&&p.x<bendEnd.x&&p.z>.18&&(!upper.length||p.x>upper.at(-1).x))upper.push(p);
  }
  upper.push(bendEnd);
  packet=v.meshes.filter(m=>looseSkins.has(m.userData.flexId)).map(m=>looseSkin(m,upper));
  loosePackets.set(v,packet);
 }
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
 return tailPose;
}
export function detachedBedDatum(v,bed,box){
 restoreLoosePacket(v);
 if(!selected(v))return null;
 if(!bed.geometry.boundingBox)bed.geometry.computeBoundingBox();
 box.copy(bed.geometry.boundingBox).applyMatrix4(authored(v,bed));
 return box.max.z*1000+(205.2-204.59941577673532);
}
export function followDetachedBedPacket(v){
 if(!selected(v))return;
 const bed=v.meshes.find(m=>m.userData.cadIndex===659),now=toPrinter(v,bed),sourceFrame=authored(v,bed);
 // This source primitive translates the complete carrier along its insertion
 // axis. Copy its authored linear frame; do not manufacture tiny rotations by
 // multiplying a matrix by a numerically computed inverse of that same frame.
 for(const i of[0,1,2,3,4,5,6,7,8,9,10,11,15])if(!Object.is(now.elements[i],sourceFrame.elements[i]))throw Error('Detached bed packet requires its audited translation-only carrier primitive');
 const delta=new T.Matrix4().makeTranslation(now.elements[12]-sourceFrame.elements[12],now.elements[13]-sourceFrame.elements[13],now.elements[14]-sourceFrame.elements[14]);
 const loosePose=looseTransfer(v)?foldLoosePacket(v):null;
 const skins=viewerBedOnly(v)?['bedWire','bedNtcAssembly','xbBedMinus','xbBedPlus']:['bedWire','rgbWire','bedNtcAssembly','xbBedMinus','xbBedPlus'];
 const lugNames=['xbBedMinusLug','xbBedPlusLug','xbBedMinusFixedLug','xbBedPlusFixedLug'];
 for(const mesh of v.meshes){
  const skin=skins.includes(mesh.userData.flexId),lug=lugNames.includes(mesh.userData.component);if(!skin&&!lug)continue;
  const parent=toPrinter(v,mesh.parent),source=skin?new T.Matrix4().compose(mesh.userData.restPosition,mesh.userData.restQuaternion,mesh.scale):mesh.matrix.clone();
  if(lug){mesh.updateMatrix();source.copy(mesh.matrix);}
  if(loosePose&&lug&&!mesh.userData.component.endsWith('FixedLug')){
   source.premultiply(parent).premultiply(loosePose).premultiply(parent.clone().invert());
  }
  // This audited primitive is a translation. Preserve the actual writer's
  // quaternion/scale; repeated affine decomposition drifts borrowed lug frames.
  if(viewerBedOnly(v)){
  const localDelta=new T.Vector3(delta.elements[12],delta.elements[13],delta.elements[14]).applyMatrix3(new T.Matrix3().setFromMatrix4(parent.clone().invert()));
  if(skin){mesh.position.copy(mesh.userData.restPosition);mesh.quaternion.copy(mesh.userData.restQuaternion);}
  mesh.position.add(localDelta);
  }else parent.clone().invert().multiply(delta).multiply(parent).multiply(source).decompose(mesh.position,mesh.quaternion,mesh.scale);
 }
 const plan=v.operationScene.plan,step=FLOWS[v.state?.flow]?.steps[v.state?.index];
 v.originalBedTransferReceipt={sourceStepID:plan.originalSource?.stepID??plan.sourceStepID??step?.officialId,programStepID:plan.programOfficialId??step?.programOfficialId??step?.officialId,connectedToBox:false,rigidDelta:delta.elements.slice(),stockUnchanged:true};
}

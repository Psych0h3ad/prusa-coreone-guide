import * as T from 'three';
import {FLOWS} from '../data.js?v=20261112-113';

// Source1142440 photo1142438 supports the complete uninstalled carrier on foam.
// Five degrees is an authored access motion, not a measured OEM lift angle.
export const WIPER_ACCESS=Object.freeze({manualID:2454,guideID:1117439,stepID:1142440,pivotCADMM:[-177.49999479374696,0,59.9360950779009],axisCAD:[0,-1,0],authoredDegrees:5});
const smooth=x=>x*x*(3-2*x),skins=new Set(['bedWire','rgbWire','bedNtcAssembly','xbBedMinus','xbBedPlus']),lugs=new Set(['xbBedMinusLug','xbBedPlusLug','xbBedMinusFixedLug','xbBedPlusFixedLug']),stack=new Set([777,699,779,701]);
export function wiperCarrierPose(amount){
 if(amount<=0)return {pivot:new T.Vector3(),rotation:new T.Quaternion(),offset:new T.Vector3()};
 const pivot=new T.Vector3(...WIPER_ACCESS.pivotCADMM).multiplyScalar(.001),rotation=new T.Quaternion();
 if(amount>0)rotation.setFromAxisAngle(new T.Vector3(...WIPER_ACCESS.axisCAD),T.MathUtils.degToRad(WIPER_ACCESS.authoredDegrees)*smooth(Math.min(1,amount)));
 return {pivot,rotation,offset:new T.Vector3()};
}
function selected(v){const s=v.operationScene,step=FLOWS[v.state?.flow]?.steps[v.state?.index];return !v.disposed&&v.state?.flow==='build'&&FLOWS.build?.manualID===2454&&step?.officialId===1142440&&s?.plan.gen2WiperCarrierAccess===true&&!s.full&&s.plan.workspace==='carrier';}
function currentPose(v){const count=v.sceneActors.length,p=Math.max(0,Math.min(1,v.operationProgress??0))*count;return wiperCarrierPose(Math.min(1,p,count-p));}
function identityParent(v,m){for(let n=m.parent;n&&n!==v.printer;n=n.parent){if(n.matrixAutoUpdate)n.updateMatrix();if(!n.matrix.equals(new T.Matrix4()))throw Error('Carrier packet source parent frame changed; qualify that frame before access transport');if(n.parent===v.printer)return;}if(m.parent!==v.printer)throw Error('Carrier packet left actual printer hierarchy');}
export function createWiperCarrierAccess(viewer,owner){
 if(viewer.disposed||viewer.gen2Runtime!==owner||viewer.gen2WiperCarrierAccess)throw Error('One live canonical Gen2 runtime/carrier-access owner required');
 const r15=viewer.bedFamily15,r16=viewer.heatbedAssembly,bed=viewer.meshes.find(m=>m.userData.cadIndex===659),carrier=viewer.meshes.find(m=>m.userData.cadIndex===638);if(!r15?.active||!r16?.active||!bed||!carrier)throw Error('Actual oneR15/oneR16/native638/659 required');
 const ownedBedGeometry=bed.geometry,ownedCarrierGeometry=carrier.geometry,written=new Map();let active=true;
 const stackSources=new Map(viewer.meshes.filter(m=>stack.has(m.userData.cadIndex)).map(m=>[m.userData.cadIndex,{mesh:m,geometry:m.geometry,parent:m.parent}]));
 const api={get active(){return active&&!viewer.disposed&&viewer.gen2Runtime===owner&&viewer.gen2WiperCarrierAccess===api&&owner.active&&viewer.bedFamily15===r15&&viewer.heatbedAssembly===r16;},
  datum(box){if(!api.active||!selected(viewer))return null;if(bed.geometry!==ownedBedGeometry||carrier.geometry!==ownedCarrierGeometry)throw Error('Actual carrier/bed source geometry changed owner');identityParent(viewer,bed);if(!bed.geometry.boundingBox)bed.geometry.computeBoundingBox();const p=bed.userData.sceneRestPosition,q=bed.userData.sceneRestQuaternion;if(!p||!q)throw Error('Actual authored Gen2 bed source frame required');box.copy(bed.geometry.boundingBox).applyMatrix4(new T.Matrix4().compose(p,q,bed.scale));return box.max.z*1000+(205.2-204.59941577673532);},
  stackPose(mesh,referenceMM){if(!api.active||!selected(viewer))return null;const source=stackSources.get(mesh.userData.cadIndex);if(source?.mesh!==mesh||source.geometry!==mesh.geometry||source.parent!==mesh.parent)throw Error('Actual terminal-stack source changed owner');identityParent(viewer,mesh);if(!Number.isFinite(referenceMM))throw Error('Actual production stack reference required');const p=mesh.userData.sceneRestPosition.clone();p.z+=referenceMM*.001;const pose=currentPose(viewer);return p.sub(pose.pivot).applyQuaternion(pose.rotation).add(pose.pivot);},
  follow(){if(!api.active||!selected(viewer))return false;const pose=currentPose(viewer),moved=[];for(const mesh of viewer.meshes){const skin=skins.has(mesh.userData.flexId),lug=lugs.has(mesh.userData.component);if(!skin&&!lug)continue;identityParent(viewer,mesh);const p=skin?mesh.userData.restPosition:mesh.position,q=skin?mesh.userData.restQuaternion:mesh.quaternion;if(!p||!q)throw Error('Full canonical material source pose required');const sourceP=p.clone(),sourceQ=q.clone();mesh.position.copy(sourceP).sub(pose.pivot).applyQuaternion(pose.rotation).add(pose.pivot);mesh.quaternion.copy(pose.rotation).multiply(sourceQ);written.set(mesh,{geometry:mesh.geometry,parent:mesh.parent,sourceP,sourceQ,lastP:mesh.position.clone(),lastQ:mesh.quaternion.clone()});moved.push(mesh.userData.flexId??mesh.userData.component);}
   if(skins.size!==new Set(moved.filter(x=>skins.has(x))).size)throw Error('Whole five-skin carrier packet is incomplete');api.receipt={sourceStepID:1142440,wholeCarrierAccess:true,PCBRelativeMotion:false,moved,sourceDatumMM:r15.receipt.nativeCrimpZMM,materialFrame:'canonical source profile, rendered by the same rigid carrier pose',renderedRigidFrame:{pivotCADMetres:pose.pivot.toArray(),rotationQuaternion:pose.rotation.toArray(),offsetCADMetres:pose.offset.toArray()},geometryArraysUnchanged:true,stockGaugeUnchanged:true};return true;},
  receipt:null,
  retire(){if(!active)return;active=false;if(viewer.gen2WiperCarrierAccess===api){if(!viewer.disposed&&viewer.gen2Runtime===owner)for(const[m,r]of written)if(m.parent===r.parent&&m.geometry===r.geometry&&m.position.equals(r.lastP)&&m.quaternion.equals(r.lastQ)){m.position.copy(r.sourceP);m.quaternion.copy(r.sourceQ);}delete viewer.gen2WiperCarrierAccess;}written.clear();stackSources.clear();}
 };viewer.gen2WiperCarrierAccess=api;return api;
}
export function wiperCarrierDatum(v,box){return v.gen2WiperCarrierAccess?.datum(box)??null;}
export function wiperCarrierStackPose(v,mesh,referenceMM){return v.gen2WiperCarrierAccess?.stackPose(mesh,referenceMM)??null;}
export function followWiperCarrierPacket(v){return v.gen2WiperCarrierAccess?.follow()??false;}

import {createGuidedPtfeMaterial} from './gen2/ptfe-guided-route.js';
// Source1111628: complete710mm neutral material map, full original skins/caps.
import*as T from'three';
const owners=new WeakMap(),bindings=new WeakMap(),V=p=>new T.Vector3(...p),smooth=t=>(t=T.MathUtils.clamp(t,0,1))*t*(3-2*t),seatLiftMM=5.684341886080802e-14;
export function bindPreparationPtfe(viewer,owner){if(viewer.disposed)throw Error('Live preparation Viewer required');for(const id of['ptfeTube','bowdenBend']){const e=viewer.fasteners?.entities.get(id);if(!e)throw Error('Actual whole PTFE/guide entity required');const previous=bindings.get(e);if(previous?.owner.active&&previous.owner!==owner)throw Error('Duplicate preparation PTFE/guide owner');const b={id,viewer,owner,fasteners:viewer.fasteners,entity:e,geometry:e.geometry,mesh:e.mesh,position:e.geometry.attributes.position,normal:e.geometry.attributes.normal,pa:e.geometry.attributes.position.array,na:e.geometry.attributes.normal.array,index:e.geometry.index,ia:e.geometry.index?.array,material:e.mesh.material,update:e.update,disposed:false};e.geometry.addEventListener('dispose',()=>{b.disposed=true;});bindings.set(e,b);}}
export function canWritePreparationGuide(e){const b=bindings.get(e);if(!b)throw Error('Bound preparation guide owner required');if(b.viewer.disposed||!b.owner.active||b.disposed)return false;const g=b.geometry;if(b.viewer.fasteners!==b.fasteners||b.fasteners.entities.get(b.id)!==e||e.update!==b.update||e.geometry!==g||e.mesh!==b.mesh||e.mesh.geometry!==g||e.mesh.material!==b.material||g.attributes.position!==b.position||g.attributes.normal!==b.normal||g.attributes.position.array!==b.pa||g.attributes.normal.array!==b.na||g.index!==b.index||g.index?.array!==b.ia)throw Error('Preparation guide ownership changed');return true;}
export function ownsPreparationPtfePose(viewer,e){const b=bindings.get(e);return!!(b&&b.viewer===viewer&&!viewer.disposed&&b.owner.active&&viewer.fasteners===b.fasteners&&b.fasteners.entities.get('ptfeTube')===e&&e.geometry===b.geometry&&e.mesh===b.mesh&&e.mesh.geometry===b.geometry&&[6,7,8,9,10].includes(e.mesh.userData.flexState?.phase));}
export function writePreparationPtfeLift(e,u){return writePreparation(e,u,false);}
export function writePreparationPtfeWithdrawal(e,u){return writePreparation(e,u,true);}
function writePreparation(e,u,withdraw){const b=bindings.get(e);if(!b)throw Error('Bound preparation PTFE owner required');if(b.viewer.disposed||!b.owner.active)return false;if(b.viewer.fasteners!==b.fasteners||b.fasteners.entities.get('ptfeTube')!==e)throw Error('Preparation PTFE entity owner changed');let r=owners.get(e);if(!r){r={e,g:e.geometry,mesh:e.mesh,surface:e.surface,position:e.geometry.attributes.position,normal:e.geometry.attributes.normal,index:e.geometry.index,pa:e.geometry.attributes.position.array,na:e.geometry.attributes.normal.array,ia:e.geometry.index.array,active:true,material:createGuidedPtfeMaterial(e)};r.g.addEventListener('dispose',()=>{r.active=false;});owners.set(e,r);}if(!r.active)return false;if(e.mesh!==r.mesh||e.geometry!==r.g||e.surface!==r.surface||r.mesh.geometry!==r.g||r.g.attributes.position!==r.position||r.g.attributes.normal!==r.normal||r.position.array!==r.pa||r.normal.array!==r.na||r.g.index!==r.index||r.index.array!==r.ia)throw Error('Preparation PTFE geometry ownership changed');u=T.MathUtils.clamp(u,0,1);const pose=withdraw&&u>0?withdrawalPose(r,u):null;return r.material.write(withdraw?1:u,pose);}

function withdrawalPose(r,u){
 const withdrawMM=10*smooth(Math.min(1,u*2)),park=smooth(Math.max(0,(u-.5)*2)),pivot=V(Array.from(r.material.source.rawPoints.slice(0,3))).add(new T.Vector3(0,0,12)),rotation=new T.Quaternion(),offset=new T.Vector3(0,0,39*park);
 return{amount:u,withdrawMM,park,pivot,rotation,offset};
}
export function writePreparationGuideWithdrawal(e,u){
 if(!canWritePreparationGuide(e))return false;const b=bindings.get(e),tube=b.fasteners.entities.get('ptfeTube'),r=owners.get(tube);if(!r)throw Error('Same existing tube map must precede guide transport');
 const pose=withdrawalPose(r,T.MathUtils.clamp(u,0,1)),baseP=e.mesh.userData.restPosition,baseQ=e.mesh.userData.restQuaternion;if(!baseP||!baseQ)throw Error('Actual retained guide source pose required');
 if(!b.guideBase)b.guideBase={p:baseP.clone(),q:baseQ.clone()};
 e.mesh.position.copy(baseP);e.mesh.position.z+=.012;e.mesh.quaternion.copy(baseQ);
 if(pose.park>0){e.mesh.position.sub(pose.pivot.clone().multiplyScalar(.001)).applyQuaternion(pose.rotation).add(pose.pivot.clone().multiplyScalar(.001)).addScaledVector(pose.offset,.001);e.mesh.quaternion.premultiply(pose.rotation);}
 b.guideLast={p:e.mesh.position.clone(),q:e.mesh.quaternion.clone()};e.preparationGuide={phase:8,withdrawMM:pose.withdrawMM,park:pose.park};return true;
}
export function restorePreparationGuidePose(e){
 const b=bindings.get(e);if(!b?.guideLast)return;const r=b.guideLast;b.guideLast=null;
 if(b.viewer.disposed||b.disposed||b.fasteners.entities.get(b.id)!==e||e.mesh!==b.mesh||e.geometry!==b.geometry||e.mesh.geometry!==b.geometry)return;
 if(e.mesh.position.equals(r.p)&&e.mesh.quaternion.equals(r.q)){e.mesh.position.copy(b.guideBase.p);e.mesh.quaternion.copy(b.guideBase.q);}
}

import * as THREE from 'three';
import {GEN2_UPGRADE_RIVETS} from './upgrade-rivet-data.js';

// Every reference names the retained carrier and the original BODY/PIN pair.
// Handling offsets/angles describe the demonstration, not OEM travel dimensions.
export const GEN2_CARRIER_RESTORES=Object.freeze([
 {stepID:1144024,photoIDs:[1144025],parts:[{removalStepID:1110767,refs:[85],rivetStepID:1110767,lines:[1144034,1144034,1144042],park:[650,0,-310],clear:[60,0,0],axis:[1,0,0],name:'右外カバー'}]},
 {stepID:1144096,photoIDs:[1144097,1144099],parts:[
  {removalStepID:1110757,refs:[48,73,158,160],rivetStepID:1110757,lines:[1144108,1144108,1144116],park:[-650,-600,0],clear:[-90,0,0],axis:[-1,0,0],name:'左金属パネル一式'},
  {removalStepID:1110747,refs:[83],rivetStepID:1110747,lines:[1144124,1144124,1144132],park:[-500,0,-310],clear:[-60,0,0],axis:[-1,0,0],name:'左外カバー'}]},
 {stepID:1144416,photoIDs:[1144417,1144419],parts:[{removalStepID:1110737,refs:[87,'ventBlock'],rivetStepID:1110737,rivetOrders:[1,8],lines:[1144428,1144436,1144444],park:[0,-520,-450],clear:[0,0,70],axis:[0,0,1],name:'取り外しておいたトップカバー一式',pivot:[181.751,170,485.788],tilt:[0,24,0],alignLift:[0,0,8]}]}
]);
const source=(s,line)=>({manualID:2435,guideID:1110680,stepID:s.stepID,lineIDs:[line],photoIDs:s.photoIDs.slice()});
const pose=(offset,rotation=[0,0,0])=>({offset:offset.slice(),rotation:rotation.slice()});
const motion=(poses,pivot)=>{
 const fields={motionPivot:[0,0,0],posePath:poses};if(!pivot)return fields;
 const V=p=>new THREE.Vector3(...p),P=V(pivot).multiplyScalar(.001);
 const lengths=poses.slice(1).map((p,i)=>V(p.offset).distanceTo(V(poses[i].offset))+.7*V(p.rotation).distanceTo(V(poses[i].rotation))),total=lengths.reduce((a,b)=>a+b,0);
 fields.rigidPose=u=>{
  const t=Math.max(0,Math.min(1,u));let a,b,f;
  if(t===0){a=b=poses[0];f=0;}else if(t===1){a=b=poses.at(-1);f=0;}
  else{let d=t*t*(3-2*t)*total,k=0;while(k<lengths.length-1&&d>lengths[k])d-=lengths[k++];a=poses[k];b=poses[k+1];f=lengths[k]?d/lengths[k]:1;}
  const axis=V(a.rotation).lerp(V(b.rotation),f),angle=axis.length(),rotation=new THREE.Quaternion(),offset=V(a.offset).lerp(V(b.offset),f).multiplyScalar(.001);
  if(angle){rotation.setFromAxisAngle(axis.multiplyScalar(1/angle),THREE.MathUtils.degToRad(angle));offset.add(P).sub(P.clone().applyQuaternion(rotation));}
  // Zero rotation uses the exact authored translation, avoiding a needless
  // subtract/add of an installed source point at the seat endpoint.
  return{offset,rotation,pivot:new THREE.Vector3()};
 };
 return fields;
};
const scale=(axis,n)=>axis.map(x=>x*n);
export function gen2UpgradeCarrierRestoreProgram(id){
 const s=GEN2_CARRIER_RESTORES.find(s=>s.stepID===id);return s?createGen2CarrierRestoreProgram(s):null;
}
// The right-metal card waits for its separately owned complete removal/park
// handover and source-specific upward engagement. It is not silently animated.
export const GEN2_CARRIER_RESTORE_PENDING=Object.freeze([{stepID:1143900,guideID:1110680,lineIDs:[1143914,1143922,1143930,1143938,1143946,1143954],requiresRemovalStepID:1110843,reason:'Whole retained right-metal stock/park and upward engagement programme pending intake.'}]);
export function createGen2CarrierRestoreProgram(s){
 const actors=[],stock=[];
 for(const p of s.parts){
  const rivets=GEN2_UPGRADE_RIVETS.rivets.filter(r=>r.stepID===p.rivetStepID&&(!p.rivetOrders||p.rivetOrders.includes(r.order))).sort((a,b)=>a.order-b.order);
  const expected=p.rivetStepID===1110737?2:[1110757,1110843].includes(p.rivetStepID)?11:5;
  if(rivets.length!==expected||rivets.some(r=>!r.body||!r.pin))throw Error('Complete original restore BODY/PIN stock required');
  const top=!!p.tilt,camera=top?'top-perspective':p.axis[0]<0?'base-side-left-perspective':'right-perspective';
  const common={axis:p.axis.slice(),camera,handling:true,threaded:false,guideGhost:false,focusMotion:true,focusPadding:16,focusMinDistance:220,guideRadius:5,guideTube:.3,guideArrowLength:8};
  const panel={...common,refs:p.refs.slice(),gen2CarrierRestore:s.stepID,gen2CarrierRemovalStep:p.removalStepID};
  const approach=top?[pose(p.park),pose([0,-520,100]),pose(p.clear),pose(p.alignLift,p.tilt)]:[pose(p.park),pose([p.park[0],p.park[1],p.clear[2]]),pose(p.clear)];
  actors.push({...panel,label:top?'トップカバーの右奥をフレームに合わせる':p.name+'を支えて取付位置へ戻す',officialLine:p.lines[0],gen2Source:source(s,p.lines[0]),gen2RestorePhase:'return',showBefore:false,...motion(approach,top?p.pivot:undefined)});
  actors.push({...panel,label:top?'前側のくぼみにトップカバーを合わせる':p.name+'の穴をフレームに合わせる',officialLine:p.lines[1],gen2Source:source(s,p.lines[1]),gen2RestorePhase:'seat',carry:true,reuse:true,...motion(top?[pose(p.alignLift,p.tilt),pose(p.alignLift),pose([0,0,0])]:[pose(p.clear),pose([0,0,0])],top?p.pivot:undefined)});
  for(const r of rivets){
   const release=scale(r.outAxis,r.pinReleaseMM),withdraw=scale(r.outAxis,r.bodyWithdrawalMM),line=p.lines[2];
   const hardware={...common,axis:r.outAxis.slice(),focusPadding:8,focusMinDistance:65,guideRadius:2,officialLine:line,gen2Source:source(s,line),gen2CarrierRestore:s.stepID,gen2RestoreRivet:r.id};
   actors.push({...hardware,label:p.name+'：保持したリベット'+r.order+'の本体を差し込む',refs:[r.body,r.pin],showBefore:false,gen2UpgradeRivetCarry:r.id,gen2RestorePhase:'body',carriedOffsetRefs:{[r.pin]:release},...motion([pose(withdraw),pose([0,0,0])])});
   actors.push({...hardware,label:p.name+'：同じピンを押し込んで固定する',refs:[r.pin],carry:true,reuse:true,gen2RestorePhase:'pin',...motion([pose(release),pose([0,0,0])])});
  }
  stock.push({removalStepID:p.removalStepID,refs:p.refs.slice(),rivetIDs:rivets.map(r=>r.id),rivetRefs:rivets.flatMap(r=>[r.body,r.pin])});
 }
 return{workspace:'printer',seed:[],actors,focus:s.parts.flatMap(p=>p.refs),chapter:0,step:0,sourceStepID:s.stepID,gen2Generation:'retained-plus',gen2PhysicalDispatch:'source-specific-carrier-restore',gen2CarrierRestore:{manualID:2435,guideID:1110680,stepID:s.stepID,parts:stock},pendingMechanicalActions:[],note:'取り外した同じパネルとリベットを順に戻します。'};
}

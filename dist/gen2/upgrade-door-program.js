import * as T from 'three';
import {rightHandThreadDegrees} from '../fastener-spin.js';

export const GEN2_UPGRADE_DOOR=Object.freeze({
 manualID:2435,guideID:1110664,stepID:1110725,
 lineIDs:[1111250,1111251,1111252,1111253,1111254,1111255,1111256,1111257],
 photoIDs:[1110724,1110723,1110722],
 hingeAxisCADMM:[-178.44637203304407,-208.27588698405032,0],
 screws:[{ref:583,seat:[-164.39653935,-206.92,80.69030256],side:'lower',number:1},{ref:585,seat:[-164.39653935,-206.92,52.69030256],side:'lower',number:2},{ref:579,seat:[-164.39653935,-206.92,410.69030256],side:'upper',number:1},{ref:581,seat:[-164.39653935,-206.92,382.69030256],side:'upper',number:2}],
 //590 resolves the retained adhesive handle or the current source-body clone.
 // The existing director's installed variant filter chooses one physical body.
 doorRefs:[572,590,'doorHandleBodyCurrent','doorHandlePlate','doorHandleScrew0','doorHandleScrew1'],
 hingedLeaves:[575,576],fixedRefs:[574,577,587,589,'doorHingePinLower','doorHingePinUpper'],
 parkCADMM:[-80,-80,0],clearGrooveCADMM:35,screwReleaseCADMM:5,screwParkCADMM:45,
 qualification:'Positions from the complete current181 door manifest and native plate/hinge geometry. 5mm release and nominal0.5mm screw lead are display kinematics for the full M3x5rT stock; no OEM turn count/torque or continuous fit certificate. Park offsets are authored handling positions.'
});
const S=GEN2_UPGRADE_DOOR,H=new T.Vector3(...S.hingeAxisCADMM).multiplyScalar(.001),Q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.PI/2),X=new T.Vector3(1,0,0);
const smooth=u=>{u=T.MathUtils.clamp(u,0,1);return u*u*(3-2*u);};
export const gen2DoorOpeningPose=u=>u<=0?({pivot:new T.Vector3(),rotation:new T.Quaternion(),offset:new T.Vector3()}):({pivot:H.clone(),rotation:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.PI/2*smooth(u)),offset:new T.Vector3()});
function openPose(offset){return{pivot:H.clone(),rotation:Q.clone(),offset:new T.Vector3(...offset).multiplyScalar(.001)};}
function screwPose(s,stage){
 const c=new T.Vector3(...s.seat).multiplyScalar(.001).sub(H).applyQuaternion(Q).add(H),arm=c.clone().sub(H);
 return u=>{
  const f=smooth(1-u),distance=stage==='release'?S.screwReleaseCADMM*f:T.MathUtils.lerp(S.screwReleaseCADMM,S.screwParkCADMM,f);
  const degrees=stage==='release'?rightHandThreadDegrees(360*S.screwReleaseCADMM/.5,S.screwReleaseCADMM)*f:0;
  // Exact authored endpoint rotation, avoiding a3600-degree identity roundtrip.
  const twist=new T.Quaternion();if(stage==='release'&&f>0&&f<1)twist.setFromAxisAngle(X,T.MathUtils.degToRad(degrees));
  return{pivot:H.clone(),rotation:twist.clone().multiply(Q),offset:arm.clone().sub(arm.clone().applyQuaternion(twist)).addScaledVector(X,distance*.001)};
 };
}
const source=lines=>({manualID:S.manualID,guideID:S.guideID,stepID:S.stepID,lineIDs:lines,photoIDs:S.photoIDs.slice(),binding:'source-specific-whole-native-door'});
const act=(refs,label,lines,extra={})=>({refs,label,gen2Source:source(lines),officialLine:lines[0],axis:[0,1,0],distance:0,carry:true,reuse:true,showBefore:true,guideGhost:false,focusMotion:true,focusPadding:9,focusMinDistance:95,...extra});
export function createGen2UpgradeDoorProgram(id){
 if(id!==S.stepID)return null;
 const actors=[act([...S.doorRefs,...S.hingedLeaves,...S.screws.map(s=>s.ref)],'ドアを開き、両ヒンジを開いた位置で保持する',[1111251,1111253,1111255],{handling:true,threaded:false,rigidPose:gen2DoorOpeningPose,focusRefs:[572,575,576],focusPadding:22,focusMinDistance:240})];
 for(const s of S.screws){
  const side=s.side==='lower'?'下':'上',mark=`${s.number}/2`;
  actors.push(act([s.ref],`${side}側のM3x5rTを緩める（${mark}）`,[1111252,...(s.side==='lower'?[1111254]:[1111253])],{remove:true,keepRemoved:true,axis:[1,0,0],rigidPose:screwPose(s,'release'),gen2DoorScrew:s.ref,gen2DoorPhase:'release',focusRefs:[s.ref,s.side==='lower'?576:575],destination:'g2u-door-fasteners'}),
   act([s.ref],`${side}側のM3x5rTを引き抜いて保管する（${mark}）`,[1111252,1111256],{remove:true,keepRemoved:true,axis:[1,0,0],rigidPose:screwPose(s,'park'),gen2DoorScrew:s.ref,gen2DoorPhase:'park',destination:'g2u-door-fasteners'}));
 }
 actors.push(act(S.doorRefs.slice(),'ドアを支え、ヒンジの溝からまっすぐ抜く',[1111253,1111255],{remove:true,keepRemoved:true,handling:true,threaded:false,rigidPose:u=>openPose([0,-S.clearGrooveCADMM*smooth(1-u),0]),destination:'g2u-door-park',focusRefs:[572,575,576],focusPadding:24,focusMinDistance:250}),
  act(S.doorRefs.slice(),'外したドアを安全な場所へ移す',[1111256],{remove:true,keepRemoved:true,handling:true,threaded:false,rigidPose:u=>{const f=smooth(1-u);return openPose([S.parkCADMM[0]*f,T.MathUtils.lerp(-S.clearGrooveCADMM,S.parkCADMM[1],f),0]);},destination:'g2u-door-park',focusRefs:[572,575,576],focusPadding:24,focusMinDistance:250}));
 return{workspace:'printer',pose:'printer-standing',seed:[],focus:[572,575,576],actors,chapter:2,step:2,overview:false,variant:null,gen2PhysicalDispatch:'source-specific-door',gen2UpgradeDoor:true,gen2Generation:'retained-plus',pendingMechanicalActions:[],sourceWarnings:[1111250,1111253,1111257],sourceStepID:S.stepID,settledFocus:[572,575,576],note:'下側から4本を1本ずつ外します。最後のねじを外すときはドアを支えます。ヒンジとピンは本体側に残します。',sourceKinematicsQualification:S.qualification};
}

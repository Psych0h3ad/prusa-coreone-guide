import * as T from'three';
import{rightHandThreadDegrees}from'../fastener-spin.js';
import{SENSOR_ASSEMBLY as S}from'../sensor-assembly-data.js?v=20261111-94';
import{SHORT_INPUT_PTFE as P}from'../side-sensor-ptfe-data.js';

export const GEN2_RIGHT_HANDLE=Object.freeze({manualID:2435,guideID:1110664,stepID:1110833,lineIDs:[1111446,1111447,1111448,1111449,1111450],photoIDs:[1110830,1110832,1110831],
 handleRef:75,colletRef:'sideSensorInputCollet',tubeRef:'sideSensorInputPtfe',screws:[162,164],
 colletPressMM:.6,tubeOutMM:P.referenceEngagementMM+6,screwReleaseMM:8,screwParkMM:24,
 handleIntermediateMM:[35,0,-15],handleParkMM:[80,-270,-50],
 qualification:'Whole existing45mm OD4/ID2.5tube, native889-derived current handle76 and two native M3x8rT stocks. Collet0.6mm, engagement+6mm extraction and handling path reuse the existing SideIR authored reference parameters; not OEM stroke/turn/force data. No sensor/cable/tie disconnect or new geometry.'});
const D=GEN2_RIGHT_HANDLE,A=new T.Vector3(...P.axisOutCAD),smooth=u=>{u=T.MathUtils.clamp(u,0,1);return u*u*(3-2*u);};
const pose=offset=>({offset,rotation:[0,0,0]});
const source=lines=>({manualID:D.manualID,guideID:D.guideID,stepID:D.stepID,lineIDs:lines,photoIDs:D.photoIDs.slice(),binding:'actual-current-Plus-handle-whole-stock'});
const act=(refs,label,lines,extra={})=>({refs,label,gen2Source:source(lines),officialLine:lines[0],axis:[1,0,0],distance:0,motionPivot:[0,0,0],reuse:true,showBefore:true,guideGhost:false,focusMotion:true,focusPadding:7,focusMinDistance:80,...extra});
export function rightHandleScrewFrame(ref){const spec=S.handleScrews.find(s=>s.cad===ref);if(!spec)throw Error('Actual current handle screw frame required');const m=spec.partToWorld;return{pivot:[m[0][3],m[1][3],m[2][3]],out:new T.Vector3(-m[0][2],-m[1][2],-m[2][2]).normalize()};}
function screwMotion(ref,park){const f=rightHandleScrewFrame(ref),pivot=new T.Vector3(...f.pivot).multiplyScalar(.001);return u=>{const q=smooth(1-u),distance=park?T.MathUtils.lerp(D.screwReleaseMM,D.screwParkMM,q):D.screwReleaseMM*q,degrees=park?0:rightHandThreadDegrees(D.screwReleaseMM/.5*360,D.screwReleaseMM)*q,rotation=new T.Quaternion(),spinning=!park&&q>0&&q<1;if(spinning)rotation.setFromAxisAngle(f.out,T.MathUtils.degToRad(degrees));return{pivot:spinning?pivot.clone():new T.Vector3(),rotation,offset:f.out.clone().multiplyScalar(distance*.001)};};}
export function createGen2UpgradeRightHandleProgram(id){
 if(id!==D.stepID)return null;
 const press=A.clone().multiplyScalar(-D.colletPressMM).toArray(),tube=A.clone().multiplyScalar(D.tubeOutMM).toArray();
 const actors=[act([D.colletRef],'黒いコレットを押して保持する',[1111447],{handling:true,posePath:[pose([0,0,0]),pose(press)],gen2RightHandlePhase:'press',focusRefs:[75,D.colletRef]}),
  act([D.tubeRef],'コレットを押したまま45mmのPTFEチューブを抜く',[1111447,1111448],{remove:true,keepRemoved:true,handling:true,axis:P.axisOutCAD,posePath:[pose(tube),pose([0,0,0])],gen2RightHandlePhase:'tube-out',destination:'g2u-right-handle-stock',focusRefs:[D.tubeRef,D.colletRef]}),
  act([D.colletRef],'チューブが抜けたらコレットから指を離す',[1111447,1111448],{handling:true,posePath:[pose(press),pose([0,0,0])],gen2RightHandlePhase:'release-collet',focusRefs:[75,D.colletRef]})];
 for(const [i,ref]of D.screws.entries()){
  const f=rightHandleScrewFrame(ref);actors.push(act([ref],`右ハンドルのM3x8rTを緩める（${i+1}/2）`,[1111449],{remove:true,keepRemoved:true,axis:f.out.toArray(),rigidPose:screwMotion(ref,false),gen2RightHandlePhase:'screw-release',gen2RightHandleScrew:ref,destination:'g2u-right-handle-stock',focusRefs:[ref,75]}),
   act([ref],`右ハンドルのM3x8rTを引き抜いて保管する（${i+1}/2）`,[1111449],{remove:true,keepRemoved:true,axis:f.out.toArray(),rigidPose:screwMotion(ref,true),gen2RightHandlePhase:'screw-park',gen2RightHandleScrew:ref,destination:'g2u-right-handle-stock'}));
 }
 actors.push(act([75,D.colletRef],'センサーを支え、右ハンドルを外して保管する',[1111450],{remove:true,keepRemoved:true,handling:true,posePath:[pose(D.handleParkMM),pose(D.handleIntermediateMM),pose([0,0,0])],gen2RightHandlePhase:'handle-out',destination:'g2u-right-handle-stock',focusRefs:[75,'sensorBody'],focusPadding:18,focusMinDistance:160}));
 return{workspace:'printer',pose:'printer-standing',chapter:2,step:7,seed:[],actors,focus:[75,D.colletRef,D.tubeRef,'sensorBody'],gen2PhysicalDispatch:'source-specific-right-handle',gen2UpgradeRightHandle:true,gen2Generation:'retained-plus',pendingMechanicalActions:[],sourceStepID:D.stepID,
 note:'センサーを支えながら右ハンドルを外します。センサーの配線と長いPTFEは接続したままにします。',settledFocus:[75,D.tubeRef,'sensorBody'],sourceKinematicsQualification:D.qualification};
}

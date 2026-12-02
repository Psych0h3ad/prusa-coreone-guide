import * as T from 'three';
import {FLOWS} from '../data.js?v=20261112-113';
import {rightHandThreadDegrees} from '../fastener-spin.js';

export const GEN2_UPGRADE_BOWDEN_GUIDE=Object.freeze({manualID:2435,guideID:1110664,stepID:1110853,guideRef:560,screwRef:562,nutRef:564,motorMountRef:559,motorRef:567,
 screwAxisCAD:[0,-1,0],screwPivotCADMM:[200.6013763164534,119.3,350.3004610005034],tubePivotCADMM:[196.14999389648438,92,365.6087646484375],tubeSourcePointIndex:958,
 screwPitchMM:.5,releaseTurns:7,releaseMM:3.5,screwParkMM:18,returnApproachMM:3,retainedOffsetMM:2,retainingTurns:2,guideReleaseMM:6,guideParkDegrees:18,
 qualification:'Same complete native560 guide, fullM3x10-562 and retained squareM3nS-564. Actual hardware/710mm tube frames from pinnedRoot181/private207; tube remains unchanged. 6mm handling,18degree swing, nominalM3 pitch and two retaining turns are authored display kinematics, not measured OEM strokes/force. Initial native guide/motor21 and smooth screw/nut252 pairs remain raw and unwaived.'});
const D=GEN2_UPGRADE_BOWDEN_GUIDE,Z=new T.Vector3(0,0,1),A=new T.Vector3(...D.screwAxisCAD),P=new T.Vector3(...D.screwPivotCADMM).multiplyScalar(.001),H=new T.Vector3(...D.tubePivotCADMM).multiplyScalar(.001);
const S=u=>(u=T.MathUtils.clamp(u,0,1))*u*(3-2*u);
function screwPose(distanceMM,degrees){const rotation=new T.Quaternion();if(degrees!==0)rotation.setFromAxisAngle(A,T.MathUtils.degToRad(degrees));return{pivot:degrees===0?new T.Vector3():P.clone(),rotation,offset:A.clone().multiplyScalar(distanceMM*.001)};}
export function gen2BowdenGuideScrewOut(u){
 u=T.MathUtils.clamp(u,0,1);const q=u<.35?S(u/.35):1,mm=u<=.35?D.releaseMM*q:T.MathUtils.lerp(D.releaseMM,D.screwParkMM,S((u-.35)/.65)),degrees=u>0&&u<.35?rightHandThreadDegrees(360*D.releaseTurns,D.releaseMM)*q:0;
 return screwPose(mm,degrees);
}
export function gen2BowdenGuideLoosePose(u){
 u=T.MathUtils.clamp(u,0,1);const mm=D.guideReleaseMM*S(Math.min(1,u*2)),degrees=D.guideParkDegrees*S(Math.max(0,u*2-1)),rotation=new T.Quaternion().setFromAxisAngle(Z,T.MathUtils.degToRad(degrees)),offset=new T.Vector3(0,-mm,0).applyQuaternion(rotation).multiplyScalar(.001);
 return{pivot:degrees===0?new T.Vector3():H.clone(),rotation,offset};
}
export function gen2BowdenGuideScrewRetain(u){
 u=T.MathUtils.clamp(u,0,1);const engage=S(Math.max(0,(u-.75)/.25)),mm=u<=.75?T.MathUtils.lerp(D.screwParkMM,D.returnApproachMM,S(u/.75)):T.MathUtils.lerp(D.returnApproachMM,D.retainedOffsetMM,engage),degrees=u>.75&&u<1?rightHandThreadDegrees(360*D.retainingTurns,D.retainedOffsetMM-D.returnApproachMM)*engage:0;
 return screwPose(mm,degrees);
}
export function createGen2UpgradeBowdenGuideProgram(id,primary){
 if(id!==D.stepID)return null;
 if(primary?.officialId!==D.stepID||primary.gen2Source?.manualID!==D.manualID||primary.gen2Source.guideID!==D.guideID)throw Error('Actual2435/1110664/1110853 source required');
 const line=n=>{const r=primary.primaryInstructions.find(l=>l.lineID===n);if(!r?.text)throw Error('Canonical source line missing:'+n);return r.text;};for(const n of[1111513,1117315,1111514,1111515])line(n);
 const source=lines=>({manualID:D.manualID,guideID:D.guideID,stepID:D.stepID,lineIDs:lines,photoIDs:[1110852],binding:'actual-retained-guide560-M3x10-562-nut564'}),act=(refs,label,lines,rigidPose)=>({refs,label,gen2Source:source(lines),officialLine:lines[0],rigidPose,axis:D.screwAxisCAD.slice(),distance:0,carry:true,reuse:true,showBefore:true,handling:true,focusMotion:true,guideGhost:false,focusPadding:8,focusMinDistance:95});
 return{workspace:'printer',pose:'printer-standing',seed:[],chapter:0,step:0,overview:false,gen2Generation:'retained-plus',gen2PhysicalDispatch:'source-specific-upper-bowden-guide',gen2UpgradeBowdenGuide:true,focus:[560,562,559],settledFocus:[560,562,564],pendingMechanicalActions:[],sourceKinematicsQualification:D.qualification,
 actors:[act([D.screwRef],'同じM3x10ねじを緩めて引き抜く',[1111513],gen2BowdenGuideScrewOut),{...act([D.guideRef],'Bowden guideをマウントから外し、PTFEチューブに掛けておく',[1111513,1111514,1111515],gen2BowdenGuideLoosePose),carry:false},{...act([D.screwRef],'同じM3x10ねじを数回転だけ戻し、ナットを保持する',[1117315],gen2BowdenGuideScrewRetain),optionalSource:true}],
 note:'モーターマウント側のBowden guideを外します。guideは同じPTFEチューブに掛けたままにし、ねじを数回転戻してナットを保持します。Nextruder側のbowden-bendとは別の部品です。'};
}
export function withGen2UpgradeBowdenGuideState(scene,state,director){
 const flow=FLOWS[state.flow];if(flow?.manualID!==D.manualID||scene.full||state.explore||state.comparison!=='after')return scene;
 const first=flow.steps.findIndex(s=>s.officialId===D.stepID);if(first<0||state.index<=first)return scene;
 const previous=director.compile(state.flow,state.variant||'screw')[first];if(!previous?.plan.gen2UpgradeBowdenGuide)return scene;
 const foreign=ref=>{const owned=new Set(director.resolve([ref]));return scene.actors.some(a=>a.nodes.some(m=>owned.has(m)))||(scene.plan.workpiecePoses??[]).some(p=>director.resolve(p.refs).some(m=>owned.has(m)));};
 const q=new T.Quaternion().setFromAxisAngle(Z,T.MathUtils.degToRad(D.guideParkDegrees)),guideOffsetMM=new T.Vector3(0,-D.guideReleaseMM,0).applyQuaternion(q).toArray(),poses=[];
 if(!foreign(D.guideRef))poses.push({refs:[D.guideRef],pivot:D.tubePivotCADMM,rotation:[0,0,D.guideParkDegrees],offset:guideOffsetMM});
 if(!foreign(D.screwRef))poses.push({refs:[D.screwRef],pivot:[0,0,0],rotation:[0,0,0],offset:[0,-D.retainedOffsetMM,0]});
 return{...scene,plan:{...scene.plan,workpiecePoses:[...(scene.plan.workpiecePoses??[]),...poses],gen2UpperBowdenGuideCarriedFrom:D.stepID},gen2UpperBowdenGuideReceipt:{sourceStepID:D.stepID,retainedGuideRef:D.guideRef,sameScrewRef:D.screwRef,nutStaysInMount:D.nutRef,tubeStockMM:710,noTubeWriter:true,carriedPoses:poses.length}};
}

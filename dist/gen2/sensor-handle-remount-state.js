import {followRemountTube} from './upgrade-sensor-tube.js';
import {FLOWS} from '../data.js?v=20261112-113';
import {SENSOR_HANDLE_REMOUNT as D} from './sensor-handle-remount-data.js';
import {remountPose,workpiecePose,remountAttachmentRefs} from './sensor-handle-remount-frames.js';
export function withSensorHandleRemountState(scene,state,director){
 const flow=FLOWS[state.flow];if(flow?.manualID!==D.manualID||scene.full||state.explore||state.comparison!=='after')return scene;
 const ix=id=>flow.steps.findIndex(s=>s.officialId===id),start=ix(D.handleRemoval),metal=ix(D.metalRemoval),lean=ix(D.leanStep),first=ix(D.firstStep),second=ix(D.secondStep),restore=ix(D.restoreStep),tube=ix(D.tubeStep),n=state.index;
 if(n<start)return scene;const bank=director.compile(state.flow,state.variant||'screw');if(!bank[start]?.plan.gen2SupportedHandleRemoval)throw Error('Actual retained-handle removal ownership required');
 const active=new Set(scene.actors.flatMap(a=>a.nodes)),poses=[],shown=new Set(scene.visible),receipts=[];
 const add=(refs,pose)=>{const ms=director.resolve(refs);ms.forEach(m=>shown.add(m));const inactive=ms.filter(m=>!active.has(m));if(inactive.length){const ownedRefs=refs.filter(r=>director.resolve([r]).every(m=>!active.has(m)));if(ownedRefs.length)poses.push(workpiecePose(ownedRefs,remountPose(director,pose)));}receipts.push({refs:refs.slice(),pose,activeActorOwns:ms.some(m=>active.has(m))});};
 if(n>start){
  add(D.handleRefs,n<first?'stockHandle':n<restore?'lean':'identity');
  add([162],n<first?'stock162':n<restore?'lean':'identity');add([164],n<second?'stock164':n<restore?'lean':'identity');
  add([D.tubeRef],n<tube?'stockTube':'identity');
  add(D.sensorRefs,n<first?'identity':n<second?'firstTilt':n<restore?'lean':'identity');
 }
 if(n>=lean&&n<restore)add([...D.coreRefs,...D.panelHardwareRefs],'lean');
 else if(n>metal&&n<lean)add(D.panelHardwareRefs,'removedMetal');
 const blend=n<=first?0:n<restore?1:0;
 return{...scene,visible:[...shown],plan:{...scene.plan,workpiecePoses:[...(scene.plan.workpiecePoses||[]),...poses],gen2SupportedSensorHandle:true,gen2SensorTetherRestBlend:blend,gen2SupportedHandleStock:{sourceRemoval:D.handleRemoval,firstMate:D.firstStep,secondMate:D.secondStep,installed:n>restore,stock:receipts,attachmentRefs:remountAttachmentRefs(),noNewStock:true}}};
}
export function sensorHandleTetherBlend(viewer){
 if(!viewer.operationScene?.plan.gen2SupportedSensorHandle)return undefined;
 followRemountTube(viewer);
 const actors=viewer.sceneActors||[],q=Math.max(0,Math.min(1,viewer.operationProgress||0))*actors.length,i=Math.min(actors.length-1,Math.floor(q)),t=q>=actors.length?1:q-Math.floor(q);let value=viewer.operationScene.plan.gen2SensorTetherRestBlend||0;
 for(let j=0;j<=i;j++){const b=actors[j]?.gen2SensorTetherBlend;if(!b)continue;if(j<i)value=b[1];else{const e=t*t*(3-2*t);value=b[0]+(b[1]-b[0])*e;}}
 return value;
}

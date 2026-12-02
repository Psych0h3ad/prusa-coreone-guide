import{FLOWS}from'../data.js?v=20261112-113';
import{SHORT_INPUT_PTFE as P}from'../side-sensor-ptfe-data.js';
import{GEN2_RIGHT_HANDLE as D,rightHandleScrewFrame}from'./upgrade-right-handle-program.js';

export function withGen2UpgradeRightHandleState(scene,state,director){
 const flow=FLOWS[state.flow];if(flow?.manualID!==D.manualID||scene.full||state.explore||state.comparison!=='after')return scene;
 const index=flow.steps.findIndex(s=>s.officialId===D.stepID);if(index<0||scene.plan.gen2UpgradeRightHandleRestore||scene.plan.gen2HandleSourceManaged)return scene;
 const implemented=director.compile(state.flow,state.variant||'screw')[index];if(!implemented?.plan.gen2UpgradeRightHandle)return scene;
 if(state.index<index)return{...scene,plan:{...scene.plan,gen2UpgradeRightHandlePreparedFrom:D.stepID}};if(state.index===index)return scene;
 const nodes=[...new Set(implemented.actors.flatMap(a=>a.nodes))],poses=[{refs:[D.tubeRef],pivot:[0,0,0],rotation:[0,0,0],offset:P.axisOutCAD.map(a=>a*D.tubeOutMM)},{refs:[75,D.colletRef],pivot:[0,0,0],rotation:[0,0,0],offset:D.handleParkMM},...D.screws.map(ref=>({refs:[ref],pivot:[0,0,0],rotation:[0,0,0],offset:rightHandleScrewFrame(ref).out.multiplyScalar(D.screwParkMM).toArray()}))];
 return{...scene,visible:[...new Set([...scene.visible,...nodes])],plan:{...scene.plan,workpiecePoses:[...(scene.plan.workpiecePoses||[]),...poses],gen2UpgradeRightHandleCarriedFrom:D.stepID,gen2UpgradeRightHandleRestorationPending:true}};
}

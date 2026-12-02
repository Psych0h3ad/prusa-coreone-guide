import {FLOWS}from'../data.js?v=20261112-113';
import {GEN2_UPGRADE_DOOR as D}from'./upgrade-door-program.js';

// No resources, foreign service owners or mutable entity hooks are installed.
// The source scene owns deterministic poses of complete existing printer parts.
export function withGen2UpgradeDoorState(scene,state,director){
 const flow=FLOWS[state.flow];
 if(flow?.manualID!==D.manualID||scene.full||state.explore||state.comparison!=='after')return scene;
 const first=flow.steps.findIndex(s=>s.officialId===D.stepID);
 if(first<0||state.index<=first||scene.plan.gen2UpgradeDoorRestore)return scene;
 // Carry only after the exact implemented source stage exists in this bank.
 const implemented=director.compile(state.flow,state.variant||'screw')[first];
 if(!implemented?.plan.gen2UpgradeDoor)return scene;
 // Use the compiled current installed variant, never all library alternatives.
 const nodes=[...new Set(implemented.actors.flatMap(a=>a.nodes))],q=[0,0,-90],pivot=D.hingeAxisCADMM;
 const poses=[{refs:D.hingedLeaves,pivot,rotation:q,offset:[0,0,0]},{refs:D.screws.map(s=>s.ref),pivot,rotation:q,offset:[D.screwParkCADMM,0,0]},{refs:D.doorRefs,pivot,rotation:q,offset:D.parkCADMM}];
 return{...scene,visible:[...new Set([...scene.visible,...nodes])],plan:{...scene.plan,workpiecePoses:[...(scene.plan.workpiecePoses||[]),...poses],gen2UpgradeDoorCarriedFrom:D.stepID,gen2UpgradeDoorRestorationPending:true}};
}

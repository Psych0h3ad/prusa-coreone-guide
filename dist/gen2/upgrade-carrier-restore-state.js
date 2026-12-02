// This is endpoint bookkeeping, not a second geometry writer. Current actors
// approach from absolute offsets relative to the untouched installed source pose.
export function gen2CarrierRestoreState(bank,index){
 const restored=new Map();
 for(let i=0;i<=index;i++){
  const scene=bank[i],p=scene?.plan.gen2CarrierRestore;if(!p)continue;
  if(p.manualID!==2435||p.guideID!==1110680||p.stepID!==scene.plan.sourceStepID||!Array.isArray(p.parts))throw Error('Current-source restore stock binding required');
  for(const part of p.parts){
   const actors=scene.actors.filter(a=>a.gen2CarrierRemovalStep===part.removalStepID);
   if(actors.length!==2||actors.some(a=>!a.nodes.length))throw Error('Whole carrier return/seat programme required');
   const removed=bank.slice(0,i).find(s=>s.plan.gen2PanelStockDefinition?.stepID===part.removalStepID);
   const original=new Set(removed?.actors.filter(a=>a.gen2PanelCarrier===part.removalStepID).flatMap(a=>a.nodes));
   const allReturned=new Set(actors.flatMap(a=>a.nodes)),returned=part.attachmentSource?new Set([...allReturned].filter(m=>original.has(m))):allReturned;
   if(part.attachmentSource){const a=part.attachmentSource,first=bank.slice(0,i).find(s=>s.plan.sourceStepID===a.firstStep),second=bank.slice(0,i).find(s=>s.plan.sourceStepID===a.stepID);if(!first?.plan.gen2SensorHandleFirst||!second?.plan.gen2SensorHandleRemount)throw Error('Actual two-source retained attachment handover required');const expected=new Set([...first.actors,...second.actors].flatMap(x=>x.nodes)),extra=new Set([...allReturned].filter(m=>!original.has(m)));if(expected.size!==extra.size||[...expected].some(m=>!extra.has(m)))throw Error('Same complete first/second mounted handle/sensor stock required');}
   if(!removed?.plan.gen2UpgradePanelHandover||original.size!==returned.size||[...original].some(m=>!returned.has(m)))throw Error('Same complete previously removed carrier required');
   const expected=new Set(part.rivetRefs),actual=new Set(scene.actors.filter(a=>a.gen2RestoreRivet&&part.rivetIDs.includes(a.gen2RestoreRivet)).flatMap(a=>a.refs));
   if(expected.size!==actual.size||[...expected].some(ref=>!actual.has(ref)))throw Error('Both retained rivet halves required');
   const components=new Set(scene.actors.filter(a=>part.rivetIDs.includes(a.gen2RestoreRivet)).flatMap(a=>a.nodes.map(m=>m.userData.component)));
   if([...expected].some(ref=>!components.has(ref)))throw Error('Retained rivet BODY/PIN meshes must both resolve');
   restored.set(part.removalStepID,{sourceStepID:p.stepID,current:i===index,refs:part.refs.slice(),rivetIDs:part.rivetIDs.slice(),installed:i<index});
  }
 }
 return restored;
}

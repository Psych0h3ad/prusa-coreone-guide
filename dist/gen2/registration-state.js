// Counts become observations only after the complete public Viewer is ready.
// This module has no eager registrar imports, so Plus/Original can load the
// shared Viewer without importing or installing a Gen2 source bank.
const registrations=new Map(),observed=new WeakMap();
export function recordGen2Registration(flow,registration){
 if(!['build','upgrade'].includes(flow)||registration.flow!==flow)throw Error('Actual Gen2 flow registration required');
 if(registrations.has(flow)&&registrations.get(flow)!==registration)throw Error('Gen2 flow already has a registration owner');
 registrations.set(flow,registration);
}
export function observeGen2Registration(viewer){
 if(!viewer?.loaded||viewer.disposed||!viewer.gen2Runtime?.active)return null;
 const director=viewer.director,rows=[];
 for(const flow of ['build','upgrade']){
  const reg=registrations.get(flow);if(!reg)throw Error('Both primary registrars must precede the Viewer');
  const scenes=director.compile(flow,'screw');
  reg.programmedStages=scenes.filter(s=>s.actors.length).length;
  reg.actorEntries=scenes.reduce((n,s)=>n+s.actors.length,0);reg.runtimeObserved=true;
  rows.push({flow,manualID:reg.manualID,stages:reg.stages,programmedStages:reg.programmedStages,actorEntries:reg.actorEntries,
   manualOnlyStages:scenes.filter(s=>!s.actors.length).length,
   unresolvedDeclaredActors:scenes.flatMap(s=>s.plan.actors.length===s.actors.length?[]:[{stepID:s.plan.gen2Source?.stepID,declared:s.plan.actors.length,resolved:s.actors.length}])});
 }
 const receipt={actualRootProviders:true,privateIntermediate:true,flows:rows,completeMechanics:false};observed.set(viewer,receipt);return receipt;
}
export function observedGen2Registration(viewer){return !viewer?.disposed?observed.get(viewer)??null:null;}

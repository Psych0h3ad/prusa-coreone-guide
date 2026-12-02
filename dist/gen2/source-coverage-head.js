import {HEAD_SOURCE} from './nextruder-programmes.js';
// These are source instructions, mechanical actions and prerequisites, not a
// count of every manual card as an animated operation.
const inspection={1111672:'Press the existing connector latch; P1 latch articulation pending',1111674:'MainJ13 must remain connected',1111729:'Press existing right connector latches',1111763:'Upper thumb screw807 remains installed',1111815:'Support the body while removing final827',1111875:'862/868 remain captive, no replacement stock'};
export function register_source_coverage(primary,plan){
 if(!HEAD_SOURCE.steps.includes(primary.officialId))return null;
 const ids=new Set(primary.primaryInstructions.map(l=>l.lineID)),actions=plan.actors.map((a,index)=>({index,lineID:a.officialLine,refs:(a.refs??a.flex).slice(),kind:a.flex?'retained-lead-unplug':a.gen2NextruderScrew?'retained-screw-motion':'retained-whole-stock-handling'}));
 for(const a of actions)if(!ids.has(a.lineID))throw Error('Head programme cites a foreign lineID');
 const rows=primary.primaryInstructions.map(l=>({lineID:l.lineID,kind:actions.some(a=>a.lineID===l.lineID)?'physical-action':inspection[l.lineID]?'inspection-or-handling-prerequisite':'unmapped',actors:actions.filter(a=>a.lineID===l.lineID).map(a=>a.index),prerequisite:inspection[l.lineID]??null}));
 if(rows.some(r=>r.kind==='unmapped'))throw Error('Unclassified primary head instruction '+primary.officialId);
 return{manualID:2435,guideID:1110664,stepID:primary.officialId,photoIDs:primary.gen2Source.photoIDs.slice(),primaryLines:rows,actors:actions,pending:plan.pendingMechanicalActions,mainJ13:'retained-connected',classification:'registered mechanical programme with named articulation/reference qualifications; not OEM-fit or whole140 completion'};
}

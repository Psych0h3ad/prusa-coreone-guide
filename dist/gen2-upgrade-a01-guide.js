import {clearPort,retirePort,PORT_STEPS} from './gen2/upgrade-ptfe-port.js';
import {FLOWS} from './data.js?v=20261112-113';
import {bindPreparationPtfe} from './gen2-preparation-ptfe-material.js';
import {inspectRetainedM54,retainedM54RemovalActor,M54_REMOVAL} from './gen2-upgrade-a01-port-motion.js';

const owners=new WeakMap(),entityOwners=new WeakMap(),STEP=1111084,LINE=1111628;
const ids=['ptfeTube','bowdenBend'];
let retainedPlusSource;
const pending=[
 {sourceStepID:STEP,lineIDs:[1111629],action:'コレットの押下は未実装です。実物の黒いM5-4継手に対する解放形状・ストロークは未確認です。管を抜く前に公式手順のコレット押下を確認してください。'},
 {sourceStepID:STEP,lineIDs:[1111631],action:'継手は現在の完全なM5-4参考形状を同じ個体として動かします。実物の内部・ねじピッチ・8mmレンチ動作は未確認です。'}
];
export function gen2UpgradeA01GuideProgram(id,source){
 if(id!==STEP)return null;
 const line=source?.primaryInstructions.find(l=>l.lineID===LINE);
 if(source?.officialId!==STEP||source.gen2Source?.manualID!==2435||source.gen2Source.guideID!==1110664||!line?.text)throw Error('Actual2435/1110664/1111084/1111628 primary source required');
 const withdrawal=source.primaryInstructions.find(l=>l.lineID===1111630);
 if(!withdrawal?.text)throw Error('Canonical1111630 primary instruction required');
 return {workspace:'printer',seed:[],actors:[{flex:ids.slice(),axis:[0,0,1],distance:0,to:6,fromStates:{ptfeTube:7,bowdenBend:3},reuse:true,showBefore:true,focusMotion:true,label:line.text,officialLine:LINE,primaryLineID:LINE,gen2A01Guide:true,sourceAction:'source1111628-whole-guide-fixed-stock-PTFE-joint-lift',gen2Source:{manualID:2435,guideID:1110664,stepID:STEP,lineIDs:[LINE]}},
 {flex:ids.slice(),axis:[0,0,1],distance:0,to:8,fromStates:{ptfeTube:6,bowdenBend:6},reuse:true,showBefore:true,focusMotion:true,label:withdrawal.text,officialLine:1111630,primaryLineID:1111630,gen2A01Guide:true,sourceAction:'source1111630-same-whole710mm-PTFE-withdraw-and-guide-park',gen2Source:{manualID:2435,guideID:1110664,stepID:STEP,lineIDs:[1111630]},manualPreconditionLineIDs:[1111629],motionQualification:'Same710mm tube withdrawn upward, then held clear above the fitting with the complete guide. Source1111085/1111086 show upward guide/collet handling;14mm release and35mm extra lift are authored controls, not measured OEM travel. No sideways/downward flip is required.'},
 {...retainedM54RemovalActor(source),gen2A01Fitting:true}],focus:['bowdenBend'],chapter:0,step:0,gen2PhysicalDispatch:'none',gen2Generation:'retained-plus',gen2A01Guide:true,pendingMechanicalActions:pending.map(p=>({...p,lineIDs:p.lineIDs.slice()})),motionQualification:'Partial source1111084: actual same710mm tube/guide lift+withdrawal and same two-piece inferredM54 reference removal. Collet release and wrench remain manual-only/unqualified. No manufacturer-CAD/pitch, force, complete-source-stage or wholeGen2 fit claim.'};
}
export function bindGen2A01RetainedPlusSource(build,plans){
 if(build?.steps.length!==379||build.steps[0].officialId!==982324)throw Error('Complete retained Plus source producer required');
 if(retainedPlusSource){if(retainedPlusSource.build!==build||retainedPlusSource.plans!==plans)throw Error('Retained Plus source producer changed');return;}
 const result={};
 for(const step of build.steps)for(const a of plans[step.officialId].actors)for(const id of a.flex??[])result[id]=a.to;
 retainedPlusSource={build,plans,flex:Object.freeze(result)};
}
function baseFlex(){if(!retainedPlusSource)throw Error('Bind the actual retained Plus source before A01 registration');return {...retainedPlusSource.flex};}
export const retainedGen2UpgradePlusFlex=()=>Object.freeze(baseFlex());
function ownerFor(viewer){
 let o=owners.get(viewer);
 if(o)return o;
 if(viewer.disposed||!viewer.gen2Runtime?.active)throw Error('One live actual Gen2 runtime required for retained guide action');
 const runtime=viewer.gen2Runtime,fasteners=viewer.fasteners,entities=ids.map(id=>fasteners?.entities.get(id));
 if(entities.some(e=>!e))throw Error('Same complete retained PTFE and guide required');
 const fitting=inspectRetainedM54(viewer).nodes.map(mesh=>({mesh,geometry:mesh.geometry,attributes:Object.fromEntries(Object.entries(mesh.geometry.attributes).map(([k,a])=>[k,{attribute:a,array:a.array}])),index:mesh.geometry.index,indexArray:mesh.geometry.index?.array,material:mesh.material}));
 o={enabled:true,retired:false,fitting,runtime,fasteners,entities,get active(){return this.enabled&&!this.retired&&!viewer.disposed&&viewer.gen2Runtime===runtime&&runtime.active&&viewer.fasteners===fasteners&&ids.every((id,i)=>fasteners.entities.get(id)===entities[i]);}};
 bindPreparationPtfe(viewer,o);owners.set(viewer,o);for(const e of entities)entityOwners.set(e,{viewer,owner:o});viewer.gen2UpgradeA01Guide=o;return o;
}
export function withGen2UpgradeA01Guide(viewer,state,scene){
 clearPort(viewer);
 const flow=FLOWS[state.flow],step=flow?.steps[state.index],isUpgrade=state.flow==='upgrade'&&flow?.manualID===2435;
 let o=owners.get(viewer);
 if(!isUpgrade||!step){if(o)o.enabled=false;return scene;}
 // Actual before/full reference uses retained Plus flex, never Gen2-kit final
 // material states. Native bodies/visibility/poses remain the ordinary scene's.
 const ordinary=scene.full||state.explore||state.comparison==='before';
 if(ordinary){if(o)o.enabled=false;const prior=baseFlex();return {...scene,flexStates:prior,finalFlexStates:prior};}
 const index=flow.steps.findIndex(s=>s.officialId===STEP);
 if(index<0)throw Error('Actual2435 source1111084 absent');
 const foreign=(scene.actors??[]).some(a=>!a.gen2A01Guide&&a.flex?.some(id=>ids.includes(id)));
 if(foreign){if(o)o.enabled=false;return scene;}
 // Canonical same710 source stays engaged through native560 until the actual port-removal programme.
 o=ownerFor(viewer);o.enabled=true;
 const installIndex=flow.steps.findIndex(s=>s.officialId===PORT_STEPS.install),connectIndex=flow.steps.findIndex(s=>s.officialId===PORT_STEPS.connect);
 const before=state.index<=index||state.index>connectIndex,from={...scene.flexStates,ptfeTube:before?7:8,bowdenBend:before?3:8},final={...(scene.finalFlexStates??scene.flexStates),ptfeTube:from.ptfeTube,bowdenBend:from.bowdenBend};
 for(const r of o.fitting){const g=r.mesh.geometry;if(g!==r.geometry||r.mesh.material!==r.material||g.index!==r.index||g.index?.array!==r.indexArray||Object.entries(r.attributes).some(([k,a])=>g.attributes[k]!==a.attribute||g.attributes[k].array!==a.array))throw Error('Retained M54 reference geometry/storage owner changed');}
 let actors=scene.actors;
 if(step.officialId===STEP){
  actors=scene.actors.map(a=>a.gen2A01Guide?{...a,fromStates:a.to===8?{ptfeTube:6,bowdenBend:6}:{ptfeTube:7,bowdenBend:3}}:a);
  const matching=actors.filter(a=>a.gen2A01Guide);
  if(matching.length!==2||matching.some(a=>a.nodes.length!==2||!o.entities.every(e=>a.nodes.includes(e.mesh)))||actors.filter(a=>a.gen2A01Fitting).length!==1||actors.find(a=>a.gen2A01Fitting).nodes.some(m=>!o.fitting.some(r=>r.mesh===m)))throw Error('Source1111628 must resolve to the same two whole retained entities');
  final.ptfeTube=8;final.bowdenBend=8;
 }
 if(step.officialId===PORT_STEPS.connect){
  actors=actors.map(a=>a.gen2A01Guide?{...a,fromStates:{ptfeTube:a.to===9?8:9,bowdenBend:a.to===9?8:9}}:a);
  final.ptfeTube=7;final.bowdenBend=3;
 }
 const foreignFitting=scene.actors.some(a=>!a.gen2A01Fitting&&a.nodes?.some(m=>o.fitting.some(r=>r.mesh===m)))||(scene.plan.workpiecePoses??[]).some(p=>viewer.director.resolve(p.refs).some(m=>o.fitting.some(r=>r.mesh===m)));
 const plan=state.index>index&&state.index<installIndex&&!foreignFitting?{...scene.plan,workpiecePoses:[...(scene.plan.workpiecePoses??[]),{refs:[818],pivot:[0,0,0],rotation:[0,0,0],offset:[0,-M54_REMOVAL.forwardParkMM,M54_REMOVAL.postThreadLiftMM]}]}:scene.plan;
 return {...scene,plan,actors,flexStates:from,finalFlexStates:final,gen2A01GuideReceipt:{sourceStepID:STEP,lineID:LINE,atAction:step.officialId===STEP,carriedEnd:state.index>index&&state.index<=connectIndex,stockMM:710,extraMeshes:0,writer:'same source03 owner with complete710mm withdrawal extension',implementedLineIDs:scene.plan.gen2PortSource?actors.map(a=>a.officialLine):[],manualOnlyLineIDs:[],fittingIsUnverifiedReference:true,carriedFitting:state.index>index&&state.index<installIndex&&!foreignFitting,pendingLineIDs:[]}};
}
export function retireGen2UpgradeA01Guide(viewer){retirePort(viewer);const o=owners.get(viewer);if(!o)return false;o.enabled=false;o.retired=true;for(const e of o.entities)if(entityOwners.get(e)?.owner===o)entityOwners.delete(e);if(viewer.gen2UpgradeA01Guide===o)delete viewer.gen2UpgradeA01Guide;owners.delete(viewer);return true;}
// Restoring a carried endpoint is valid outside the action. A held in-flight
// update from the old card is not allowed to restart motion on another card.
export function gen2A01GuideAllowsUpdate(entity,from,to,t){
 const b=entityOwners.get(entity);if(!b)return true;
 const {viewer,owner}=b;if(!owner.active)return false;
 const s=viewer.state,flow=FLOWS[s?.flow],step=flow?.steps[s?.index];
 if(s?.flow!=='upgrade'||flow?.manualID!==2435||s.explore||s.comparison==='before')return false;
 if(step?.officialId===STEP||step?.officialId===PORT_STEPS.connect)return true;
 const index=flow.steps.findIndex(s=>s.officialId===STEP);
 const connected=s.index>flow.steps.findIndex(s=>s.officialId===PORT_STEPS.connect);
 return from===to&&t===1&&(s.index<index||connected?to===7:s.index>index&&to===8);
}
// Root restores ordinary mesh frames after fasteners.restore(). Re-delegate
// these two owned source frames to their existing updater before sceneRest is
// captured. Do not add a second position writer or modify source rest storage.
export function applyGen2UpgradeA01GuideRest(viewer,mesh,scene){
 const o=owners.get(viewer);if(!o?.active||!scene.gen2A01GuideReceipt)return;
 const e=o.entities.find(e=>e.mesh===mesh);if(!e)return;
 const q=e.mesh.userData.flexState;if(!q)throw Error('Actual retained guide material state required');
 e.update(q.from,q.to,q.t);
}

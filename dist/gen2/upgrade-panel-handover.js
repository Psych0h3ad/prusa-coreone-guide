import {FLOWS} from '../data.js?v=20261112-113';
import {gen2UpgradeRivetProgram} from './upgrade-rivet-program.js';
import {gen2CarrierRestoreState} from './upgrade-carrier-restore-state.js';

export const GEN2_PANEL_HANDOVERS=Object.freeze([
 {stepID:1110737,sourceLineIDs:[1111320,1111322],clearLineID:1111322,parkLineID:1111322,sourceWarnings:[1111320],photoIDs:[1110735,1110736,1110734],refs:[87,'ventBlock'],rivetPrefixActions:16,axis:[0,0,1],clear:[0,0,70],park:[0,-520,-450],fixedFocus:[28,31,34,47],labels:['上部パネル一式を支えて持ち上げる','上部パネル一式を安全な場所へ移す']},
 {stepID:1110747,sourceLineIDs:[1111368,1111369],clearLineID:1111368,parkLineID:1111369,sourceWarnings:[],photoIDs:[1110745,1110746],refs:[83],rivetPrefixActions:10,axis:[-1,0,0],clear:[-60,0,0],park:[-500,0,-310],fixedFocus:[28,25,14,42],labels:['左の外カバーを支えて真横へ外す','左の外カバーを安全な場所へ移す']},
 {stepID:1110757,sourceLineIDs:[1111420,1111421],clearLineID:1111421,parkLineID:1111421,sourceWarnings:[1111420],photoIDs:[1110755,1110756],refs:[48,73,158,160],rivetPrefixActions:22,axis:[-1,0,0],clear:[-90,0,0],park:[-650,-600,0],fixedFocus:[28,25,14,42],labels:['左の金属パネルを持ち手ごと外す','外した金属パネルを安全な場所へ移す']},
 {stepID:1110767,sourceLineIDs:[1111394,1111395],clearLineID:1111394,parkLineID:1111395,sourceWarnings:[],photoIDs:[1110765,1110766],refs:[85],rivetPrefixActions:10,axis:[1,0,0],clear:[60,0,0],park:[650,0,-310],fixedFocus:[31,34,47,16],labels:['右の外カバーを支えて真横へ外す','右の外カバーを安全な場所へ移す']}
]);
// The two additional IDs are reserved for parent-owned definitions. Admitting an
// ID does not register a programme or grant physical acceptance of its path.
const admitted=new Set([1110737,1110747,1110757,1110767,1110843]);
const path=offsets=>({motionPivot:[0,0,0],posePath:offsets.map(offset=>({offset,rotation:[0,0,0]}))});
const source=(s,line)=>({manualID:2435,guideID:1110664,stepID:s.stepID,lineIDs:[line],photoIDs:s.photoIDs.slice()});
export function gen2UpgradePanelProgram(id){
 const s=GEN2_PANEL_HANDOVERS.find(p=>p.stepID===id);if(!s)return null;
 return createGen2UpgradePanelProgram(id,s);
}
// Integration uses one decorator, never competing source factories that can
// silently discard the rivet prefix or the carrier half of the same card.
export function withGen2UpgradePanelProgram(id,base,definition){
 const s=definition??GEN2_PANEL_HANDOVERS.find(p=>p.stepID===id);
 return s?createGen2UpgradePanelProgram(id,s,base):base;
}
export function createGen2UpgradePanelProgram(id,s,rivets=gen2UpgradeRivetProgram(id)){
 if(!s||!admitted.has(id)||s.stepID!==id)throw Error('Explicit current2435 carrier definition required');
 if(!rivets?.gen2UpgradeRivetProgram||rivets.sourceStepID!==id||rivets.actors.length!==s.rivetPrefixActions||rivets.actors.some((a,i)=>i%2===0?!a.gen2UpgradeRivetPin:!a.gen2UpgradeRivetCarry))throw Error('Complete current interleaved rivet prefix required before carrier removal');
 const common={refs:s.refs.slice(),axis:s.axis.slice(),camera:s.stepID===1110737?'top-perspective':s.axis[0]<0?'base-side-left-perspective':'right-perspective',handling:true,threaded:false,reuse:true,showBefore:true,guideGhost:false,focusMotion:true,focusPadding:16,focusMinDistance:220,guideRadius:5,guideTube:.3,guideArrowLength:8};
 const clearLine=s.clearLineID;
 const lift={...common,label:s.labels[0],officialLine:clearLine,gen2Source:source(s,clearLine),gen2PanelCarrier:s.stepID,gen2PanelPhase:'clear',...path([[0,0,0],s.clear])};
 const park={...common,label:s.labels[1],officialLine:s.parkLineID,gen2Source:source(s,s.parkLineID),gen2PanelCarrier:s.stepID,gen2PanelPhase:'park',remove:true,destination:'g2u-panel-park',...path([s.park,[s.park[0],s.park[1],s.clear[2]],s.clear])};
 return{...rivets,actors:[...rivets.actors,lift,park],pendingMechanicalActions:[],gen2UpgradePanelHandover:true,gen2PanelCarrierStep:s.stepID,gen2PanelStockDefinition:{manualID:2435,guideID:1110664,stepID:id,refs:s.refs.slice(),park:s.park.slice()},settledFocus:s.fixedFocus.slice(),sourceWarnings:(s.sourceWarnings||[]).slice(),panelStockQualification:'Complete existing parts; only after every same-stage rivet body/pin has left. Clearance and park offsets are authored handling paths, not OEM travel/table dimensions. End stock is retained at its park pose and hidden from the active printer view; no new geometry or owner.'};
}

// Current-stage progress is owned by its ordinary actors. Only strictly later
// source cards receive an endpoint pose; no earlier/reference phantom detach.
export function withGen2UpgradePanelState(scene,state,director){
 const flow=FLOWS[state.flow];
 if(flow?.manualID!==2435||scene.full||state.explore||state.comparison!=='after')return scene;
 const poses=[],receipts=[],hidden=new Set();
 const bank=director.compile(state.flow,state.variant||'screw');
 const restored=gen2CarrierRestoreState(bank,state.index);
 for(let index=0;index<state.index;index++){
  const compiled=bank[index],p=compiled?.plan.gen2PanelStockDefinition;
  if(!compiled?.plan.gen2UpgradePanelHandover)continue;
  if(!p||p.manualID!==2435||p.guideID!==1110664||p.stepID!==flow.steps[index].officialId||!admitted.has(p.stepID))throw Error('Registered current-source carrier stock definition required');
  if(restored.has(p.stepID))continue;
  if(p.stepID===1110843&&scene.plan.gen2RightCarrierStaged){const staged=bank.find(s=>s.plan.sourceStepID===scene.plan.gen2CarrierStagingSource);if(!staged?.plan.gen2SensorPanelLean)throw Error('Actual same-source panel staging owner required');continue;}
  const carriers=compiled.actors.filter(a=>a.gen2PanelCarrier===p.stepID);
  if(carriers.length!==2)throw Error('One whole carrier clear/park pair required');
  const nodes=[...new Set(carriers.flatMap(a=>a.nodes))];nodes.forEach(m=>hidden.add(m));
  poses.push({refs:p.refs.slice(),pivot:[0,0,0],rotation:[0,0,0],offset:p.park.slice()});
  receipts.push({sourceStepID:p.stepID,refs:p.refs.slice(),wholeLeaves:nodes.length,parkCADMM:p.park.slice(),retained:true,visibleInPrinter:false});
 }
 if(!poses.length&&!restored.size)return scene;
 return{...scene,visible:scene.visible.filter(m=>!hidden.has(m)),plan:{...scene.plan,workpiecePoses:[...(scene.plan.workpiecePoses||[]),...poses],gen2PanelStock:receipts,gen2CarrierRestoredStock:[...restored.values()]}};
}

import {FLOWS} from '../data.js?v=20261112-113';
import {GEN2_RIGHT_METAL_RESTORE as S} from './upgrade-right-metal-restore.js';

// A source/stock observer of the existing carrier endpoint owner. It does not
// prepare, copy, move, hide, replace or reacquire any resource or foreign stock.
export function withGen2UpgradeRightMetalRestoreState(scene,state,director){
 const flow=FLOWS[state.flow];
 if(flow?.manualID!==S.manualID||scene.full||state.explore||state.comparison!=='after')return scene;
 const index=flow.steps.findIndex(s=>s.officialId===S.stepID);if(index<0||state.index<index)return scene;
 const bank=director.compile(state.flow,state.variant||'screw'),installed=bank[index];if(!installed?.plan.gen2UpgradeRightMetalRestore)return scene;
 const priorHandle=bank.find(s=>s.plan.sourceStepID===S.handleRemovalStepID),priorMetal=bank.find(s=>s.plan.sourceStepID===S.removedSourceStepID);
 if(!priorHandle?.plan.gen2UpgradeRightHandle||!priorMetal?.plan.gen2UpgradeRightMetal)throw Error('Actual retained handle and right-metal source prerequisites required');
 const actors=installed.actors.filter(a=>a.gen2CarrierRemovalStep===S.removedSourceStepID),allNodes=[...new Set(actors.flatMap(a=>a.nodes))],core=new Set(director.resolve(S.refs)),nodes=allNodes.filter(m=>core.has(m));
 const faces=nodes.reduce((n,m)=>n+(Math.min(m.geometry.index?.count??m.geometry.attributes.position.count,m.geometry.drawRange.start+m.geometry.drawRange.count)-m.geometry.drawRange.start)/3,0);
 if(actors.length!==2||nodes.length!==3||faces!==28950||!nodes.some(m=>m.userData.cadIndex===52)||nodes.some(m=>m.userData.cadIndex===51))throw Error('Complete actual right52, puck and spool carrier required, not left51');
 const separate=director.resolve(S.separateRefs);if(nodes.some(m=>separate.includes(m)))throw Error('Carrier core cannot steal retained handle stock');if(allNodes.length!==nodes.length&&!installed.plan.gen2AttachedHandleSource)throw Error('Explicit source attachment transfer required');
 const endpoint=scene.plan.gen2CarrierRestoredStock?.find(p=>p.sourceStepID===S.stepID);
 if(!endpoint||endpoint.current!==(state.index===index)||endpoint.installed!==(state.index>index))throw Error('One current source carrier endpoint owner required');
 return{...scene,plan:{...scene.plan,gen2RightMetalRestoreState:{sourceStepID:S.stepID,panelNative:52,wholeLeaves:3,wholeFaces:28950,originalPairs:11,firstPair:'g2uRightMetalRivet10',retainedAttachmentStockSame:true,attachmentPoseFollowsPanel:!!installed.plan.gen2AttachedHandleSource,priorSensorRemountSource:1143872,priorSensorRemountProgrammed:!!bank.find(s=>s.plan.sourceStepID===1143872)?.actors.length,physicalQualification:'HOLD_UNRESOLVED_SOURCE_CONTEXT_CONTACTS',installed:state.index>index}}};
}

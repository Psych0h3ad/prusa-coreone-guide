import {FLOWS} from '../data.js';
import {HEAD_REFS,HEAD_LEADS,HEAD_SOURCE} from './nextruder-programmes.js';
import {poseRecord} from './nextruder-runtime.js';
// Manual reconstruction cards still have no invented animation. Their source
// completion state hands these same unchanged stocks back for later cards.
export const HEAD_RETURN_SOURCES={left:1113732,right:1113743,clip:1113605,lowerThumb:1113645,fan:1113645,body:1113625,shroud:1115650,board:1113574};
const groups=[['left',1111073,HEAD_REFS.left,'leftStored'],['right',1111097,HEAD_REFS.right,'rightStored'],['clip',1111108,HEAD_REFS.clip,'clipStored'],['lowerThumb',1111108,[795],'clipStored'],['fan',1111117,HEAD_REFS.fan,'fanStored'],['body',1111129,[...HEAD_REFS.body,...HEAD_REFS.bodyScrews],'bodyStored'],['shroud',1111139,[...HEAD_REFS.shroud,...HEAD_REFS.shroudScrews],'shroudStored'],['board',1111149,HEAD_REFS.board,'boardBox']];
const reconnect={hotendHeater0:1113696,hotendHeater1:1113696,hotendThermistor0:1113696,hotendThermistor1:1113696,lbMotorLead:1113696,lbNtcLead:1113670,serviceHotendFanLead:1113655,servicePrintLead:1113684,lbLoadcellLead:1113743,lbFilamentLead:1113743};
export function withGen2NextruderState(viewer,state,scene){
 const api=viewer.gen2Runtime?.nextruder,flow=FLOWS[state.flow];if(!api?.active||flow?.manualID!==2435)return scene;
 const flex={...scene.flexStates},final={...(scene.finalFlexStates??scene.flexStates)},at=id=>flow.steps.findIndex(s=>s.officialId===id),n=state.index,id=flow.steps[n].officialId;
 if(scene.full||state.explore||state.comparison==='before'){flex.lbNtcLead=final.lbNtcLead=1;flex.serviceHotendFanLead=final.serviceHotendFanLead=1;return{...scene,flexStates:flex,finalFlexStates:final};}
 for(const lead of[...HEAD_LEADS.left,...HEAD_LEADS.right]){
  const begin=HEAD_LEADS.right.includes(lead)?1111097:1111073,unplugged=n>at(begin)&&n<=at(reconnect[lead]);let amount=unplugged?0:1;
  if(lead==='lbNtcLead'&&n>at(1111108)&&n<=at(1113625))amount=-1;
  flex[lead]=amount;final[lead]=id===begin?0:amount;
  if(lead==='lbNtcLead'&&id===1111108)final[lead]=-1;
 }
 const poses=[...(scene.plan.workpiecePoses||[])],visible=new Set(scene.visible),manual=[];
 let boardFrame='identity';
 for(const[key,begin,refs,frame]of groups){
  if(n>at(begin)&&n<=at(HEAD_RETURN_SOURCES[key])){
   const stored=api.storedOffsets[frame]??{};
   for(const[pid,offset]of Object.entries(key==='board'?{862:[0,4,0],868:[0,4,0]}:stored))if(refs.some(r=>r===+pid))poses.push({refs:[+pid],pivot:[0,0,0],rotation:[0,0,0],offset,gen2NextruderCarry:true});
   poses.push(poseRecord(refs,api.frames[frame]));if(key==='board')boardFrame=frame;
  }else if(n>at(HEAD_RETURN_SOURCES[key]))manual.push({component:key,stepID:HEAD_RETURN_SOURCES[key],classification:'source-specific manual completion state only; programme still pending',unchangedStock:true});
 }
 for(const s of api.supports){const start=s.id==='gen2LoveBoardBox'?1111149:s.id.includes('left')?1111073:s.id.includes('right')?1111097:s.id.includes('clip')?1111108:s.id.includes('fan')?1111117:s.id.includes('body')?1111129:1111139;if(n>=at(start))visible.add(s.mesh);}
 for(const a of scene.actors)for(const m of a.nodes)visible.add(m);
 const actors=scene.actors.map(a=>a.gen2NextruderUnplug?{...a,fromStates:a.fromStates}:a);
 return{...scene,actors,visible:[...visible],flexStates:flex,finalFlexStates:final,plan:{...scene.plan,workpiecePoses:poses,gen2NextruderManualReturns:manual},gen2NextruderState:{sourceStepID:id,newProgramme:HEAD_SOURCE.steps.includes(id),boardFrame,mainJ13Connected:true,upperThumb807Retained:true,manualReturns:manual}};
}

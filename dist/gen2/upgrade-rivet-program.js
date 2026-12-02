import {GEN2_UPGRADE_RIVETS as D} from './upgrade-rivet-data.js';
const stage={1110737:{release:1111317,pull:[1111318,1111321],carrier:87,removal:1111322},1110747:{release:1111367,pull:[1111367],carrier:83,removal:1111368},1110757:{release:1111419,pull:[1111419,1111420],carrier:48,removal:1111421},1110767:{release:1111393,pull:[1111393],carrier:85,removal:1111394},1110843:{release:1111488,pull:[1111488,1111489],carrier:52,removal:1111490}};
const source=(id,lines)=>({manualID:2435,guideID:1110664,stepID:id,lineIDs:lines});
const path=points=>({motionPivot:[0,0,0],posePath:points.map(offset=>({offset,rotation:[0,0,0]}))});
export function gen2UpgradeRivetProgram(id){
 const s=stage[id];if(!s)return null;
 const rivets=D.rivets.filter(r=>r.stepID===id).sort((a,b)=>a.order-b.order),actors=[];
 for(const r of rivets){
  const out=r.outAxis,release=out.map(x=>x*r.pinReleaseMM),withdraw=out.map(x=>x*r.bodyWithdrawalMM);
  actors.push({refs:[r.pin],label:'中心ピンを押し出してロックを解除する',axis:out,reuse:true,showBefore:true,handling:true,focusMotion:true,focusPadding:8,focusMinDistance:65,guideGhost:false,guideRadius:2,officialLine:s.release,gen2Source:source(id,[s.release]),gen2UpgradeRivetPin:r.id,...path([[0,0,0],release])},
   {refs:[r.body,r.pin],label:'本体と中心ピンを一緒に抜いて保管する',axis:out,reuse:true,showBefore:true,remove:true,destination:'removed',focusMotion:true,focusPadding:8,focusMinDistance:65,guideGhost:false,guideRadius:2,officialLine:s.pull[0],gen2Source:source(id,s.pull),gen2UpgradeRivetCarry:r.id,carriedOffsetRefs:{[r.pin]:release},...path([withdraw,[0,0,0]])});
 }
 // Repeat the source push/pull operation for each complete rivet. The source
 // mentions all rivets; it does not require a separate all-pins-only barrier.
 return{workspace:'printer',seed:[],contextFrom:[],actors,focus:[s.carrier],chapter:1,step:0,sourceStepID:id,gen2UpgradeRivetProgram:true,gen2PhysicalDispatch:'independent-rivet-parts',pendingMechanicalActions:[{sourceStepID:id,lineIDs:[s.removal],action:'Complete carrier removal/handover remains a separate source operation; this provider covers every independent rivet half, not the whole disassembly stage.'}],rivetStock:{installed:rivets.length,physicalHalves:rivets.length*2,referenceProfiles:true},note:'外した本体と中心ピンは組にして保管します。'};
}

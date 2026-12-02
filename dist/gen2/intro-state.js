import {FLOWS} from '../data.js?v=20261112-113';
import {SERVICE_BED_REFS} from '../service-bed-height.js';
import {INTRO_SOURCE as S,INTRO_SPOOL_REFS,INTRO_POWER_REFS} from './intro-program.js';
import {currentIntroRuntime,poseRecord} from './intro-runtime.js';
export function withGen2IntroState(scene,state,director){
 const flow=FLOWS[state.flow];if(flow?.manualID!==2435||scene.full||state.explore||state.comparison==='before')return scene;
 const api=currentIntroRuntime(director),at=id=>flow.steps.findIndex(s=>s.officialId===id),n=state.index,first=at(S.first),bed=at(S.bed),power=at(S.power),id=flow.steps[n].officialId,poses=[...(scene.plan.workpiecePoses||[])],visible=new Set(scene.visible);
 const stock={filament:n>first?1:0,powerOn:n>power?0:1,powerStored:n>power};
 if(n>first)poses.push(poseRecord(INTRO_SPOOL_REFS,api.frames.spoolStore));
 if(n>bed){const refs=n>power?SERVICE_BED_REFS.filter(r=>r!=='sheet'):[...SERVICE_BED_REFS];poses.push(poseRecord(refs,new (api.frames.identity.constructor)().makeTranslation(0,0,api.bed.workOffsetMM)));}
 if(n>power){poses.push(poseRecord(INTRO_POWER_REFS.filter(r=>r!=='gen2IntroMainsCord'),api.frames.powerStore));const M=api.frames.sheetStore.clone().multiply(new (api.frames.identity.constructor)().makeTranslation(0,0,api.bed.workOffsetMM));poses.push(poseRecord(['sheet'],M));}
 for(const m of api.byID.values())visible.add(m);if(n>power)for(const m of api.sheet)visible.add(m);
 return {...scene,visible:[...visible],plan:{...scene.plan,workpiecePoses:poses,gen2IntroState:stock,gen2IntroBedReference:api.bed,gen2IntroSourceCarry:{firstStep:S.first,bedStep:S.bed,powerStep:S.power,currentSource:id,sameSpool:true,sameFilamentStockMM:1400,sameMainsCordStockMM:1800,sameSheetTwoLeaves:true,allExistingWireStocksUnchanged:true,requiredDoorClosed:id===S.bed,optionalSheetBranch:'demonstrated-removed'}}};
}

import {gen2RetainedRailPrimitive} from './rail-source-boundary.js';
import {FLOWS} from '../data.js?v=20261112-113';
import {ASSEMBLY_PLAN} from '../assembly-plan-runtime.js?v=20261113-116';
export const copy=x=>Array.isArray(x)?x.map(copy):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,copy(v)])):x;
// Capture the current complete Plus producers before either source registrar runs.
// The captured bank is used one audited primary stage at a time.
if(FLOWS.build.steps.length!==379||FLOWS.build.steps[0].officialId!==982324)throw Error('Gen2 needs the complete current Plus producer preimage');
export const BASE_BUILD=FLOWS.build,BASE_UPGRADE=FLOWS.upgrade;
export const BASE_BUILD_PLANS=Object.fromEntries(Object.entries(ASSEMBLY_PLAN.build).map(([id,p])=>[id,gen2RetainedRailPrimitive(+id,p)])),BASE_UPGRADE_PLANS=ASSEMBLY_PLAN.upgrade;
export function primaryStep(primary,source,plan,base){
 const s={...(base?copy(base):{}),...copy(primary),parts:copy(base?.parts||[]),reveal:copy(base?.reveal||[]),add:copy(base?.add||[]),tools:copy(base?.tools||[]),kind:base?.kind||'read',variant:null,chooseVariant:false,
  programChapter:plan.chapter,programStep:plan.step,programOfficialId:plan.programOfficialId,programIndex:base?BASE_BUILD.steps.indexOf(base):null,
  description:'',verificationRevision:primary.verificationRevision+':gen2-graph01',pendingMechanicalActions:copy(plan.pendingMechanicalActions||[])};
 s.manualOnly=!plan.actors.length;
 s.motionCoverage=s.manualOnly?'manual-only':plan.pendingMechanicalActions?.length?'partial':'programmed';
 if(primary.gen2Source.manualID===2435&&!plan.actors.length)s.description='このアップグレード手順の3D動作は準備中です。現在の3Dは変更前のCORE One+を表示します。作業内容は以下の手順と写真で確認してください。';
 else if(!plan.actors.length)s.description='この手順の専用3D動作は未実装です。以下の手順と写真で作業内容を確認してください。';
 else if(plan.pendingMechanicalActions?.length)s.description='この手順の3D動作は一部のみ実装しています。作業全体は以下の手順と写真で確認してください。';
 for(const k of ['tip','action','references'])delete s[k];
 // Final/overview are source positions, never inherited from an unrelated stage.
 delete s.final;delete s.fullContext;s.final=primary.officialStep===primary.chapterSteps&&primary.chapter===(primary.gen2Source.manualID===2454?8:4);
 return s;
}

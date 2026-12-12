import {chapterSeven} from './kit-chapter-seven.js';
import {chapterEight} from './kit-chapter-eight.js';
import {chapterNine} from './kit-chapter-nine.js';
import {kitBedMount} from './bed-mount-program.js';
import {rightLowerProfile} from './lower-profile.js';
import {prepareGen2JapanesePrimary,localizeGen2JapanesePlan} from './ja-completion.js';
import {gen2RailProgram} from './rail-program.js';
import {kitHeadDuct} from './kit-head-duct.js';
import {kitNextruderMount} from './kit-nextruder-mount.js';
import {kitSensorConnectionsProgram} from './kit-sensor-wiring.js';
import {kitCoverInventory,kitBoardCheck} from './kit-head-checks.js';
import {kitHeadCoversProgram} from './kit-head-covers.js';
import {kitBedJig} from './jig-plan.js';
import {kitWiperProgram} from './kit-wiper-plan.js';
import {kitChamberFanPlacement} from './kit-chamber-fan-plan.js';
import {rearFanProgram} from './rear-fan-program.js';
import {kitPrintFanProgram} from './kit-print-fan.js';
import {kitHeatsinkConnectionProgram} from './kit-heatsink-connections.js';
import {gen2KitHotendProgram} from './kit-hotend-program.js';
import {FLOWS} from '../data.js?v=20261112-113';
import {ASSEMBLY_PLAN} from '../assembly-plan-runtime.js?v=20261113-116';
const chapterPrograms={6:chapterSeven,7:chapterEight,8:chapterNine};
import {HEATBED_ASSEMBLY} from '../heatbed-assembly-data.js';
import {GEN2_KIT_PRIMARY} from './kit-primary.js';
import {GEN2_SOURCE_BINDINGS} from './source-bindings.js';
import {bindGen2SourcePlan} from './source-plan.js';
import {gen2CoreBedProgram} from './core-bed-programs.js';
import {gen2DriveProgram} from '../gen2-drive-programs.js';
import {gen2ZMotorProgram} from './z-motor-program.js';
import {gen2ZSequenceProgram} from './z-motor-sequence-program.js';
import {BASE_BUILD,BASE_BUILD_PLANS,copy,primaryStep} from './base-programs.js';
import {recordGen2Registration} from './registration-state.js';
let installed;
const xy=new Set([989706,989784,989828,989906]);
const physicalDelta=new Map([

 [1121020,'The changed fan-grid source branch needs its own audited routing program.'],[1121142,'Fan-cover source delta needs its own actor review.'],
 [1122825,'New LED cable-clip source registration/motion is pending.'],[1128052,'Gen2 CoreXY routing branch needs its own cable/clip mapping.'],
 [1129365,'Nextruder handover source delta requires an explicit primitive audit.'],[1129759,'The changed main-cable routing branch is pending.'],
 [1130545,'Hotend source delta remains pending.'],[1130653,'Hotend cable source delta remains pending.'],
 [1131298,'Actual M3x4rT/M3x4 source stock replaces the old M3x6 interpretation; new corner bodies are separate.'],
 [1132834,'Right-handle source delta requires an explicit actor audit.'],[1132904,'Right-panel source delta requires an explicit actor audit.'],
 [1133302,'New four-latch top-panel assembly is pending; no old riveted-cover motion is substituted.'],
 [1133338,'New latch/retainer screw operations are pending.'],[1133424,'Complete top closing retains the cover05/critic physical HOLDs.'],
 [1133981,'Changed xLCD mount source/BOM requires an explicit actor audit.'],[1134457,'Changed magnet-holder source requires an explicit actor audit.'],
 [1135416,'Changed final sheet/spool-holder source needs its explicit source-stage split.']
]);
export function installGen2Kit(){
 if(installed)return installed;
 prepareGen2JapanesePrimary(GEN2_KIT_PRIMARY);
 const bank={},steps=[],mappings=[];
 for(const primary of GEN2_KIT_PRIMARY.steps){
  const source=GEN2_SOURCE_BINDINGS.gen2Assembly2454.find(r=>r.officialId===primary.officialId);
  if(!source)throw Error('Missing actual kit primary binding '+primary.officialId);
  const base=BASE_BUILD.steps.find(s=>s.officialId===source.programOfficialId),primitive=BASE_BUILD_PLANS[source.programOfficialId];
  let program=kitBedJig(primary)||gen2KitHotendProgram(primary.officialId,primary)||gen2ZSequenceProgram(primary.officialId,BASE_BUILD_PLANS)||gen2ZMotorProgram(primary.officialId)||gen2CoreBedProgram(primary.officialId,{heatbedTransferPrimitive:BASE_BUILD_PLANS[988016]}),audit=null,mode='primary-without-dedicated-actor';
  if(program){audit=program.gen2KitBedJig?'Official R1 alignment fork, printed face uppermost, against the MK52 edge; native bed screws and registered nominal metal joints.':program.gen2KitConnection?'Kit 6.51, source lines 1130667 and 1130675. Route and seat the two pairs in source order.':program.gen2KitHotend?'Actual2454/6.49 source-specific hotend insertion and individual thumbscrew programme, retained complete parts. Prior assembled head context is visible; current source stock/contact scopes remain separate.':program.gen2ZSequence?'Dedicated1118596/1118674/1118718/1118780 source programme: individual complete7-leaf packets,12 separate base screws, whole rod-mount90-degree lock and disclosed original13/16 tool. No whole-fit claim.':program.gen2ZMotorProgram?'Source1118534: three complete native motor/rod bodies, both leaves per mount, twelve individual M3x8; no former pads. Source shaft facets rotate independently; registration/contact limits are separate.':'Explicit new Gen248-part source program; retained full stock. Registered endpoint is not alignment-tool/contact proof.';mode='new-gen2-program';}
  else if([1123097,1123149,1123211,1123237].includes(primary.officialId)){
   program=kitBedMount(primary,primitive);mode='new-gen2-program';
   audit='Gen 2 guide 1117439, steps 4.16–4.19: LM8UU, clamp hardware and ten M3nN nuts. Check ball-row orientation in the step photograph.';
  }
  else if(primary.officialId===1119052){program=rightLowerProfile(primary,primitive);mode='new-gen2-program';audit='Right lower profile rests over the rear flange and under the front profile. Secure rear and front with one M3x4rT each.';}
  else if(primary.officialId===1129759){program=kitHeadDuct(primary,primitive);mode='new-gen2-program';audit='Four LoveBoard main-cable operations, including the half-turn, rigid turnover and mount channel.';}
  else if(primary.officialId===1129365){program=kitNextruderMount(primary,primitive);mode='new-gen2-program';audit='Kit 6.23: install the three spacers, transfer the assembled head and secure each M3x10.';}
  else if(primary.officialId===1130713){program=kitSensorConnectionsProgram(primary,primitive);mode='new-gen2-program';audit='E motor to J4, lower loadcell to J14, upper filament sensor to J2.';}
  else if(primary.officialId===1130751){program=kitCoverInventory(primary,primitive);mode='new-gen2-program';audit='Identify the lever cover, left cover and two screw lengths on the bench.';}
  else if(primary.officialId===1130803){program=kitBoardCheck(primary,primitive);mode='new-gen2-program';audit='Inspect all nine LoveBoard sockets and check the harness before closing the covers.';}
  else if(primary.officialId===1130838){program=kitHeadCoversProgram(primary,primitive);mode='new-gen2-program';audit='Fit both covers, check the cable clearance, secure three screws and verify the rear route.';}
  else if(primary.officialId===1130954||primary.officialId===1130980){
   program={...primitive,note:primary.communityReading.instruction,photoCheck:null,chapterPause:true,
    viewBounds:[-51,-86,309,52,-5,475],viewMinDistance:160,camera:'perspective'};
  }
  else if([1142321,1142391,1142440,1142493].includes(primary.officialId)){
   program=kitWiperProgram(primary);mode='new-gen2-program';audit='Kit source 2454, four-stage wiper assembly. Official R1 holder with native and illustrative stock.';
  }
  else if(primary.officialId===1121090){program=kitChamberFanPlacement(primary,primitive);mode='new-gen2-program';audit='Place the two fans one at a time with their four-wire leads emerging at the inner corners.';}
  else if([1121020,1121142].includes(primary.officialId)){
   program=rearFanProgram(primary,source,primitive);mode='new-gen2-program';
   audit='Manual 2454 rear fan housing. Native fan and screw registration, photo-based cover and thermistor route.';
  }
  else if(primary.officialId===1130683){program=kitPrintFanProgram(primary,primitive);mode='new-gen2-program';audit='Print fan channel, free loop and J5 insertion with the installed J1 and J6 leads in place.';}
  else if(primary.officialId===1130623){
   program=kitHeatsinkConnectionProgram(primary,primitive);
   audit='Kit 6.50: existing full NTC and hotend fan connectors mate with J12 and J6 in source order.';
   mode='new-gen2-program';
  }
  else if(primary.officialId===1126362||primary.officialId===1126438){program=gen2DriveProgram(primary.officialId===1126362?'X':'Y');audit='Explicit separate nominal21T Gen2 stock with complete official X/Y offset-tool insertion, removal and tooth-direction inspection. Source-contact and force qualifications remain separate.';mode='new-gen2-program';}
  else if(source.alignment==='EXACT_PRIMARY_LINES'&&primitive&&!xy.has(source.programOfficialId)) {program=copy(primitive);mode=program.actors.length?'exact-primary-primitive':'primary-without-dedicated-actor';}
  else {program=primitive?copy(primitive):{workspace:'printer',seed:[],actors:[],focus:[],chapter:0,step:0,gen2PhysicalDispatch:'none'};
   if(program.actors.length||!primitive){program.actors=[];mode='pending-mechanical-program';program.pendingMechanicalActions=[{sourceStepID:primary.officialId,action:xy.has(source.programOfficialId)?'Gen2 XY source program reuse has not qualified the legacy pulley/tool geometry. Separate actual Gen2 mapping pending.':physicalDelta.get(primary.officialId)||'Separate primary source program is not implemented in this checkpoint.'}];}
   audit='Primary source/BOM delta retained explicitly; no unrelated or unreviewed motion is counted.';
  }
  // Source-same is a program mapping, never a geometry equivalence certificate.
  program.gen2DriveProgram=primary.officialId===1126362||primary.officialId===1126438;
  program=gen2RailProgram(source,primary,program);
  const refine=chapterPrograms[primary.chapter];
  if(refine){
   const next=refine(primary,program);
   if(next!==program){
    program=next;
    mode=program.actors.length?'new-gen2-program':'primary-without-dedicated-actor';
    audit='Gen 2 chapter '+(primary.chapter+1)+' assembly and inspection, source step '+primary.officialStep+'.';
   }
  }
  program=bindGen2SourcePlan(source,program,{audit});
  program.gen2BedBuilt=primary.chapter>3||primary.chapter===3&&primary.officialStep>=23;
  if(program.gen2BedBuilt)program.gen2RgbSourceZMM=HEATBED_ASSEMBLY.bedReferenceZMM;
  if(primary.officialId===1122509)program.pendingMechanicalActions=[...(program.pendingMechanicalActions||[]),{sourceStepID:1122509,action:'Parent379 early bare power/NTC profile, threeM3n inserts, flip/under-cable/slide and M3x10rT retaining motion are pending. Existing cover-only actor is partial; channelConstruction0 is not an early bare substitute.'}];
  program.gen2Generation='kit';
  localizeGen2JapanesePlan(2454,program);
  const step=primaryStep(primary,source,program,base);localizeGen2JapanesePlan(2454,step);bank[primary.officialId]=program;steps.push(step);
  mappings.push({stepID:primary.officialId,guideID:source.guideID,programOfficialId:program.programOfficialId,alignment:source.alignment,mode,declaredActors:program.actors.length,pending:copy(program.pendingMechanicalActions||[]),lineIDs:source.lineIDs,photoIDs:source.photoIDs});
 }
 if(steps.length!==386||new Set(steps.map(s=>s.officialId)).size!==386)throw Error('Kit primary identity/count changed');
 FLOWS.build={...BASE_BUILD,title:'CORE One+ Gen2 組み立てガイド',editionLabel:'CORE One+ Gen2',edition:'core-one-plus-gen2',manualID:2454,manual:GEN2_KIT_PRIMARY.manual,chapters:GEN2_KIT_PRIMARY.chapters,steps,revision:'Gen2'};
 ASSEMBLY_PLAN.build=bank;
 installed={edition:'core-one-plus-gen2',manualID:2454,flow:'build',stages:386,programmedStages:null,actorEntries:null,declaredProgrammedStages:mappings.filter(m=>m.declaredActors).length,declaredActorEntries:mappings.reduce((n,m)=>n+m.declaredActors,0),mappings,coverage:{sourceStages:386,primaryLines:1769,fullAnimation:false,pending:mappings.filter(m=>m.pending.length)},actualRootProviders:true,runtimeObserved:false};
 recordGen2Registration('build',installed);return installed;
}

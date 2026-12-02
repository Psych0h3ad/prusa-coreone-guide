import {GEN2_Z_SEQUENCE as S} from './z-motor-sequence-source.js';
import {GEN2_Z_TOOL_TAKEUP_DEG as K} from './z-motor-sequence-tool.js';
const copy=x=>Array.isArray(x)?x.map(copy):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,copy(v)])):x;
const source=(id,line)=>({manualID:2454,guideID:1117431,stepID:id,lineIDs:Array.isArray(line)?line:[line]});
const act=(id,line,refs,label,extra={})=>({refs,label,axis:[0,0,1],distance:0,reuse:true,focusMotion:true,focusPadding:5,focusMinDistance:65,guideGhost:false,guideRadius:2,guideTube:.2,guideArrowLength:4,officialLine:Array.isArray(line)?line[0]:line,gen2Source:source(id,line),...extra});
const inspection=(id,line,refs,label,extra={})=>act(id,line,refs,label,{handling:true,inspection:true,...extra});
const at=(id,step,actors,extra={})=>({workspace:'base',seed:[],actors,contextFrom:[],focus:[],chapter:2,step,overview:false,variant:null,gen2ZSequence:true,teachingCamera:'gen2-z-sequence',benchLift:400,sourceStepID:id,pendingMechanicalActions:[],...extra});
const translations=points=>({motionPivot:[0,0,0],posePath:points.map(offset=>({offset,rotation:[0,0,0]}))});
function insert(g,id,line,label){const b=g.benchOffset;return act(id,line,g.packet,label,{axis:[0,0,-1],showBefore:true,sourceWorkspace:'motors',destination:'base',zSequencePacket:true,zPacketRefs:g.packet.slice(),...translations([b,[b[0],b[1],-360],[0,0,-360],[0,0,0]]),sourceStaging:S.placementQualification});}
function screws(id,line,g,prefix){return g.baseScrews.map((ref,i)=>act(id,line,[ref],prefix+'のM3×8固定ねじを1本ずつ締める：'+(i+1),{distance:20,spin:1440,zSequenceFix:true,focusMinDistance:55,turnBasis:'Illustrative rotation. Source requires four fully tightened M3x8 screws, straight and not overtightened; no OEM turn count/torque.'}));}
export function gen2ZSequenceProgram(id,bank){
 if(id===S.steps.insert){
  const candidates=bank[983383].actors.filter(a=>a.handling&&!a.inspection&&a.refs?.includes(306));
  if(candidates.length!==1||['baseL1','baseL2','baseL3','baseR1','baseR2','baseR3'].some(id=>!candidates[0].refs.includes(id)))throw Error('The common complete panel/tie flip primitive changed; explicitly rebase the Gen2 source adapter');
  const flip=copy(candidates[0]);delete flip.originalSource;flip.label='底板を裏返す';flip.officialLine=1118610;flip.gen2Source=source(id,[1118610,1118618]);flip.guideGhost=false;
  const rear=insert(S.rear,id,1118634,'後部ZRの一式だけを持ち、ねじ軸を後部の穴へ通す');rear.gen2Source.lineIDs=[1118626,1118634];
  return at(id,7,[flip,rear,
   inspection(id,1118642,[S.rear.packet[0]],'後部ZRのケーブルが外側を向くことを確かめる'),
   insert(S.left,id,1118650,'左前の一式を持ち、ねじ軸を左前の穴へ通す'),
   insert(S.right,id,1118650,'右前の一式を持ち、ねじ軸を右前の穴へ通す'),
   inspection(id,1118658,[S.left.packet[0],S.right.packet[0]],'前2台のケーブルを後部モーター側へ向ける')],
   {note:'後部ZRを先に通し、前2台も1台ずつ通します。固定ねじは次の手順から入れます。',viewBounds:[-230,-230,-35,230,230,330],pose:'top-outside',placementQualification:S.placementQualification,sourceChecks:[1118666]});
 }
 if(id===S.steps.rear)return at(id,8,screws(id,1118686,S.rear,'後部'),{sourceWarnings:[1118694,1118710]});
 if(id!==S.steps.right&&id!==S.steps.left)return null;
 const left=id===S.steps.left,g=left?S.left:S.right,rod=g.rodMount,wrench=S.tool.component,[x,y]=g.rodCentre,pivot=[x,y,1],rotation=[0,0,left?90:-90],out=[0,-90,0],exit=left?[-90,0,0]:[90,0,0],line={inspect:left?1118794:1118764,trial:1118772,insert:left?1118810:1118732,lock:left?1118818:1118740,fix:left?1118826:1118748},actors=[];
 const takeup=K[left?'left':'right'],toolBefore=[0,0,rotation[2]-takeup];
 // The real whole8x330 stock is a temporary test, never a newly installed rod.
 if(!left){
  const other=S.left,[lx,ly]=other.rodCentre,leftPivot=[lx,ly,1],leftRotation=[0,0,90];
  actors.push(inspection(id,1118764,[rod],'Z-rod-mountの内側に異物やバリがないか確かめる',{motionPivot:pivot,posePath:[{offset:[0,0,18],rotation},{offset:[0,0,18],rotation}],anchors:[[x,y,2]]}),
   inspection(id,1118764,[other.rodMount],'Z-rod-mountの内側に異物やバリがないか確かめる',{motionPivot:leftPivot,posePath:[{offset:[0,0,18],rotation:leftRotation},{offset:[0,0,18],rotation:leftRotation}],anchors:[[lx,ly,2]]}),
   act(id,1118772,[g.trialRod],'細いスムーズロッドを差して通りを確かめる',{...translations([[60,0,44],[0,0,44],[0,0,18]]),destination:'bench-rods'}),
   act(id,1118772,[g.trialRod],'確認用ロッドを抜いて戻す',{remove:true,...translations([[60,0,44],[0,0,44],[0,0,18]]),destination:'bench-rods'}),
   act(id,1118772,[other.trialRod],'細いスムーズロッドを差して通りを確かめる',{...translations([[-60,0,44],[0,0,44],[0,0,18]]),destination:'bench-rods'}),
   act(id,1118772,[other.trialRod],'確認用ロッドを抜いて戻す',{remove:true,...translations([[-60,0,44],[0,0,44],[0,0,18]]),destination:'bench-rods'}));
 }
 if(left)actors.push(inspection(id,1118802,[g.packet[0]],'前モーターのケーブルが後方を向いたままか確かめる'));
 actors.push(act(id,line.insert,[rod],'Z-rod-mountを開口部へ差し込む',{showBefore:left,motionPivot:pivot,posePath:[{offset:[0,0,18],rotation},{offset:[0,0,0],rotation}]}),
  act(id,line.lock,[wrench],'レンチの13mm側をZ-rod-mountに掛ける',{motionPivot:pivot,posePath:[{offset:out,rotation:toolBefore},{offset:[0,0,0],rotation:toolBefore},{offset:[0,0,0],rotation}],poseTiming:[1,.25]}),
  act(id,line.lock,[rod,wrench],'レンチでZ-rod-mountを90°回し、ロックする',{motionPivot:pivot,posePath:[{offset:[0,0,0],rotation},{offset:[0,0,0],rotation:[0,0,0]}],zSequenceLock:true}),
  act(id,line.lock,[wrench],'ロック後にレンチを外す',{remove:true,motionPivot:pivot,posePath:[{offset:exit,rotation:[0,0,-takeup]},{offset:[0,0,0],rotation:[0,0,-takeup]},{offset:[0,0,0],rotation:[0,0,0]}],poseTiming:[1,.25]}),
  ...screws(id,line.fix,g,left?'左前':'右前'));
 if(left)actors.push(act(id,1118834,[306,'baseL1','baseL2','baseL3','baseR1','baseR2','baseR3',...S.rear.packet,...S.left.packet,...S.right.packet,...S.rear.baseScrews,...S.left.baseScrews,...S.right.baseScrews,312,368],'固定した一式を脇へ置く',{handling:true,carry:true,showBefore:true,...translations([[0,0,0],[0,80,0]]),focusMinDistance:140,destination:'base',zCompleteBasePark:true}));
 return at(id,left?10:9,actors,{pose:'top-outside',workpiecePoses:left?[{refs:[wrench],pivot:S.tool.rightCentre,rotation:[0,0,180+K.left-K.right],offset:[x-S.tool.rightCentre[0],y-S.tool.rightCentre[1],0]}]:[],sourceWarnings:left?[1118842]:[1118756]});
}

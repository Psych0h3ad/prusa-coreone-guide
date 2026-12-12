import {GEN2_UPGRADE_DOOR as door,gen2DoorOpeningPose} from './upgrade-door-program.js';
import {SERVICE_BED_REFS} from '../service-bed-height.js';
export const INTRO_SOURCE={manualID:2435,guideID:1110653,steps:[1116803,1117323,1116867],first:1116803,bed:1117323,power:1116867,filamentLines:[1116815,1116823,1116831],bedLines:[1117337,1117353,1117361,1117345,1117369],powerLines:[1116879,1116895,1116903,1116887]};
export const INTRO_SPOOL_REFS=['gen2IntroSpoolNear','gen2IntroSpoolFar','gen2IntroSpoolHub','gen2IntroWoundMaterial','gen2IntroFilament'];
export const INTRO_POWER_REFS=['gen2IntroC13Housing','gen2IntroC13Back',...Array.from({length:3},(_,i)=>['gen2IntroC13Contact'+i+'A','gen2IntroC13Contact'+i+'B']).flat(),...Array.from({length:6},(_,i)=>'gen2IntroCordRelief'+i),'gen2IntroMainsCord'];
function actor(id,line,refs,label,extra={}){return {refs,label,axis:[0,0,1],distance:0,reuse:true,showBefore:true,focusMotion:true,guideGhost:false,focusPadding:10,gen2IntroSource:{manualID:2435,guideID:1110653,stepID:id,lineIDs:[line]},gen2Source:{manualID:2435,guideID:1110653,stepID:id,lineIDs:[line]},...extra};}
function plan(id,step,actors,extra={}){return {workspace:'printer',pose:'printer-standing',camera:'perspective',chapter:1,step,programChapter:1,programStep:step,sourceStepID:id,gen2IntroProgram:true,gen2Source:{manualID:2435,guideID:1110653,stepID:id},seed:[],focus:actors.flatMap(a=>a.refs),actors,contextOwners:['gen2IntroStored'],pendingMechanicalActions:[],...extra};}
export function gen2UpgradeIntroProgram(id){
 if(id===1116803)return plan(id,3,[
  actor(id,1116815,['gen2IntroFilament'],'Filament → Unload filamentを選び、Nextruderから戻るのを待つ',{gen2IntroFilament:[0,.06],focusRefs:['gen2IntroFilament','sensorBody','sideSensorInputPtfe']}),
  actor(id,1116823,['gen2IntroFilament'],'同じフィラメントをプリンターから引き抜く',{gen2IntroFilament:[.06,1],focusRefs:['gen2IntroFilament','sensorBody','sideSensorInputPtfe']}),
  actor(id,1116831,INTRO_SPOOL_REFS,'スプールをホルダーから抜き、同じフィラメントと一緒に保管する',{gen2IntroPose:{from:'identity',via:['spoolClear'],to:'spoolStore'},destination:'gen2IntroStored',keepRemoved:true})
 ],{pendingMechanicalActions:[{lineID:1116815,action:'画面操作、加熱・溶融、ノズルまでの全流路は未実装です。入口側の戻りと引き抜きを参考形状で表示します。'}]});
 if(id===1117323)return plan(id,4,[
  actor(id,1117361,[...SERVICE_BED_REFS],'ドアを閉めたままAuto Homeを実行する',{gen2IntroBed:'home',focusRefs:[...SERVICE_BED_REFS],camera:'front'}),
  actor(id,1117345,[...SERVICE_BED_REFS],'Control → Move Axis → Move Zで200 mmまで下げる',{gen2IntroBed:'work',focusRefs:[...SERVICE_BED_REFS],camera:'front'})
 ],{pendingMechanicalActions:[{lineID:1117361,action:'X・Y軸の原点復帰と、Z移動に伴う送りねじの回転は未実装です。ベッドの上下移動を表示します。'}],gen2IntroClosedDoor:true,gen2IntroControlZTargetMM:200});
 if(id===1116867)return plan(id,5,[
  actor(id,1116895,[210],'室温まで冷えたことを確認し、背面の電源をOFFにする',{gen2IntroPower:[1,0],inspection:true,focusMinDistance:90,camera:'back'}),
  actor(id,1116903,INTRO_POWER_REFS.filter(r=>r!=='gen2IntroMainsCord'),'プラグ本体を持って電源コードを抜き、保管する',{gen2IntroPose:{from:'identity',via:['powerUnseated','powerRearClear'],to:'powerStore'},destination:'gen2IntroStored',keepRemoved:true,focusRefs:['gen2IntroC13Housing',210],focusMinDistance:90,camera:'back'}),
  actor(id,1116887,[...door.doorRefs,...door.hingedLeaves,...door.screws.map(s=>s.ref)],'シートを取り出すためドアを開ける',{rigidPose:gen2DoorOpeningPose,handling:true,optional:true,focusRefs:[572,575,576]}),
  actor(id,1116887,['sheet'],'任意：同じスチールシートを外して保管する',{gen2IntroPose:{from:'identity',via:['sheetPeel','sheetLift','sheetClear','sheetSideClear','sheetBesideStore'],to:'sheetStore'},optional:true,destination:'gen2IntroStored',keepRemoved:true,focusRefs:['sheet','heatbed']})
 ],{pendingMechanicalActions:[{lineID:1116895,action:'電源スイッチは本体と一体の形状です。OFFの確認操作を表示し、スイッチ単体は動かしません。'}],gen2IntroOptionalSheetBranch:'demonstrated-removed',gen2IntroSwitchRepresentation:'The complete native210 is a single fused source shell. The OFF operating state is recorded without inventing an independently moving rocker or deforming the native housing.'});
 return null;
}

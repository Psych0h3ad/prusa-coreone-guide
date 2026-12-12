// SPDX-License-Identifier: MIT
import {INITIAL_PREPARATION,withInitialSetupPreparation} from '../initial-setup-preparation-plan.js';
import {SHORT_INPUT_PTFE} from '../side-sensor-ptfe-data.js';
import {GEN2_INSTALLED} from '../gen2-installed-frames.js';

const kitManual=2454, firstRunGuide=1117489;
const ring='initialSetupOring', holder='spoolNew', dock='puck', sheet='sheet';
const rearPins=[781,785], dockScrews=[151,153,155,157];
const bedOffset=GEN2_INSTALLED.core.bedBundle.rigidOffsetCADMM;
const stock=[holder,ring];
const sheetActions=[1135438,1135438,1135462,1135470,1135470,1135470];
const guideOnly=new Set([1135478,1135637,1135680,1135955,1135972,1135998,1136031,1136072,1136098]);
const openDoor={
 refs:[572,575,576,579,581,583,585,'doorHandleBodyCurrent','doorHandlePlate','doorHandleScrew0','doorHandleScrew1'],
 pivot:[-178.446372,-208.275887,0],rotation:[0,0,-90]
};

function sourceActor(primary,line,actor){
 const {manualID,guideID,stepID}=primary.gen2Source;
 return {...actor,officialStepID:stepID,officialLine:line,officialLineIDs:[line],
  gen2Source:{manualID,guideID,stepID,lineIDs:[line],binding:'exact-line'}};
}

function still(program,refs,label,camera,viewBounds,viewMinDistance,extra={}){
 return {...program,pose:'printer-standing',camera,viewBounds,viewMinDistance,focus:refs,
  inspectRefs:refs,inspectionLabel:label,note:label,...extra};
}

function location(refs,label,axis,cameraDirectionCAD,focusBounds,focusMinDistance){
 return {refs,label,axis,cameraDirectionCAD,focusBounds,focusMinDistance,
  distance:0,inspection:true,focusMotion:true,guideGhost:false,showBefore:true};
}

function partsOnBench(program){
 const {dock:pivot}=INITIAL_PREPARATION;
 return still(program,stock,'袋からスプールホルダーとOリングを1個ずつ出す','top-perspective',null,140,{
  workspace:'first-run-parts',pose:undefined,seed:[...program.seed,...stock],inspectionPadding:3,
  workpiecePoses:[...(program.workpiecePoses??[]),{refs:[ring],pivot,offset:[-22,-49,-12],rotation:[0,90,0]}]
 });
}

function mountSheetAndHolder(primary,program){
 const task={id:'initial-setup',steps:[{officialStep:3}]};
 const {plan}=withInitialSetupPreparation(task,0,words=>words[0],{plan:program});
 const actors=plan.actors.map((actor,index)=>{
  const binding=sourceActor(primary,sheetActions[index],actor);
  if(index>=2)return binding;
  const [x,y,z]=actor.motionPivot;
  return {...binding,motionPivot:[x,y,z+bedOffset[2]],
   focusBounds:index===0?[-90,50,75,77,108,115]:[-136,-157,76,124,100,151],
   focusMinDistance:index===0?240:330,cameraDirectionCAD:[.16,-1,.8],
   anchors:index===0?[[-77,89,82],[64,89,82]]:[[-121,-143,79],[109,-143,79]]};
 });
 return {...plan,actors,seed:[...new Set([...program.seed,...rearPins])],
  focus:[sheet,'heatbed',dock,...stock],settledFocus:undefined,
  solidRefs:[...plan.solidRefs,...dockScrews],camera:'top-perspective',
  workpiecePoses:[...(program.workpiecePoses??[]),openDoor],
  viewBounds:actors[0].focusBounds,viewMinDistance:240,
  guidedInspection:true,gen2ProgramAudit:'Sheet locating and lowering, O-ring installation, and the clockwise Puck lock.',
  pendingMechanicalActions:program.pendingMechanicalActions?.filter(row=>row.sourceStepID!==primary.officialId)};
}

function doorSensor(primary,program){
 const screw=sourceActor(primary,1135754,location([399],'左テンショナーのM3×12調整ねじ。画面の案内に合わせて回す',
  [0,1,0],[.28,1,.46],[-194,-203,353,-150,-154,395],95));
 const opening=sourceActor(primary,1135762,location([400],'調整のたびに左前の穴を見て、スイッチの出入りを確認する',
  [0,-1,0],[.34,-1,.12],[-194,-216,348,-151,-176,395],95));
 return {...program,pose:'printer-standing',guidedInspection:true,actors:[screw,opening],camera:'hinge-front-perspective',
  solidRefs:[399,400],contextOpacity:.14,
  note:'ドアを少し開けたときに反応する位置を実機で確認します。開閉でクリック音がすることも確認してください。'};
}

function filamentSensor(primary,program){
 const tube=SHORT_INPUT_PTFE.id, tip=SHORT_INPUT_PTFE.freeTipCADMM;
 const switchPosition=sourceActor(primary,1135947,location(['sensorSwitch'],'右側センサーのスイッチを実機でONにする',
  [1,0,0],[1,-.42,.13],[173,-40,288,211,23,337],95));
 const entry=sourceActor(primary,1135931,{...location([tube],'画面の合図で、右のハンドル下のPTFEチューブへ差し込む',
  SHORT_INPUT_PTFE.axisOutCAD,[.65,-1,-.55],[178,-36,267,211,2,309],90),
  anchors:[tip],guideAtAnchor:true,guideRadius:2.3,guideArrowLength:4});
 return {...program,pose:'printer-standing',guidedInspection:true,undersideView:true,camera:'right-perspective',
  actors:[switchPosition,entry],
  solidRefs:[75,'sensorBody','sensorCover','sensorSwitch',tube],contextOpacity:.12,
  note:'エクストルーダー内を空にしてから始め、校正が終わったらフィラメントを引き抜きます。'};
}

export function chapterNine(primary,program){
 const source=primary.gen2Source;
 if(source?.manualID!==kitManual||source.guideID!==firstRunGuide)return program;
 if(guideOnly.has(primary.officialId))return {...program,readingOnly:true};
 switch(primary.officialId){
  case 1135308:
   return still(program,[436,438],'正面から見て左が上のベルト、右が下のベルト','front',[-192,-209,329,193,-153,389],340,
    {solidRefs:[396,400],note:'M3×30ねじの給脂を確認し、張力は公式の調整記事に沿って合わせます。'});
  case 1135374:
   return partsOnBench(program);
  case 1135416:
   return mountSheetAndHolder(primary,program);
  case 1135530:
   return still(program,[],'','back',[39,165,0,153,223,97],185,
    {solidRefs:['psu','back'],note:'USBを挿してから、本体背面の下側に電源コードをつなぎ、スイッチを入れます。差込口とスイッチは公式写真で確認できます。'});
  case 1135600:
   return still(program,[597],'前面の操作ノブ','lcd-install-perspective',[-79,-275,-63,78,-210,8],190,
    {solidRefs:[595,'lcdScreen'],note:'言語を選び、歓迎画面で［OK］。機種は［COREONE］を選び、［Done］で確定します。表示は公式写真で確認できます。'});
  case 1135732:
   return doorSensor(primary,program);
  case 1135786:
   return still(program,['hotend'],'ノズルはプリントヘッドの下端','hotend-perspective',[-25,-89,299,28,-33,359],110,
    {undersideView:true,workpiecePoses:[...(program.workpiecePoses??[]),openDoor],solidRefs:[794,845],
     note:'画面に「Tap nozzle NOW」と出てから、ノズルの先を真下から軽くたたきます。成功表示を確認し、ドアを閉じます。'});
  case 1135840: {
   const lock=sourceActor(primary,1135861,location([798,808,809,810],'アイドラードアを固定するスイベルのロックを外す',
    [0,-1,0],[-.38,-1,.27],[-38,-93,379,12,-34,434],90));
   const screws=sourceActor(primary,1135869,{...location([813,814,804],'前面の3本をそれぞれ1.5回転緩める。締め直す順番は実機の画面で確認する',
    [0,-1,0],[.05,-1,.09],[-22,-85,365,34,-47,424],99),
    anchors:[[-6.44,-77.55,408.50],[24.56,-77.55,408.50],[24.56,-77.55,377.50]],guideAtAnchor:true,
    guideRadius:3.8,guideArrowLength:0});
   return {...program,pose:'printer-standing',guidedInspection:true,actors:[lock,screws],camera:'front',
    solidRefs:[816,798,809,810,813,814,804],contextOpacity:.12,
    workpiecePoses:[...(program.workpiecePoses??[]),openDoor],
    note:'自動位置合わせが終わり、画面に指示が出てから表示された順番でねじを締め直します。'};
  }
  case 1135893:
   return filamentSensor(primary,program);
  default:
   return program;
 }
}

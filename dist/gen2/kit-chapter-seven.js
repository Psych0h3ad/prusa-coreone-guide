// SPDX-License-Identifier: MIT
import {BASE_BUILD_PLANS} from './base-programs.js';

const right = [1,0,0], left = [-1,0,0], front = [0,-1,0], rear = [0,1,0], up = [0,0,1];
const sensorView = [179,-48,257,207,58,346];
const rearBoard = [-151,155,24,-40,206,245];
const upperFrame = [-207,-209,437,207,210,489];
const tieArea = [184,102,322,201,115,339];
const rearOpenings = [-24,155,259,13,162,266];
const wiring = ['mountedSideSensorLead','sensorWire','sensor','xBuddyExtension','bundle1','bundle2'];
const rearLoom = ['mainRear','rgbWire','thermistorWire'];
const coil = ['xbNfcSubstrate','xbNfcPhoto','xbNfcCoilSocket'];
const panelPacket = [52,'puckMountBody','puckMountScrew1','puckMountScrew2','puckMountScrew3','puckMountScrew4'];
const stationary = [0,0,0];
const photoDetails={
  6:'角ごとにM3x4rTと黒いM3x4の頭を写真で見分けてください。',
  7:'残りの2つの角に使うねじの種類と位置は写真で確認してください。',
  9:'背面板と上枠を留めるナイロンリベット3個は写真で位置を確認してください。',
  18:'溝の中の配線とM2x8の取付位置は写真で確認してください。',
  22:'センサー線を開口へ通すときの手の位置は写真で確認してください。',
  26:'コイルに貼る粘着フィルムとケーブルの取り回しは写真で確認してください。',
  30:'カバーを閉じる前に、NFC線の通り道と固定ねじ2本の位置を写真で確認してください。',
  40:'ナイロンリベット11個の取付位置は公式写真で確認してください。',
  42:'ハンドルを留めるM3x5rTの2本と側板のナイロンリベット11個は写真で位置を確認してください。'
};

function view(camera,viewBounds,viewMinDistance=80) {
  return {camera,viewBounds,viewMinDistance};
}

function inspection(refs,label,bounds,focusBounds,direction,plane='xz') {
  const centre=bounds.slice(0,3).map((v,k)=>(v+bounds[k+3])/2);
  return {refs,label,axis:rear,distance:0,inspection:true,handling:true,showBefore:true,
    guideGhost:false,focusMotion:true,attentionBounds:bounds,inspectionPlane:plane,anchors:[centre],
    focusBounds,cameraDirectionCAD:direction,focusPadding:3,focusMinDistance:45};
}

function screw(ref,axis,label) {
  return {refs:[ref],axis,distance:12,spin:360,label,focusMotion:true,focusPadding:7,focusMinDistance:70,
    cameraDirectionCAD:[axis[0]+.16,axis[1]-.12,.25]};
}

function frameScrews(rows,type) {
  return rows.map(([ref,axis,location],i)=>screw(ref,axis,location+'の'+type+'を締める（'+(i+1)+'/'+rows.length+'）'));
}

function profile(ref,label,offset,end=stationary) {
  return {refs:[ref],label,axis:up,waypoints:[offset,end],guideGhost:false};
}

function sourceActor(primary,actor,lineIDs) {
  const {manualID,guideID,stepID,photoIDs}=primary.gen2Source;
  return {...actor,officialLine:lineIDs[0],gen2Source:{manualID,guideID,stepID,photoIDs,lineIDs,binding:'exact-line'}};
}

function sensorRouting(primary,p) {
  const bind=(actor,...lines)=>sourceActor(primary,actor,lines);
  if(primary.officialStep===22) {
    const tie=p.actors.find(a=>a.flex?.includes('sensor'));
    const side=[178,-50,255,207,75,346];
    const opening=[137,168,284,166,184,303];
    const boxEntry=[-143,158,235,-73,230,294];
    // The cable's first pose is the complete unconnected harness. Keep its
    // sensor-end conductors visible while the user follows the fixed run.
    return {...view('service-sensor-connect',side,100),undersideView:true,
      seed:[...p.seed,'sensorWire'],seatedFlex:{...p.seatedFlex,sensorWire:1},
      contextOpacity:.15,solidRefs:[...wiring,'sensorBody','sensorCover',373,66],actors:[
        bind({...inspection(['sensorBody'],'センサーをフレームの中ほどで支え、線の向きを合わせる',
          [183,24,308,202,55,337],side,[1,-.22,-.16],'yz'),transparentRefs:[373]},1132096),
        bind({...tie,label:'線をプロファイルの下に通し、軽く結束して余りを切る',
          focusBounds:[181,92,308,205,128,343],cameraDirectionCAD:[1,-.38,-.30],
          anchors:[[193,108,327]],transparentRefs:[373],focusPadding:4,focusMinDistance:62},1132104),
        bind({...inspection([66],'この開口からセンサー線を背面へ通す',opening,
          [124,150,276,183,188,314],[-.26,1,.22]),transparentRefs:[35]},1132112),
        bind(inspection([168],'線をxBuddyケースへ入れ、プラグは接続せずに残す',
          [-115,211,250,-101,222,267],boxEntry,[0,1,.13]),1132120)
      ]};
  }
  // Keep the lock detail for each individual tie. The last, stationary view
  // shows the two mounting holes in the rear sheet beneath the finished loom.
  return {...view('xbuddy-board-perspective',[-118,162,208,-60,221,263],95),
    contextOpacity:.17,solidRefs:[...wiring,66,...rearLoom],actors:[
      ...p.actors.map((a,i)=>i<2?{...a,cameraDirectionCAD:[-.35,.95,.28],
        anchors:[i?[ -76,170,222 ]:[-94,206,240]],focusPadding:2,
        focusBounds:i?[-86,163,209,-66,190,240]:[-118,160,209,-60,222,266]}:a),
      bind(inspection([66],'結束した2か所の下にある板金の穴が、両方とも見えることを確認する',
        rearOpenings,[-31,154,252,71,192,304],[.035,1,.10]),1132164,1132172)
    ]};
}

function changes(primary,p) {
  const n=primary.officialStep,actors=p.actors;
  switch(n) {
    case 1: return {camera:'perspective'};
    case 2: return {workspace:'front-profiles',seed:[7,11],...view('perspective',[-209,-210,304,209,-159,457],280)};
    case 3:
    case 4: {
      const r=n===3,side=r?right:left;
      const rows=r?[[278,front,'上・正面'],[279,side,'上・側面'],[287,front,'下・正面'],[290,side,'下・側面']]:
        [[277,front,'上・正面'],[284,side,'上・側面'],[286,front,'下・正面'],[299,side,'下・側面']];
      const line=r?1131166:1131228,base=r?1131174:1131236;
      return {camera:r?'right-perspective':'corexy-left-perspective',actors:[
        {...actors[0],label:r?'大きな丸穴が1つの右支柱を合わせる':'丸穴が2つの左支柱を、ドアセンサーのレバーをよけて合わせる'},
        ...frameScrews(rows,'M3x4rT').map((a,i)=>sourceActor(primary,a,[i<2?line:base]))]};
    }
    case 5: return {workspace:'top-profile-parts',seed:[43,26,29,32],...view('top-perspective',upperFrame,350),
      workpiecePoses:[[43,[0,14,0]],[26,[-14,0,0]],[29,[14,0,0]],[32,[0,-14,0]]]
        .map(([ref,offset])=>({refs:[ref],rotation:stationary,pivot:stationary,offset}))};
    case 6: {
      // Leave a gap between the two L-shaped pairs until the next step.
      return {seed:[43],camera:'top-perspective',actors:[
        sourceActor(primary,profile(26,'2穴の背面材と側材を重ね、M3x4rTの位置を合わせる',[-28,0,0]),[1131344,1131352,1131360]),
        sourceActor(primary,profile(32,'残りの前面材を作業台に置く',[24,-40,8],[24,-24,0]),[1131368]),
        sourceActor(primary,profile(29,'もう1本の側材を合わせ、黒いM3x4を使う角を作る',[48,-24,0],[24,-24,0]),[1131368])]};
    }
    case 7: return {camera:'top-perspective',actors:[sourceActor(primary,
      {refs:[32,29],label:'2つのL字を寄せて折り返しと穴を合わせる',axis:right,
       waypoints:[[24,-24,0],[5,-5,0],stationary],guideGhost:false},[1149819,1131394,1149831])]};
    case 8: return {camera:'top-perspective',actors:[{...actors[0],label:'中央に2穴ある辺を背面に向け、上枠をタブに載せる'}]};
    case 9: return {camera:'top-perspective',actors:frameScrews([
      [126,front,'右前・正面'],[110,right,'右前・側面'],[112,right,'右後・側面'],[116,rear,'右後・背面'],
      [114,rear,'左後・背面'],[108,left,'左後・側面'],[106,left,'左前・側面'],[128,front,'左前・正面']
    ],'M3x4rT').map(a=>sourceActor(primary,a,[1131468]))};
    case 10: return {...view('back-perspective',[-206,155,306,206,211,341],280)};
    case 11: return {camera:'back-perspective',actors:frameScrews([
      [280,right,'右側面'],[281,rear,'右背面'],[282,rear,'左背面'],[283,left,'左側面']
    ],'M3x4rT').map(a=>sourceActor(primary,a,[1131528]))};
    case 12: return {workspace:'sensor-parts',seed:['sensorBody','sensorLever','sensorSwitch','sensorBall','sensorLeverMagnet','sensorSwitchMagnet','sensorLeverWasher','sensorLeverScrew'],
      pose:'printer-standing',...view('service-sensor-connect',[179,-85,250,214,119,358],140),
      workpiecePoses:[['sensorLever',[0,74,0]],['sensorSwitch',[0,-52,0]],['sensorBall',[0,62,40]],
        ['sensorLeverMagnet',[0,55,-29]],['sensorSwitchMagnet',[0,75,-43]],
        ['sensorLeverWasher',[0,42,-46]],['sensorLeverScrew',[0,68,-46]]]
        .map(([ref,offset])=>({refs:[ref],pivot:stationary,rotation:stationary,offset}))};
    case 13: case 15: case 18: case 19: return {...view('board-perspective',sensorView,90),
      seed:n===13?['sensorBody']:p.seed,
      actors:actors.map(a=>({...a,focusMotion:true,focusMinDistance:65,focusPadding:6}))};
    case 14: return {...view('board-perspective',[184,-10,292,205,40,331],70)};
    case 16: case 17: return {workspace:'ir-parts',seed:['sensorIR'],focus:['sensorIR'],
      ...view('board-perspective',[186,12,316,201,44,334],52)};
    case 20: return {...view('board-perspective',sensorView,90)};
    case 21: return {...view('service-sensor-connect',[177,91,308,207,124,345],65),
      actors:actors.map((a,i)=>({...a,focusMotion:true,focusBounds:i?[176,-54,249,216,65,347]:[178,94,305,207,124,345],
        focusPadding:4,focusMinDistance:i?100:65,cameraDirectionCAD:[1,-.3,.22]}))};
    case 22: case 23: return sensorRouting(primary,p);
    case 24: case 25: return {workspace:'nfc-parts',seed:[...coil,240],focus:coil,
      workpiecePoses:[{refs:coil,pivot:stationary,offset:[0,-38,0],rotation:stationary}],
      ...view('perspective',[-156,148,-2,-43,212,48],115)};
    case 26: return {workspace:'nfc-parts',seed:[240],...view('perspective',[-151,152,-2,-43,207,48],100),
      actors:[sourceActor(primary,{refs:coil,label:'丸い端子を縁に向け、コイルをカバー内側に貼る',axis:front,distance:15},[1132288,1132296]),
        sourceActor(primary,{refs:['xbNfcCoilPlug'],axis:front,distance:4,label:'丸い端子を合わせ、指でまっすぐ押し込む',
          focusMotion:true,focusMinDistance:32,focusPadding:3,cameraDirectionCAD:[.18,-1,.25]},[1132304,1132312,1132320])]};
    case 27: return {seed:['xbNfcSocket'],...view('xbuddy-board-perspective',[-76,157,59,-49,177,83],48),
      actors:[sourceActor(primary,{refs:['xbNfcPlug'],axis:rear,distance:5,label:'基板左下のNFC端子に軽く押し込む',
        focusMotion:true,focusPadding:4,focusMinDistance:40,cameraDirectionCAD:[-.2,1,.15]},[1132342,1132350])]};
    case 28: return {...view('xbuddy-board-perspective',rearBoard,190)};
    case 29: return {workspace:'nfc-parts',...view('perspective',[-153,153,-1,-44,212,46],115)};
    case 30: return {camera:'xbuddy-board-perspective',actors:[{...actors[0],refs:[240,...coil,'xbNfcCoilPlug'],
      label:'線をねじ穴からよけてカバーを合わせる',distance:14,guideGhost:false,focusMotion:true,focusPadding:10}]};
    case 31: return {...view('back-perspective',rearBoard,190)};
    case 32: return {workspace:'rear-covers',seed:[78,205],camera:'back-perspective',focus:[78,205],focusPadding:6};
    case 33: return {actors:actors.map((a,i)=>i?{...a,focusMotion:true,focusPadding:7,focusMinDistance:64}:
      {...a,label:'線をよけ、曲げた縁をケースに差し込む',waypoints:[[1,40,1],[1,19,1],[0,10,0],stationary],guideGhost:false})};
    case 34: return {actors:[...actors,...frameScrews([[146,front,'左の穴'],[148,front,'右の穴']],'M3x4rT')
      .map(a=>sourceActor(primary,a,[1132609]))]};
    case 35: return {focus:[52],focusPadding:8,camera:'perspective'};
    case 36: return {note:primary.communityReading.instruction};
    case 37: return {workspace:'right-handle-parts',pose:'printer-standing',seed:[75,'sideSensorInputCollet','sideSensorInputPtfe'],
      ...view('right-perspective',[176,-80,247,226,60,322],120),
      workpiecePoses:[{refs:['sideSensorInputCollet'],pivot:stationary,rotation:stationary,offset:[18,0,0]},
        {refs:['sideSensorInputPtfe'],pivot:stationary,rotation:stationary,offset:[18,-22,0]}]};
    case 38: return {seed:[75],guidedInspection:true,
      actors:actors.map(a=>({...a,focusMotion:true,focusBounds:[187,-34,274,201,-14,294],
        focusMinDistance:48,focusPadding:6,cameraDirectionCAD:[.50,-.94,-.98],
        guideRadius:3,guideTube:.26,guideArrowLength:4,guideGhost:false}))};
    case 39: case 40: {
      // These retained movements use the handle's actual two M3x8rT instances,
      // the assembled sensor, and its 45 mm inlet tube.
      const retained=BASE_BUILD_PLANS[n===39?997376:997446].actors;
      const lines=n===39?[[1132856],[1132864],[1132872,1132896],[1132880,1132888]]:
        [[1132918],[1132926,1234524],[1132934,1132942]];
      const result=retained.map((a,i)=>sourceActor(primary,{...a,focusMotion:true,
        focusMinDistance:a.focusMinDistance??70,focusPadding:a.focusPadding??7,
        cameraDirectionCAD:i===1&&n===40?[1,.35,.26]:[1,.24,-.28],
        ...(n===39?{destination:'right-panel'}:{})},lines[i]));
      if(n===40)result[1]={...result[1],label:'センサー線をフレームからよけ、側板を本体に合わせる'};
      return {workspace:'printer',contextOwners:n===39?['right-panel']:p.contextOwners,
        ...view('service-sensor-connect',[177,-54,254,220,64,350],115),
        contextOpacity:.22,solidRefs:['sensorBody','sensorCover',75,162,164,'sideSensorInputCollet','sideSensorInputPtfe',...wiring],
        actors:result,pendingMechanicalActions:[],
        workpiecePoses:p.workpiecePoses.map(q=>q.refs.includes(52)?{...q,refs:[...new Set([...q.refs,...panelPacket])]}:q)};
    }
    case 41: return {focus:[48],camera:'perspective',focusPadding:8};
    case 42: return {camera:'corexy-left-perspective',actors:[
      sourceActor(primary,{refs:[73],axis:left,waypoints:[[-19,0,0],stationary],label:'側板を支え、左ハンドルをねじ穴に合わせる',guideGhost:false},[1133014,1133022]),
      sourceActor(primary,{refs:[48,73],axis:left,waypoints:[stationary,[22,0,0]],reuse:true,showBefore:true,
        label:'ハンドルを付けた左側板をフレームに合わせる',guideGhost:false},[1133030])],
      workpiecePoses:[{refs:[48,73],rotation:stationary,pivot:stationary,offset:[-22,0,0]}]};
    case 43: case 44: return {camera:'perspective',viewBounds:[-209,-208,-80,210,211,491],viewMinDistance:450};
  }
}

export function chapterSeven(primary,program) {
  if(primary?.gen2Source?.manualID!==2454 || primary.gen2Source.guideID!==1117471 ||
     primary.chapter!==6 || !program) return program;
  const update=changes(primary,program);
  if(!update)return program;
  const result={...program,note:primary.communityReading.instruction,...update};
  const detail=photoDetails[primary.officialStep];
  if(detail)result.pendingMechanicalActions=[{sourceStepID:primary.officialId,action:detail}];
  return result;
}

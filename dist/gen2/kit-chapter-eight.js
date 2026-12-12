import {BASE_BUILD_PLANS} from './base-programs.js';
import {GEN2_UPGRADE_RIVETS} from './upgrade-rivet-data.js';

const up = [0, 0, 1], down = [0, 0, -1];
const origin = [0, 0, 0];
const bushes = [91, 104, 105], ventScrews = [98, 100, 102], ventNuts = [92, 94, 96];
const vent = [90, ...bushes, ...ventScrews, ...ventNuts, 'ventBlock'];
const door = [572, 'doorHandleBodyCurrent', 'doorHandlePlate', 'doorHandleScrew0', 'doorHandleScrew1'];
const openDoor = {refs:[...door, 575, 576, 579, 581, 583, 585], pivot:[-178.446372, -208.275887, 0], rotation:[0, 0, -90]};
const withoutSquareNuts = refs => refs.filter(ref => ref !== 599 && ref !== 601);
const shift = (refs, offset) => ({refs, pivot:origin, rotation:origin, offset});

function sourced(primary, line, actor) {
  return {...actor, officialLine:line, gen2Source:{...primary.gen2Source, lineIDs:[line], binding:'exact-line'}};
}

function move(primary, line, refs, label, axis, distance, extra = {}) {
  return sourced(primary, line, {refs, label, axis, distance, focusMotion:true, guideGhost:false, ...extra});
}

function inspection(primary, line, refs, label, extra = {}) {
  return move(primary, line, refs, label, up, 0, {
    inspection:true, showBefore:true, reuse:true, handling:true, focusMinDistance:85, ...extra
  });
}

function inventory(program, primary, workspace, camera, poses, items) {
  const refs = items.flatMap(([, parts]) => parts);
  return {...program, workspace, seed:refs, focus:refs, camera, operationCamera:camera,
    focusPadding:12, guidedInspection:true, workpiecePoses:poses,
    actors:items.map(([line, parts, label]) => inspection(primary, line, parts, label))};
}

function ventAssembly(primary, program) {
  const actors = [];
  // Stage each pair above its slot, leaving the panel clear until both parts are together.
  for (const [i, bush] of bushes.entries()) {
    const screw = ventScrews[i], name = ['右', '中央', '左'][i];
    actors.push(move(primary, 1150000, [bush], name+'のインサートのつばを上に向ける', up, 0,
      {waypoints:[[0, 0, 30], [0, 0, 22]]}),
    move(primary, 1149999, [screw], name+'のねじをインサートに通す', up, 0,
      {waypoints:[[0, 0, 40], [0, 0, 22]]}));
  }
  for (const [i, bush] of bushes.entries()) {
    actors.push(move(primary, 1133352, [bush, ventScrews[i]], ['右','中央','左'][i]+'の長穴に通す', up, 0,
      {waypoints:[[0, 0, 22], origin], carry:true, handling:true}));
  }
  actors.push(move(primary, 1133352, [90], 'スライダーの穴を下から3本のねじに合わせる', down, 22,
    {handling:true, cameraDirectionCAD:[0, -1, -.55]}));
  return {...program, workspace:'top', seed:[89], focus:[90, ...ventScrews], pose:'top-outside',
    camera:'vent-perspective', actors, pendingMechanicalActions:[]};
}

function sidePanel(primary, program, left) {
  const ref = left ? 84 : 86, sign = left ? -1 : 1;
  const camera = left ? 'left-cover-perspective' : 'right';
  const holes = GEN2_UPGRADE_RIVETS.rivets.filter(r => r.carrier === ref);
  const points = holes.map(r => r.centreMM);
  return {...program, camera, operationCamera:camera, focus:[ref], focusPadding:12,
    pendingMechanicalActions:[{sourceStepID:primary.officialId, lineIDs:[left ? 1133586 : 1133614],
      action:'5か所の差し込み位置を表示します。リベット本体と中心ピンの押し込みは手順写真を参照してください。'}],
    actors:[
      sourced(primary, left ? 1133570 : 1133606, {...program.actors[0], focusMotion:true, camera, guideGhost:false,
        label:left ? '突き出たねじを大穴に通し、左カバーをくぼみに合わせる' : '右カバーを側面のくぼみに合わせる'}),
      inspection(primary, left ? 1133586 : 1133614, [ref], 'ナイロンリベットを差す5か所を確認する',
        {anchors:points, axis:[sign,0,0], camera, guideRadius:4, focusRefs:[ref]})
    ]};
}

export function chapterEight(primary, program) {
  if (primary?.gen2Source?.manualID !== 2454 || primary.gen2Source.guideID !== 1117481 || primary.chapter !== 7) return program;
  const step = primary.officialStep;
  if (!Number.isInteger(step) || step < 1 || step > 41) return program;
  let p = {...program, note:primary.communityReading.instruction};

  switch (step) {
    case 1:
    case 40:
    case 41:
      return {...p, camera:'perspective'};
    case 2:
      p = inventory(p, primary, 'top-stock', 'vent-perspective', [
        shift([90],[0,-135,0]), shift(bushes,[0,-180,0]), shift(ventScrews,[0,-208,0]), shift(ventNuts,[0,-234,0])
      ], [
        [1133165,[89],'上面カバーの通気穴がある辺を確認する'],
        [1133173,[90],'通気口カバーの非対称な形を確認する'],
        [1133189,bushes,'つば付きの絶縁インサートを3個そろえる'],
        [1133197,ventScrews,'M3x12rTを3本そろえる'], [1133181,ventNuts,'M3nNを3個そろえる']
      ]);
      p.pendingMechanicalActions = [];
      break;
    case 3:
      p = inventory(p,primary,'latch-stock','holder-bench-perspective',[],[
        [1133733,['ventBlock'],'通気口ブロックを用意する。四隅の留め具とM3x8rTは各4個']
      ]);
      p.pendingMechanicalActions = [{sourceStepID:primary.officialId, lineIDs:[1133741,1133749],
        action:'留め具とねじの形は手順写真で確認してください。'}];
      break;
    case 4:
      return {...p, workspace:'top-sheets', seed:[89,90], focus:[89,90], pose:'top-outside', camera:'vent-perspective',
        workpiecePoses:[shift([90],[0,-135,0])], focusPadding:10};
    case 5:
      return {...p, workspace:'printer', camera:'vent-perspective', focus:[89], focusPadding:12,
        actors:[move(primary,1133270,[89],'通気穴を手前にして、くぼみの上から仮合わせする',up,35,{handling:true, destination:'top'})],
        note:'通気穴を手前に合わせます。四隅の切り欠きとねじ頭の収まりは手順写真で確認してください。'};
    case 6:
      return {...p, workspace:'top', seed:[89], focus:[89], pose:'top-outside', camera:'vent-perspective',
        note:'留め具の突起を穴に通し、M3x8rTで固定します。四隅の穴と留め具の向きはGen 2の手順写真を参照してください。'};
    case 7:
      return ventAssembly(primary, p);
    case 8:
      p = {...p, workspace:'top', pose:'underside', focus:[90,'ventBlock'], camera:'vent-perspective', actors:[
        move(primary,1149957,[92],'右端のM3nNを指で軽く掛ける',down,12),
        move(primary,1149958,['ventBlock'],'レバーを内側へ向け、ブロックをスライダーに合わせる',down,18),
        move(primary,1149960,[94],'中央のM3nNでブロックを留める',down,12),
        move(primary,1149960,[96],'左のM3nNを留め、スライダーにガタがないか確かめる',down,12)
      ], pendingMechanicalActions:[]};
      break;
    case 9:
      // The model has the older panel corners. Stop at the alignment position above the recess.
      return {...p, workspace:'printer', camera:'vent-perspective', focus:[89], focusPadding:12,
        workpiecePoses:[shift([89,...vent],[0,0,26])], seed:[89,...vent], actors:[
          move(primary,1133442,vent,'ねじを持ち、スライダーを左へ動かして右へ戻す',[1,0,0],0,
            {waypoints:[origin,[-5,0,0],origin], handling:true, showBefore:true}),
          move(primary,1150249,[89,...vent],'通気穴を手前にし、四隅をくぼみに合わせる',up,0,
            {waypoints:[origin,[0,0,-21]], handling:true, carry:true, destination:'printer'})
        ],note:'スライダーを軽く動かせるように調整します。四隅の留め具を押し込む位置は手順写真で確認してください。'};
    case 10:
    case 11:
      p = inventory(p, primary, 'window-stock','front', [
        {refs:[84],pivot:[-206,0,396],rotation:[0,0,90],offset:[6,0,0]},
        {refs:[86],pivot:[206,0,396],rotation:[0,0,90],offset:[-6,0,0]}
      ], step === 10 ? [[1133512,[84,86],'側面カバーを2枚そろえ、ナイロンリベットを10本数える']] :
        [[1133540,[84],'左カバーの表裏のフィルムを剥がす'],[1133548,[86],'右カバーも両面のフィルムを確認する']]);
      break;
    case 12:
    case 13:
      return sidePanel(primary, p, step === 12);
    case 14:
      return {...inventory(p, primary,'lcd-stock','board-perspective',[
        shift([596,'lcdScreen'],[-152,0,0]),shift([614],[148,0,0]),shift([597],[30,-50,0]),
        shift([607,609,611,613],[0,65,0]),shift(['lcdFaston'],[68,0,0])
      ],[[1133641,[596,'lcdScreen'],'xLCDの画面と向きを確認する'],[1133649,[595],'前面カバーを確認する'],
        [1133661,[614],'背面マウントのコネクター開口を確認する'],[1133672,[597],'操作ノブを用意する'],
        [1133680,[607,609,611,613],'3x8sTを4本そろえる'],[1133688,['lcdFaston'],'接地用の端子を用意する']]),pose:'lcd-back'};
    case 15:
      return {...p, seed:[595], note:program.note,actors:program.actors.map(a=>sourced(primary,1133787,{...a,guideGhost:false}))};
    case 16:
      return {...p, note:program.note, actors:program.actors.map((a,i)=>({...a,guideGhost:false,
        focusMotion:true,focusRefs:a.refs,focusMinDistance:i===0?140:70}))};
    case 17:
      return {...p, note:program.note, actors:p.actors.map((a,i)=>i===0?
        sourced(primary,1133863,{...a,guideGhost:false,focusMotion:true,focusRefs:a.refs,focusMinDistance:70}):
        sourced(primary,1133871,{...a,distance:2,guideGhost:false,focusMotion:true,focusRefs:['lcdFaston',607],
          focusMinDistance:70,label:'端子を支え、穴に掛けた3x8sTを締める'}))};
    case 18:
      return {...p, actors:program.actors.map((a,i)=>i===0?a:{...a,focusRefs:[597],focusMinDistance:70})};
    case 19:
      return {...p, workspace:'bezel-stock',contextOwners:['lcd'],seed:[634,603,605],focus:[595,634,603,605],
        workpiecePoses:[shift([634],[0,85,0]),shift([603,605],[0,48,0])],camera:'board-perspective'};
    case 20: {
      const [flip,...screws] = BASE_BUILD_PLANS[998396].actors;
      return {...p, seed:[], pendingMechanicalActions:[], actors:[
        sourced(primary,1134011,{...flip,refs:withoutSquareNuts(flip.refs)}),
        ...screws.map(a=>sourced(primary,1134011,{...a,waypoints:[[0,14,0],[0,3,0]],
          focusRefs:a.refs, focusMinDistance:70,guideGhost:false}))
      ]};
    }
    case 21:
      return {...p, workpiecePoses:[shift([603,605],[0,3,0])],
        actors:p.actors.map((a,i)=>i<3?{...a,refs:withoutSquareNuts(a.refs)}:
          {...a,waypoints:[origin,[0,i===3?-3.8:-4,0]],focusRefs:a.refs,focusMinDistance:75})};
    case 22:
      return {...p, note:program.note,workpiecePoses:p.workpiecePoses.map(pose=>({...pose,refs:withoutSquareNuts(pose.refs)}))};
    case 23:
      return {...p, actors:p.actors.map((a,i)=>{
        if (!a.refs) return a;
        const actor = {...a,refs:withoutSquareNuts(a.refs)};
        if (i < 2) return actor;
        const x = a.anchors[0][0];
        return {...actor,focusBounds:[x-31,-240,-39,x+31,-177,28],focusMinDistance:115};
      })};
    case 24:
      return inventory(p,primary,'seal-stock','front',[shift([274],[-96,0,0]),shift([68],[96,0,0])],[
        [1134267,[274,68],'長い2本がドアの左右用'],[1134275,[67],'短い1本が上辺用']]);
    case 25:
      return {...p,focus:[67],camera:'front',focusPadding:10,actors:p.actors.map(a=>({...a,
        distance:14,focusMotion:true,guideGhost:false,label:'短いシールを上辺に貼り、両端に厚み分の隙間を残す'}))};
    case 26: {
      // The CAD strips are rigid and already cut. Follow the adhesive edge from its
      // upper joint to the bezel without translating the entire strip through it.
      const actors = [];
      for (const [ref, side, x] of [[274,'右',160.75],[68,'左',-160.75]]) {
        for (const [line,z,label] of [
          [ref===274?1134367:1134383,436,'上シールの端から貼り始める'],
          [ref===274?1134375:1134383,218,'上から下へ縁に沿って押さえる'],
          [ref===274?1134391:1134383,0,'xLCDに重なる余りを切りそろえる']
        ]) {
          actors.push(inspection(primary,line,[ref],side+'側：'+label,{showBefore:false,camera:'front',
            axis:[0,-1,0],anchors:[[x,-206.7,z]],guideRadius:4,
            focusBounds:[x-36,-225,z-31,x+36,-180,z+31]}));
        }
      }
      return {...p,focus:[68,274],camera:'front',focusPadding:10,actors};
    }
    case 27:
      return {...p, note:'上下のホルダー各1個、角ナット2個、M3x5rT 2本、20×6×2 mmの磁石4枚を用意します。磁石は離して置きます。'};
    case 28:
      return {...p, pendingMechanicalActions:[{sourceStepID:primary.officialId,lineIDs:[1134485],
        action:'磁石は実物では各2枚です。3Dは各ポケットへの差し込み方向を示します。'}],
        actors:BASE_BUILD_PLANS[998856].actors.map((a,i)=>sourced(primary,i<2?1134469:1134485,
        {...a, label:i<2?a.label:(i===2?'下':'上')+'側のポケットに磁石を2枚重ねて入れる（3Dは1枚分）'}))};
    case 29:
      return {...p, actors:p.actors.map(a=>({...a,guideGhost:false,focusMinDistance:80}))};
    case 30:
      return inventory(p,primary,'hinge-stock','front',[
        shift([574,575,'doorHingePinUpper',589],[0,0,-264]), shift([575,576],[52,0,0]),
        shift(['doorHingePinUpper','doorHingePinLower'],[94,0,0]), shift([587,589],[123,0,0])
      ],[[1134565,[574,577],'内ヒンジを2個そろえる'],[1134573,[575,576],'外ヒンジの溝を確認する'],
        [1134581,['doorHingePinUpper','doorHingePinLower'],'ピン2本の面取りを確認する'],[1134589,[587,589],'M3x5rTを2本そろえる']]);
    case 31:
    case 32:
      return {...p, actors:p.actors.map(a=>({...a,guideGhost:false,focusMinDistance:78}))};
    case 33: {
      const open = p.actors.at(-1);
      return {...p, actors:[...p.actors.slice(0,-1).map(a=>({...a,guideGhost:false,focusMinDistance:a.inspection?60:100})),
        ...open.refs.map((ref,i)=>sourced(primary,1134711,{...open, refs:[ref], anchors:[open.anchors[i]],
          label:(i===0?'上':'下')+'側の外ヒンジを開く',guideGhost:false,focusMinDistance:100}))]};
    }
    case 34:
      return {...p, workspace:'door-stock',seed:[...door,579,581,583,585],focus:[...door,579,581,583,585],
        pose:undefined,camera:'front',workpiecePoses:[shift([door[1]],[40,0,0]),shift([door[2]],[88,0,0]),
          shift(door.slice(3),[126,0,0]),shift([579,581,583,585],[-45,0,0])]};
    case 35: {
      const fit=BASE_BUILD_PLANS[1075220].actors[0];
      p={...p,workspace:'door-panel',seed:[572],camera:'board-perspective',focus:[572,door[1]],
        actors:[sourced(primary,1134971,{...fit,refs:[door[1]],focusMotion:true,guideGhost:false,
          label:'ロゴを上にし、ねじ穴を合わせて取っ手をパネルの縁へ差す'})],pendingMechanicalActions:[]};
      break;
    }
    case 36: {
      const fastening=BASE_BUILD_PLANS[1075290];
      p={...p,workspace:'door-panel',workpiecePoses:fastening.workpiecePoses.filter(pose=>pose.refs.includes(door[2])),
        focus:[572,door[1]],settledFocus:door,camera:fastening.camera,operationCamera:fastening.operationCamera,
        actors:fastening.actors.map((a,i)=>sourced(primary,[1134993,1135001,1135017,1135017][i],
          {...a,refs:i===0?door.slice(0,2):a.refs,guideGhost:false})),pendingMechanicalActions:[]};
      break;
    }
    case 37:
      return {...p, workpiecePoses:[openDoor], settledFocus:[572,575,576],actors:p.actors.map((a,i)=>i===0?
        {...a,scope:undefined,refs:door,distance:35,guideGhost:false}:
        {...a,guideGhost:false,focusMinDistance:85})};
    case 38:
    case 39:
      return {...p, workpiecePoses:[openDoor],camera:'door-open-perspective',focus:[572],focusPadding:10};
  }
  if (p.actors.length && p.gen2PhysicalDispatch === 'none') delete p.gen2PhysicalDispatch;
  return p;
}

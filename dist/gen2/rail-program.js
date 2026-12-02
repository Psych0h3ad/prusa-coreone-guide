import {LINEAR_RAIL as rail} from '../linear-rail-data.js';
import {LINEAR_RAIL_SOURCES} from '../linear-rail-source.js';
import {linearRailPlan} from '../linear-rail-plan.js';

const steps = new Map([[32,'prepare'],[33,'place'],[34,'retain'],[35,'installPrep'],[36,'install'],[37,'remove'],[76,'align']]);
// Numbered Gen2 photograph 1149365, viewed from the front.
const tightening = [538,536,534,532,530,528];
const zero=[0,0,0];
const pins=[rail.left.key,rail.right.key];
const holders=[
  {label:'左のホルダーをY軸の中央まで滑らせる',refs:['leftLinearHolder',401,'carriageIdlerL1','carriageIdlerL2',408,410,430,432,434,'leftBearingHolder','leftBearingScrews']},
  {label:'右のホルダーをY軸の中央まで滑らせる',refs:[379,403,'carriageIdlerR1','carriageIdlerR2',414,416,424,426,428,378,508,510,512,514]},
];
const staticOffset=(refs,offset)=>({refs,offset,pivot:zero,rotation:zero});

export function gen2RailProgram(source, primary, plan) {
  const n = primary.officialStep;
  if (primary.chapter !== 4 || n < 32 || n > 76) return plan;
  const stage = steps.get(n);
  if (!stage) return linearRailPlan(plan,'plus',0,n);
  const previous = LINEAR_RAIL_SOURCES.plus[stage];
  if (source.manualID !== 2454 || source.guideID !== 1117455 || source.programOfficialId !== previous.stepID ||
      source.alignment !== 'EXACT_PRIMARY_LINES' || source.lineIDs.length !== previous.lineIDs.length) {
    throw Error('Unexpected Gen2 rail manual revision at 5.' + n);
  }
  const p = linearRailPlan(plan,'plus',previous.stepID,n);
  if (stage === 'prepare') {
    p.workpiecePoses.push(staticOffset([rail.rail,...pins],[0,-25,0]));
  }
  if (stage === 'place') {
    // Older links identify this movement by the rail, before its two pins were rendered.
    p.actors[0]={...p.actors[0],shareRefs:[rail.rail]};
  }
  if (stage === 'install') {
    const [assembly,...fasteners]=p.actors;
    // The complete holders slide on the two fixed 325 mm rods. The offset
    // illustrates a starting position; the manual gives no starting dimension.
    const start=42;
    p.workpiecePoses.push(...holders.map(h=>staticOffset(h.refs,[0,-start,0])));
    p.camera='back-perspective';
    p.actors=[
      ...holders.map(h=>({...h,axis:[0,1,0],distance:0,exactWaypoints:true,waypoints:[zero,[0,start,0]],reuse:true,showBefore:true,handling:true,focusRefs:h.refs,focusMotion:true,camera:'back-perspective',gen2RailLines:[0,1]})),
      {...assembly,label:'レール一式を手前から左右のホルダーに合わせる',axis:[0,-1,0],distance:0,waypoints:[[0,-30,0],zero],exactWaypoints:true,gen2RailLines:[2]},
      ...fasteners.map(screw=>screw.refs[0]===520?{...screw,threadPivot:screw.threadPivot.map((v,i)=>i===0?v+.25:v)}:screw)
    ];
  }
  if (stage === 'align') {
    p.note='プリンターの正面から見て、左端から右端の順に6本のM3×6を本締めします。ねじを締める間はレールを下へ押さえてください。';
    const [carriage,...screws] = p.actors;
    p.actors = [{...carriage,label:'キャリッジの位置を確認し、中央からずれていたら中央へ動かす'},...tightening.map((id,i)=>{
      const screw = screws.find(a=>a.refs[0]===id);
      return {...screw,label:'左から'+(i+1)+'本目のM3×6を本締めする'};
    })];
  }
  const lines = source.lineIDs;
  p.actors = p.actors.map(actor=>{
    const old = actor.linearRailSource?.plus?.lineIDs;
    const ids = actor.gen2RailLines ? actor.gen2RailLines.map(i=>lines[i]) : old?.map(id=>lines[previous.lineIDs.indexOf(id)]);
    if (!ids?.length) throw Error('Missing Gen2 rail source for '+actor.label);
    if (ids.some(id=>!primary.primaryInstructions.some(line=>line.lineID===id))) throw Error('Unbound Gen2 rail actor');
    const result = {...actor,officialLine:ids[0],gen2Source:{
      manualID:2454,guideID:1117455,stepID:primary.officialId,lineIDs:ids,photoIDs:source.photoIDs.slice(),binding:'gen2-rail-source'
    }};
    delete result.linearRailSource;
    delete result.gen2RailLines;
    return result;
  });
  return p;
}


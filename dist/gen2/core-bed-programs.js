import{GEN2_INSTALLED}from'../gen2-installed-frames.js';
import{gen2JointLabel}from'./core-labels.js';
const core=GEN2_INSTALLED.core,copy=x=>Array.isArray(x)?x.map(copy):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,copy(v)])):x;
const jointID=j=>'gen2Joint'+j.name,bedScrews=core.joints.map(j=>j.nativeBedScrew);
const source=(stepID,lineID)=>({manualID:2454,guideID:1117439,stepID,lineIDs:[lineID]});
const act=(stepID,lineID,refs,label,extra={})=>({refs,label,axis:[0,0,1],distance:12,reuse:true,focusMotion:true,officialLine:lineID,gen2Source:source(stepID,lineID),...extra});
const plan=(id,step,actors,extra={})=>({workspace:'carrier',seed:[],actors,focus:[638],chapter:4,step,programChapter:4,programStep:step,displayChapter:4,sourceStepID:id,gen2Source:{manualID:2454,guideID:1117439,stepID:id},overview:false,variant:null,...extra});
const alignOrder=['frontMiddle','frontLeft','left','rearLeft','rearMiddle','rearRight','right','frontRight'];
const alignIDs=[1137036,1137096,1137156,1137197,1137241,1137285,1137337,1137382];
const jointByName=new Map(core.joints.map(j=>[j.name,j]));

// Complete new bodies are selected by component identity, never old-joint refs.
// Paths are authored assembly motions. Source tool registration/contacts are not
// inferred from a terminal frame, and remain explicit pending operations.
export function gen2CoreBedProgram(id,{heatbedTransferPrimitive}={}){
 if(id===1122625){
  const actors=[];
  for(const j of core.joints){const p=jointID(j);actors.push(
   act(id,1122653,[p+'WasherLower'],gen2JointLabel(j.name)+'：PTFEワッシャー1枚目を置く',{distance:8}),
   act(id,1122653,[p+'WasherUpper'],gen2JointLabel(j.name)+'：PTFEワッシャー2枚目を重ねる',{distance:10}),
   act(id,1136881,[p+'Shoulder'],gen2JointLabel(j.name)+'：肩付きねじをT8で留める',{distance:18,spin:1440,turnBasis:'Illustrative rotation, official source specifies fully tighten without overtightening, not a turn count.'})
  );}
  return plan(id,8,actors,{workpiecePoses:core.joints.map(j=>({refs:[jointID(j)+'WasherUpper'],pivot:[0,0,0],rotation:[0,0,0],offset:[0,0,-1.2]})),gen2BedBuilt:false,pendingMechanicalActions:[]});
 }
 if(id===1122677){
  const actors=[];
  for(const j of core.joints){
   const p=jointID(j),[x,y,z]=j.carrierPortMM,[dx,dy]=j.slotMouthDirectionCAD;
   // Keep the washer, the shoulder and the entire 20 mm slide in a single shot.
   const bx=x-10*dx,by=y-10*dy,rx=7+10*Math.abs(dx),ry=7+10*Math.abs(dy);
   const detail={focusBounds:[bx-rx,by-ry,z-2,bx+rx,by+ry,z+9],focusPadding:1.5,
    guideRadius:2.25,guideTube:.18,guideArrowLength:5,guideGhost:false,
    focusMinDistance:65,cameraDirectionCAD:[.48*dx-.75*dy,.48*dy+.75*dx,1]};
   actors.push(
   act(id,1122707,[p+'WasherUpper'],gen2JointLabel(j.name)+'：上側ワッシャーを持ち上げて溝を入れる隙間を作る',{...detail,distance:0,handling:true,showBefore:true,motionPivot:[0,0,0],posePath:[{offset:[0,0,-1.2],rotation:[0,0,0]},{offset:[0,0,0],rotation:[0,0,0]}]}),
   // axis offsets the starting pose from the seat. Advance mouth-first toward the fixed shoulder.
   act(id,1122707,[p],gen2JointLabel(j.name)+'：溝を外へ向け、ワッシャーの間へ滑り込ませる',{...detail,axis:j.slotMouthDirectionCAD.map(component=>-component),distance:20})
  );}
  return plan(id,9,actors,{gen2BedBuilt:false,washerHandlingQualification:'Rigid authored1.2mm upper-washer lift separates the source stacked-washer phase from the source joint-between-washers phase. All eight previously installed upper washers stay shown before their own handling; the final offset is exactly zero against their authored rest, avoiding a subtract/add return. No factory compliance/loaded-contact certification.'});
 }
 if(id===1123379){
  const transfer=heatbedTransferPrimitive?.actors.find(a=>a.scope==='heatbed');if(!transfer)throw Error('Actual source988016 heatbed workpiece transfer primitive required');
  const move=copy(transfer);move.label='電源線を目印にベッドをキャリッジへ載せる';move.officialLine=1123401;move.gen2Source=source(id,1123401);move.distance=30;move.approachQualification='Authored30mm placement approach. The source does not specify a retreat distance; do not derive one from the bounding box of full loose cable stock. No cutlength/gauge/endpoint is changed.';
  return plan(id,23,[act(id,1123393,['gen2CentreSpacer'],'中央へ10mmスペーサーを置く',{distance:16}),move,act(id,1123401,['gen2CentreScrew'],'M3x14bTで軽く仮止めする',{distance:18,spin:720,turnBasis:'Illustrative insertion; no OEM turn count or torque.'})],{programOfficialId:988016,gen2BedBuilt:true,gen2UnseatedBedScrews:bedScrews.slice()});
 }
 const k=alignIDs.indexOf(id);
 if(k>=0){
  const j=jointByName.get(alignOrder[k]),actors=[];
  if(k===0)for(const n of bedScrews)actors.push(act(id,1137037,[n],'M3x4cTを1回転だけ入れる',{distance:14,spin:360,turnBasis:'One turn explicitly specified by source1137037.'}));
  // Endpoint groove/frame is registered by installed02. The real aligner tool
  // still needs its source-specific placement; do not render a legacy tool.
  const tightenLine=({1137036:1137042,1137096:1137100,1137156:1137160,1137197:1137201,1137241:1137245,1137285:1137289,1137337:1137341,1137382:1137386})[id];
  actors.push(act(id,tightenLine,[j.nativeBedScrew],gen2JointLabel(j.name)+'：合わせた位置を軽く留める',{distance:0,motionPivot:[j.carrierPortMM[0],j.carrierPortMM[1],core.bedBundle.newUndersideMM+3+.5],posePath:[{offset:[0,0,0],rotation:[0,0,360]},{offset:[0,0,-.5],rotation:[0,0,0]}],turnBasis:'Illustrative partial seating; not a source turn count.'}));
  return plan(id,25+k,actors,{gen2BedBuilt:true,gen2UnseatedBedScrews:alignOrder.slice(k).map(n=>jointByName.get(n).nativeBedScrew),pendingMechanicalActions:[{sourceStepID:id,action:'Complete GPL alignment-tool pose/contact and the actual joint alignment action are pending; final joint registration alone is not their proof.'}],nominalInitialThreadRegistration:'Native screw source length4mm, bed thickness3mm, nominalM3 coarse pitch0.5mm; one-turn state is an authored0.5mm remaining axial seating, not metrology.'});
 }
 if(id===1137424){const actors=[],order=['gen2CentreScrew',...['frontMiddle','left','rearMiddle','right','frontLeft','rearLeft','rearRight','frontRight'].map(n=>jointByName.get(n).nativeBedScrew)];for(let round=1;round<=2;round++)for(let n=0;n<order.length;n++)actors.push(act(id,n===0?1137427:n<=4?1137428:1137429,[order[n]],`${round}巡目：${n===0?'中央':n<=4?'辺':'角'}のねじを順に締める`,{distance:0,showBefore:true,spin:360,turnBasis:'Two source-required sequence rounds; visual screw rotation is illustrative, not measured tightening angle/torque.'}));return plan(id,33,actors,{gen2BedBuilt:true,gen2UnseatedBedScrews:[]});}
 return null;
}

// Membership is explicit: PCB/sheet, both sheet locating pins, both whole clamp
// covers, their three plain nuts and retainer, power-terminal fasteners/washers/
// factory locknuts, and eight bed-top screws. Native667/784,
// carrier638, LED664/665/666 and their hardware remain on the carrier.
export const GEN2_CARRIED_BED_NATIVE=[659,661,781,785,780,786,697,699,701,703,705,747,749,751,753,755,777,779,725,727,729,731,733,735,737,739];
export function withGen2RaisedBed(scene,{carrierZMM}){
 if(!scene.plan.gen2BedBuilt)return scene;
 if(!Number.isFinite(carrierZMM))throw Error('Actual independently measured carrier/LED source datum required');
 if((scene.instanceOffsets||[]).some(p=>GEN2_CARRIED_BED_NATIVE.includes(p.cadIndex)))throw Error('Gen2 carried native bundle already has an instance offset; compose its source frame once');
 const rise=core.bedBundle.rigidOffsetCADMM[2],unseated=new Set(scene.plan.gen2UnseatedBedScrews||[]);
 return{...scene,plan:{...scene.plan,gen2RgbSourceZMM:carrierZMM},instanceOffsets:[...(scene.instanceOffsets||[]),...GEN2_CARRIED_BED_NATIVE.map(cadIndex=>({cadIndex,offset:[0,0,rise+(unseated.has(cadIndex)?.5:0)]}))],gen2BedFrameReceipt:{riseMM:rise,carrierSourceZMM:carrierZMM,sourceStepID:scene.plan.sourceStepID,nativeIDs:GEN2_CARRIED_BED_NATIVE.slice()}};
}

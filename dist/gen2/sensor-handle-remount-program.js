import {GEN2_UPGRADE_PRIMARY as PRIMARY} from './upgrade-primary.js';
import {SENSOR_HANDLE_REMOUNT as D} from './sensor-handle-remount-data.js';
import {remountAttachmentRefs} from './sensor-handle-remount-frames.js';
const photos={1143784:[1143785],1143818:[1143819,1143821,1143823],1143872:[1143873,1143875],1143962:[1143963]};
const source=(id,lines)=>({manualID:2435,guideID:id===1110833?1110664:1110680,stepID:id,lineIDs:lines,photoIDs:photos[id]||[1110830,1110832,1110831]});
const actor=(id,refs,label,lines,from,to,extra={})=>({refs:refs.slice(),label,officialLine:lines[0],gen2Source:source(id,lines),axis:[1,0,0],distance:0,handling:true,threaded:false,reuse:true,carry:true,showBefore:true,guideGhost:false,focusMotion:true,focusPadding:14,focusMinDistance:150,camera:'right-perspective',gen2RemountMotion:{from,to},...extra});
function ordered(actors){const seen=new Set();return actors.map(a=>{const first=a.refs?.some(r=>!seen.has(r));a.refs?.forEach(r=>seen.add(r));return{...a,carry:!first};});}
const plan=(id,actors,extra={})=>({workspace:'printer',pose:'printer-standing',chapter:0,step:0,seed:[],actors:ordered(actors),focus:[...D.coreRefs,...D.handleRefs,...D.sensorRefs],sourceStepID:id,gen2Generation:'retained-plus',gen2PhysicalDispatch:'source-specific-retained-sensor-handle',pendingMechanicalActions:[],gen2SensorHandleSource:true,camera:'right-perspective',...extra});
export function sensorHandleRemountProgram(id){
 if(id===D.leanStep)return plan(id,[actor(id,D.sensorRefs,'接続中のセンサーを支え、外した鋼板を立て掛ける前に作業空間を空ける',[1143794],'identity','sensorSupport',{gen2SensorTetherBlend:[0,1],gen2RemountMotion:{from:'identity',via:['sensorDown'],to:'sensorSupport'}}),actor(id,[...D.coreRefs,...D.panelHardwareRefs],'U字の切り欠きを上にして、同じ右金属パネルをプリンターに立て掛ける',[1143794,1143802,1143810],'removedMetal','lean',{gen2RightCarrierStaging:true,gen2RemountMotion:{from:'removedMetal',via:['outboardUpright','tiltLowOutside','leanLiftOut'],to:'lean'}})],{gen2SensorPanelLean:true,note:'楕円形の開口部を右側にし、パネルを支えて立て掛けます。'});
 if(id===D.firstStep){
  const A=[actor(id,D.handleRefs,'同じ側面ハンドルを支え、左の穴を作業位置へ向ける',[1143832],'stockHandle','preHandle',{gen2RemountMotion:{from:'stockHandle',via:['stockHandle-high','stockHandle-outside','preHandleFar'],to:'preHandle'}}),
   actor(id,[162],'保管した1本目のM3x8rTを左の穴へ向ける',[1143832],'stock162','pre-screw162-out8',{gen2RemountMotion:{from:'stock162',via:['stock162-high','stock162-outside','pre-screw162-out30'],to:'pre-screw162-out8'}}),
   actor(id,[162],'左の穴にM3x8rTを通す',[1143832],'pre-screw162-out8','pre-screw162-out1'),
   actor(id,[...D.handleRefs,162],'ハンドルと同じねじをパネルの開口部に合わせる',[1143840],'preHandle','nearHandle',{gen2RemountCarryScrew:162}),
   actor(id,[...D.handleRefs,162],'ねじをパネルに通し、ハンドルを支える',[1143848],'nearHandle','lean',{gen2RemountCarryScrew:162}),
   actor(id,D.sensorRefs,'接続中のセンサーを支え、反対側から最初のねじへ案内する',[1143856],'sensorSupport','sensorNear'),
   actor(id,D.sensorRefs,'最初の取り付け穴をねじに合わせる',[1143864],'sensorNear','firstTilt'),
   actor(id,[162],'センサーを支えながら最初のM3x8rTを締める',[1143864],'lean-screw162-out1','lean',{handling:false,gen2RemountMotion:{from:'lean-screw162-out1',to:'lean',threadRef:162,threadMM:1}})];
  return plan(id,A,{gen2SensorHandleFirst:true,note:'最初のねじが掛かるまでセンサーとハンドルを支えます。配線は接続したままです。'});
 }
 if(id===D.secondStep)return plan(id,[actor(id,D.sensorRefs,'最初のねじで支え、センサーをもう一方の取り付け穴に合わせる',[1143884],'firstTilt','lean'),
  actor(id,[164],'保管した同じ2本目のM3x8rTを右の穴へ向ける',[1143892],'stock164','lean-screw164-out8',{gen2RemountMotion:{from:'stock164',via:['stock164-high','stock164-outside','lean-screw164-out30'],to:'lean-screw164-out8'}}),
  actor(id,[164],'ハンドルとパネルを通して2本目を差し込む',[1143892],'lean-screw164-out8','lean-screw164-out1'),
  actor(id,[164],'同じM3x8rTを締め、両方の穴でセンサーを固定する',[1143892],'lean-screw164-out1','lean',{handling:false,gen2RemountMotion:{from:'lean-screw164-out1',to:'lean',threadRef:164,threadMM:1}})],{gen2SensorHandleRemount:true,gen2PreparedHandleAttachment:{firstSource:1143818,sourceStepID:1143872,refs:remountAttachmentRefs()},note:'最初のねじで支えながら、反対側の穴も合わせて固定します。'});
 if(id===D.tubeStep)return plan(id,[actor(id,[D.tubeRef],'保管した同じ45mmのPTFEを黒いコレットへ向ける',[1143974,1143982],'stockTube','tubeOut',{gen2RemountMotion:{from:'stockTube',via:['stockTube-high','stockTube-outside','tubeClear'],to:'tubeOut'}}),actor(id,[D.tubeRef],'同じ45mmのPTFEをハンドル内へ差し込む',[1143982],'tubeOut','identity')],{gen2RetainedShortTubeInstalled:true});
 return null;
}
export function withSupportedHandleRemoval(id,base){
 if(id===D.metalRemoval&&base?.gen2UpgradeRightMetal){const refs=[...D.coreRefs,...D.panelHardwareRefs];return{...base,actors:base.actors.map(a=>a.gen2PanelCarrier===id?{...a,refs:refs.slice()}:a),gen2PanelStockDefinition:{...base.gen2PanelStockDefinition,refs:refs.slice()},gen2RetainedPanelHardware:{refs:D.panelHardwareRefs.slice(),source:D.panelHardwareSource}};}
 if(id!==D.handleRemoval||!base?.gen2UpgradeRightHandle)return base;
 const actors=[];
 for(const a of base.actors){
  if(a.gen2RightHandlePhase==='screw-park')actors.push({...a,remove:false,handling:true,keepRemoved:undefined,rigidPose:undefined,carry:true,gen2RemountMotion:{from:'released'+a.gen2RightHandleScrew,via:['clear'+a.gen2RightHandleScrew,'stock'+a.gen2RightHandleScrew+'-outside','stock'+a.gen2RightHandleScrew+'-high'],to:'stock'+a.gen2RightHandleScrew},label:'外した同じM3x8rTを外側の作業面へ保管する'});
  else if(a.gen2RightHandlePhase==='handle-out'){
   actors.push({...a,remove:false,rigidPose:undefined,posePath:undefined,gen2RemountMotion:{from:'identity',via:['handleReleased','handleClear','stockHandle-outside','stockHandle-high'],to:'stockHandle'},label:'外したハンドルとコレットを同じ外側の作業面へ置く'});
  }else{
   actors.push(a);
   if(a.gen2RightHandlePhase==='tube-out')actors.push(actor(id,[D.tubeRef],'抜いた同じ45mmのPTFEを外側の作業面へ横に置いて保管する',[1111447,1111448],'tubeOut','stockTube',{gen2RemountMotion:{from:'tubeOut',via:['tubeClear','stockTube-outside','stockTube-high'],to:'stockTube'}}));
  }
 }
 return{...base,actors:ordered(actors),gen2SupportedHandleRemoval:true,gen2SensorHandleSource:true};
}
export function withRemountedMetalReturn(id,base){
 if(id!==D.restoreStep||!base?.gen2UpgradeRightMetalRestore)return base;
 const attachments=remountAttachmentRefs(),parts=base.gen2CarrierRestore.parts.map(p=>({...p,attachmentSource:{firstStep:1143818,stepID:1143872,refs:attachments.slice()}}));
 const actors=base.actors.map((a,i)=>i<2?{...a,refs:[...D.coreRefs,...attachments,...D.panelHardwareRefs],posePath:undefined,rigidPose:undefined,gen2RemountMotion:i===0?{from:'lean',via:['leanLiftOut','tiltLowOutside'],to:'tiltLow'}:{from:'tiltLow',via:['tiltRotate','rotateSeat','preSeat'],to:'identity'},gen2SensorTetherBlend:i===0?[1,1]:[1,0],gen2CarrierCoreRefs:D.coreRefs.slice(),gen2CarrierAttachmentRefs:attachments.slice()}:a);
 return{...base,actors,gen2CarrierRestore:{...base.gen2CarrierRestore,parts},gen2AttachedHandleSource:1143872,gen2RetainedPanelHardware:{refs:D.panelHardwareRefs.slice(),source:D.panelHardwareSource},note:'センサーとハンドルを固定した同じパネル一式を戻します。配線を引っ張らずに支え、左上から同じリベットで固定します。'};
}
// Ownership markers are per actual primary source, not a whole-flow animation.
export function withSensorHandleManagedPlan(id,p){
 const f=PRIMARY,idx=f.steps.findIndex(s=>s.officialId===id),start=f.steps.findIndex(s=>s.officialId===D.handleRemoval),lean=f.steps.findIndex(s=>s.officialId===D.leanStep),restore=f.steps.findIndex(s=>s.officialId===D.restoreStep);
 if(idx<0||start<0||lean<0||restore<0)throw Error('Actual2435 source ownership order required');
 return{...p,gen2HandleSourceManaged:idx>=start,gen2RightCarrierStaged:idx>=lean&&idx<restore,gen2CarrierStagingSource:idx>=lean&&idx<restore?D.leanStep:undefined};
}

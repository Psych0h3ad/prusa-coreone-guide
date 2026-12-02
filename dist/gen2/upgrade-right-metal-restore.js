import {GEN2_RIGHT_METAL as REMOVED} from './upgrade-right-metal-program.js';
import {createGen2CarrierRestoreProgram} from './upgrade-carrier-restore.js';

export const GEN2_RIGHT_METAL_RESTORE=Object.freeze({
 manualID:2435,guideID:1110680,stepID:1143900,removedSourceStepID:1110843,handleRemovalStepID:1110833,
 refs:REMOVED.refs.slice(),photoIDs:[1143901,1143903,1143905],paintedPhotoIDs:[1143902,1143904,1143906],
 lineIDs:[1143914,1143922,1143930,1143938,1143946,1143954],
 rivetOrders:[10,11,8,9,6,7,4,5,1,2,3],entryDropMM:2,
 separateRefs:[75,162,164,'sideSensorInputCollet','sideSensorInputPtfe'],
 qualification:'Same complete native52/puck/spoolNew stock. Upward seating is primary-source direction; 2mm approach drop and carrying offsets are authored handling, not OEM travel/force or a fit certificate.'
});
const S=GEN2_RIGHT_METAL_RESTORE;
const source=lines=>({manualID:S.manualID,guideID:S.guideID,stepID:S.stepID,lineIDs:lines.slice(),photoIDs:S.photoIDs.slice()});
const pose=offset=>({offset:offset.slice(),rotation:[0,0,0]});
export function gen2UpgradeRightMetalRestoreProgram(id){
 if(id!==S.stepID)return null;
 const base=createGen2CarrierRestoreProgram({stepID:S.stepID,photoIDs:S.photoIDs,parts:[{
  removalStepID:REMOVED.stepID,refs:S.refs,rivetStepID:REMOVED.stepID,
  lines:[1143914,1143914,1143954],park:REMOVED.park,clear:REMOVED.clear,axis:REMOVED.axis,name:'右金属パネル一式'
 }]});
 const near=[REMOVED.clear[0],0,-S.entryDropMM],below=[0,0,-S.entryDropMM];
 const approach={...base.actors[0],label:'保管した右金属パネル一式を支え、取付位置の下へ戻す',gen2RestorePhase:'return',officialLine:1143914,gen2Source:source([1143914]),posePath:[pose(REMOVED.park),pose([REMOVED.park[0],REMOVED.park[1],-S.entryDropMM]),pose(near)]};
 const seat={...base.actors[1],label:'フレームに軽く押し当てながら、右金属パネルを上へ滑らせる',gen2RestorePhase:'slide-up',officialLine:1143914,gen2Source:source([1143914]),axis:[0,0,1],posePath:[pose(near),pose(below),pose([0,0,0])]};
 const pairs=new Map();
 for(let i=2;i<base.actors.length;i+=2){const body=base.actors[i],pin=base.actors[i+1];pairs.set(body.gen2RestoreRivet,[body,pin]);}
 const actors=[approach,seat],ids=[];
 for(const [i,order]of S.rivetOrders.entries()){
  const key='g2uRightMetalRivet'+String(order).padStart(2,'0'),pair=pairs.get(key);
  if(!pair||pair[1].gen2RestoreRivet!==key)throw Error('Same complete right-metal BODY/PIN pair required');
  ids.push(key);const first=i===0,common={gen2UpgradeRightMetalRestore:true,gen2FirstFixing:first,gen2RestoreOrdinal:i+1};
  actors.push({...pair[0],...common,label:first?'左上の穴を合わせ、保持したリベット本体を差し込む':`上から順に、保持したリベット本体を差し込む（${i+1}/11）`,officialLine:first?1143922:1143954,gen2Source:source(first?[1143922,1143930,1143938]:[1143954])},
   {...pair[1],...common,label:first?'左上の同じ中心ピンを押し込み、パネルを固定する':`同じ中心ピンを押し込んで固定する（${i+1}/11）`,officialLine:first?1143946:1143954,gen2Source:source(first?[1143946]:[1143954])});
 }
 const part=base.gen2CarrierRestore.parts[0];
 return{...base,actors,gen2UpgradeRightMetalRestore:true,camera:'right-perspective',
  gen2CarrierRestore:{...base.gen2CarrierRestore,parts:[{...part,rivetIDs:ids,rivetRefs:actors.slice(2).filter(a=>a.gen2RestorePhase==='body').flatMap(a=>a.refs)}]},
  rightMetalRestoreStock:{panelNative:52,wholeCarrierRefs:S.refs.slice(),expectedLeaves:3,expectedFaces:28950,separateRefs:S.separateRefs.slice(),sourceRemoval:REMOVED.stepID,sourceHandleRemoval:S.handleRemovalStepID,originalRivetOrder:ids},
  note:'外して保管した右金属パネル一式を上へ滑らせて戻します。左上を同じリベットで固定してから、残り10か所を上から順に固定します。',sourceKinematicsQualification:S.qualification};
}

import {gen2CoverStoredOffset} from './cover-stock-storage.js';
import {FLOWS} from '../data.js?v=20261112-113';

// The same complete native assemblies are retained throughout disassembly.
// Travels/storage are authored handling paths, not measured factory strokes.
export const GEN2_ELECTRONICS_COVERS=Object.freeze([
 {stepID:1110863,guideID:1110664,coverRef:78,screws:[146,148],lineIDs:[1111539,1111540],photoIDs:[1110861,1110862],axis:[0,-1,0],park:[0,310,-190],camera:'rear-wiring-perspective'},
 {stepID:1110873,guideID:1110664,coverRef:206,screws:[193,195,197,199,201,203],lineIDs:[1111557,1111558],photoIDs:[1110872,1110871],axis:[0,1,0],park:[0,320,0],camera:'xbuddy-board-perspective'}
]);
function source(d,line){return{manualID:2435,guideID:d.guideID,stepID:d.stepID,lineIDs:[line],photoIDs:d.photoIDs.slice(),binding:'same-complete-native-cover-and-M3x4rT'};}
const path=offsets=>({motionPivot:[0,0,0],posePath:offsets.map(offset=>({offset,rotation:[0,0,0]}))});
export function gen2UpgradeElectronicsCoverProgram(id,primary){
 const d=GEN2_ELECTRONICS_COVERS.find(r=>r.stepID===id);if(!d)return null;
 if(primary?.officialId!==id||primary.gen2Source?.manualID!==2435||primary.gen2Source.guideID!==d.guideID||d.lineIDs.some(n=>!primary.primaryInstructions.some(l=>l.lineID===n&&l.text)))throw Error('Actual2435 primary cover source required');
 const screwLabel=id===1110863?'内側から同じM3x4rTねじを外して保管する':'同じM3x4rTねじを外して保管する';
 const common={camera:d.camera,reuse:true,handling:true,showBefore:true,guideGhost:false,focusMotion:true};
 // Spin uses each complete actor's actual centre, supplied by the Director.
 const screws=d.screws.map((ref,i)=>({...common,refs:[ref],label:`${screwLabel}（${i+1}/${d.screws.length}）`,officialLine:d.lineIDs[0],gen2Source:source(d,d.lineIDs[0]),gen2CoverScrew:ref,remove:true,keepRemoved:true,destination:'gen2-retained-cover-screws',axis:d.axis.slice(),distance:24,threadPitchMM:.5,threadStartMM:4,spin:2880,focusRefs:[d.coverRef],focusPadding:8,focusMinDistance:85}));
 const actors=[...screws];
 if(id===1110863){
  actors.push({...common,refs:[78],label:'背面カバーを下へずらし、4か所の掛かりを解除する',officialLine:1111540,gen2Source:source(d,1111540),gen2CoverPhase:'release',axis:[0,0,-1],distance:2,remove:true,keepRemoved:true,...path([[0,0,-2],[0,0,0]])});
  actors.push({...common,refs:[78],label:'背面カバーを配線から離して保管する',officialLine:1111540,gen2Source:source(d,1111540),gen2CoverPhase:'store',axis:[0,1,0],remove:true,keepRemoved:true,destination:'gen2-retained-covers',...path([d.park,[0,75,-2],[0,55,-2],[0,0,-2]])});
 }else{
  actors.push({...common,refs:[206],label:'xBuddyカバーをボックスからまっすぐ引き出す',officialLine:1111558,gen2Source:source(d,1111558),gen2CoverPhase:'release',axis:[0,1,0],remove:true,keepRemoved:true,...path([[0,55,0],[0,0,0]])});
  actors.push({...common,refs:[206],label:'外したxBuddyカバーを保管する',officialLine:1111558,gen2Source:source(d,1111558),gen2CoverPhase:'store',axis:[0,1,0],remove:true,keepRemoved:true,destination:'gen2-retained-covers',...path([d.park,[0,55,0]])});
 }
 return{workspace:'printer',pose:'printer-standing',seed:[],chapter:0,step:0,overview:false,gen2Generation:'retained-plus',gen2PhysicalDispatch:'source-specific-electronics-covers',gen2ElectronicsCover:d.stepID,gen2CoverStock:{...d},focus:[d.coverRef,...d.screws],settledFocus:id===1110863?[66,168]:['xBuddy',168],actors,pendingMechanicalActions:[],note:'外したカバーと元のねじは再使用するため保管します。',sourceKinematicsQualification:'Native78 includes both clinch nuts and the complete formed cover81. Native206 and all eight complete M3x4rT screws are retained. The rear2mm release and55mm straight clearance are authored display paths consistent with the source order; they are not OEM force/stroke measurements. Factory seating contacts remain separately recorded.'};
}
// Strictly later source cards carry absolute endpoint poses. Before/explore
// always use the unchanged complete reference, and current actors own progress.
export function withGen2UpgradeElectronicsCoverState(scene,state,director){
 const flow=FLOWS[state.flow];if(flow?.manualID!==2435||scene.full||state.explore||state.comparison!=='after')return scene;
 const poses=[...(scene.plan.workpiecePoses??[])],receipts=[],bank=director.compile(state.flow,state.variant||'screw');
 for(const d of GEN2_ELECTRONICS_COVERS){
  const n=flow.steps.findIndex(s=>s.officialId===d.stepID);if(n<0||state.index<=n)continue;
  const prior=bank[n];if(prior?.plan.gen2ElectronicsCover!==d.stepID||prior.actors.filter(a=>a.gen2CoverScrew).length!==d.screws.length||prior.actors.filter(a=>a.gen2CoverPhase).length!==2)throw Error('Complete same-source cover removal required');
  const refs=[d.coverRef,...d.screws],owned=new Set(director.resolve(refs));
  if(scene.actors.some(a=>a.nodes.some(m=>owned.has(m)))||poses.some(p=>director.resolve(p.refs).some(m=>owned.has(m))))throw Error('Retained cover stock already has a current source writer');
  poses.push({refs:[d.coverRef],pivot:[0,0,0],rotation:[0,0,0],offset:d.park.slice()},...d.screws.map(ref=>({refs:[ref],pivot:[0,0,0],rotation:[0,0,0],offset:gen2CoverStoredOffset(director,ref)})));
  receipts.push({sourceStepID:d.stepID,coverRef:d.coverRef,sameScrewRefs:d.screws.slice(),wholeLeaves:owned.size,stored:true,returnProgrammePending:true});
 }
 return receipts.length?{...scene,plan:{...scene.plan,workpiecePoses:poses,gen2RetainedElectronicsCovers:receipts}}:scene;
}

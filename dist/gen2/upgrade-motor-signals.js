import {FLOWS} from '../data.js?v=20261112-113';
import {createRetainedMotorSignalSource,returnXBuddyAssemblySource} from '../xbuddy-complete-owner.js';
const IDs=['xbCompleteX','xbCompleteY'];
function clearBedCableCover(lease){
 const lead=lease.entities.get('xbCompleteY');
 const route=lead.fixedRoute.clone();
 // Carry the rear span above the highest bed position, inside the back panel.
 // Retain the motor splice, connector and stock length of each conductor.
 for(const p of route.points){
  if(p.z===280&&p.y===145&&p.x>=-140&&p.x<=140){p.y=126;p.z=315;}
  else if(p.x===150&&p.z===280)p.z=316;
  else if(p.x===-172&&p.z===283)p.z=315;
 }
 route.updateArcLengths();
 lead.fixedRoute=route;
 lead.lastAmount=undefined;
 lead.update(0,0,1);
}

export function bindGen2MotorSignalSource(viewer,runtime){
 let active=true,lease=null,receipt=null,bedOwner=null;const current=()=>active&&!viewer.disposed&&viewer.gen2Runtime===runtime&&runtime.active;
 const enabled=s=>s?.flow==='upgrade'&&FLOWS.upgrade.manualID===2435;
 const api={get active(){return current();},get bedOwner(){return bedOwner;},get receipt(){return receipt;},sync(state){if(!current())return;if(!enabled(state)){if(lease){receipt={...lease.receipt(),retirement:lease.retire()};lease=null;}return;}if(lease&&!lease.active)throw Error('Current source motor signal ownership changed; no retired callback is reacquired');if(!lease){if(!viewer.bedFamily15?.active)return;bedOwner=viewer.bedFamily15;if(!returnXBuddyAssemblySource(viewer))throw Error('Existing whole-signal owner did not return its source');lease=createRetainedMotorSignalSource(viewer,{current});clearBedCableCover(lease);viewer.sceneSignature=undefined;}},
 follow(){if(!current()||!lease||!enabled(viewer.state))return;lease.follow(viewer.state.explore||viewer.state.comparison==='before');receipt=lease.receipt();},
 retire(){if(!active)return;active=false;if(lease){receipt={...lease.receipt(),retirement:lease.retire()};lease=null;}}};return api;
}
let a=0,b=1;for(let n=0;n<60;n++){const m=(a+b)/2;if(m*m*(3-2*m)<.35)a=m;else b=m;}const OUT=.18+.82*(a+b)/2;
export function gen2UpgradeMotorSignalProgram(id,primary){
 if(id!==1110884&&id!==1144140)return null;
 const reconnect=id===1144140,guideID=reconnect?1110680:1110664,required=reconnect?[1144154,1144162,1144170,1144178,1144186]:[1111576,1111577,1111578,1111579,1111580,1111581];
 if(primary?.gen2Source?.manualID!==2435||primary.gen2Source.guideID!==guideID||required.some(n=>!primary.primaryInstructions.some(l=>l.lineID===n&&l.text)))throw Error('Actual2435 motor disconnection primary source required');
 const specs=reconnect?[['Y',OUT,1144162,'右後方のYケーブルを電子部品側へそっと戻す'],['X',OUT,1144170,'左後方のXケーブルを電子部品側へそっと戻す'],['X',0,1144178,'Xと表示された左コネクターへ接続する'],['Y',0,1144186,'Yと表示された右コネクターへ接続する']]:[['X',.18,1111576,'Xコネクターのラッチを押す'],['X',OUT,1111577,'左から1番目のXコネクターを抜く'],['Y',.18,1111576,'Yコネクターのラッチを押す'],['Y',OUT,1111578,'左から2番目のYコネクターを抜く'],['Y',1,1111579,'Yケーブルに余裕を作り、コネクターを箱内に残す'],['X',1,1111580,'Xケーブルに余裕を作り、コネクターを箱内に残す']];
 const actors=specs.map(([port,to,line,label])=>({flex:['xbComplete'+port],to,label,officialLine:line,camera:'xbuddy-board-perspective',axis:[0,1,0],guideGhost:false,focusMotion:true,focusRefs:['xbComplete'+port+'Plug','xbComplete'+port+'Socket'],focusPadding:6,focusMinDistance:75,gen2Source:{manualID:2435,guideID,stepID:id,lineIDs:[line],binding:'only-existing-full-X/Y-signal-primitives;normal branch'}}));
 return{workspace:'printer',pose:'printer-standing',seed:[],actors,focus:IDs,overview:false,chapter:0,step:0,gen2Generation:'retained-plus',gen2MotorSignalSource:id,gen2PhysicalDispatch:'source-specific-retained-motor-disconnection',pendingMechanicalActions:reconnect?[]:[{sourceStepID:1110884,lineID:1111581,action:'抵抗があれば引くのを止めます。動かせない場合に結束バンドを切る条件付きの動作は未実装です。切断を表示せず、通常の抜去・余裕出しを表示します。'}],note:reconnect?'Y、Xの順にケーブルを電子部品側へ戻し、X、Yの順に接続します。抵抗があれば引くのを止めます。':'X、Yの順にラッチを押して抜き、Y、Xの順に少し余裕を作ります。コネクターは箱内に残します。'};
}
export const GEN2_MOTOR_SOURCE_IDS=IDs;

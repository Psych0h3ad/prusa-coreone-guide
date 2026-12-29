import {thermistorParkingLabel} from './thermistor-parking-labels.js';
import {NEXTRUDER_BODY_REFS} from '../nextruder-service-parts.js';
export const HEAD_SOURCE={manualID:2435,guideID:1110664,steps:[1111073,1111097,1111108,1111117,1111129,1111139,1111149]};
export const HEAD_REFS=Object.freeze({
 left:[858,879],right:['ventLever',870,872],clip:[857,882,884],lowerThumb:[795],fan:[791,'serviceHotendFanLead',819,821],
 body:[...NEXTRUDER_BODY_REFS.filter(r=>r!==795),'hotend','hotendThermistor0','hotendThermistor1','hotendHeater0','hotendHeater1'],
 bodyScrews:[823,825,827],shroud:[886,833,835,837,839,845,'servicePrintLead'],shroudScrews:[841,843],
 board:[859,860,'mountUpperNut','mountLowerNut','leftCoverNut',875,877,'loveBoard',847,864,866,862,868,'loveMainPlug']
});
export const HEAD_LEADS={left:['hotendHeater0','hotendHeater1','hotendThermistor0','hotendThermistor1','servicePrintLead','lbNtcLead','serviceHotendFanLead','lbMotorLead'],right:['lbLoadcellLead','lbFilamentLead']};
const clipRemoval={
 thumb:['下側の手締めねじを外す。上側は残す','Remove the lower thumbscrew. Leave the upper one in place','Vyšroubujte spodní rýhovaný šroub. Horní nechte na místě','Untere Rändelschraube herausdrehen. Die obere bleibt montiert'],
 upper:['クリップ上側のM3x4rTねじを外す','Remove the upper M3x4rT screw from the clip','Vyšroubujte horní šroub M3x4rT z příchytky','Obere M3x4rT-Schraube am Clip herausdrehen'],
 lower:['クリップ下側のM3x4rTねじを外す','Remove the lower M3x4rT screw from the clip','Vyšroubujte spodní šroub M3x4rT z příchytky','Untere M3x4rT-Schraube am Clip herausdrehen'],
 wires:['クリップを支え、NTC線を含むすべての配線をフックから外す','Hold the clip and unhook all cables, including the NTC lead','Přidržte příchytku a vyhákněte všechny kabely včetně kabelu NTC','Clip festhalten und alle Kabel einschließlich der NTC-Leitung aushaken'],
 remove:['ケーブルクリップを取り外す','Remove the cable clip','Vyjměte kabelovou příchytku','Kabelclip abnehmen'],
 store:['クリップと下側の手締めねじ、M3x4rTねじ2本を保管する','Keep the clip, lower thumbscrew and both M3x4rT screws','Uschovejte příchytku, spodní rýhovaný šroub a oba šrouby M3x4rT','Clip, untere Rändelschraube und beide M3x4rT-Schrauben aufbewahren']
};
export const clipRemovalLabels=Object.fromEntries(Object.values(clipRemoval).map(([ja,...translations])=>[ja,translations]));
const text=(s,id)=>{const l=s.primaryInstructions.find(l=>l.lineID===id);if(!l?.text)throw Error('Missing actual2435 head primary line '+id);return l.text;};
function pose(s,line,refs,label,from,to,via=[],extra={}){return{refs,label,axis:[0,0,1],distance:0,reuse:true,showBefore:true,handling:true,guideGhost:false,focusMotion:true,gen2NextruderPose:{from,to,via},officialLine:line,gen2Source:{manualID:2435,guideID:1110664,stepID:s.officialId,lineIDs:[line]},...extra};}
function screw(s,line,id,axis,distance,{captive=false,support=false}={}){return pose(s,line,[id],(support?'Nextruderを手で支えたまま：':'')+text(s,line),'identity','screw'+id,[],{gen2NextruderScrew:{id,axis,distance,captive},spin:1080,requiresSupport:support,keepRemoved:true,focusMinDistance:75});}
function flex(s,line,ids,name){return{flex:ids,label:name+'：'+text(s,line),axis:[0,0,1],fromStates:Object.fromEntries(ids.map(id=>[id,1])),to:0,reuse:true,showBefore:true,focusMotion:true,focusRefs:['loveBoard'],camera:'service-fan-connect',officialLine:line,gen2NextruderUnplug:true,gen2Source:{manualID:2435,guideID:1110664,stepID:s.officialId,lineIDs:[line]}};}
export function gen2NextruderProgram(id,s){
 if(!HEAD_SOURCE.steps.includes(id))return null;
 if(s?.officialId!==id||s.gen2Source?.manualID!==2435||s.gen2Source.guideID!==1110664)throw Error('Actual2435/1110664 primary head source required');
 const a=[],pending=[];
 if(id===1111073){
  a.push(screw(s,1111669,879,[-1,0,0],20),pose(s,1111670,[858],text(s,1111670),'identity','leftOut',['leftRelease']),pose(s,1111671,HEAD_REFS.left,'同じ左カバーとM3x10を保管する','leftOut','leftStored',['leftClear']));
  a.push(flex(s,1111673,['hotendThermistor0','hotendThermistor1'],'ホットエンドサーミスター'),flex(s,1111673,['hotendHeater0','hotendHeater1'],'ヒーター'),flex(s,1111673,['servicePrintLead'],'プリントファン'),flex(s,1111673,['lbNtcLead'],'ヒートシンクNTC'),flex(s,1111673,['serviceHotendFanLead'],'ヒートシンクファン'),flex(s,1111675,['lbMotorLead'],'上側のEモーター'));
  const thermistor=a.find(x=>x.flex?.includes('hotendThermistor0'));thermistor.label=thermistorParkingLabel();thermistor.gen2Source.lineIDs.unshift(1111672);Object.assign(thermistor,{focusMotion:false,focusFlexGuide:true,operationFocus:[],focusRefs:[],focusPadding:10,focusMinDistance:58,cameraDirectionCAD:[-.8,-1,.35]});
  const heater=a.find(x=>x.flex?.includes('hotendHeater0'));heater.label='ヒーター：配線側のロックを押し、コネクターをまっすぐ抜く';heater.gen2Source.lineIDs.unshift(1111672);heater.gen2NextruderLatch={lineID:1111672,phase:'unlock',pullPhase:'withdraw'};Object.assign(heater,{focusMotion:false,focusFlexGuide:true,operationFocus:[],focusRefs:[],focusPadding:9,focusMinDistance:48,cameraDirectionCAD:[-.8,-1,.35]});
 }
 if(id===1111097){a.push(screw(s,1111727,870,[1,0,0],15),screw(s,1111727,872,[1,0,0],15),pose(s,1111728,['ventLever'],text(s,1111728),'identity','rightOut'),pose(s,1111728,HEAD_REFS.right,'同じ右カバーとM3x6ネジ2本を保管する','rightOut','rightStored',['rightClear']),flex(s,1111730,['lbLoadcellLead'],'ロードセル'),flex(s,1111730,['lbFilamentLead'],'フィラメントセンサー'));}
 if(id===1111108){
  a.push(
   {...screw(s,1111762,795,[-1,0,0],20),label:clipRemoval.thumb[0],emphasize:true},
   {...screw(s,1111764,882,[0,-1,0],20),label:clipRemoval.upper[0],emphasize:true},
   {...screw(s,1111764,884,[0,-1,0],20),label:clipRemoval.lower[0],emphasize:true},
   {...flex(s,1111765,['lbNtcLead'],'ヒートシンクNTC'),label:clipRemoval.wires[0],fromStates:{lbNtcLead:0},to:-1},
   pose(s,1111764,[857],clipRemoval.remove[0],'identity','clipOut',['clipReleased'],{emphasize:true}),
   pose(s,1111765,[...HEAD_REFS.clip,795],clipRemoval.store[0],'clipOut','clipStored',['clipClear','clipOutside'])
  );
 }
 if(id===1111117){a.push(screw(s,1111795,819,[0,-1,0],25),screw(s,1111795,821,[0,-1,0],25),pose(s,1111796,[791,'serviceHotendFanLead'],text(s,1111796),'identity','fanOut'),pose(s,1111796,HEAD_REFS.fan,'同じファンと2本のM3x18を保管する','fanOut','fanStored',['fanClear']));}
 if(id===1111129){a.push(screw(s,1111814,823,[0,-1,0],22),screw(s,1111814,825,[0,-1,0],22),screw(s,1111814,827,[0,-1,0],22,{support:true}),pose(s,1111816,HEAD_REFS.body,text(s,1111816),'identity','bodyOut'),pose(s,1111817,[...HEAD_REFS.body,...HEAD_REFS.bodyScrews],text(s,1111817),'bodyOut','bodyStored',['bodyClear','bodyOutside','bodyOverPad']));}
 if(id===1111139){a.push(screw(s,1111848,841,[0,-1,0],20),screw(s,1111848,843,[0,-1,0],20),pose(s,1111849,HEAD_REFS.shroud,text(s,1111849),'identity','shroudOut'),pose(s,1111850,[...HEAD_REFS.shroud,...HEAD_REFS.shroudScrews],text(s,1111850),'shroudOut','shroudStored',['shroudClear']));}
 if(id===1111149){a.push(screw(s,1111874,862,[0,1,0],4,{captive:true}),screw(s,1111874,868,[0,1,0],4,{captive:true}),pose(s,1111874,HEAD_REFS.board,'M3x10は中に残したまま、LoveBoard一式を位置決め部から外す','identity','boardReleased'),pose(s,1111876,HEAD_REFS.board,text(s,1111876),'boardReleased','boardBox',['boardClear','boardAboveBox']));}
 return{workspace:'printer',seed:[],chapter:0,step:0,gen2PhysicalDispatch:'none',gen2Generation:'retained-plus',gen2NextruderSource:id,actors:a,focus:[...new Set(a.flatMap(x=>x.refs??x.flex??[]))],solidRefs:['loveBoard',859,860,...(id===1111073?['hotendThermistor0','hotendThermistor1']:[])],camera:id===1111149?'back-perspective':'service-fan-connect',pendingMechanicalActions:pending,sourceInvariants:{mainJ13Connected:true,upperThumbScrew807Retained:true,captiveBoardScrews:[862,868],fanShroudComplete:[833,886],fullStockRequired:true},motionQualification:'Actual retained source stock and per-conductor material lengths. Free handling/support frames are authored, not OEM coordinates, thread-force or continuous-fit certification.'};
}

// SPDX-License-Identifier: MIT
const contextRefs=[790,791,792,793,794,796,797,798,799,800,801,802,803,804,805,"heatsinkNtc",808,809,810,811,813,814,815,816,820,822,824,826,828,829,830,831,832,834,842,844,846,848,850,852,854,856,857,859,860,863,865,867,869,875,877,883,885,886,"leftCoverNut","mountUpperNut","mountLowerNut","loveBoard","loveMainPlug","idlerSpring1","idlerSpring2",818,"lbMotorLead","lbLoadcellLead","lbFilamentLead","servicePrintLead","mainPlate","pgAssembly","pgRing","idlerBearing1","idlerPin1","idlerBearing2","idlerPin2","serviceHotendFanLead","lbNtcLead","mainSleeve","ptfeTube","arm1","arm2","arm3","free1","free2"];
const source=(line)=>({manualID:2454,guideID:1117463,stepID:1130545,lineIDs:[line]});
const screw=(id,label,first)=>({refs:[id],label,axis:[-1,0,0],distance:first?9:6,seat:first?[-6,0,0]:[0,0,0],spin:720,threadPitchMM:.5,threadStartMM:7,reuse:!first,showBefore:true,focusMotion:true,focusRefs:[794,id],requiresSupport:!first,officialLine:first?1130559:1130599,gen2Source:source(first?1130559:1130599)});
export function gen2KitHotendProgram(id,primary){
 if(id===1130653)return hotendConnectionProgram(primary);
 if(id!==1130545)return null;
 if(primary?.gen2Source?.manualID!==2454||primary.gen2Source.guideID!==1117463)throw Error('Actual2454/1117463 hotend source required');
 return{workspace:'printer',seed:contextRefs.slice(),chapter:6,step:48,gen2KitHotend:true,gen2PhysicalDispatch:'none',actors:[
  screw(795,'下側のつまみねじを2回転だけ入れる',true),
  screw(807,'上側のつまみねじを2回転だけ入れる',true),
  {showBefore:true,refs:['gen2KitFanCable'],label:'ファンケーブルを最初のねじ穴より上へ通す',axis:[1,0,0],distance:0,inspection:true,attentionBounds:[-32,-70,330,-14,-60,350],attentionRefs:['gen2KitFanCable'],anchors:[[-24,-66,343]],gen2KitFanRoute:true,focusRefs:[791,794,795],officialLine:1130615,gen2Source:source(1130615)},
  {scope:'hotend-prep',label:'ケーブルを左に向け、ホットエンドを下から奥まで差し込む',axis:[0,0,-1],distance:60,focusMotion:true,officialLine:1130575,gen2Source:{...source(1130575),lineIDs:[1130567,1130575,1130583,1130591]}},
  screw(795,'ホットエンドを奥へ押さえ、下側のつまみねじを締める',false),
  screw(807,'ホットエンドを押さえたまま、上側のつまみねじを締める',false)
 ],focus:[794,'hotend',795,807],solidRefs:[794,'hotend',795,807],camera:'hotend-perspective',focusPadding:16,contextOpacity:.1,undersideView:true,photoCheck:'hotend',note:'ファンのケーブルを最初のねじ穴より上に通します。奥まで差し込んだ状態で、ヒートシンクとノズルの真ちゅう部分の隙間は約2 mmです。つまみねじでケーブルを挟まないでください。',sourceInvariants:{fullHotendWithFourLeads:true,individualThumbScrews:[795,807],contextOnlyDoesNotAnimatePriorSteps:true,stockRadiusUnchanged:true},motionQualification:'Retained complete native parts; explicit2454source-stage programme. Approach/support paths and nominal M3pitch are authored teaching coordinates, not OEMforce/contact certification.'};
}

function hotendConnectionProgram(primary){
 const source=primary.gen2Source;
 if(source.manualID!==2454||source.guideID!==1117463||
    ![1130667,1130675].every(id=>source.lineIDs.includes(id))){
  throw Error('Gen2 hotend connection instructions are missing');
 }
 function plug(kind,label,line){
  const thermistor=kind==='thermistor',id=thermistor?'hotendThermistor':'hotendHeater';
  return {
   flex:[id+'0',id+'1'],to:1,showBefore:true,label,kitConnection:{kind,phase:'seat'},
   officialLine:line,gen2Source:{...source,lineIDs:[line]},focusFlexGuide:true,
   focusMinDistance:46,guideRadius:1.8,guideTube:.14,guideArrowLength:3,
   cameraDirectionCAD:thermistor?[-.6,-1,.3]:[-1,-.5,.35]
  };
 }
 return {
  workspace:'printer',chapter:6,step:50,gen2PhysicalDispatch:'none',gen2KitConnection:true,
  seed:[...contextRefs,'hotend','hotendHeater0','hotendHeater1','hotendThermistor0','hotendThermistor1',795,807],
  focus:['loveBoard',857,'hotend'],solidRefs:[857,'loveBoard'],camera:'service-fan-connect',contextOpacity:.12,
  viewBounds:[-31,-62,352,-5,-25,415],viewMinDistance:55,
  actors:[
   plug('thermistor','温度センサーの配線をクリップに通してJ1に差し込む',1130667),
   plug('heater','ヒーターの配線をクリップに通して黒いP1に差し込む',1130675)
  ]
 };
}

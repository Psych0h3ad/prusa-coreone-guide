import {GEN2_Z_MOTOR_SOURCE as S} from './z-motor-source.js';
const source=lineID=>({manualID:S.manualID,guideID:S.guideID,stepID:S.stepID,lineIDs:[lineID]});
const refs=g=>[g.motor,g.mount,...g.screws];
function act(g,lineID,selected,label,extra={}){
 const [x,y]=g.centreMM;
 return {refs:selected,label,axis:[0,0,1],distance:0,reuse:true,focusMotion:true,
  officialLine:lineID,gen2Source:source(lineID),focusBounds:[x-29,y-29,-45,x+29,y+29,35],
  focusPadding:5,focusMinDistance:90,guideRadius:2,guideTube:.2,guideArrowLength:4,
  guideGhost:false,...extra};
}
export function gen2ZMotorProgram(id){
 if(id!==S.stepID)return null;
 const actors=[];
 for(let n=0;n<S.groups.length;n++){
  const g=S.groups[n],[x,y]=g.centreMM;
  actors.push(act(g,S.lines.rotate,[g.motor],`${n+1}台目：ねじ軸を回して固着がないか確かめる`,{
   gen2ZRodCheck:g.motor,handling:true,inspection:true,showBefore:true,attentionBounds:[x-8,y-8,-10,x+8,y+8,35],anchors:[[x,y,20]]}));
 }
 for(let n=0;n<S.groups.length;n++){
  const g=S.groups[n],[x,y]=g.centreMM;
  // The complete mount starts above the complete 312mm exposed rod, rather
  // than appearing already threaded onto it. All source faces stay present.
  actors.push(act(g,S.lines.mount,[g.mount],`${n+1}台目：突起を上に向けたマウントをねじ軸に通す`,{
   waypoints:[[0,0,335],[0,0,0]],focusBounds:[x-31,y-31,-13,x+31,y+31,340],
   anchors:[[x,y,-2]],pathQualification:'Authored335mm axial approach clears the actual complete rod tip before threading; it is not a manufacturer travel dimension.'}));
  actors.push(act(g,S.lines.align,[g.motor,g.mount],`${n+1}台目：マウントとモーターの4か所の穴を合わせる`,{
   handling:true,inspection:true,attentionBounds:[x-22,y-22,-12,x+22,y+22,0],anchors:[[x,y,-2]]}));
  g.screws.forEach((id,k)=>actors.push(act(g,S.lines.screw,[id],`${n+1}台目：M3×8の${k+1}本目を締める`,{
   distance:18,spin:1440,turnBasis:'Illustrative rotation only; the source specifies four M3x8 screws, not a turn count or torque.'})));
 }
 return {workspace:'motors',seed:S.groups.map(g=>g.motor),actors,focus:[],contextFrom:[],
  chapter:2,step:6,pose:'top-outside',camera:'base-right-perspective',operationCamera:'base-right-perspective',
  viewBounds:[-195,-215,-45,195,170,48],viewMinDistance:140,overview:false,variant:null,
  sourceStepID:S.stepID,gen2ZMotorProgram:true,pendingMechanicalActions:[],
  completeWorkpieceRefs:S.groups.map(refs),
  qualification:'Source1118534 only. All three whole motor/rod bodies, both leaves of each mount and twelve individual native M3x8 screws; no former pad actor. Final native registrations pass unchanged to the next existing motor-scope transfer. Shaft articulation is an authored check, not OEM kinematics or a loaded-fit certificate.'};
}

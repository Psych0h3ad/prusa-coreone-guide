// SPDX-License-Identifier: MIT
import {SIDE_PTFE_SEATS} from './side-ptfe-seats.js';

const body=['sensorOld','sensorOldLever','sensorOldNut0','sensorOldNut1',
  'sensorBall','sensorLeverMagnet','sensorSwitchMagnet','sensorLeverScrew'];
const screws=['sensorOldCoverScrewLeft','sensorOldCoverScrewRight'];
const seat=SIDE_PTFE_SEATS.long;
const degrees=85;
const rotation=seat.axisOutCAD.map(x=>x*degrees);
const grip={pivot:seat.mouthCADMM,rotation,offset:[0,0,-8]};

// Support the loose assembly below the rail, turned about the tube axis.
function heldDirection(v){
  const [x,y,z]=seat.axisOutCAD,rad=degrees*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  const dot=x*v[0]+y*v[1]+z*v[2];
  return [v[0]*c+(y*v[2]-z*v[1])*s+x*dot*(1-c),
    v[1]*c+(z*v[0]-x*v[2])*s+y*dot*(1-c),
    v[2]*c+(x*v[1]-y*v[0])*s+z*dot*(1-c)];
}

export function withClassicSensorRemoval(bank){
  const p=bank.upgrade?.[1022852];
  if(!p||p.classicSensorRemoval)return bank;
  const [pair,cover,board]=p.actors;
  const held=a=>({...a,axis:heldDirection(a.axis),waypoints:a.waypoints.map(heldDirection),
    showBefore:true,focusMotion:true,focusPadding:6,focusMinDistance:65,cameraDirectionCAD:[1,.32,-.46]});
  const plan={...p,classicSensorRemoval:true,workpiecePoses:[
    ...(p.workpiecePoses||[]),{...grip,refs:[...body,...screws,'sensorOldCover','sensorIR']}],
    actors:[...screws.map((ref,i)=>({...held(pair),refs:[ref],spin:360,
      label:'カバーのM3x10を1本ずつ外す（'+(i+1)+'/2）'})),held(cover),held(board)]};
  return {...bank,upgrade:{...bank.upgrade,1022852:plan}};
}

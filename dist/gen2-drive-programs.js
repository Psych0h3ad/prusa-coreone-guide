import{GEN2_OFFSET_TOOL}from'./gen2-offset-tool-data.js';
import {Quaternion, Vector3} from 'three';
// Source-specific Gen2 drive operations. The complete geometry and registration
// come from the disclosed new21T stock, never from old16T native bodies.
// The source-specific full tool uses its measured X/Y working end.
// Nominal drive geometry and source-contact qualifications remain explicit.
const source={
 X:{stepID:1126362,motor:387,workspace:'motor-x',insert:1126382,tool:1126390,tighten:1126398,second:1126406,check:1126430},
 Y:{stepID:1126438,motor:567,workspace:'motor-y',insert:1126466,tool:1126474,tighten:1126482,second:1126490,check:1126506}
};
const shaftAxis = new Vector3(0, 0, 1);
const front = new Vector3(0, -1, 0);
const pitchMM = .5;
const smooth = t => t * t * (3 - 2 * t);
const metres = (axis, mm) => axis.clone().multiplyScalar(mm / 1000);

export const driveTurnLabels = {
 '軸とプーリーを回して2本目を手前へ向ける': ['Rotate the shaft and pulley to face the second screw towards you', 'Pootočte hřídel s řemenicí tak, aby druhý šroub směřoval k vám', 'Welle und Riemenscheibe drehen, bis die zweite Schraube zu Ihnen zeigt'],
 '軸とプーリーを元の向きへ戻す': ['Return the shaft and pulley to their starting orientation', 'Vraťte hřídel s řemenicí do původní polohy', 'Welle und Riemenscheibe in die Ausgangsstellung zurückdrehen']
};

export function buildDriveScene(scene) {
 if (scene.full) return scene;
 const actors = scene.actors.map(actor => {
  if (!actor.driveCarry) return actor;
  const carriedOffsets = new Map(actor.nodes.map(mesh => [mesh,
   new Vector3().fromArray(actor.driveCarry[mesh.userData.component] ?? [0, 0, 0])
  ]));
  return {...actor, carriedOffsets};
 });
 return {...scene, actors};
}

export function followBuildDriveShaft(viewer, turnShaft) {
 const {motor, turn} = viewer.operationScene.plan.driveShaft;
 const clock = viewer.operationProgress * viewer.sceneActors.length;
 const phase = index => smooth(Math.max(0, Math.min(1, clock - index)));
 turnShaft(viewer, viewer.director.resolve([motor])[0], turn * (phase(5) - phase(7)));
}

function act(refs,label,lineID,axis,distance,extra={}){
 return{refs,label,axis,distance,reuse:true,focusMotion:true,focusMinDistance:90,guideRadius:2,guideTube:.2,guideArrowLength:4,focusPadding:6,
  sourceLineID:lineID,officialLine:lineID,gen2Source:{manualID:2454,guideID:1117455,stepID:null,lineIDs:[lineID]},...extra};
}
export function gen2DriveProgram(side){
 const s=source[side];if(!s)throw Error('Select X or Y Gen2 drive');
 const body='gen2Drive'+side,grub1=body+'Grub1',grub2=body+'Grub2',complete=[body,grub1,grub2],motor=s.motor;
 const isX=side==='X',turn=isX?-Math.PI/2:Math.PI/2;
 // The native shaft and the two nominal screw ports share this axis.
 const pivot=new Vector3(isX?-.17999865847:.18000135553,.1413000042,isX?.3496004138:.3531004138);
 const secondOut=new Vector3(isX?1:-1,0,0);
 const firstTravel=2,secondTravel=1;
 // Shaft flat and round face are at 1.25 and 2.50 mm. Leave 0.01 mm
 // between the tessellated contact surfaces at the tightened endpoints.
 const loose=(ref,out,extension)=>({refs:[ref],pivot:[0,0,0],rotation:[0,0,0],offset:out.clone().multiplyScalar(extension).toArray()});
 const screwStock=[loose(grub1,front,1.26+firstTravel-2),loose(grub2,secondOut,2.51+secondTravel-2.5)];
 const firstAdvance=metres(front,-firstTravel).toArray(),secondAdvance=metres(secondOut,-secondTravel).toArray();
 const workingTurn=new Quaternion().setFromAxisAngle(shaftAxis,turn);
 const rotate=(from,to)=>t=>({pivot,offset:new Vector3(),rotation:new Quaternion().setFromAxisAngle(shaftAxis,from+(to-from)*smooth(t))});
 const tighten=(out,travel,frame)=>t=>{
  const advance=travel*smooth(t);
  const rotation=frame.clone().multiply(new Quaternion().setFromAxisAngle(out,-2*Math.PI*advance/pitchMM));
  return {pivot,offset:metres(out,-advance).applyQuaternion(frame),rotation};
 };
 const datum=GEN2_OFFSET_TOOL[side],tool=datum.tool,axis=datum.bodyToBackCAD;
 const actors=[
  act(complete,side==='X'?'T21-1.5GTの歯をモーター側へ向けて通す':'T21-1.5GTの歯をモーターと反対側へ向けて通す',s.insert,[0,0,-1],25,{waypoints:[[0,0,-25],[0,0,-1]]}),
  act([tool],'工具の「'+side+'」側をモーターとプーリーの間へ差し込む',s.tool,axis,50,{reuse:false,guideGhost:false,focusRefs:[motor,body,tool]}),
  act(complete,'Gen2用工具で決めた位置までプーリーを寄せる',s.tighten,[0,0,-1],1,{handling:true}),
  act([grub1],'軸の平面に当たる止めねじを先に締める',s.tighten,[0,-1,0],firstTravel,{rigidPose:tighten(front,firstTravel,new Quaternion()),guideGhost:false}),
  act([tool],'1本目を固定してから、位置決め工具をまっすぐ抜く',s.tighten,axis,50,{reuse:true,remove:true,destination:'removed',guideGhost:false,focusRefs:[motor,body,tool]}),
  act(complete,'軸とプーリーを回して2本目を手前へ向ける',s.second,[0,0,1],0,{handling:true,carry:true,rigidPose:rotate(0,turn),driveCarry:{[grub1]:firstAdvance}}),
  act([grub2],'2本目の止めねじを締める',s.second,[0,-1,0],secondTravel,{rigidPose:tighten(secondOut,secondTravel,workingTurn),guideGhost:false}),
  act(complete,'軸とプーリーを元の向きへ戻す',s.second,[0,0,1],0,{handling:true,carry:true,rigidPose:rotate(turn,0),driveCarry:{[grub1]:firstAdvance,[grub2]:secondAdvance}}),
  act([body],side==='X'?'歯のある側がモーターを向いていることを確認する':'歯のある側がモーターと反対を向いていることを確認する',s.check,[0,0,1],0,{inspection:true,reuse:true,guideGhost:false,focusRefs:[motor,body]})
 ];
 for(const [i,a]of actors.entries()){a.gen2Source.stepID=s.stepID;a.focusRefs??=[motor,...complete,...(i>=1&&i<=4?[tool]:[])];}
 return{workspace:s.workspace,seed:[motor],actors,focus:[motor,...complete],focusPadding:10,contextFrom:[],pose:'underside',workpiecePoses:screwStock,driveShaft:{motor,turn},
  chapter:5,step:side==='X'?42:43,programChapter:5,programStep:side==='X'?42:43,displayChapter:5,displayStep:side==='X'?42:43,
  sourceStepID:s.stepID,gen2Source:{manualID:2454,guideID:1117455,stepID:s.stepID},overview:false,variant:null,
  pendingMechanicalActions:[],
  qualification:'Nominal21T geometry, source-bound partial motion. The complete official thinX/thickY tool defines the source-model seat; all retained nominal thread/socket/force and continuous-path qualifications still apply.'};
}

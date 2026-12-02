import{GEN2_OFFSET_TOOL}from'./gen2-offset-tool-data.js';
// Source-specific Gen2 drive operations. The complete geometry and registration
// come from the disclosed new21T stock, never from old16T native bodies.
// The source-specific full tool uses its measured X/Y working end.
// Nominal drive geometry and source-contact qualifications remain explicit.
const source={
 X:{stepID:1126362,motor:387,workspace:'motor-x',insert:1126382,tool:1126390,tighten:1126398,second:1126406,check:1126430},
 Y:{stepID:1126438,motor:567,workspace:'motor-y',insert:1126466,tool:1126474,tighten:1126482,second:1126490,check:1126506}
};
function act(refs,label,lineID,axis,distance,extra={}){
 return{refs,label,axis,distance,reuse:true,focusMotion:true,focusMinDistance:90,guideRadius:2,guideTube:.2,guideArrowLength:4,focusPadding:6,
  sourceLineID:lineID,officialLine:lineID,gen2Source:{manualID:2454,guideID:1117455,stepID:null,lineIDs:[lineID]},...extra};
}
export function gen2DriveProgram(side){
 const s=source[side];if(!s)throw Error('Select X or Y Gen2 drive');
 const body='gen2Drive'+side,grub1=body+'Grub1',grub2=body+'Grub2',complete=[body,grub1,grub2],motor=s.motor;
 const turn=side==='X'?-90:90;
 const datum=GEN2_OFFSET_TOOL[side],tool=datum.tool,axis=datum.bodyToBackCAD;
 const actors=[
  act(complete,side==='X'?'T21-1.5GTの歯をモーター側へ向けて通す':'T21-1.5GTの歯をモーターと反対側へ向けて通す',s.insert,[0,0,-1],25,{waypoints:[[0,0,-25],[0,0,-1]]}),
  act([tool],'工具の「'+side+'」側をモーターとプーリーの間へ差し込む',s.tool,axis,50,{reuse:false,guideGhost:false,focusRefs:[motor,body,tool]}),
  act(complete,'Gen2用工具で決めた位置までプーリーを寄せる',s.tighten,[0,0,-1],1,{handling:true}),
  act([grub1],'軸の平面に当たる止めねじを先に締める',s.tighten,[0,-1,0],2.25,{spin:1620}),
  act([tool],'1本目を固定してから、位置決め工具をまっすぐ抜く',s.tighten,axis,50,{reuse:true,remove:true,destination:'removed',guideGhost:false,focusRefs:[motor,body,tool]}),
  act([motor,...complete],'モーター一式を回して2本目を手前へ向ける',s.second,[0,0,1],0,{handling:true,carry:true,spin:turn}),
  act([grub2],'2本目の止めねじを締める',s.second,[0,-1,0],1,{spin:720}),
  act([motor,...complete],'モーター一式を元の向きへ戻す',s.second,[0,0,1],0,{handling:true,carry:true,spin:-turn}),
  act([body],side==='X'?'歯のある側がモーターを向いていることを確認する':'歯のある側がモーターと反対を向いていることを確認する',s.check,[0,0,1],0,{inspection:true,reuse:true,guideGhost:false,focusRefs:[motor,body]})
 ];
 for(const [i,a]of actors.entries()){a.gen2Source.stepID=s.stepID;a.focusRefs??=[motor,...complete,...(i>=1&&i<=4?[tool]:[])];}
 return{workspace:s.workspace,seed:[motor],actors,focus:[motor,...complete],focusPadding:10,contextFrom:[],pose:'underside',
  chapter:5,step:side==='X'?42:43,programChapter:5,programStep:side==='X'?42:43,displayChapter:5,displayStep:side==='X'?42:43,
  sourceStepID:s.stepID,gen2Source:{manualID:2454,guideID:1117455,stepID:s.stepID},overview:false,variant:null,
  pendingMechanicalActions:[],
  qualification:'Nominal21T geometry, source-bound partial motion. The complete official thinX/thickY tool defines the source-model seat; all retained nominal thread/socket/force and continuous-path qualifications still apply.'};
}

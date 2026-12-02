import * as T from 'three';
// SPDX-License-Identifier: MIT
const stepID=1129365,lines=[1129379,1129387,1129395];
const axis=[0,-1,0];
const holes=[
 {spacer:830,screw:823,x:9.055553,z:351.000422,screwX:9.056550,screwZ:351.000413,location:'左'},
 {spacer:831,screw:825,x:25.056554,z:367.000419,screwX:25.056554,screwZ:367.000401,location:'右上'},
 {spacer:832,screw:827,x:25.056554,z:335.000419,screwX:25.056554,screwZ:335.000411,location:'右下'},
];

export function kitNextruderMount(primary,primitive){
 const source=primary.gen2Source;
 if(source.manualID!==2454||source.guideID!==1117463||source.stepID!==stepID||
    source.lineIDs.length!==3||!lines.every((id,i)=>source.lineIDs[i]===id)||
    primitive.workspace!=='printer'||primitive.actors[1]?.scope!=='head')throw Error('Expected kit 6.23 mounting source and head workpiece');
 const binding=(i)=>({officialLine:lines[i],gen2Source:{...source,lineIDs:[lines[i]],photoIDs:[source.photoIDs[i]],binding:'exact-line'}});
 function fastener(h,spacer){
  const id=spacer?h.spacer:h.screw,y=spacer?-45:-56;
  return {refs:[id],axis,distance:spacer?19:18,threadPivot:[spacer?h.x:h.screwX,y,spacer?h.z:h.screwZ],
   spin:spacer?3240:2520,threadPitchMM:.5,threadStartMM:spacer?4.5:3.5,
   focusMotion:true,cameraDirectionCAD:!spacer && h.screw===825 ? [.35,-1,-.12] : [-.55,-1,.36],focusMinDistance:55,focusPadding:5,
   focusBounds:[h.x-12,y-22,h.z-11,h.x+12,y+7,h.z+11],guideGhost:false,
   label:spacer?h.location+'のスペーサーをホルダーにしっかりねじ込む':h.location+'のM3×10ねじを締める',...binding(spacer?0:2)};
 }
 return {...primitive,gen2PhysicalDispatch:'none',camera:'perspective',
  viewBounds:[-36,-110,316,49,-30,429],viewMinDistance:120,contextOpacity:.22,solidRefs:[829,830,831,832],
  actors:[...holes.map(h=>fastener(h,true)),
   {scope:'head',axis,distance:38,label:'3つのスペーサーに穴を合わせ、Nextruderを載せる',
    focusMotion:true,cameraDirectionCAD:[.95,-1,.35],focusBounds:[-31,-116,322,42,-31,428],focusMinDistance:115,focusPadding:3,guideGhost:false,...binding(1)},
   ...holes.map(h=>fastener(h,false))],
  note:'スペーサーはしっかり締めます。Nextruderを固定する3本のM3×10ねじは締めすぎないでください。',
  pendingMechanicalActions:[]};
}

// Reuse the existing protective carton on the bed's kit pose. These context
// meshes belong to the displayed scene only, never to the compiled printer.
export function withKitMountContext(viewer,state,scene){
 if(state.flow!=='build'||scene.plan.gen2Generation!=='kit'||scene.full||state.explore||state.comparison==='before'||
    ![1129339,1129365,1129411].includes(scene.plan.sourceStepID))return scene;
 const carton=viewer.gen2Runtime?.nextruder?.supports.find(s=>s.id==='gen2LoveBoardBox')?.mesh;
 const bed=viewer.director.resolve([659])[0],rise=scene.gen2BedFrameReceipt?.riseMM;
 if(!carton||!bed||!Number.isFinite(rise))return scene;
 const bounds=m=>{
  if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();
  return m.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().compose(m.userData.restPosition,m.userData.restQuaternion,m.scale));
 };
 const top=bounds(bed),box=bounds(carton);
 const offset=top.getCenter(new T.Vector3()).sub(box.getCenter(new T.Vector3())).multiplyScalar(1000);
 offset.z=(top.max.z-box.min.z)*1000+rise;
 const pose={refs:['gen2LoveBoardBox'],pivot:[0,0,0],rotation:[0,0,0],offset:offset.toArray()};
 return {...scene,visible:[...new Set([...scene.visible,carton])],plan:{...scene.plan,workpiecePoses:[...(scene.plan.workpiecePoses??[]),pose]}};
}

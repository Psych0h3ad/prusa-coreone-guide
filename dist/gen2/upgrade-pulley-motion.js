import * as T from 'three';
import {parts} from './upgrade-pulley-program.js';
import {buildDriveScene,followBuildDriveShaft} from '../gen2-drive-programs.js';
const Z=new T.Vector3(0,0,1),mem=new WeakMap();
const eased=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
function motorLeaf(v,id){return v.director.resolve([id])[0];}
// Extract only the original shaft-side faces, including the tip and machined flat.
// This viewer's bounded copy preserves the native index, UVs and face groups.
function rotor(v,m){
 let cache=mem.get(v);if(!cache)mem.set(v,cache=new Map());
 if(cache.has(m))return cache.get(m);
 const original=m.geometry,g=original.clone(),p=original.attributes.position,idx=original.index.array;
 const vertices=new Set(),fixed=new Set();
 for(let i=0;i<idx.length;i+=3){
  const tri=[idx[i],idx[i+1],idx[i+2]],shaft=tri.every(j=>p.getY(j)>=.021499&&Math.hypot(p.getX(j),p.getZ(j))<.002501)&&tri.some(j=>p.getY(j)>.021501);
  for(const j of tri)(shaft?vertices:fixed).add(j);
 }
 // A split normal at the shoulder keeps the stationary housing independent.
 if(!vertices.size||[...vertices].some(j=>fixed.has(j))){g.dispose();throw Error('Native shaft topology changed');}
 const record={original,g,vertices,angle:NaN};cache.set(m,record);return record;
}
function turnShaft(v,m,angle){
 if(!angle){const rec=mem.get(v)?.get(m);if(rec)m.geometry=rec.original;return;}
 const rec=rotor(v,m);m.geometry=rec.g;if(rec.angle===angle)return;
 // Native local +Y maps to CAD -Z on both retained motors.
 const c=Math.cos(angle),s=Math.sin(angle);
 for(const key of ['position','normal']){
  const from=rec.original.attributes[key],to=rec.g.attributes[key];
  for(const j of rec.vertices){const x=from.getX(j),z=from.getZ(j);to.setXYZ(j,c*x-s*z,from.getY(j),s*x+c*z);}
  to.needsUpdate=true;
 }
 rec.angle=angle;
}
// Other retained owners can have live lead/box children outside scene.visible.
// Filter the camera only in the isolated workpiece view; restore every prior mask.
const isolated=new WeakMap();
function closeDetail(v){
 const masks=isolated.get(v);if(!masks)return;
 for(const [node,mask] of masks)node.layers.mask=mask;
 isolated.delete(v);
}
function openDetail(v,meshes){
 const masks=new Map([[v.camera,v.camera.layers.mask]]);
 const enable=node=>{masks.set(node,node.layers.mask);node.layers.enable(29);};
 meshes.forEach(enable);v.scene.traverse(node=>{if(node.isLight)enable(node);});
 v.camera.layers.set(29);isolated.set(v,masks);
}
export function retirePulleyMotion(v){
 closeDetail(v);
 const cache=mem.get(v);if(!cache)return;
 for(const [m,rec] of cache){m.geometry=rec.original;rec.g.dispose();}cache.clear();mem.delete(v);
}
function resetRotors(v){for(const [m,rec] of mem.get(v)||[])m.geometry=rec.original;}
function stock(v,s){return {motor:motorLeaf(v,s.motor),old:s.old.map(id=>motorLeaf(v,id)),fresh:s.newSet.map(id=>motorLeaf(v,id)),tool:motorLeaf(v,s.tool),toolDatum:motorLeaf(v,s.toolDatum)};}
function printerHandoff(plan,s){
 if(plan.gen2Source?.manualID!==2435||plan.workspace!=='printer')return false;
 return plan.displayChapter>3||(plan.displayChapter===3&&plan.displayStep>=(s.side==='Y'?15:28));
}
export function pulleyScene(v,scene){
 resetRotors(v);closeDetail(v);
 if(scene.plan.gen2DriveProgram)return buildDriveScene(scene);
 if(!v.gen2Runtime||scene.full||scene.plan.gen2Source?.manualID!==2435)return scene;
 const plan=scene.plan,seen=new Set(scene.visible),mounted=[];
 for(const side of ['Y','X']){
  const s=parts(side),p=stock(v,s);
  if(plan.gen2Pulley?.side===side){
   const mode=plan.gen2Pulley.stage;
   const detail=[p.motor,...(mode==='remove'?p.old:p.fresh),...(mode==='remove'||mode==='handoff'?[]:[p.tool])];
   openDetail(v,detail);return {...scene,visible:detail,pulleyDetail:p};
  }
  if(printerHandoff(plan,s)&&seen.has(p.motor)){
   p.old.forEach(m=>seen.delete(m));for(const m of p.fresh)seen.add(m);seen.delete(p.tool);mounted.push([s,p]);
  }
 }
 return mounted.length?{...scene,visible:[...seen],pulleyMounted:mounted}:scene;
}
function put(m,pivot,rotation,offset,spin,radial){
 const q=new T.Quaternion().setFromAxisAngle(Z,rotation);
 m.position.copy(m.userData.restPosition);m.quaternion.copy(m.userData.restQuaternion);
 if(spin){
  const screwTurn=new T.Quaternion().setFromAxisAngle(radial,spin);
  m.position.sub(pivot).applyQuaternion(screwTurn).add(pivot);m.quaternion.premultiply(screwTurn);
 }
 m.position.add(offset).sub(pivot).applyQuaternion(q).add(pivot);m.quaternion.premultiply(q);m.visible=true;
}
function draw(v,s,p,mode,clock){
 const phase=name=>{const i=v.sceneActors.findIndex(a=>a.phase===name);return i<0?0:eased(clock-i);};
 const old=mode==='remove',install=mode==='install',done=mode==='mounted'||mode==='handoff';
 const turn=s.sign*Math.PI/2;
 const angle=old?turn*phase('turnOld'):install?turn*(1-phase('flat')+phase('turn')):turn;
 const spinAngle=old||done?angle:install?turn*phase('turn'):0;
 turnShaft(v,p.motor,angle);
 const pulley=old?p.old:p.fresh;
 // All pivots in the retained CAD frame. Both grubs on one stock share an axial plane.
 const mid=p.motor.userData.restPosition.clone();
 mid.z=old?(s.side==='X'?.34930041312:.35240041270):p.fresh[1].userData.restPosition.z;
 const axial=old?-.032*phase('withdraw'):done?0:install?-.032+.031*phase('slide')+.001*phase('seat'):-.032;
 const base=new T.Vector3(0,0,axial);
 put(pulley[0],mid,spinAngle,base,0,null);
 const normals=[new T.Vector3(0,-1,0),new T.Vector3(-s.sign,0,0)];
 for(let k=0;k<2;k++){
  const n=normals[k],travel=k===0?2.25:1.0;
  const tightened=old?1-phase(k?'loosen2':'loosen1'):done?1:install?phase(k?'second':'first'):0;
  // Native screws begin at r=3.5. Nominal Gen2 screws begin at r=2 / 2.5.
  // The measured Plus flat is at r=1.25, so the first new screw advances an extra 0.75 mm.
  const radialMM=(old?0:k===0?1.5:1)-travel*tightened;
  put(pulley[k+1],mid,spinAngle,base.clone().addScaledVector(n,radialMM*.001),-2*Math.PI*travel*tightened/.5,n);
 }
 if(!old){
  const gauge=install?phase('gauge')-phase('clear'):0;
  // In the guide photos the gauge enters from above the horizontally resting motor.
  const gaugeQ=new T.Quaternion().setFromAxisAngle(Z,-turn);
  p.tool.position.copy(p.toolDatum.userData.restPosition).sub(mid).applyQuaternion(gaugeQ).add(mid);
  p.tool.quaternion.copy(p.toolDatum.userData.restQuaternion).premultiply(gaugeQ);
  p.tool.position.x+=s.sign*.035*(1-gauge);
  p.tool.visible=!done&&(!install||clock<6);
 }
 p.motor.visible=true;
}
export function followPulleyMotion(v){
 const scene=v.operationScene;if(!v.gen2Runtime||!scene||scene.full)return;
 if(scene.plan.gen2DriveProgram){followBuildDriveShaft(v,turnShaft);return;}
 if(scene.plan.gen2Source?.manualID!==2435)return;
 const plan=scene.plan;
 if(plan.gen2Pulley){
  const {side,stage}=plan.gen2Pulley;draw(v,parts(side),scene.pulleyDetail,stage,v.operationProgress*v.sceneActors.length);return;
 }
 for(const [s,p] of scene.pulleyMounted||[])draw(v,s,p,'mounted',0);
}

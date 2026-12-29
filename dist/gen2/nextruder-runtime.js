import {clipReleasePose,createClipRelease} from './upgrade-clip-release.js';
import {captureThermistorParkingSource,writeThermistorParking,clearThermistorParking,suspendThermistorParking,createThermistorMotionGuide} from './thermistor-parking.js';
import * as T from 'three';
import {createKitPrintRoot} from './kit-print-root.js';
import {createKitHotendFanRouting} from './kit-hotend-fan-routing.js';
import {createHeaterPairWriters,createHeaterMotionGuide}from './heater-material.js';
import {createPairedNtcWriter}from './ntc-paired-material.js';
import {createKitDuctRim} from './kit-head-duct.js';
import {kitSensorWiring} from './kit-sensor-wiring.js';
import {kitPrintFanWiring} from './kit-print-fan.js';
import {createKitHotendLeads} from './kit-hotend-leads.js';
import {FLOWS} from '../data.js';
import {ServiceFanCable} from '../service-fan-cables.js';
import {SERVICE_FAN_DEFINITIONS} from '../service-fan-data.js';
import {LoveBoardServiceCable,LOVEBOARD_CABLE_DEFINITIONS} from '../loveboard-service-cables.js';
import {bindLoadedPortViewer} from '../loaded-curved-port.js';
import {rightHandThreadDegrees} from '../fastener-spin.js';
import {leftCoverScrewPivotMM} from './left-cover-screw-pivot.js';
import {HEAD_SOURCE,HEAD_REFS} from './nextruder-programmes.js';
import {writeParkedMotorLead,clearParkedLoadedLead,createRetainedMaterialWriter,motorUnplugGuide} from './nextruder-material.js';
const owners=new WeakMap(),V=a=>new T.Vector3(...a),I=()=>new T.Matrix4(),move=a=>new T.Matrix4().makeTranslation(...a),ease=u=>(u=T.MathUtils.clamp(u,0,1))*u*(3-2*u);
function restMatrix(m,inverse){return inverse.multiply(m.parent.matrixWorld).multiply(new T.Matrix4().compose(m.userData.sourceRestPosition??m.userData.restPosition??m.position,m.userData.sourceRestQuaternion??m.userData.restQuaternion??m.quaternion,m.scale));}
export function sourceMatrix(viewer,m){viewer.printer.updateMatrixWorld(true);m.updateMatrix();return restMatrix(m,viewer.printer.matrixWorld.clone().invert());}
// Same operation order as Vector3.applyMatrix4 followed by the mm conversion.
// Only use direct reads for tightly packed, unnormalized float positions.
function packedBounds(p,M){
 const a=p.array,e=M.elements;
 let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
 for(let i=0,n=p.count*3;i<n;i+=3){
  const x=a[i],y=a[i+1],z=a[i+2],w=1/(e[3]*x+e[7]*y+e[11]*z+e[15]);
  const X=(e[0]*x+e[4]*y+e[8]*z+e[12])*w*1000;
  const Y=(e[1]*x+e[5]*y+e[9]*z+e[13])*w*1000;
  const Z=(e[2]*x+e[6]*y+e[10]*z+e[14])*w*1000;
  minX=Math.min(minX,X);minY=Math.min(minY,Y);minZ=Math.min(minZ,Z);
  maxX=Math.max(maxX,X);maxY=Math.max(maxY,Y);maxZ=Math.max(maxZ,Z);
 }
 return new T.Box3(new T.Vector3(minX,minY,minZ),new T.Vector3(maxX,maxY,maxZ));
}
function points(viewer,refs,batch){
 const bounds=new T.Box3();
 for(const m of viewer.director.resolve(refs)){
  if(m.userData.workspaceOnly&&m.userData.workspaceOnly!=='printer')continue;
  let box=batch?.boxes.get(m);
  if(!box){
   const M=batch?restMatrix(m,batch.inverse.clone()):sourceMatrix(viewer,m),p=m.geometry.attributes.position;
   if(batch&&!p.isInterleavedBufferAttribute&&!p.normalized&&p.itemSize===3&&p.array instanceof Float32Array){
    box=packedBounds(p,M);
   }else{
    box=new T.Box3();
    const point=new T.Vector3();
    for(let i=0;i<p.count;i++)box.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(M).multiplyScalar(1000));
   }
   batch?.boxes.set(m,box);
  }
  // Callers transform the result in place. Keep the source bounds untouched.
  bounds.union(box);
 }
 return bounds;
}
export function poseRecord(refs,M){return{refs:refs.slice(),pivot:[0,0,0],rotation:[0,0,0],quaternion:new T.Quaternion().setFromRotationMatrix(M).toArray(),offset:new T.Vector3().setFromMatrixPosition(M).toArray(),gen2NextruderCarry:true};}
function poseFields(M){return{pivot:V([0,0,0]),rotation:new T.Quaternion().setFromRotationMatrix(M),offset:new T.Vector3().setFromMatrixPosition(M).multiplyScalar(.001)};}
function interpolate(ms,u,pivot=V([0,0,0])){if(u<=0)return ms[0].clone();if(u>=1)return ms.at(-1).clone();const j=Math.min(ms.length-2,Math.floor(u*(ms.length-1))),t=ease(u*(ms.length-1)-j),q=ms.map(M=>new T.Quaternion().setFromRotationMatrix(M));if(q[j].equals(q[j+1])&&q[j].equals(new T.Quaternion())){const p=ms.map(M=>new T.Vector3().setFromMatrixPosition(M));return move(p[j].clone().lerp(p[j+1],t).toArray());}const p=ms.map(M=>pivot.clone().applyMatrix4(M)),Q=q[j].clone().slerp(q[j+1],t),anchor=p[j].clone().lerp(p[j+1],t);return new T.Matrix4().compose(anchor,Q,V([1,1,1])).multiply(move(pivot.clone().negate().toArray()));}
function factoryLead(viewer,id){if(viewer.fasteners.entities.has(id))return null;const fan=id==='serviceHotendFanLead',d=(fan?SERVICE_FAN_DEFINITIONS:LOVEBOARD_CABLE_DEFINITIONS).find(x=>x.id===id);if(!d)throw Error('Actual existing reference lead definition missing:'+id);const e=fan?new ServiceFanCable(d):new LoveBoardServiceCable(d),m=e.mesh;delete m.userData.serviceTask;delete m.userData.serviceOnly;Object.assign(m.userData,{part:'nextruderCables',component:id,cadPath:fan?[787,788,789,791]:[787,788,789,806],cadName:fan?'ヒートシンクファンのケーブル':'ヒートシンクNTCのケーブル',gen2AddedSourceLead:true});m.userData.restPosition=m.position.clone();m.userData.restQuaternion=m.quaternion.clone();viewer.fasteners.entities.set(id,e);viewer.fasteners.meshes.push(m);viewer.group('nextruderCables').add(m);viewer.meshes.push(m);viewer.records.push({key:'nextruderCables',name:m.userData.cadName,mesh:m,id:m.uuid});return e;}
export function bindGen2NextruderRuntime(viewer,runtime){
 if(owners.has(viewer.director))throw Error('One head source owner per director required');
 const added=[factoryLead(viewer,'lbNtcLead'),factoryLead(viewer,'serviceHotendFanLead')].filter(Boolean);bindLoadedPortViewer(viewer);viewer.director.cache.clear();
 const frames={identity:I(),leftOut:move([-35,0,10]),leftClear:move([-80,0,60]),rightOut:move([35,0,0]),rightClear:move([80,0,70]),clipReleased:move([-15,0,-6]),clipOut:move([-50,0,-6]),clipClear:move([-80,-62,202]),clipOutside:move([-315,-45,202]),fanOut:move([0,-45,0]),fanClear:move([0,-95,65]),bodyOut:move([0,-66,0]),bodyClear:move([0,-62,234]),bodyOutside:move([-320,-330,234]),shroudOut:move([0,0,-100]),shroudClear:move([80,-100,-100]),boardReleased:move([0,4,3]),boardClear:move([0,35,12])};
 const clipPivot=V([-18,-43,337]),clipRelease=createClipRelease(viewer,sourceMatrix);
 // Pull straight out of the installed loom before tipping the lower hook clear.
 frames.leftRelease=move([-28,0,0]);
 const P=V([-27,-40.8952524,364]),Q=new T.Quaternion().setFromAxisAngle(V([0,1,0]),T.MathUtils.degToRad(-25));frames.leftOut=move(P.toArray()).multiply(new T.Matrix4().makeRotationFromQuaternion(Q)).multiply(move(P.clone().negate().toArray()));frames.leftOut.premultiply(move([-35,0,10]));
 const resources=[],supports=[];
 function support(id,centre,size,label){const g=new T.BoxGeometry(...size.map(v=>v*.001)),m=new T.Mesh(g,new T.MeshStandardMaterial({color:'#a9855b',roughness:1}));m.position.copy(V(centre).multiplyScalar(.001));m.userData={part:'gen2HeadSupport',component:id,gen2Support:true,illustration:true,supplement:true,componentOnly:true,toolOnly:true,cadName:label,sourceHandlingReference:'Authored support dimensions and placement; not OEM geometry or measurement'};m.userData.restPosition=m.position.clone();m.userData.restQuaternion=m.quaternion.clone();viewer.group('gen2HeadSupport').add(m);viewer.meshes.push(m);const row={key:'gen2HeadSupport',name:label,mesh:m,id:m.uuid};viewer.records.push(row);supports.push({id,mesh:m,row,geometry:g,material:m.material});resources.push(g,m.material);return m;}
 const floor=runtime.intro.receipt.floorCADMM,top=floor+5;
 // Source parents stay fixed while we add the supports. Only share measurements
 // in this synchronous pass, never across later clip deformation or playback.
 viewer.printer.updateMatrixWorld(true);
 const batch={inverse:viewer.printer.matrixWorld.clone().invert(),boxes:new Map()};
 function storage(key,refs,centre,rotation=0,axis=[1,0,0]){const box=points(viewer,refs,batch),q=new T.Quaternion().setFromAxisAngle(V(axis),rotation),b=box.clone().applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)),target=V([centre[0]-(b.min.x+b.max.x)/2,centre[1]-(b.min.y+b.max.y)/2,top-b.min.z]);frames[key]=new T.Matrix4().compose(target,q,V([1,1,1]));support('gen2Support'+key,[centre[0]+30,centre[1],floor+2.5],[Math.max(150,b.max.x-b.min.x+140),Math.max(70,b.max.y-b.min.y+20),5],'外した部品を置く保護材');}
 storage('leftStored',[858],[-520,-220]);storage('rightStored',['ventLever'],[-520,-40]);storage('clipStored',[857],[-520,130]);storage('fanStored',[791],[440,-260]);const motorBack=V([9.05642,-32.895251293034846,393.5]),bodyQ=new T.Quaternion().setFromAxisAngle(V([1,0,0]),-Math.PI/2),bodyAnchor=motorBack.clone().applyQuaternion(bodyQ);frames.bodyStored=new T.Matrix4().compose(V([-450-bodyAnchor.x,-450-bodyAnchor.y,top-bodyAnchor.z]),bodyQ,V([1,1,1]));support('gen2SupportbodyStored',[-450,-450,floor+2.5],[24,24,5],'モーター背面を支える保護材（位置・寸法は参考）');frames.bodyOverPad=frames.bodyStored.clone();frames.bodyOverPad.elements[14]+=180;storage('shroudStored',[886,833],[440,-520]);
 const bed=points(viewer,[659],batch),bedZ=bed.max.z+runtime.intro.bed.workOffsetMM,boxHeight=45,boxTop=bedZ+boxHeight;support('gen2LoveBoardBox',[-45,30,bedZ+boxHeight/2],[250,230,boxHeight],'ヒートベッドを保護する空箱（寸法は参考）');
 const board=points(viewer,[859,860],batch),rot=new T.Matrix4().makeRotationX(Math.PI/2),turned=board.clone().applyMatrix4(rot),offset=V([-65-(turned.min.x+turned.max.x)/2,85-(turned.min.y+turned.max.y)/2,boxTop-turned.min.z]);frames.boardBox=move(offset.toArray()).multiply(rot);frames.boardAboveBox=frames.boardBox.clone();frames.boardAboveBox.elements[14]+=80;
 const screwFrames={879:'leftOut',870:'rightOut',872:'rightOut',795:'clipOut',882:'clipOut',884:'clipOut',819:'fanOut',821:'fanOut',823:'bodyOut',825:'bodyOut',827:'bodyOut',841:'shroudOut',843:'shroudOut'};
 const looseOffsets={879:[-20,0,0],870:[15,0,0],872:[15,0,0],795:[-20,0,0],882:[0,-20,0],884:[0,-20,0],819:[0,-25,0],821:[0,-25,0],823:[0,-22,0],825:[0,-22,0],827:[0,-22,0],841:[80,-60,0],843:[80,-60,0],862:[0,4,0],868:[0,4,0]};
 for(const[id,key]of Object.entries(screwFrames))frames['screw'+id]=frames[key].clone().multiply(move(looseOffsets[id]));frames.screw862=frames.screw868=move([0,4,0]);
 const groups={leftStored:{refs:[858],screws:[879]},rightStored:{refs:['ventLever'],screws:[870,872]},clipStored:{refs:[857],screws:[795,882,884]},fanStored:{refs:[791],screws:[819,821]},bodyStored:{refs:[790,794,'mainPlate','hotend'],screws:[823,825,827]},shroudStored:{refs:[886,833],screws:[841,843]}},storedOffsets={};
 for(const[key,g]of Object.entries(groups)){const M=frames[key],q=new T.Quaternion().setFromRotationMatrix(M),part=points(viewer,g.refs,batch).applyMatrix4(M);storedOffsets[key]={};for(const[id,j]of g.screws.map((id,j)=>[id,j])){const b=points(viewer,[id],batch).applyMatrix4(M),delta=V([part.max.x+10+j*12-b.min.x,(part.min.y+part.max.y-b.min.y-b.max.y)/2,top-b.min.z]);storedOffsets[key][id]=delta.applyQuaternion(q.clone().invert()).toArray();}}
 batch.boxes.clear();
 viewer.printer.updateMatrixWorld(true);
 captureThermistorParkingSource(viewer);
 const printFan=kitPrintFanWiring(viewer);
 const printRoot=createKitPrintRoot(viewer);
 const sensorWiring=kitSensorWiring(viewer);
 const ductRim=createKitDuctRim(viewer);
 const kitFanRouting=createKitHotendFanRouting(viewer),ntc=createPairedNtcWriter(viewer),heater=createHeaterPairWriters(viewer),kit=createKitHotendLeads(viewer,heater),materials=[...heater,ntc],guide=V([-125,96,464]);let active=true,enabled=false,mainWriter=null,mainLease=null,mainOwner=null,best=null,cut=null;
 const sleeveInput={get active(){return api.active;},applies(){const s=viewer.state,p=viewer.operationScene?.gen2NextruderState;return api.active&&enabled&&p&&FLOWS[s.flow]?.steps[s.index]?.officialId===p.sourceStepID&&!boardPoseAt(viewer,api).equals(frames.identity);},write(ref){if(!mainWriter){best=Infinity;for(let i=0;i<=256;i++){const d=ref.curve.getPointAt(i/256).distanceToSquared(guide);if(d<best){best=d;cut=i/256*ref.stockMM;}}mainWriter=createRetainedMaterialWriter(viewer,'mainSleeve',{prefixMM:201,suffixMM:30,bankWorldDirection:[0,-1,0],sourceOwner:mainOwner,referenceCurve:ref.curve,referencePosition:ref.position,referenceNormal:ref.normal,stock:ref.stockMM});materials.push(mainWriter);}mainWriter.write({targetMatrixMM:boardPoseAt(viewer,api)});},inactive(){mainWriter?.clearReceipt();},onRetire(owner){if(owner!==mainOwner)return;mainWriter?.retire();if(mainWriter)materials.splice(materials.indexOf(mainWriter),1);mainWriter=null;mainLease=null;mainOwner=null;}};
 const pivots={board:V([9,-24.6,408]),body:V([9.05642,-52.39525,393.5]),left:P,clip:clipPivot};
 const api={viewer,kitHotendLeads:kit,frames,pivots,looseOffsets,storedOffsets,addedSourceLeads:added.map(e=>e.id),supports,materials,kitFanRouting,resources:[...resources,...heater.map(w=>w.geometry)],get active(){return active&&!viewer.disposed&&viewer.gen2Runtime===runtime&&runtime.active;},get receipt(){return{steps:HEAD_SOURCE.steps,addedSourceLeads:api.addedSourceLeads,sourceLeadStocks:Object.fromEntries([...viewer.fasteners.entities].filter(([id])=>HEAD_REFS.body.includes(id)||id==='serviceHotendFanLead').map(([id,e])=>[id,e.loadedCurved?.stockMM??e.gen2RetainedMaterial?.stockMM??null])),mainSleeveStockMM:viewer.rearMainRouting?.stocksMM.mainSleeve??null,fixedMainPrefixMM:201,proceduralOldGuideNearestMaterialMM:cut,proceduralOldGuideReferenceMM:guide.toArray(),fixedGuideReferenceDistanceMM:best===null?null:Math.sqrt(best),supports:supports.map(s=>({id:s.id,faces:s.mesh.geometry.index.count/3})),boardBoxTopCADMM:boxTop,boardBoxHeightMM:boxHeight,cartonQualification:'45mm flat protective carton is an authored reference to the source photo, not measured Prusament box dimensions. The artificial old311mm source prefix is not an OEM clamp; full532.352mm stock keeps its actual source start, three fixed arm guides, and30mm complete rigid case-entry end.',mainJ13Connected:true,scope:'Authored support/free-hand route frames; exact complete retained source parts and stocks, not OEM fit/forces.'};},
  sync(state,sceneChanged=true){if(!api.active)return;if(sceneChanged)clipRelease.reset();printFan.sync(state);printRoot.sync(state);sensorWiring.sync(state);ductRim.sync(state);kit.sync(state);enabled=state.flow==='upgrade'&&FLOWS.upgrade.manualID===2435&&!state.explore&&state.comparison!=='before';if(!enabled)clearParkedLoadedLead(viewer,'lbMotorLead');if(!enabled||!HEAD_SOURCE.steps.includes(FLOWS[state.flow]?.steps[state.index]?.officialId))suspendThermistorParking(viewer);for(const w of heater)w.enable(enabled);ntc.enable(enabled);const rear=viewer.rearMainRouting;if(rear?.active&&mainOwner!==rear){mainLease?.release();mainWriter?.retire();if(mainWriter)materials.splice(materials.indexOf(mainWriter),1);mainWriter=null;mainOwner=rear;mainLease=rear.acquireSleeveSource(sleeveInput);}},
  follow(){if(!api.active)return;kitFanRouting.follow();kit.follow();printFan.follow();printRoot.follow();sensorWiring.follow();ductRim.follow();if(!enabled)return;for(const w of heater){const q=w.e.mesh.userData.flexState;w.write({currentEnd:true,zero:q?.amount===1});}if(!viewer.operationScene?.gen2NextruderState){ntc.write();return;}writeParkedMotorLead(viewer);ntc.write(clipRelease.follow());for(const id of['hotendThermistor0','hotendThermistor1'])writeThermistorParking(viewer,id);},
  retire(){if(!active)return;clipRelease.retire();printFan.retire();printRoot.retire();sensorWiring.retire();ductRim.retire();kit.retire();kitFanRouting.retire();mainLease?.release();for(const w of materials)w.retire();for(const id of['lbMotorLead','lbNtcLead'])clearParkedLoadedLead(viewer,id);for(const id of['hotendThermistor0','hotendThermistor1'])clearThermistorParking(viewer,id);active=false;owners.delete(viewer.director);for(const s of supports){s.mesh.removeFromParent();for(const a of[viewer.meshes,viewer.records]){const x=a===viewer.meshes?s.mesh:s.row,i=a.indexOf(x);if(i>=0)a.splice(i,1);}s.geometry.dispose();s.material.dispose();}viewer.director.cache.clear();}
 };owners.set(viewer.director,api);viewer.director.cache.clear();return api;
}
export function currentHeadRuntime(director){return owners.get(director);}
export function headActorFields(spec,nodes,director){
 if(spec.kitConnection){
  const runtime=owners.get(director);
  const kit=runtime?.kitHotendLeads;
  if(!kit?.active) return {};
  const {kind,phase}=spec.kitConnection;
  if(phase==='route'){
   const clip=points(runtime.viewer,[857]);
   const tracks=kit.clipTracks(kind,clip.max.z);
   const middle=V(tracks[0].points[tracks[0].targetIndex]).lerp(V(tracks[1].points[tracks[1].targetIndex]),.5);
   const bounds=new T.Box3().setFromPoints(tracks.flatMap(track=>track.points.map(V))).expandByScalar(8);
   // Keep the clip body in view beside the actual retention point.
   bounds.expandByPoint(new T.Vector3(clip.min.x,clip.max.y,clip.max.z));
   return {flexGuidePathsCAD:tracks,guideShowsInstalledTrack:true,anchors:[middle.toArray()],
    focusBounds:[...bounds.min.toArray(),...bounds.max.toArray()],focusFlexGuide:false,operationFocus:[],focusPadding:3};
  }
  const path=kit.guide(kind,phase);
  const end=path.at(-1);
  const bounds=new T.Box3().setFromPoints(path.map(V)).expandByScalar(kind==='heater'?9:7);
  // At the start of the socket stroke the lead is already through the clip.
  // The half-routed state keeps the retaining fingers at rest as the plug seats.
  return {fromStates:Object.fromEntries(spec.flex.map(id=>[id,.5])),
   flexGuidePathsCAD:[{points:path,ownerId:spec.flex[0],targetIndex:path.length-1}],anchors:[end],
   focusBounds:[...bounds.min.toArray(),...bounds.max.toArray()],focusFlexGuide:false,operationFocus:[],focusPadding:2};
 }
 if(spec.gen2NextruderUnplug&&spec.flex?.includes('lbMotorLead')){
  const api=owners.get(director);
  if(!api?.active)throw Error('Active E-motor guide owner required');
  const points=motorUnplugGuide(api.viewer);
  return{fromStates:spec.fromStates,flexGuidePathsCAD:[{points,ownerId:'lbMotorLead',targetIndex:points.length-1}]};
 }
 if(spec.gen2NextruderUnplug){const api=owners.get(director);if(spec.flex?.includes('lbNtcLead')){if(!api?.active)throw Error('Active NTC source guide owner required');const ntc=api.materials.find(w=>w.e?.id==='lbNtcLead'),points=ntc.motionGuide(spec.fromStates.lbNtcLead,spec.to).map(p=>p.toArray());return{fromStates:spec.fromStates,flexGuidePathsCAD:[{points,ownerId:'lbNtcLead',targetIndex:0}],focusMotion:false,focusFlexGuide:true,focusRefs:[],operationFocus:[],focusPadding:9,focusMinDistance:48,guideRadius:1,guideTube:.1,guideArrowLength:3.5,cameraDirectionCAD:[-.8,-1,.35]};}if(spec.flex?.includes('hotendHeater0')){if(!api?.active)throw Error('Active heater source guide owner required');const points=createHeaterMotionGuide(api.viewer.fasteners.entities.get('hotendHeater0'),api.viewer.fasteners.entities.get('hotendHeater1'),spec.fromStates.hotendHeater0,spec.to).map(p=>p.toArray());return{fromStates:spec.fromStates,flexGuidePathsCAD:[{points,ownerId:'hotendHeater0',targetIndex:spec.to===1?64:0}]};}if(spec.flex?.includes('hotendThermistor0')){if(!api?.active)throw Error('Active thermistor source guide owner required');const points=createThermistorMotionGuide(api.viewer).map(p=>p.toArray());return{fromStates:spec.fromStates,flexGuidePathsCAD:[{points,ownerId:'hotendThermistor0',targetIndex:spec.to===1?points.length-1:0}]};}return{fromStates:spec.fromStates};}
 if(!spec.gen2NextruderPose)return{};const api=owners.get(director);if(!api?.active)throw Error('Current head source stock owner required');const s=spec.gen2NextruderScrew,x=spec.gen2NextruderPose,ms=[x.from,...x.via,x.to].map(k=>{if(!api.frames[k])throw Error('Missing source head frame:'+k);return api.frames[k];});
 if(x.from==='identity'&&x.to==='clipOut')return {rigidPose:clipReleasePose};
 const store=api.storedOffsets[x.to],captive=spec.refs?.includes('loveMainPlug'),carriedOffsets=store||captive?new Map(nodes.map(m=>[m,V([0,0,0])])):undefined;
 if(s){const axis=V(s.axis),screwNode=nodes[0],sourceCAD=sourceMatrix(api.viewer,screwNode),originMM=new T.Vector3().setFromMatrixPosition(sourceCAD).multiplyScalar(1000),centre=leftCoverScrewPivotMM(spec,screwNode,sourceCAD,originMM),distance=s.captive?4:Math.min(s.distance,s.id===819||s.id===821?18:s.id===870||s.id===872?6:s.id===882||s.id===884?4:10),turns=s.id===882||s.id===884?3:distance/.5;
  return{rigidPose(u){if(u===0)return poseFields(ms[0]);if(u===1)return poseFields(ms.at(-1));if(u<.7){const t=ease(u/.7),q=t===1?new T.Quaternion():new T.Quaternion().setFromAxisAngle(axis,T.MathUtils.degToRad(rightHandThreadDegrees(360*turns,distance))*t),M=move(centre.toArray()).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(move(centre.clone().negate().toArray())).premultiply(move(axis.clone().multiplyScalar(distance*t).toArray()));return poseFields(M);}
   if (s.id===882 || s.id===884) {
    // Withdraw the tip from the clip before moving towards the parked parts.
    const t=(u-.7)/.3, pose=poseFields(ms.at(-1)), axial=pose.offset.dot(axis);
    pose.offset.addScaledVector(axis,-axial).multiplyScalar(T.MathUtils.smoothstep(t,.28,1));
    pose.offset.addScaledVector(axis,T.MathUtils.lerp(distance*.001,axial,ease(t)));
    return pose;
   }
   return poseFields(interpolate([move(axis.clone().multiplyScalar(distance).toArray()),...(s.id===841||s.id===843?[move([0,-60,0]),move([80,-60,0])]:[]),ms.at(-1)],(u-.7)/.3,centre));}};
 }
 const pivot=captive?api.pivots.board:spec.refs?.includes(790)?api.pivots.body:spec.refs?.includes(858)?api.pivots.left:spec.refs?.includes(857)?api.pivots.clip:V([0,0,0]);return{carriedOffsets,rigidPose(u){if(carriedOffsets)for(const[m,offset]of carriedOffsets){const id=Object.keys(api.looseOffsets).find(id=>m.userData.cadPath?.includes(+id));if(captive)offset.copy(id===String(862)||id===String(868)?V([0,.004,0]):V([0,0,0]));else offset.copy(id&&store[id]?V(api.looseOffsets[id]).lerp(V(store[id]),ease(u)).multiplyScalar(.001):V([0,0,0]));}const frame=interpolate(ms,u,pivot);
  // Once the head is off the three locating screws, carry the free motor
  // loop under the projecting lip, then level the head before lifting it.
  if(x.from==='identity'&&x.to==='bodyOut'){
   const travel=-frame.elements[13];
   frame.elements[14]-=10*T.MathUtils.smoothstep(travel,28,45)*(1-T.MathUtils.smoothstep(travel,55,61));
  }
  return poseFields(frame);}};
}
export function boardPoseAt(viewer,api){const st=viewer.operationScene?.gen2NextruderState;if(!st)return api.frames.identity;let M=api.frames[st.boardFrame]??api.frames.identity;const actors=viewer.sceneActors??[],p=viewer.operationProgress*actors.length,index=Math.min(actors.length-1,Math.floor(p)),t=p>=actors.length?1:p-index;for(let i=0;i<=index;i++){const x=actors[i]?.gen2NextruderPose;if(x&&actors[i].refs?.includes('loveMainPlug'))M=i<index?api.frames[x.to]:interpolate([x.from,...x.via,x.to].map(k=>api.frames[k]),t,api.pivots.board);}return M;}

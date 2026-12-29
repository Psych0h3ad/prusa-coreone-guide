import * as T from 'three';
import {SENSOR_HANDLE_REMOUNT as D} from './sensor-handle-remount-data.js';
import {SHORT_INPUT_PTFE as P} from '../side-sensor-ptfe-data.js';
import {rightHandleScrewFrame} from './upgrade-right-handle-program.js';
import {rightHandThreadDegrees} from '../fastener-spin.js';
import {GEN2_RIGHT_METAL as METAL} from './upgrade-right-metal-program.js';
const bindings=new WeakMap(),V=p=>new T.Vector3(...p),I=()=>new T.Matrix4(),move=p=>new T.Matrix4().makeTranslation(...p),ease=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
export const remountAttachmentRefs=()=>[...D.handleRefs,...D.sensorRefs,...D.screws];
function sourceMatrix(m){return new T.Matrix4().compose(m.userData.sourceRestPosition||m.userData.restPosition,m.userData.sourceRestQuaternion||m.userData.restQuaternion,m.scale);}
function points(meshes){const out=[];for(const m of meshes){const M=sourceMatrix(m),p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)out.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(M).multiplyScalar(1000));}return out;}
function sourceKey(ms){return ms.map(m=>[m,m.geometry,...Object.values(m.geometry.attributes).flatMap(a=>[a,a.array,a.version]),m.geometry.index,m.geometry.index?.array,m.geometry.index?.version,...(m.userData.sourceRestPosition||m.userData.restPosition).toArray(),...(m.userData.sourceRestQuaternion||m.userData.restQuaternion).toArray(),...m.scale.toArray()]);}
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x.length===b[i].length&&x.every((y,k)=>y===b[i][k]));
function floorAt(floor,x,y){
 if(floor.referenceWorksurface)return{z:floor.z,face:null,normal:[0,0,1],referenceWorksurface:true};const p=floor.geometry.attributes.position,ix=floor.geometry.index,M=sourceMatrix(floor),start=floor.geometry.drawRange.start,end=Math.min(ix?.count??p.count,start+floor.geometry.drawRange.count);let best;
 for(let i=start;i<end;i+=3){const a=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(i+k):i+k).applyMatrix4(M).multiplyScalar(1000)),[A,B,C]=a,n=B.clone().sub(A).cross(C.clone().sub(A));if(!n.z||Math.abs(n.z)/n.length()<.9)continue;const z=A.z-(n.x*(x-A.x)+n.y*(y-A.y))/n.z;if(z>5||z< -5)continue;const q=V([x,y,z]),v0=B.clone().sub(A),v1=C.clone().sub(A),v2=q.clone().sub(A),d00=v0.dot(v0),d01=v0.dot(v1),d11=v1.dot(v1),d20=v2.dot(v0),d21=v2.dot(v1),den=d00*d11-d01*d01;if(!den)continue;const u=(d11*d20-d01*d21)/den,v=(d00*d21-d01*d20)/den;if(u<0||v<0||u+v>1)continue;if(!best||z>best.z)best={z,face:i/3,normal:n.normalize().toArray()};}
 if(!best)throw Error('Actual308 support material missing under retained stock');return best;
}
function lowerHull(points){const ps=points.map(p=>[p.x,p.z]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),h=[];for(const p of ps){if(h.length&&p[0]===h.at(-1)[0])continue;while(h.length>1){const a=h.at(-2),b=h.at(-1);if((b[0]-a[0])*(p[1]-b[1])-(b[1]-a[1])*(p[0]-b[0])>0)break;h.pop();}h.push(p);}return h;}
function supportedPose(ms,axis,target,screw,floor){
 const src=points(ms),box=new T.Box3().setFromPoints(src),center=box.getCenter(new T.Vector3()),q=new T.Quaternion().setFromUnitVectors(V(axis).normalize(),screw?V([1,0,0]):V([0,0,1]));let R=new T.Matrix4().makeRotationFromQuaternion(q);
 if(screw){const rotated=src.map(p=>p.clone().sub(center).applyMatrix4(R)),h=lowerHull(rotated);let edge;for(let i=1;i<h.length;i++)if(!edge||h[i][0]-h[i-1][0]>edge[1][0]-edge[0][0])edge=[h[i-1],h[i]];if(!edge||edge[1][0]-edge[0][0]<4)throw Error('Retained whole screw support edge missing');const angle=Math.atan2(edge[1][1]-edge[0][1],edge[1][0]-edge[0][0]);R.premultiply(new T.Matrix4().makeRotationY(angle));}
 const Q=new T.Quaternion().setFromRotationMatrix(R),rot=src.map(p=>p.clone().sub(center).applyQuaternion(Q)),b=new T.Box3().setFromPoints(rot),support=floorAt(floor,...target),dest=V([target[0],target[1],support.z-b.min.z]),offset=dest.clone().sub(center.clone().applyQuaternion(Q));
 return{matrix:new T.Matrix4().compose(offset,Q,V([1,1,1])),support:{native:support.referenceWorksurface?null:308,referenceWorksurface:!!support.referenceWorksurface,face:support.face,planeZMM:support.z,bottomRelativeMM:b.min.z,fullVertices:src.length,siteXY:target.slice(),supportConstruction:screw?'Longest actual lower-hull edge puts head and shank/tip on the same material plane':'Whole rigid assembly rests on its actual lowest material face/edge'}};
}
export function bindSensorHandlePoses(viewer,stock){
 const director=viewer.director;if(viewer.disposed||!stock?.active||viewer.gen2CoreStock!==stock||bindings.has(director))throw Error('One current retained handle pose binding required');
 // Capture the authored standing presentation before the first source scene.
 // Viewer.setState constructs source plans before resetting its presentation
 // transform. A previous workbench scene must not redefine the storage floor.
 const standingQuaternion=viewer.printer.quaternion.clone();
 const standingWorld=()=>{const M=new T.Matrix4().compose(viewer.printerOrigin,standingQuaternion,viewer.printer.scale);if(viewer.printer.parent){viewer.printer.parent.updateMatrixWorld(true);M.premultiply(viewer.printer.parent.matrixWorld);}return M;};
 let active=true,key,cache;const api={get active(){return active&&!viewer.disposed&&viewer.gen2Runtime?.sensorHandlePoses===api&&viewer.gen2CoreStock===stock&&stock.active;},
  frames(){
   if(!api.active)throw Error('Retired retained-handle pose binding');const floor=director.resolve([308]);if(floor.length!==1)throw Error('Whole native308 support floor required');viewer.printer.updateMatrixWorld(true);const tables=viewer.scene.children.filter(m=>m.isMesh&&m.receiveShadow&&m.material?.isShadowMaterial&&m.geometry?.type==='PlaneGeometry');if(tables.length!==1)throw Error('Actual Viewer reference workbench required');const table=tables[0];table.updateMatrixWorld(true);const datumWorld=standingWorld(),groundZ=new T.Vector3().setFromMatrixPosition(table.matrixWorld).applyMatrix4(datumWorld.clone().invert()).multiplyScalar(1000).z;const supportFloor={referenceWorksurface:true,z:groundZ};const ms=director.resolve([...D.coreRefs,...D.panelHardwareRefs,...D.handleRefs,...D.screws,D.tubeRef]),next=[...sourceKey([...ms,...floor]),[viewer.printer,viewer.printer.parent,...datumWorld.elements,table,table.geometry,...table.matrixWorld.elements]];if(key&&same(key,next))return cache;
   const rows={},reports={};for(const ref of D.screws){const q=supportedPose(director.resolve([ref]),rightHandleScrewFrame(ref).out.toArray(),D.supportSites['screw'+ref],true,supportFloor);rows['stock'+ref]=q.matrix;reports['stock'+ref]=q.support;}
   const h=supportedPose(director.resolve(D.handleRefs),rightHandleScrewFrame(162).out.toArray(),D.supportSites.handle,false,supportFloor);rows.stockHandle=h.matrix;reports.stockHandle=h.support;
   const t=supportedPose(director.resolve([D.tubeRef]),P.axisOutCAD,D.supportSites.tube,false,supportFloor);
   // A free tube lies lengthwise on the floor, not upright on an open end.
   const tube=points(director.resolve([D.tubeRef])),C=new T.Box3().setFromPoints(tube).getCenter(V([0,0,0])),Q=new T.Quaternion().setFromUnitVectors(V(P.axisOutCAD),V([0,1,0])),b=new T.Box3().setFromPoints(tube.map(p=>p.clone().sub(C).applyQuaternion(Q))),z=floorAt(supportFloor,...D.supportSites.tube),dest=V([...D.supportSites.tube,z.z-b.min.z]);rows.stockTube=new T.Matrix4().compose(dest.clone().sub(C.clone().applyQuaternion(Q)),Q,V([1,1,1]));reports.stockTube={...t.support,bottomRelativeMM:b.min.z,planeZMM:z.z,face:z.face,supportConstruction:'Full45mm annular tube lies horizontally on the actual Viewer reference workbench, as an authored storage placement; no OEM datum'};
   rows.identity=I();rows.sensorSupport=move(D.supportedSensorOffsetMM);
   const core=points(director.resolve(D.coreRefs)),panel=points(director.resolve([52])),top=Math.max(...panel.map(p=>p.z)),q=new T.Quaternion().setFromAxisAngle(V([0,1,0]),T.MathUtils.degToRad(D.leanDegrees)),R=new T.Matrix4().makeRotationFromQuaternion(q),transformed=core.map(p=>p.clone().applyQuaternion(q)),band=panel.filter(p=>p.z>top-5).map(p=>p.clone().applyQuaternion(q)),frame=points(director.resolve([10,22,38])),frameX=Math.max(...frame.map(p=>p.x)),touchX=Math.min(...band.map(p=>p.x));viewer.printer.updateMatrixWorld(true);const ground=groundZ,baseZ=Math.min(...transformed.map(p=>p.z)),delta=V([frameX-touchX,0,ground-baseZ]);rows.lean=new T.Matrix4().makeTranslation(...delta.toArray()).multiply(R);reports.lean={authoredDegrees:D.leanDegrees,actualFrameRefs:[10,22,38],frameOuterXMM:frameX,workbenchCADZMM:ground,wholeStockLowestZAfterMM:ground,note:'Actual constructor workbench plane plus complete native frame contact envelope. Angle is authored to match the primary lean photo, not OEM metrology.'};
   const f=rightHandleScrewFrame(162),turn=new T.Matrix4().makeTranslation(...f.pivot).multiply(new T.Matrix4().makeRotationAxis(f.out,T.MathUtils.degToRad(D.firstAlignDegrees))).multiply(new T.Matrix4().makeTranslation(...f.pivot.map(v=>-v)));rows.firstTilt=rows.lean.clone().multiply(turn);
   // A free handling reference near the actual top metal envelope. This is not
   // an OEM hinge/pin: it keeps the bottom outboard while the source's upward
   // engagement takes the attached sensor below, then into, the native XY slot.
   const box=new T.Box3().setFromPoints(panel),pivot=V([box.max.x,(box.min.y+box.max.y)/2,box.max.z]),tilt=new T.Matrix4().makeTranslation(...pivot.toArray()).multiply(new T.Matrix4().makeRotationY(T.MathUtils.degToRad(-20))).multiply(new T.Matrix4().makeTranslation(...pivot.clone().negate().toArray()));
   rows.tiltLow=move([0,0,-20]).multiply(tilt);rows.tiltLowOutside=move([30,0,0]).multiply(rows.tiltLow);rows.leanLiftOut=move([30,0,35]).multiply(rows.lean);
   reports.entry={authoredTiltDegrees:-20,authoredDropMM:20,finalUpwardSeatMM:2,handlingReferenceMM:pivot.toArray(),panelHeightMM:box.max.z-box.min.z,qualification:'Authored handling path with a nominal 2 mm upward finish, not an OEM hinge/stroke. Full stock and exact final mounted frame retained.'};
   cache={rows,reports,partSourceKeys:next};key=next;return cache;
  },retire(){if(!active)return;active=false;bindings.delete(director);key=cache=undefined;}
 };bindings.set(director,api);return api;
}
export function sensorHandleFrames(director){const api=bindings.get(director);if(!api)throw Error('Current source retained-handle pose binding required');return api.frames();}
export function remountPose(director,name){
 const {rows}=sensorHandleFrames(director);if(rows[name])return rows[name].clone();
 const m=/^(lean|tilt|identity)-screw(162|164)-out([0-9.]+)$/.exec(name);if(m){const base=m[1]==='tilt'?rows.firstTilt:m[1]==='lean'?rows.lean:rows.identity;return base.clone().multiply(move(rightHandleScrewFrame(Number(m[2])).out.multiplyScalar(Number(m[3])).toArray()));}
 if(name==='preHandle')return rows.lean.clone().multiply(move(rightHandleScrewFrame(162).out.multiplyScalar(8).toArray()));
 if(name==='nearHandle')return rows.lean.clone().multiply(move(rightHandleScrewFrame(162).out.multiplyScalar(3).toArray()));
 if(name==='sensorNear')return rows.firstTilt.clone().multiply(move(rightHandleScrewFrame(162).out.multiplyScalar(-8).toArray()));
 const transit=/^(stock162|stock164|stockTube|stockHandle)-(front|high|outside)$/.exec(name);if(transit){const base=rows[transit[1]],refs=transit[1]==='stockHandle'?D.handleRefs:transit[1]==='stockTube'?[D.tubeRef]:[Number(transit[1].slice(5))],ps=points(director.resolve(refs)),C=new T.Box3().setFromPoints(ps).getCenter(V([0,0,0])),Q=new T.Quaternion().setFromRotationMatrix(base),at=C.clone().applyMatrix4(base);at.z=300;if(transit[2]==='outside')at.x=340;return new T.Matrix4().compose(at.sub(C.clone().applyQuaternion(Q)),Q,V([1,1,1]));}
 const clearScrew=/^clear(162|164)$/.exec(name);if(clearScrew)return move(rightHandleScrewFrame(Number(clearScrew[1])).out.multiplyScalar(30).add(V([45,0,0])).toArray());
 if(name==='tubeClear')return remountPose(director,'tubeOut').multiply(move([65,0,0]));
 if(name==='handleClear')return move([100,0,-15]);
 if(name==='leanOutside')return move([150,0,45]).multiply(rows.lean);
 if(name==='sensorReleased')return move([0,0,-20]);
 if(name==='sensorDown')return move([0,0,-60]);
 if(name==='handleReleased')return move([35,0,-15]);
 if(name==='preHandleFar')return rows.lean.clone().multiply(move(rightHandleScrewFrame(162).out.multiplyScalar(35).toArray()));
 if(name==='removedMetal')return move(METAL.park);
 const release=/^released(162|164)$/.exec(name);if(release)return move(rightHandleScrewFrame(Number(release[1])).out.multiplyScalar(8).toArray());
 const pre=/^pre-screw(162|164)-out([0-9.]+)$/.exec(name);if(pre)return remountPose(director,'preHandle').multiply(move(rightHandleScrewFrame(Number(pre[1])).out.multiplyScalar(Number(pre[2])).toArray()));
 if(name==='outboardUpright')return move([45,0,0]);
 if(name==='outboardEntry')return move([45,0,-2]);
 if(name==='leanLift')return move([0,0,35]).multiply(rows.lean);
 if(name==='tubeOut')return move(P.axisOutCAD.map(v=>v*(P.referenceEngagementMM+6)));
 throw Error('Explicit retained stock pose missing: '+name);
}
export function workpiecePose(refs,M){const p=new T.Vector3().setFromMatrixPosition(M),q=new T.Quaternion().setFromRotationMatrix(M);return{refs:refs.slice(),pivot:[0,0,0],rotation:[0,0,0],quaternion:q.toArray(),offset:p.toArray()};}
// 1143900: the top edge guides the attached sensor under the XY lip. Lift
// the recessed lower edge above the base, then roll it slightly to clear
// the three ties without lifting the sensor cover screw into that lip.
// Cubic B-spline controls: tilt Y (deg), X/Z (mm), roll X and yaw Z (deg),
// Y (mm). The final rise starts while the bottom is still outboard.
const seatControls=[
 [-20,0,-20],[-20,.06,-8],[-18,.1,-1.5],[-15,.08,.15],[-13,.06,.3],
 [-11.8,.05,.4,-.12],[-11.15,.04,.7,-.38],[-10.6,.04,1.10,-.84],
 [-10.25,.06,1.09,-.84,.01],[-9.8,.14,.83,-.63,.035],
 [-9.3,.22,.78,-.68,.055,-.25],[-8.65,.26,.86,-.89,.069,-.65],
 [-8.05,.26,.98,-.88,.069,-.72],[-7.6,.25,.66,-.47,.065,-.55],
 [-7.3,.18,.34,-.27,.04],[-6,.09,-.45],[-4,.09,-1],[-2,.11,-1.8],
 [-1,.15,-2.2],[-.48,.19,-2],[-.24,.22,-1.14],[-.10,.22,-.6],[0,.18,-.45],[0,0,0]
];
function panelSeatMotion({handlingReferenceMM,panelHeightMM}){
 const top=V(handlingReferenceMM),rad=Math.PI/180,n=seatControls.length;
 function sample(t){
  const u=t*(n+1),k=Math.floor(u),s=u-k;
  const weights=[(1-s)**3,4-6*s*s+3*s**3,1+3*s+3*s*s-3*s**3,s**3];
  const values=[0,0,0,0,0,0];
  for(let i=0;i<4;i++){
   const row=seatControls[T.MathUtils.clamp(k+i-2,0,n-1)];
   for(let j=0;j<row.length;j++)values[j]+=weights[i]*row[j]/6;
  }
  const [tilt,x,z,roll,yaw,y]=values;
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(roll*rad,tilt*rad,yaw*rad,'XYZ'));
  return {rotation,at:top.clone().add(V([x,y,z]))};
 }
 // Space poses by distance travelled by the lower edge. More control
 // points around the ties should not slow or stop the panel there.
 const edge=new T.Curve();
 edge.arcLengthDivisions=500;
 edge.getPoint=t=>{
  const {rotation,at}=sample(t);
  return V([0,0,-panelHeightMM]).applyQuaternion(rotation).add(at);
 };
 return {rigidPose(u){
  const {rotation,at}=sample(edge.getUtoTmapping(ease(u)));
  const offset=at.sub(top.clone().applyQuaternion(rotation)).multiplyScalar(.001);
  return {pivot:V([0,0,0]),rotation,offset};
 }};
}
export function sensorHandleActorFields(spec,nodes,director){
 const d=spec.gen2RemountMotion;if(!d)return{};
 if(d.panelSeat)return panelSeatMotion(sensorHandleFrames(director).reports.entry);
 const matrices=[d.from,...(d.via||[]),d.to].map(name=>remountPose(director,name)),A=matrices[0],B=matrices.at(-1),src=points(nodes),center=new T.Box3().setFromPoints(src).getCenter(V([0,0,0])),qs=matrices.map(M=>new T.Quaternion().setFromRotationMatrix(M)),centers=matrices.map(M=>center.clone().applyMatrix4(M)),weights=matrices.slice(1).map((_,i)=>Math.max(.000001,centers[i].distanceTo(centers[i+1])+50*qs[i].angleTo(qs[i+1]))),total=weights.reduce((a,b)=>a+b,0),qa=qs[0],qb=qs.at(-1);
 const raw=(M,q)=>({pivot:V([0,0,0]),rotation:q.clone(),offset:new T.Vector3().setFromMatrixPosition(M).multiplyScalar(.001)});
 const fields={rigidPose(u){u=T.MathUtils.clamp(u,0,1);if(u===0)return raw(A,qa);if(u===1)return raw(B,qb);const t=ease(u);if(d.threadRef){const f=rightHandleScrewFrame(d.threadRef),distance=(d.threadMM||1)*(1-t),theta=rightHandThreadDegrees(360*(d.threadMM||1)/.5,d.threadMM||1)*(1-t),base=remountPose(director,'lean'),M=base.multiply(move(f.out.clone().multiplyScalar(distance).toArray())).multiply(move(f.pivot)).multiply(new T.Matrix4().makeRotationAxis(f.out,T.MathUtils.degToRad(theta))).multiply(move(f.pivot.map(v=>-v)));return raw(M,new T.Quaternion().setFromRotationMatrix(M));}let travelled=t*total,k=0;while(k<weights.length-1&&travelled>weights[k]){travelled-=weights[k];k++;}const f=travelled/weights[k],rotation=qs[k].clone().slerp(qs[k+1],f),at=centers[k].clone().lerp(centers[k+1],f);return{pivot:V([0,0,0]),rotation,offset:at.sub(center.clone().applyQuaternion(rotation)).multiplyScalar(.001)};}};
 if(spec.gen2RemountCarryScrew)fields.carriedOffsets=new Map(nodes.map(m=>[m,m.userData.cadPath?.includes(spec.gen2RemountCarryScrew)?rightHandleScrewFrame(spec.gen2RemountCarryScrew).out.multiplyScalar(.001):V([0,0,0])]));
 return fields;
}

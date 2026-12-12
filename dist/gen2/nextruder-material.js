import * as T from 'three';
import {canWriteLoadedCurvedPort,loveboardNativeFrame,mountedContactForPort} from '../loaded-curved-port.js';
import {writeLayeredGeometry} from '../loaded-layered-geometry.js';
import {CurvedTermination} from '../loaded-material-curve.js';
import {createMotorDuctCurves} from '../loaded-motor-duct.js';
import {molexSocketFrame} from '../molex-frames.js';
const V=a=>new T.Vector3(...a),keys=['position','normal'];
function frameFor(end,axis){const y=axis.clone().normalize(),x=V([1,0,0]).projectOnPlane(y);if(x.lengthSq()<.01)x.set(0,0,1).projectOnPlane(y);x.normalize();const z=x.clone().cross(y).normalize();return new T.Matrix4().makeBasis(x,y,z).setPosition(end.clone().addScaledVector(y,-2.75).addScaledVector(z,-1.25));}
function snapshot(g){return Object.fromEntries(keys.map(k=>[k,{attribute:g.attributes[k],array:g.attributes[k].array}]));}
export function createRetainedMaterialWriter(viewer,id,{prefixMM=null,bankWorldDirection=[0,0,1],suffixMM=0,parkDeltaMM=[0,0,0],sourceOwner=null,referenceCurve=null,referencePosition=null,referenceNormal=null,stock=null}={}){
 const e=viewer.fasteners.entities.get(id);if(!e?.geometry?.index||!e.curve)throw Error('Same whole source material entity required:'+id);
 e.lastKey='';e.update(1,1,1);
 const sourceGeometry=e.geometry,mesh=e.mesh,sourceCurve=referenceCurve??e.curve.clone(),sourcePosition=referencePosition??sourceGeometry.attributes.position.array.slice(),sourceNormal=referenceNormal??sourceGeometry.attributes.normal.array.slice(),samples=e.samples??256,sides=8,source=referenceCurve??{getLength:()=>sourceCurve.getLength()*1000,getPointAt:(u,out)=>sourceCurve.getPointAt(u,out).multiplyScalar(1000),getTangentAt:(u,out)=>sourceCurve.getTangentAt(u,out)},stockMM=stock??source.getLength();
 const geometry=sourceOwner?sourceGeometry:sourceGeometry.clone(),storage=snapshot(geometry),index=geometry.index,ia=index.array;
 const fixedRing=Math.round((prefixMM??Math.min(35,stockMM*.25))/stockMM*samples),prefix=fixedRing/samples*stockMM,sourceEnd=source.getPointAt(1),sourceAxis=source.getTangentAt(1),sourceFrame=frameFor(sourceEnd,sourceAxis),sourceMeshPosition=mesh.position.clone();let active=true,borrowed=!!sourceOwner,lastReport;
 function owns(){return active&&!viewer.disposed&&(!sourceOwner||sourceOwner.active&&viewer.rearMainRouting===sourceOwner)&&viewer.fasteners.entities.get(id)===e&&e.mesh===mesh&&e.geometry===(borrowed?geometry:sourceGeometry)&&mesh.geometry===e.geometry&&geometry.index===index&&index.array===ia&&keys.every(k=>geometry.attributes[k]===storage[k].attribute&&geometry.attributes[k].array===storage[k].array);}
 function clearReceipt(){if(e.gen2RetainedMaterial===lastReport)delete e.gen2RetainedMaterial;lastReport=null;}
 function enable(on){if(!owns())throw Error('Retained material ownership changed:'+id);if(on===borrowed)return;borrowed=on;e.geometry=mesh.geometry=on?geometry:sourceGeometry;e.lastKey='';if(!on)clearReceipt();}
 function write({targetMatrixMM=null,currentEnd=false,zero=false}={}){
  if(!owns()||!borrowed)return false;
  // Keep the complete original shell written by its existing source updater.
  // Only the tube material band is swept again with its captured full stock.
  if(zero){geometry.attributes.position.array.set(sourcePosition);geometry.attributes.normal.array.set(sourceNormal);geometry.attributes.position.needsUpdate=true;geometry.attributes.normal.needsUpdate=true;mesh.position.copy(sourceMeshPosition);e.gen2RetainedMaterial=lastReport={stockMM,sourceReportedMM:stockMM,sourceLiteral:true};return lastReport;}
  const frame=targetMatrixMM?targetMatrixMM.clone().multiply(sourceFrame):currentEnd?frameFor(e.curve.getPointAt(1).multiplyScalar(1000),e.curve.getTangentAt(1)):sourceFrame;
  const park=V(parkDeltaMM).multiplyScalar(1-T.MathUtils.clamp(e.mesh.userData.flexState?.amount??1,0,1));if(currentEnd)frame.premultiply(new T.Matrix4().makeTranslation(...park.toArray()));
  // attachHotendPlug owns the original geometry through its source closure.
  // Copy its complete current shell, not the clone's stale initial shell.
  if(!sourceOwner){const first=(samples+1)*(sides+1)*3,pa=geometry.attributes.position.array,na=geometry.attributes.normal.array,sp=sourceGeometry.attributes.position.array,sn=sourceGeometry.attributes.normal.array,p=new T.Vector3();for(let k=first;k<pa.length;k+=3){p.fromArray(sp,k).addScaledVector(park,.001).toArray(pa,k);na.set(sn.subarray(k,k+3),k);}}
  const direction=V(bankWorldDirection).transformDirection(frame.clone().invert()).toArray();let curve;
  if(suffixMM&&targetMatrixMM){const at=stockMM-suffixMM,entry=source.getPointAt(at/stockMM).applyMatrix4(targetMatrixMM),axis=source.getTangentAt(at/stockMM).transformDirection(targetMatrixMM),joinFrame=frameFor(entry.clone().addScaledVector(axis,3.75),axis),bank=new CurvedTermination(source,at+3.75,joinFrame,0,prefix,.18,0,V(bankWorldDirection).transformDirection(joinFrame.clone().invert()).toArray());curve=new T.Curve();curve.getLength=()=>stockMM;curve.measuredMM=bank.measuredMM-3.75+suffixMM;curve.getPointAt=(u,out=new T.Vector3())=>u*stockMM<at?bank.getPointAt(u*stockMM/(at+3.75),out):source.getPointAt(u,out).applyMatrix4(targetMatrixMM);curve.getTangentAt=(u,out=new T.Vector3())=>u*stockMM<at?bank.getTangentAt(u*stockMM/(at+3.75),out):source.getTangentAt(u,out).transformDirection(targetMatrixMM);curve.getPoint=(u,out)=>curve.getPointAt(u,out);curve.getTangent=(u,out)=>curve.getTangentAt(u,out);}
  else curve=new CurvedTermination(source,stockMM,frame,0,prefix,.18,0,direction);
  const frames=curve.computeFrenetFrames(samples,false),pa=geometry.attributes.position,na=geometry.attributes.normal,n=new T.Vector3();
  const startNormal=new T.Vector3().fromArray(sourceNormal,fixedRing*(sides+1)*3),endNormal=targetMatrixMM?new T.Vector3().fromArray(sourceNormal,samples*(sides+1)*3).transformDirection(targetMatrixMM):new T.Vector3().fromBufferAttribute(na,samples*(sides+1)),angle=(i,wanted)=>{const t=curve.getTangentAt(i/samples),g=frames.normals[i].clone().negate(),d=wanted.clone().projectOnPlane(t).normalize();return Math.atan2(t.dot(g.clone().cross(d)),g.dot(d));},a0=angle(fixedRing,startNormal);let a1=angle(samples,endNormal);while(a1-a0>Math.PI)a1-=2*Math.PI;while(a1-a0< -Math.PI)a1+=2*Math.PI;
  for(let i=0;i<=samples;i++){if(i<=fixedRing){const a=i*(sides+1)*3,b=a+(sides+1)*3;pa.array.set(sourcePosition.subarray(a,b),a);na.array.set(sourceNormal.subarray(a,b),a);continue;}if(suffixMM&&targetMatrixMM&&i/samples*stockMM>=stockMM-suffixMM){for(let j=0;j<=sides;j++){const k=i*(sides+1)+j,p=new T.Vector3().fromArray(sourcePosition,k*3).multiplyScalar(1000).applyMatrix4(targetMatrixMM).multiplyScalar(.001);n.fromArray(sourceNormal,k*3).transformDirection(targetMatrixMM);pa.setXYZ(k,p.x,p.y,p.z);na.setXYZ(k,n.x,n.y,n.z);}continue;}const c=curve.getPointAt(i/samples).multiplyScalar(.001),u=(i-fixedRing)/(samples-fixedRing),q=new T.Quaternion().setFromAxisAngle(curve.getTangentAt(i/samples),a0+(a1-a0)*u*u*(3-2*u));for(let j=0;j<=sides;j++){const k=i*(sides+1)+j,a=j/sides*Math.PI*2;n.copy(frames.normals[i]).multiplyScalar(-Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a)).applyQuaternion(q);pa.setXYZ(k,c.x+n.x*e.radius*.001,c.y+n.y*e.radius*.001,c.z+n.z*e.radius*.001);na.setXYZ(k,n.x,n.y,n.z);}}
  pa.needsUpdate=true;na.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();e.gen2RetainedMaterial=lastReport={id,stockMM,measuredMM:curve.measuredMM,prefixMM:prefix,rigidCaseEntrySuffixMM:suffixMM,fixedSourceRings:fixedRing+1,sourceEndMM:sourceEnd.toArray(),currentEndMM:curve.getPointAt(1).toArray(),radiusMM:e.radius,fullSourceFaces:index.count/3,sourceStockAuthority:'Actual assembled current Root curve reference, not an OEM cut length',curve};return lastReport;
 }
 return{get active(){return active;},e,mesh,geometry,sourceGeometry,sourceCurve,stockMM,sourceEnd,sourceFrame,prefixMM:prefix,enable,write,owns,clearReceipt,retire(){if(!active)return;const clean=owns();if(clean&&borrowed&&!sourceOwner){e.geometry=mesh.geometry=sourceGeometry;e.lastKey='';}clearReceipt();active=false;if(clean&&!sourceOwner)geometry.dispose();},resources:sourceOwner?[]:[geometry]};
}

// The ordinary source provider remains the single entity/storage owner. This
// source-specific hand pose rewrites its complete layers after that provider.
const parked=new WeakMap(),motorLeadId='lbMotorLead',motorParkMM=V([-9,-29,430.5]);
const motorParkWeight=amount=>1-T.MathUtils.smoothstep(amount,0,.5);
function motorParkFrame(frame,weight){
 return frame.clone().setPosition(new T.Vector3().setFromMatrixPosition(frame).lerp(motorParkMM,weight));
}
export function motorUnplugGuide(viewer){
 const e=viewer.fasteners.entities.get(motorLeadId),axis=e.out.clone().negate();
 const frame=new T.Matrix4().makeBasis(e.across,e.up,axis);
 const poses=e.poses.filter(p=>p.at>=0).slice().reverse(),points=[];
 for(let i=0;i<poses.length-1;i++){
  const a=poses[i],b=poses[i+1];
  for(let j=0;j<=12;j++){
   if(i&&j===0)continue;
   const t=j/12,tail=a.points.at(-1).clone().lerp(b.points.at(-1),t),amount=T.MathUtils.lerp(a.at,b.at,t);
   const native=loveboardNativeFrame(e,frame.setPosition(tail)),parkedFrame=motorParkFrame(native,motorParkWeight(amount));
   points.push(tail.add(new T.Vector3().setFromMatrixPosition(parkedFrame).sub(new T.Vector3().setFromMatrixPosition(native))).toArray());
  }
 }
 return points;
}
export function writeParkedMotorLead(viewer){
 const id=motorLeadId;
 const e=viewer.fasteners.entities.get(id),r=e?.loadedCurved,q=e?.mesh.userData.flexState;
 if(!r||!Number.isFinite(q?.amount)||!canWriteLoadedCurvedPort(e)||viewer.disposed)return false;
 // Leave the latch, axial pull and mounted contacts to the native J4 writer.
 // Bring the free span out only after the terminal has cleared the inlet.
 const weight=motorParkWeight(q.amount);
 if(!weight||q.latch||r.withdrawalMM<7||r.contact.supportBoundsOverlap){
  delete e.gen2RetainedPark;
  return false;
 }
 let c=parked.get(e);if(c?.source!==r){const g=e.geometry,start=r.layout.housingOffset*3,per=(r.layout.samples+1)*(r.layout.sides+1);c={source:r,p:g.attributes.position.array.slice(start),n:g.attributes.normal.array.slice(start),seeds:r.sourcePaths.map((_,i)=>new T.Vector3().fromBufferAttribute(g.attributes.normal,i*per))};parked.set(e,c);}
 const frame=motorParkFrame(r.nativeFrameMM,weight);
 const relative=molexSocketFrame(r.socket).invert().multiply(frame);
 const contact=mountedContactForPort(r.socket,relative,r.slots);
 if(contact.supportBoundsOverlap)throw Error('Parked E-motor plug entered the J4 inlet');
 const delta=frame.clone().multiply(r.nativeFrameMM.clone().invert()),g=e.geometry;
 const curves=createMotorDuctCurves(r.sourcePaths,r.stockMM,frame,r.slots);
 writeLayeredGeometry(r.layout,{curves,radii:r.radiiMM,seeds:c.seeds,nativeFrame:frame,slots:r.slots,contactAngle:contact.angleRadians,contactAngles:contact.rows.map(row=>row.angleRadians)});
 const p=new T.Vector3(),n=new T.Vector3(),start=r.layout.housingOffset;for(let i=0;i<c.p.length/3;i++){p.fromArray(c.p,i*3).multiplyScalar(1000).applyMatrix4(delta).multiplyScalar(.001);n.fromArray(c.n,i*3).transformDirection(delta);g.attributes.position.setXYZ(start+i,p.x,p.y,p.z);g.attributes.normal.setXYZ(start+i,n.x,n.y,n.z);}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
 e.gen2RetainedPark={source:'1111675',stockMM:r.stockMM.slice(),measuredMM:curves.map(c=>c.measuredMM),prefixMM:curves.map(c=>c.prefixMM),curves,frameMM:frame,fullSourceStock:true};return true;
}
export function clearParkedLoadedLead(viewer,id){const e=viewer.fasteners.entities.get(id);if(!e||!parked.has(e))return;parked.delete(e);delete e.gen2RetainedPark;e.lastKey='';const q=e.mesh.userData.flexState;if(q&&canWriteLoadedCurvedPort(e))e.update(q.from,q.to,q.t);}

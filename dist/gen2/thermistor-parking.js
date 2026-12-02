// SPDX-License-Identifier: MIT
// 2435/1110664, 1111073. Complete retained source parts; authored free handling.
import * as T from 'three';
import {fitThermistorTerminal,releaseThermistorTerminal} from './thermistor-terminal-fit.js';
import {canWriteLoadedCurvedPort,mountedContactForPort} from '../loaded-curved-port.js';
import {molexSocketFrame} from '../molex-frames.js';
import {writeLayeredGeometry} from '../loaded-layered-geometry.js';
import {CurvedTermination} from '../loaded-material-curve.js';
const refs=new WeakMap(),writes=new WeakMap(),ids=['hotendThermistor0','hotendThermistor1'];
const V=a=>new T.Vector3(...a),ease=x=>(x=T.MathUtils.clamp(x,0,1))*x*(3-2*x),clearAmount=.25,park=V([-36.764, -51.738, 388.281]);
// Released hand motion: move the shared housing out of the heater lead's
// envelope and turn conductor 0's free bank outward before folding to park.
const earlyDetour = amount => ease((.38-amount)/.06)*ease((amount-.15)/.04);
function offsetEarlyFrame(frame, detour) {
 frame.elements[12]-=4*detour;
 frame.elements[13]-=5*detour;
 frame.elements[14]-=3*detour;
 return frame;
}
const earlyBank = [[-34.239, -6.877, -15.272], [33.271, -5.24, -33.054], [-0.142, -0.841, 38.206]].map(V);
const earlyDrift = V([-37.221, 11.273, 11.647]);
const lateSkew = [V([0,0,0]),V([4.642, -5.746, -7.367]),V([0,0,0])];
// The free bank has fixed ends and tangents. Shape in CAD millimetres,
// then solve its arc length on the same 512-interval material grid.
class DressedBank extends T.Curve {
 constructor(bank, coefficients, weight) {
  super();
  Object.assign(this, {bank, coefficients, weight, arcLengthDivisions:512});
  for (const key of ['A','B','U','W','D','h','a','L']) this[key]=bank[key];
  const previousBase=new T.Vector3(), previousBow=new T.Vector3();
  const squares=new Float64Array(3*this.arcLengthDivisions);
  const p=new T.Vector3(), bow=new T.Vector3();
  for (let i=0;i<=this.arcLengthDivisions;i++) {
   const t=i/this.arcLengthDivisions, s=64*(t*(1-t))**3;
   bank.getPoint(t,p).addScaledVector(bank.D,-bank.a*s);
   this.bowAt(t,bow);
   if (i) {
    previousBase.sub(p); previousBow.sub(bow);
    squares.set([previousBase.lengthSq(),2*previousBase.dot(previousBow),previousBow.lengthSq()],3*(i-1));
   }
   previousBase.copy(p); previousBow.copy(bow);
  }
  const length=scale=>{
   let total=0;
   for (let i=0;i<squares.length;i+=3)
    total+=Math.sqrt(squares[i]+scale*(squares[i+1]+scale*squares[i+2]));
   return total;
  };
  let lo=0,hi=1;
  while (hi<128 && length(hi)<bank.L) hi*=2;
  if (length(lo)>bank.L+1e-6 || length(hi)<bank.L) throw Error('Unreachable thermistor stock');
  for (let i=0;i<38;i++) {
   const mid=(lo+hi)/2;
   if (length(mid)<bank.L) lo=mid; else hi=mid;
  }
  this.scale=(lo+hi)/2;
  this.measuredMM=super.getLength();
  if (Math.abs(this.measuredMM-bank.L)>1e-5) throw Error('Thermistor bank length residual');
 }
 bowAt(t,out) {
  const z=2*t-1, [centre,linear,quadratic]=this.coefficients;
  return out.copy(quadratic).multiplyScalar(z).add(linear).multiplyScalar(z).add(centre)
   .multiplyScalar(this.weight).addScaledVector(this.D,this.a).multiplyScalar(64*(t*(1-t))**3);
 }
 getPoint(t,out=new T.Vector3()) {
  const s=64*(t*(1-t))**3;
  return this.bank.getPoint(t,out).addScaledVector(this.D,-this.a*s)
   .addScaledVector(this.bowAt(t,new T.Vector3()),this.scale);
 }
 getTangent(t,out=new T.Vector3()) {
  if(t===0 || t===1) return out.copy(t===0?this.U:this.W);
  return super.getTangent(t,out);
 }
 getLength(){return this.L;}
}
const loadedFromCable=new T.Matrix4().set(0,1,0,0,0,0,1,-1.25,1,0,0,0,0,0,0,1),cableFromLoaded=loadedFromCable.clone().invert();
// Same endpoint/frame construction as attachHotendPlug, on a throwaway curve.
// Native connected motion is not rewritten by this owner.
function nativeFrame(e,amount){
 const stages=e.routeStages,next=stages.findIndex(s=>s.at>=amount),a=stages[Math.max(0,next-1)],b=stages[Math.max(0,next)],u=b.at===a.at?1:(amount-a.at)/(b.at-a.at),curve=e.curve.clone();curve.points.forEach((p,i)=>p.lerpVectors(a.points[i],b.points[i],u));curve.updateArcLengths();
 const end=curve.getPointAt(1),peer=V(e.peer[Math.max(0,next-1)].points.at(-1)).lerp(V(e.peer[Math.max(0,next)].points.at(-1)),u).multiplyScalar(.001),axis=curve.getTangentAt(1).normalize(),across=peer.clone().sub(end).projectOnPlane(axis).normalize(),side=across.clone().cross(axis).normalize(),centre=end.clone().add(peer).multiplyScalar(500);
 return new T.Matrix4().makeBasis(axis,side,across).setPosition(centre).multiply(loadedFromCable);
}
export function captureThermistorParkingSource(viewer){
 const e0=viewer.fasteners.entities.get(ids[0]),from=nativeFrame(e0,clearAmount),to=nativeFrame(e0,0),native=Array.from({length:65},(_,i)=>nativeFrame(e0,1-(1-clearAmount)*i/64));
 for(const id of ids){const e=viewer.fasteners.entities.get(id);if(!e?.loadedCurved)throw Error('Loaded native thermistor source required');refs.set(e,{from,to,native});}
}
function parkedFrame(ref,w){return new T.Matrix4().compose(new T.Vector3().setFromMatrixPosition(ref.from).lerp(park,w),new T.Quaternion().setFromRotationMatrix(ref.from).slerp(new T.Quaternion().setFromRotationMatrix(ref.to),w),V([1,1,1]));}
export function writeThermistorParking(viewer,id){
 const written=writeThermistorRoute(viewer,id);
 if(ids.includes(id) && !viewer.disposed){
  const e=viewer.fasteners.entities.get(id);
  if(e && refs.has(e) && viewer.operationScene?.gen2NextruderState?.sourceStepID===1111073)fitThermistorTerminal(e);
  else if(e)releaseThermistorTerminal(e);
 }
 return written;
}
function writeThermistorRoute(viewer,id){
 if(!ids.includes(id)||viewer.disposed)return false;const e=viewer.fasteners.entities.get(id),r=e?.loadedCurved,q=e?.mesh.userData.flexState;
 if(!r||!q||!Number.isFinite(q.amount)||!canWriteLoadedCurvedPort(e))return false;
 const detour=earlyDetour(q.amount);
 const released=r.withdrawalMM>=7 && !r.contact.supportBoundsOverlap && q.latch===0;
 const hand=released && (q.amount<clearAmount || detour>0);
 const earlyWeight=id===ids[0] ? ease((q.amount-.32)/.08) : 0;
 const lateWeight=ease((.207-q.amount)/.103);
 if (!hand && !earlyWeight) {writes.delete(e);delete e.gen2ThermistorParking;return false;}
 const old=writes.get(e);if(old?.r===r&&old.report===e.gen2ThermistorParking)return true;
 const ref=refs.get(e);if(!ref)throw Error('Current thermistor reference owner required');
 const w=ease((clearAmount-q.amount)/clearAmount);
 const frame=!hand?r.nativeFrameMM.clone():offsetEarlyFrame(q.amount>=clearAmount?r.nativeFrameMM.clone():parkedFrame(ref,w),detour);
 const contact=!hand?r.contact:mountedContactForPort('J1',molexSocketFrame('J1').invert().multiply(frame),r.slots);
 if(hand&&contact.supportBoundsOverlap)throw Error('Hand parking re-entered the mounted inlet');
 const base=r.curves[0],target=V(id.endsWith('0')?[-1,.3,0]:[-1,-.3,0]).normalize(),direction=base.bank.D.clone().applyQuaternion(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(base.bank.D.clone().normalize(),target),w)).transformDirection(frame.clone().invert()).toArray(),prefix=base.prefixMM+((id.endsWith('0')?78:80)-base.prefixMM)*w,handle=base.bank.h/base.bankStockMM+(.35-base.bank.h/base.bankStockMM)*w,curve=new CurvedTermination(r.sourcePaths[0],r.stockMM[0],frame,r.slots[0],prefix,handle,id===ids[0] ? .55*detour + (-0.143)*lateWeight : 1.338*lateWeight,direction),seeds=[new T.Vector3().fromBufferAttribute(e.geometry.attributes.normal,0)];
 if (earlyWeight || (id===ids[1] && lateWeight)) {
  // Keep the free span between the two fan harnesses during withdrawal.
  const shape=earlyWeight ? [earlyBank[0].clone().addScaledVector(earlyDrift,ease((.85-q.amount)/.36)),earlyBank[1],earlyBank[2]] : lateSkew;
  curve.bank=new DressedBank(curve.bank,shape,earlyWeight || lateWeight*curve.bank.a/10);
  curve.measuredMM=curve.prefixMM+curve.bank.measuredMM+curve.entryMM;
 }
 writeLayeredGeometry(r.layout,{curves:[curve],radii:r.radiiMM,seeds,nativeFrame:frame,slots:r.slots,contactAngle:contact.angleRadians,contactAngles:contact.rows.map(row=>row.angleRadians)});
 if(hand && r.layout.housingCount){const cm=e.plug?.clikMate;if(!cm||cm.positions.length!==r.layout.housingCount*3)throw Error('Complete source Clik-Mate required');const M=frame.clone().multiply(cableFromLoaded),p=new T.Vector3(),n=new T.Vector3(),pressed=new T.Vector3();for(let i=0;i<r.layout.housingCount;i++){p.fromArray(cm.positions,i*3).lerp(pressed.fromArray(cm.pressedPositions,i*3),q.latch).applyMatrix4(M).multiplyScalar(.001);n.fromArray(cm.normals,i*3).lerp(pressed.fromArray(cm.pressedNormals,i*3),q.latch).normalize().transformDirection(M);e.geometry.attributes.position.setXYZ(r.layout.housingOffset+i,p.x,p.y,p.z);e.geometry.attributes.normal.setXYZ(r.layout.housingOffset+i,n.x,n.y,n.z);}}
 const g=e.geometry;g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();e.gen2ThermistorParking={sourceStepID:1111073,lineIDs:[1111672,1111673],classification:hand?'native-inlet-cleared-before-hand-parking':'dressed-free-bank-native-connector',stockMM:r.stockMM.slice(),measuredMM:[curve.measuredMM],radiusMM:r.radiiMM.slice(),curves:[curve],frameMM:frame,weight:w,contact,prefixMM:[prefix],fullSourceHousing:true};writes.set(e,{r,report:e.gen2ThermistorParking});return true;
}
export function createThermistorMotionGuide(viewer){
 const e=viewer.fasteners.entities.get(ids[0]),ref=refs.get(e);if(!ref)throw Error('Active native thermistor guide owner required');const centre=V([0,4.3,3.05]);
 const points=ref.native.map((frame,i)=>centre.clone().applyMatrix4(offsetEarlyFrame(frame.clone(),earlyDetour(1-(1-clearAmount)*i/64))));
 for(let i=1;i<=64;i++){
  const amount=clearAmount*(1-i/64),frame=parkedFrame(ref,ease(i/64));
  points.push(centre.clone().applyMatrix4(offsetEarlyFrame(frame,earlyDetour(amount))));
 }
 return points.reverse();
}
export function suspendThermistorParking(viewer){for(const id of ids){const e=viewer.fasteners.entities.get(id);if(e)releaseThermistorTerminal(e);if(e?.gen2ThermistorParking){writes.delete(e);delete e.gen2ThermistorParking;e.lastKey='';}}}
export function clearThermistorParking(viewer,id){const e=viewer.fasteners.entities.get(id);if(!e)return;releaseThermistorTerminal(e);const changed=writes.has(e);writes.delete(e);refs.delete(e);delete e.gen2ThermistorParking;if(!changed)return;e.lastKey='';const q=e.mesh.userData.flexState;if(q&&canWriteLoadedCurvedPort(e))e.update(q.from,q.to,q.t);}

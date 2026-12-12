import * as T from 'three';
import {FLOWS} from '../data.js?v=20261112-113';
import {FreeMaterialBank} from '../xbuddy-complete-material.js';
const V=a=>new T.Vector3(...a);
class Parts extends T.Curve{
 constructor(parts){super();this.parts=parts;this.lengths=parts.map(p=>p.getLength());this.stockMM=this.lengths.reduce((a,b)=>a+b,0);this.measuredMM=parts.reduce((a,p)=>a+(p.measuredMM??p.getLength()),0);}
 locate(t){let s=T.MathUtils.clamp(t,0,1)*this.stockMM;for(let i=0;i<this.parts.length;i++){if(s<=this.lengths[i]||i===this.parts.length-1)return[this.parts[i],T.MathUtils.clamp(s/this.lengths[i],0,1)];s-=this.lengths[i];}}
 getPoint(t,out=new T.Vector3()){const[p,u]=this.locate(t);return p.getPointAt(u,out);}getPointAt(t,out){return this.getPoint(t,out);}getTangent(t,out=new T.Vector3()){const[p,u]=this.locate(t);return p.getTangentAt(u,out);}getTangentAt(t,out){return this.getTangent(t,out);}getLength(){return this.stockMM;}
}
export function bindGen2ElectronicsSensorRoute(viewer,runtime){
 const e=viewer.fasteners.entities.get('sensorWire');if(!e?.makeTail||!e.prefix||!(e.length>0))throw Error('Actual retained complete FILAMENT harness required');
 const g=e.geometry,p=g.attributes.position,n=g.attributes.normal,pa=p.array,na=n.array,index=g.index,source=e.makeTail,sourceWrite=e.writeTube,sourceUpdate=e.update,descriptor=Object.getOwnPropertyDescriptor(e,'makeTail'),writeDescriptor=Object.getOwnPropertyDescriptor(e,'writeTube'),stock=e.length;
 const pBits=new Uint32Array(pa.buffer,pa.byteOffset,pa.length),nBits=new Uint32Array(na.buffer,na.byteOffset,na.length);
 let active=true,cache,receipt;
 function current(){return active&&!viewer.disposed&&viewer.gen2Runtime===runtime&&runtime.active&&viewer.fasteners.entities.get('sensorWire')===e&&e.geometry===g&&e.mesh.geometry===g&&g.index===index&&g.attributes.position===p&&g.attributes.normal===n&&p.array===pa&&n.array===na;}
 function enabled(){const s=viewer.state,f=FLOWS[s?.flow],released=f?.steps.findIndex(r=>r.officialId===1110863);return s?.flow==='upgrade'&&f?.manualID===2435&&released>=0;}
 const sourceEndpoint=e.endpoint,endpointDescriptor=Object.getOwnPropertyDescriptor(e,'endpoint');
 function endpoint(amount){
  if(!current())throw Error('Retained FILAMENT endpoint has retired or changed');
  const point=sourceEndpoint.call(this,amount);
  if(viewer.state?.flow==='build'&&viewer.operationScene?.plan?.sourceStepID===1132128&&amount>1.55&&amount<2){
   // Guide the housing past the bed power lead before the straight insertion.
   point.x-=2.5*Math.sin(Math.PI*(amount-1.55)/.45)**2;
  }
  return point;
 }
 const wrapped=function(amount,bulge=0){
  if(!current())throw Error('Retained FILAMENT route generation has retired or changed');
  if(!enabled())return source.call(this,amount,bulge);
  if(e.length!==stock)throw Error('Retained FILAMENT material stock changed');
  // Carry the actual existing end-section, including all Float32 fibre offsets.
  // A separately seeded circular frame made the two full skins pierce at their
  // join. This whole-profile transport preserves the source section throughout
  // the tail; it does not nudge only the boundary row or shrink a radius.
  const prefix=e.parts[0],station=prefix.start+prefix.count-8*6+1,rows=Array.from({length:8},(_,j)=>station+j*6),positions=rows.map(i=>new T.Vector3().fromArray(pa,i*3).multiplyScalar(1000)),normals=rows.map(i=>new T.Vector3().fromArray(na,i*3)),A=positions.reduce((a,b)=>a.add(b),new T.Vector3()).multiplyScalar(1/8),U=normals[2].clone().cross(normals[0]).normalize();if(U.dot(e.prefix.getTangentAt(1))<0)U.negate();
  const N=normals[0].clone().negate().projectOnPlane(U).normalize(),B0=U.clone().cross(N).normalize(),end=e.neck(amount),words=[];for(const i of rows)for(let k=0;k<3;k++)words.push(pBits[i*3+k],nBits[i*3+k]);const key=[amount,stock,...end.toArray(),...words].join(':');
  if(cache?.key===key&&cache.prefix===e.prefix)return cache.curve;
  // Use the real native168 upper opening near X-131/Y177, shared with the
  // previous source1110863. The old route descended outside the closed cover.
  const B=V([-131,177,258]),C=V([-131,177,244]),D=V([-118,198,244]),line=new T.LineCurve3(B,C),bend=new T.CubicBezierCurve3(C,C.clone().add(V([0,0,-6])),D.clone().add(V([-6,0,0])),D),last=new T.CubicBezierCurve3(D,D.clone().add(V([16,0,0])),end.clone().add(V([0,0,6])),end);bend.arcLengthDivisions=last.arcLengthDivisions=512;bend.updateArcLengths();last.updateArcLengths();
  const bank=new FreeMaterialBank({start:A,startT:U,end:B,endT:V([0,0,-1]),stock:stock-line.getLength()-bend.getLength()-last.getLength(),direction:[-.5,0,1],handleMM:65}),curve=new Parts([bank,line,bend,last]);
  curve.sourceSection={U,N,B:B0,rows,positions:positions.map(v=>v.clone().sub(A)).map(v=>[v.dot(N),v.dot(B0),v.dot(U)]),normals:normals.map(v=>[v.dot(N),v.dot(B0),v.dot(U)])};cache={key,prefix:e.prefix,curve};
  receipt={sourceStep:1110863,retainedAssemblySource:{guideID:982292,stepID:996711,lineID:996723},retainedConnectedSource:true,openingCADMM:[-131,177],fixedPrefixStockMM:e.prefixStockMM,tailStockMM:stock,actualSampledTailMM:curve.measuredMM,rawNeutralResidualMM:curve.measuredMM-stock,leadStocksMM:e.leadLengths.slice(),sleeveRadiusMM:e.radius,leadRadiusMM:.5,endpointMM:e.endpoint(amount).toArray(),qualification:'Same complete source harness,prefix/three leads/full plug/port; only the retained free tail uses the actual box opening in every upgrade source/reference state. Authored slack construction,not OEM routing metrology or force. No stock/gauge/geometry-resolution reduction.'};return curve;
 };
 const wrappedWrite=function(part,curve,samples,radius){
  if(!current())throw Error('Retained FILAMENT section writer retired or changed');
  if(part!==e.dynamic||!enabled()||!curve.sourceSection)return sourceWrite.call(this,part,curve,samples,radius);
  if(radius!==e.radius||samples!==e.samples)throw Error('Original full tail gauge/sampling required');
  const section=curve.sourceSection,tangents=Array.from({length:samples+1},(_,i)=>curve.getTangentAt(i/samples)),ns=[section.N.clone()],bs=[section.B.clone()];
  for(let i=1;i<=samples;i++){const q=new T.Quaternion().setFromUnitVectors(tangents[i-1],tangents[i]);ns.push(ns[i-1].clone().applyQuaternion(q).projectOnPlane(tangents[i]).normalize());bs.push(tangents[i].clone().cross(ns[i]).normalize());}
  let at=part.start;const point=new T.Vector3(),normal=new T.Vector3(),centre=new T.Vector3(),put=(ring,side)=>{const a=section.positions[side%8],b=section.normals[side%8];curve.getPointAt(ring/samples,centre);point.copy(centre).addScaledVector(ns[ring],a[0]).addScaledVector(bs[ring],a[1]).addScaledVector(tangents[ring],a[2]);normal.copy(ns[ring]).multiplyScalar(b[0]).addScaledVector(bs[ring],b[1]).addScaledVector(tangents[ring],b[2]);p.setXYZ(at,point.x*.001,point.y*.001,point.z*.001);n.setXYZ(at,normal.x,normal.y,normal.z);at++;};
  for(let ring=1;ring<=samples;ring++)for(let j=1;j<=8;j++){put(ring-1,j-1);put(ring,j-1);put(ring-1,j);put(ring,j-1);put(ring,j);put(ring-1,j);}
 };
 e.makeTail=wrapped;e.writeTube=wrappedWrite;e.endpoint=endpoint;
 const api={get active(){return current()&&e.makeTail===wrapped&&e.writeTube===wrappedWrite&&e.endpoint===endpoint;},get receipt(){return receipt;},retire(){
  if(!active)return;
  const owns=api.active&&e.update===sourceUpdate,s={...e.mesh.userData.flexState};
  active=false;
  if(e.endpoint===endpoint){if(endpointDescriptor)Object.defineProperty(e,'endpoint',endpointDescriptor);else delete e.endpoint;}
  if(e.makeTail===wrapped){if(descriptor)Object.defineProperty(e,'makeTail',descriptor);else delete e.makeTail;}
  if(e.writeTube===wrappedWrite){if(writeDescriptor)Object.defineProperty(e,'writeTube',writeDescriptor);else delete e.writeTube;}
  if(owns&&Number.isFinite(s.from)&&Number.isFinite(s.to)&&Number.isFinite(s.t))sourceUpdate.call(e,s.from,s.to,s.t);cache=null;
 }};return api;
}

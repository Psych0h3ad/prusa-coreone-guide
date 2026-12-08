// SPDX-License-Identifier: MIT
// Draw the three fan conductors and their terminals in the current plug frame.
import * as T from 'three';
import {createFanPassage} from './fan-passage.js';
import {writeLayeredGeometry} from '../loaded-layered-geometry.js';
import {mountedContactForPort} from '../loaded-curved-port.js';
import {molexSocketFrame} from '../molex-frames.js';
const V=()=>new T.Vector3();
export function fanPlacement(e) {
 let prior=null,native=null,original=null;
 const names=['position','normal','uv'];
 function shell(frame) {
  const {g,housingOffset,housingCount}=native.layout;
  const p=g.attributes.position,n=g.attributes.normal,point=V();
  const same=frame.elements.every((v,i)=>Math.abs(v-native.nativeFrameMM.elements[i])<1e-8);
  const map=frame.clone().multiply(native.nativeFrameMM.clone().invert());
  if(same){
   p.array.set(original[0].subarray(3*housingOffset),3*housingOffset);
   n.array.set(original[1].subarray(3*housingOffset),3*housingOffset);
   return;
  }
  for(let i=housingOffset;i<housingOffset+housingCount;i++){
   point.fromArray(original[0],3*i).multiplyScalar(1000).applyMatrix4(map).multiplyScalar(.001);p.setXYZ(i,point.x,point.y,point.z);
   point.fromArray(original[1],3*i).transformDirection(map);n.setXYZ(i,point.x,point.y,point.z);
  }
 }
 return {
  place(mouths,t,step) {
   if(e.loadedCurved!==prior){
    native=e.loadedCurved;const {g,housingOffset,housingCount}=native.layout;
    original=names.map(k=>g.attributes[k]?.array.slice());
   }
   const {frame,cores}=createFanPassage({mouths,t,step,stocks:native.stockMM,nativeFrame:native.nativeFrameMM});
   const relative=molexSocketFrame('J6').invert().multiply(frame);
   const contactFrame=relative.clone(),withdrawal=Math.max(0,-relative.elements[13]);
   const maxMetres=(Math.max(...frame.elements.slice(12,15).map(Math.abs))+12)*.001;
   const writeUnitMM=1000*2**(Math.floor(Math.log2(maxMetres))-23);
   contactFrame.elements[14]-=4*writeUnitMM*T.MathUtils.smoothstep(withdrawal,0,.05);
   const contact=mountedContactForPort('J6',contactFrame,native.slots);
   const curves=cores.map(c=>c.parent),seeds=curves.map(c=>Math.abs(c.getTangentAt(0).z)<.88?new T.Vector3(0,0,1):new T.Vector3(0,1,0));
   shell(frame);
   writeLayeredGeometry(native.layout,{curves,radii:native.radiiMM,seeds,nativeFrame:frame,slots:native.slots,contactAngle:contact.angleRadians,contactAngles:contact.rows.map(row=>row.angleRadians)});
   prior={...native,curves,nativeFrameMM:frame,relativeHeaderFrame:relative,contact,measuredMM:curves.map(c=>c.measuredMM),coreEndsMM:curves.map(c=>c.getPointAt(1).toArray()),stripPointsMM:curves.map(c=>c.getPointAt(1-1.7/c.measuredMM).toArray()),withdrawalMM:Math.min(7,Math.max(0,-relative.elements[13])),photoPassage:cores};
   e.loadedCurved=prior;return prior;
  },
  restore(){
   if(prior&&prior===e.loadedCurved){
    const {g}=native.layout;
    names.forEach((k,i)=>{if(original[i]){g.attributes[k].array.set(original[i]);g.attributes[k].needsUpdate=true;}});
    e.loadedCurved=native;shell(native.nativeFrameMM);g.computeBoundingBox();g.computeBoundingSphere();
   }
   prior=native=original=null;
  }
 };
}

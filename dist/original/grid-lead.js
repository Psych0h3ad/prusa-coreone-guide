import * as T from 'three';
import {ChamberTempGeometry} from '../chamber-temp-part.js';
import {TEMP_REFERENCE,tempMaterialPath} from '../chamber-temp-route.js';
import {chamberProbeTeachingGuide} from '../chamber-thermistor-view.js';

const benchOffset=new T.Vector3(...TEMP_REFERENCE.bench);

// The replacement guide uses the same flat grid on an offset workbench.
// Keep this assembly mesh in native grid coordinates so the director can
// transfer it, together with the grid and tie, onto the two fans.
export class OriginalGridLead extends ChamberTempGeometry {
 constructor(){
  super();
  this.id='thermistorWire';
  // The sampled cable stations share one jacket material. Submit adjacent
  // stations together when this cable is carried into later assembly views.
  const groups=[];
  for(const group of this.geometry.groups){
   const previous=groups.at(-1);
   if(previous?.materialIndex===group.materialIndex)previous.count+=group.count;
   else groups.push({...group});
  }
  this.geometry.groups=groups;
  this.mesh.userData={part:'cables',cadName:'チャンバーサーミスターのリード線',flexId:this.id,
   supplement:true,preserveColours:true,qualification:TEMP_REFERENCE.qualification};
  this.update(0,0,1);
 }
 update(from,to,t){
  const fraction=T.MathUtils.lerp(from,to,T.MathUtils.smoothstep(t,0,1));
  if(fraction===this.fraction)return;
  const route=tempMaterialPath(0,1-fraction);
  this.writePath({...route,at:s=>route.at(s).sub(benchOffset),head:route.head.clone().sub(benchOffset)});
  this.fraction=fraction;
  this.mesh.userData.flexState={from,to,t,amount:fraction,...this.metrics};
 }
 guide(){
  const points=chamberProbeTeachingGuide(0,1);
  const offset=benchOffset.clone().multiplyScalar(.001);
  for(const point of points)point.sub(offset);
  return points;
 }
}

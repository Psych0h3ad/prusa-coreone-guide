// SPDX-License-Identifier: MIT
import {Curve, CubicBezierCurve3, Vector3} from 'three';
import {heaterLaneOffsets,firstKnot,knotSpacing} from './kit-native-heater-lanes.js';

const first = 36 / 256;
const last = 246 / 256;
const divisions = 4096;
const bump = d => {
  const x = Math.abs(d);
  if (x >= 2) return 0;
  if (x >= 1) return (2-x)**3 / 6;
  return (4 - 6*x*x + 3*x*x*x) / 6;
};

/**
 * A stationary heater lane. All distance and position arguments are in CAD mm.
 * Source, stock, terminal frame and storage belong to createKitHotendLeads.
 * @param {{id:'hotendHeater0'|'hotendHeater1', stockMM:number,
 * source:{getPointAt(u:number,out?:Vector3):Vector3,getTangentAt(u:number,out?:Vector3):Vector3}}} options
 * @returns {Curve<Vector3> & {measuredMM:number,stockMM:number}}
 */
export function createSeatedHeaterLane({id,stockMM,source}) {
  const offsets = heaterLaneOffsets[id];
  if (!offsets || !(stockMM > 0)) throw Error('Expected a stationary kit heater source');
  function retainedLength(a,b) {
    const p=new Vector3(),q=source.getPointAt(a);
    let length=0;
    for(let i=1;i<=2048;i++){
      source.getPointAt(a+(b-a)*i/2048,p);
      length+=p.distanceTo(q);q.copy(p);
    }
    return length;
  }
  const retainedMM=retainedLength(0,first)+retainedLength(last,1);
  const span=stockMM-retainedMM;
  const native = new Float64Array((divisions+1)*3);
  const raw = new Float64Array(native.length);
  const lengths = new Float64Array(divisions+1);
  const q = new Vector3();
  // Compensate the residual length by rounding the existing bend near ring 120.
  const trim = new Vector3();
  source.getTangentAt(108/256,q);
  trim.copy(q).sub(source.getTangentAt(132/256,q)).normalize();
  const trimBasis = new Float64Array(divisions+1);
  function offset(u,out) {
    const ring = u*256;
    const lo = Math.max(0,Math.floor((ring-firstKnot)/knotSpacing)-1);
    const hi = Math.min(offsets.length-1,Math.floor((ring-firstKnot)/knotSpacing)+2);
    for(let j=lo;j<=hi;j++){
      const weight = bump((ring-(firstKnot+knotSpacing*j))/knotSpacing);
      out.x += weight*offsets[j][0];
      out.y += weight*offsets[j][1];
      out.z += weight*offsets[j][2];
    }
    return out;
  }
  // Round the last free bend before the 5 mm terminal grip. The source
  // centerline folds its own jacket near rings 243–245 on both conductors.
  const bendStart=230/256;
  const startPoint=offset(bendStart,source.getPointAt(bendStart));
  const startTangent=offset(bendStart+1e-5,source.getPointAt(bendStart+1e-5))
    .sub(offset(bendStart-1e-5,source.getPointAt(bendStart-1e-5))).normalize();
  const endPoint=source.getPointAt(last),endTangent=source.getTangentAt(last);
  const bend=new CubicBezierCurve3(startPoint,startPoint.clone(),endPoint.clone(),endPoint);
  bend.arcLengthDivisions=512;
  const targetBend=(last-bendStart)*stockMM;
  function setHandles(h){
    bend.v1.copy(startPoint).addScaledVector(startTangent,h);
    bend.v2.copy(endPoint).addScaledVector(endTangent,-h);
    bend.updateArcLengths();
    return bend.getLength();
  }
  let short=0,long=targetBend;
  if(setHandles(short)>targetBend||setHandles(long)<targetBend)throw Error('Stationary heater bend cannot match stock');
  for(let k=0;k<26;k++){
    const mid=(short+long)/2;
    if(setHandles(mid)<targetBend)short=mid;else long=mid;
  }
  setHandles((short+long)/2);
  function position(u,out){
    return u>bendStart?bend.getPoint((u-bendStart)/(last-bendStart),out):offset(u,source.getPointAt(u,out));
  }
  for(let i=0;i<=divisions;i++){
    const u=first+(last-first)*i/divisions;
    position(u,q).toArray(native,3*i);
    trimBasis[i]=bump((256*u-120)/12);
  }
  function measure(amount) {
    for(let i=0;i<=divisions;i++){
      q.fromArray(native,i*3).addScaledVector(trim,amount*trimBasis[i]).toArray(raw,i*3);
      if(i){
        const k=i*3;
        lengths[i]=lengths[i-1]+Math.hypot(raw[k]-raw[k-3],raw[k+1]-raw[k-2],raw[k+2]-raw[k-1]);
      }
    }
    return lengths[divisions];
  }
  let lo=-.4,hi=.4;
  const lowLength=measure(lo),highLength=measure(hi);
  if(!(lowLength<=span&&highLength>=span)) throw Error('Stationary heater stock falls outside the local bend fit: '+[id,lowLength,span,highLength]);
  for(let j=0;j<30;j++){
    const mid=(lo+hi)/2;
    if(measure(mid)<span)lo=mid;else hi=mid;
  }
  const amount=(lo+hi)/2,measuredMM=measure(amount)+retainedMM;
  class Lane extends Curve {
    getLength(){return stockMM;}
    getPoint(u,out){return this.getPointAt(u,out);}
    getPointAt(u,out=new Vector3()){
      if(u<=first||u>=last)return source.getPointAt(u,out);
      const target=(u-first)/(last-first)*span;
      let a=0,b=divisions;
      while(b-a>1){
        const k=(a+b)>>1;
        if(lengths[k]<=target)a=k;else b=k;
      }
      const t=(target-lengths[a])/(lengths[b]-lengths[a]);
      // Evaluate the smooth analytical lane at the inverse material station.
      const v=first+(last-first)*(a+t)/divisions;
      return position(v,out).addScaledVector(trim,amount*bump((v*256-120)/12));
    }
    getTangent(u,out){return this.getTangentAt(u,out);}
    getTangentAt(u,out=new Vector3()){
      if(u<=first||u>=last)return source.getTangentAt(u,out);
      this.getPointAt(u-1e-6,q);
      return this.getPointAt(u+1e-6,out).sub(q).normalize();
    }
  }
  return Object.assign(new Lane(),{stockMM,measuredMM});
}


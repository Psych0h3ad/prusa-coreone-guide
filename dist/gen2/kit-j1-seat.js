// SPDX-License-Identifier: MIT
import {Vector3} from 'three';

const clamp = x => Math.max(0,Math.min(1,x));
const ease = x => {const t=clamp(x);return t*t*(3-2*t);};
const samples = 320;

export function kitInsertionFrame({seatedFrame,t}) {
  const frame=seatedFrame.clone();
  const position=new Vector3().setFromMatrixPosition(frame);
  const axis=new Vector3().setFromMatrixColumn(frame,1);
  return frame.setPosition(position.addScaledVector(axis,-6*(1-ease(t))));
}

// Native CAD millimetres. The owner draws the original jacket, crimp, latch and leaf.
export function createKitInsertionCurve({source,seatedFrame,stockMM,wire,t}) {
  if(wire!==0 && wire!==1)throw new RangeError('J1 circuit');
  const frame=kitInsertionFrame({seatedFrame,t});
  const travel=6*(1-ease(t));
  if(travel===0)return {curve:source,frame};
  const withdrawal=new Vector3().setFromMatrixColumn(seatedFrame,1).multiplyScalar(-travel);
  const start=wire===0?68:67,end=stockMM-5,span=end-start;
  const A=source.getPointAt(start/stockMM),B=source.getPointAt(end/stockMM).add(withdrawal);
  const points=new Float64Array(3*(samples+1)),bows=new Float64Array(points.length),arc=new Float64Array(samples+1);
  const chord=new Vector3(),outboard=new Vector3(),point=new Vector3();
  function base(u,out) {
    const s=start+u*span;
    return source.getPointAt(s/stockMM,out).addScaledVector(withdrawal,ease(u));
  }
  function bow(u,pt,out) {
    return out.copy(pt).sub(chord.copy(A).lerp(B,u)).multiplyScalar(16*u*u*(1-u)*(1-u));
  }
  // Preserve the model's native arclength calibration as withdrawal returns to zero.
  const nativeArc=new Float64Array(samples+1);
  let reference=0,prior=source.getPointAt(start/stockMM);
  for(let i=0;i<=samples;i++){
    const u=i/samples;
    const native=source.getPointAt((start+u*span)/stockMM);
    reference+=native.distanceTo(prior);nativeArc[i]=reference;prior.copy(native);
    base(u,point).toArray(points,3*i);bow(u,point,outboard).toArray(bows,3*i);
  }
  function measure(scale) {
    let length=0,slope=0;
    for(let i=1;i<=samples;i++){
      const j=3*i;
      const bx=bows[j]-bows[j-3],by=bows[j+1]-bows[j-2],bz=bows[j+2]-bows[j-1];
      const x=points[j]-points[j-3]+scale*bx,y=points[j+1]-points[j-2]+scale*by,z=points[j+2]-points[j-1]+scale*bz;
      const d=Math.hypot(x,y,z);
      length+=d;slope+=(x*bx+y*by+z*bz)/Math.max(1e-12,d);arc[i]=length;
    }
    return slope;
  }
  let scale=0;
  for(let i=0;i<5;i++){
    const slope=measure(scale),error=arc[samples]-reference;
    if(Math.abs(error)<1e-7)break;
    scale-=error/slope;
  }
  measure(scale);
  function sample(s,out) {
    if(s<=start)return source.getPointAt(s/stockMM,out);
    if(s>=end)return source.getPointAt(s/stockMM,out).add(withdrawal);
    // Carry each fitted source station's native arclength through the stroke.
    const station=(s-start)/span*samples,cell=Math.min(samples-1,Math.floor(station));
    const nativeLength=nativeArc[cell]+(station-cell)*(nativeArc[cell+1]-nativeArc[cell]);
    const target=nativeLength/reference*arc[samples];
    let lo=0,hi=samples;
    while(hi-lo>1){const m=(hi+lo)>>1;if(arc[m]<=target)lo=m;else hi=m;}
    const u=(lo+(target-arc[lo])/(arc[hi]-arc[lo]))/samples;
    base(u,out);
    return out.addScaledVector(bow(u,out,outboard),scale);
  }
  const curve={
    getLength:()=>stockMM,
    getPointAt:(u,out=new Vector3())=>sample(clamp(u)*stockMM,out),
    getTangentAt(u,out=new Vector3()){
      const s=clamp(u)*stockMM;
      if(s<=start||s>=end)return source.getTangentAt(u,out);
      const before=sample(s-.002,new Vector3());
      return sample(s+.002,out).sub(before).normalize();
    }
  };
  return {curve,frame};
}
export {createKitInsertionCurve as createJ1SeatCurve};

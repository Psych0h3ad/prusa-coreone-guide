// SPDX-License-Identifier: MIT
import {Curve, Vector3} from 'three';
import {retainedTracks} from './kit-native-heater-clip-data.js';

// Each row is a cubic in segment fraction. The arc table maps material mm to
// curve position and preserves the original source on either side of the clip.
export function createRetainedLane({id, source, stockMM}) {
  const track=retainedTracks[id];
  if(!track || Math.abs(track.stockMM-stockMM)>1e-5) throw Error('Unexpected installed wire stock: '+id);
  const {material:[start,end],segments}=track;
  const divisions=64, lengths=[0], p=new Vector3(), prior=new Vector3();
  function evaluate(i,t,derivative,out) {
    const [a,b,c,d]=segments[i];
    if(derivative) return out.set(...a).multiplyScalar(3*t).addScaledVector(p.fromArray(b),2).multiplyScalar(t).add(p.fromArray(c)).normalize();
    return out.fromArray(a).multiplyScalar(t).add(p.fromArray(b)).multiplyScalar(t)
      .add(p.fromArray(c)).multiplyScalar(t).add(p.fromArray(d));
  }
  // The scratch vector is separate from every evaluator output.
  const current=new Vector3();
  evaluate(0,0,false,prior);
  for(let i=0;i<segments.length;i++) for(let j=1;j<=divisions;j++) {
    evaluate(i,j/divisions,false,current);
    lengths.push(lengths[lengths.length-1]+current.distanceTo(prior)); prior.copy(current);
  }
  const span=lengths[lengths.length-1];
  if(Math.abs(span-(end-start))>.00025) throw Error('Retained span stock mismatch: '+id);
  function at(u,derivative,out) {
    const s=u*stockMM;
    if(s<=start||s>=end) return derivative?source.getTangentAt(u,out):source.getPointAt(u,out);
    const target=(s-start)/(end-start)*span;
    let lo=0,hi=lengths.length-1;
    while(hi-lo>1){const m=(lo+hi)>>1;if(lengths[m]<=target)lo=m;else hi=m;}
    const f=(target-lengths[lo])/(lengths[hi]-lengths[lo]);
    return evaluate(Math.floor(lo/divisions),(lo%divisions+f)/divisions,derivative,out);
  }
  class Retained extends Curve {
    getLength(){return stockMM;}
    getPoint(u,out){return this.getPointAt(u,out);}
    getTangent(u,out){return this.getTangentAt(u,out);}
    getPointAt(u,out=new Vector3()){return at(u,false,out);}
    getTangentAt(u,out=new Vector3()){return at(u,true,out);}
  }
  return Object.assign(new Retained(),{stockMM,measuredMM:(source.measuredMM??stockMM)+span-(end-start)});
}

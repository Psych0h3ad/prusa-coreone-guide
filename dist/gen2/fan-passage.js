// SPDX-License-Identifier: MIT
import {approachKeys} from './j6-approach-absolute.js';
import {frame as placedFrame} from './j6-placed-data.js';
import {createPlacedJ6} from './j6-placed.js';
// The three free fan wires run from the housing outlets
// to the pin entries. Each wire includes its 35 mm fan-side section.
import * as T from 'three';
import {passageData as d} from './fan-passage-data.js';
const V=a=>new T.Vector3().fromArray(a);
const limit=x=>Math.min(1,Math.max(0,x));
const ease=(a,b,x)=>{const u=limit((x-a)/(b-a));return u*u*(3-2*u);};
function rotation(arr){return new T.Matrix4().set(...arr[0],0,...arr[1],0,...arr[2],0,0,0,0,1);}
function between(a,b,u){return new T.Quaternion().setFromRotationMatrix(rotation(a)).slerp(new T.Quaternion().setFromRotationMatrix(rotation(b)),u);}
function placement(clock,nativeFrame){
 const [B0,B1,B2]=d.centres.map(V),[r0,r1,r2]=d.rotations;
 let B,Q;
 if(clock<=1){B=B0.add(V(d.secondShift));Q=between(r0,r0,0);}
 else {
  const t=clock-1;
  const start=placement(1,nativeFrame).frame;
  const seat=new T.Matrix4().fromArray(placedFrame);
  // Native J6 approaches along socket Y with the small native Z guide clearance.
  const tip=V([0,-10,-.003654955]).applyMatrix4(seat);
  const u=ease(.50,.80,t);
  Q=new T.Quaternion().setFromRotationMatrix(start).slerp(new T.Quaternion().setFromRotationMatrix(seat),u);
  const origin=new T.Vector3().setFromMatrixPosition(start).lerp(tip,u);
  if(t>=.81){Q.setFromRotationMatrix(nativeFrame);origin.setFromMatrixPosition(nativeFrame);}
  B=V([0,-1,1.25]).applyQuaternion(Q).add(origin);
 }
 const x=V([1,0,0]).applyQuaternion(Q),y=V([0,1,0]).applyQuaternion(Q),z=V([0,0,1]).applyQuaternion(Q);
 return {B,x,y,frame:new T.Matrix4().makeRotationFromQuaternion(Q).setPosition(B.clone().add(y).addScaledVector(z,-1.25))};
}
function reference(clock,w){
 const rows=d.keys;let i=1;while(i<rows.length-1&&clock>rows[i].at)i++;
 const a=rows[i-1],b=rows[i],u=limit((clock-a.at)/(b.at-a.at));
 return a.ctrl[w].map((v,j)=>V(v).lerp(V(b.ctrl[w][j]),u));
}
function controls(clock,w){
 if(clock<=1 || clock>=1.8)return reference(clock,w);
 const u=ease(1.5,1.8,clock);
 const start=reference(1,w),end=reference(1.8,w);
 return start.map((p,i)=>p.lerp(end[i],u));
}
function span(basis,derivs,ctrl,T0,T1){
 return basis.map((row,i)=>{const p=T0.clone().multiplyScalar(derivs[i][0]).addScaledVector(T1,derivs[i][1]);for(let j=0;j<row.length;j++)p.addScaledVector(ctrl[j],row[j]);return p;});
}
function lengths(p){const s=[0];for(let i=1;i<p.length;i++)s.push(s[i-1]+p[i].distanceTo(p[i-1]));return s;}
class Span extends T.Curve{
 constructor(full,a,b){super();this.full=full;this.offset=a;this.stockMM=b-a;this.measuredMM=b-a;this.entryMM=3.75;}
 getLength(){return this.stockMM;}
 getPointAt(u,out=new T.Vector3()){return this.full.sample(this.offset+limit(u)*this.stockMM,out);}
 getTangentAt(u,out=new T.Vector3()){return this.full.tangent(this.offset+limit(u)*this.stockMM,out);}
 getPoint(u,out){return this.getPointAt(u,out);}
}
function rod(clock,w,A,stock,p){
 let ctrl=controls(clock,w);
 const g=V([...d.gate[w],d.gl]),h=V([...d.gate[w],d.gu]),E=p.B.clone().addScaledVector(p.x,(w-1)*1.5);
 const gap=Array.from({length:15},(_,i)=>g.clone().lerp(h,(i+1)/16));
 const up=V([0,0,1]),rootT=V([-1,0,0]);
 let q,s;
 const build=()=>{
  const lower=span(d.L,d.D,[A,...ctrl.slice(0,d.KL-2),g],rootT.clone().multiplyScalar(16),up.clone().multiplyScalar(18));
  const upper=span(d.U,d.V,[h,...ctrl.slice(d.KL-2),E],up.clone().multiplyScalar(23),p.y.clone().multiplyScalar(20));
  q=[...lower,...gap,...upper,E.clone().addScaledVector(p.y,3.75)];s=lengths(q);
 };
 build();
 // Distribute the arc residual over free control points. Fixed cross-sections
 // and both clamped derivatives are excluded from the length derivative.
 for(let k=0;k<18;k++){
  const err=stock-s.at(-1);if(Math.abs(err)<2e-7)break;
  const grad=ctrl.map(()=>new T.Vector3());
  const apply=(basis,start,index)=>{
   for(let i=1;i<basis.length;i++){
    const dir=q[start+i].clone().sub(q[start+i-1]).normalize();
    for(let j=1;j<basis[i].length-1;j++)grad[index+j-1].addScaledVector(dir,basis[i][j]-basis[i-1][j]);
   }
  };
  if(clock<.5)apply(d.L,0,0);apply(d.U,d.L.length+gap.length,d.KL-2);
  const n=grad.reduce((v,x)=>v+x.lengthSq(),0);if(n<1e-10)throw Error('Degenerate stock closure');
  const sc=Math.sign(err)*Math.min(Math.abs(err)/n,.5/Math.max(...grad.map(x=>x.length())));
  ctrl=ctrl.map((x,i)=>x.addScaledVector(grad[i],sc));build();
 }
 // Only the upper free material is adjusted. Both clamped derivatives and
 // both socket and clip endpoints retain their original coordinates.
 const at=d.L.length+gap.length,upper=d.U;
 let k=1;
 while(k<approachKeys.length-1 && approachKeys[k].at<clock)k++;
 const ka=approachKeys[k-1],kb=approachKeys[k],f=limit((clock-ka.at)/(kb.at-ka.at));
 const offsets=ka.ctrl[w].map((a,j)=>V(a).lerp(V(kb.ctrl[w][j]),f));
 const ref=span(upper,d.V,[h,...offsets.map(()=>new T.Vector3()),E],
  up.clone().multiplyScalar(23),p.y.clone().multiplyScalar(20));
 for(let iter=0;iter<15;iter++){
  for(let i=0;i<upper.length;i++){
   const point=q[at+i].copy(ref[i]);
   for(let j=0;j<offsets.length;j++)point.addScaledVector(offsets[j],upper[i][j+1]);
  }
  s=lengths(q);
  const err=stock-s.at(-1);
  if(Math.abs(err)<2e-7)break;
  const grad=offsets.map(()=>new T.Vector3());
  for(let i=1;i<upper.length;i++){
   const dir=q[at+i].clone().sub(q[at+i-1]).normalize();
   for(let j=0;j<grad.length;j++)grad[j].addScaledVector(dir,upper[i][j+1]-upper[i-1][j+1]);
  }
  const n=grad.reduce((sum,g)=>sum+g.lengthSq(),0);
  for(let j=0;j<grad.length;j++)offsets[j].addScaledVector(grad[j],err/n);
 }
 const measured=s.at(-1);
 if(Math.abs(measured-stock)>1e-4)throw Error('Stock closure exceeded tolerance: '+(measured-stock));
 function bracket(mm){let lo=0,hi=s.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(s[mid]>mm)hi=mid;else lo=mid;}return hi;}
 const full={points:q,measuredMM:measured,sample(mm,out){const i=bracket(mm),f=limit((mm-s[i-1])/(s[i]-s[i-1]));return out.copy(q[i-1]).lerp(q[i],f);},tangent(mm,out){if(mm<=1e-8)return out.copy(rootT);if(mm>=measured-3.75)return out.copy(p.y);const before=this.sample(mm-.025,new T.Vector3());return this.sample(mm+.025,out).sub(before).normalize();}};
 const prefix=new Span(full,0,35),parent=new Span(full,35,measured);
 return {prefix,parent,full};
}
export function createFanPassage({step,t,mouths,stocks,nativeFrame}){
 if(step>=51 || (step===50 && t>=.92))return createPlacedJ6();
 const clock=step===49?limit(t):step===50?1+limit(t):2;
 const p=placement(clock,nativeFrame);return {frame:p.frame,cores:mouths.map((mouth,w)=>rod(clock,w,mouth,35+stocks[w],p))};
}

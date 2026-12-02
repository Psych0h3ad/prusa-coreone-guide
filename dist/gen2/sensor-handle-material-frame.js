import * as T from 'three';
import {SIDE_IR_BUNDLE_STOCK_MM as STOCK} from '../side-ir-service-wire-bundle.js';
const ease=x=>{x=T.MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
const angle=(a,b,t)=>Math.atan2(t.dot(a.clone().cross(b)),a.dot(b));
function neutral(make,N){
 const at=amplitude=>{const c=new T.CatmullRomCurve3(make(amplitude),false,'centripetal');c.arcLengthDivisions=512;const p=c.getSpacedPoints(N);let L=0;for(let i=1;i<p.length;i++)L+=p[i].distanceTo(p[i-1]);return{c,p,L};};
 let lo=0,hi=140;if(at(lo).L>STOCK||at(hi).L<STOCK)throw Error('Captured canonical material stock cannot reach');for(let i=0;i<30;i++){const m=(lo+hi)/2;if(at(m).L<STOCK)lo=m;else hi=m;}return at((lo+hi)/2);
}
function projected(base,normal){const N=base.p.length-1;return base.p.map((_,i)=>{const t=base.c.getTangentAt(i/N),n=normal.clone();if(i)n.addScaledVector(t,-n.dot(t));if(n.lengthSq()<1e-10)throw Error('Canonical side IR material frame is singular');n.normalize();return{t,n,b:t.clone().cross(n).normalize()};});}
function transported(base,normal){const N=base.p.length-1,frames=[];let n=normal.clone().normalize();for(let i=0;i<=N;i++){const t=base.c.getTangentAt(i/N);if(!t.lengthSq())throw Error('Source material tangent is singular');if(i){n.applyQuaternion(new T.Quaternion().setFromUnitVectors(frames[i-1].t,t));n.addScaledVector(t,-n.dot(t));if(n.lengthSq()<1e-10)throw Error('Transported side IR material frame is singular');n.normalize();}frames.push({t,n:n.clone(),b:t.clone().cross(n).normalize()});}return frames;}
// Captured canonical twist is continuously released into the rotation-minimising
// free material frame as support movement begins, and restored on return.
// A single canonical material twist profile is advected along the current full
//200mm neutral curve. No state/frame geometry bake or radius approximation.
// Both cut-port orientations are boundary conditions, not moving source mates.
export function sensorHandleMaterialFrames(base,normal,reference){
 const N=base.p.length-1;let profile=reference.cache?.get(N);if(!profile){const ref=neutral(reference.make,N),P=projected(ref,reference.normal),R=transported(ref,reference.normal);profile={twist:R.map((q,i)=>angle(q.n,P[i].n,q.t)),end:P[N].n.clone()};for(let i=1;i<profile.twist.length;i++){while(profile.twist[i]-profile.twist[i-1]>Math.PI)profile.twist[i]-=2*Math.PI;while(profile.twist[i]-profile.twist[i-1]< -Math.PI)profile.twist[i]+=2*Math.PI;}reference.cache?.set(N,profile);}
 const amount=T.MathUtils.clamp(reference.amount??1,0,1),C=transported(base,normal),frames=C.map((q,i)=>{const n=q.n.clone().applyAxisAngle(q.t,profile.twist[i]*(1-amount));return{t:q.t,n,b:q.t.clone().cross(n).normalize()};});
 const end=profile.end,correction=angle(frames[N].n,end,frames[N].t);
 for(let i=1;i<N;i++){const q=frames[i];q.n.applyAxisAngle(q.t,correction*ease((i/N-.1)/.8));q.n.addScaledVector(q.t,-q.n.dot(q.t)).normalize();q.b.copy(q.t).cross(q.n).normalize();}
 frames[0].n.copy(normal).normalize();frames[0].b.copy(frames[0].t).cross(frames[0].n).normalize();frames[N].n.copy(end);frames[N].b.copy(frames[N].t).cross(end).normalize();
 return frames;
}

// Reference twist distribution is procedural, not an OEM pitch requirement.
// A C1 rounded triangular lobe lowers the peak longitudinal angular speed at
// curved guide sections. The same existing solver still chooses phi/radii for
// the complete individual stocks, with its original100rad/.5..94bounds.
export function sensorHandleLayProfile(u,amount){
 const t=(u-.1)/.8,x=Math.min(2*t,2-2*t),w=.1;
 const triangular=x<=0?0:x<w?x*x/(2*w*(1-w)):x<=1-w?(x-w/2)/(1-w):1-(1-x)*(1-x)/(2*w*(1-w));
 const original=u<=.2||u>=.8?0:Math.sin(Math.PI*(u-.2)/.6)**2;
 return original+(triangular-original)*T.MathUtils.clamp(amount,0,1);
}

// A free three-wire lay relaxes before the held body finishes its movement.
// This authored C1 material amount is independent of the physical rigid pose;
// it preserves both original cut-port frames and every stock/gauge constraint.
export function sensorHandleMaterialAmount(blend){const t=T.MathUtils.clamp(4*blend,0,1);return t*t*(3-2*t);}

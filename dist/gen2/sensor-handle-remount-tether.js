import * as T from 'three';
const V=p=>new T.Vector3(...p);
// Only the free run changes with the supported body. The actual373 retention
// passage, its source faces, all three cut stocks and radii remain unchanged.
// These are procedural free controls, not additional OEM attachment points.
// The outer198.5mm approach retains the published passage around the whole
//710mm PTFE. A gentler free bend after the real tie leaves enough reach while
// the original solver still writes exactly the same200mm neutral stock.
export function sensorHandleRemountExternal(frame,amplitude,join){
 const a=V([-4,6.5,7.5]).applyMatrix4(frame),b=V([-8,6.5,7.5]).applyMatrix4(frame),gate=V([198.5,95,326.750413]),tangent=b.clone().sub(a).normalize();
 const prefix=new T.CubicBezierCurve3(b,b.clone().addScaledVector(tangent,8),gate.clone().add(V([0,-10,0])),gate);
 const mix=T.MathUtils.clamp((b.x-gate.x)/3,0,1),under=[b.clone().addScaledVector(tangent,8),V([198.5,76,310]),V([198.5,88,326.750413]),gate],free=[.25,.5,.75,1].map((t,i)=>prefix.getPoint(t).lerp(under[i],mix)),out=[a,b,...free];
 for(const p of[[193.001345,103,326.750413],[193.001345,108.3499999365,326.750413],[193.001345,115,326.750413],[193.001345,125,326.750413],[193.001345,142,326.750413],[193.001345,148,323],[191-amplitude,160,312],[182,174,295],[176,179.4,294],join])out.push(V(p));
 return out;
}

import * as T from 'three';
const V=p=>new T.Vector3(...p);
// Only the free run changes with the supported body. The actual373 retention
// passage, its source faces, all three cut stocks and radii remain unchanged.
// These are procedural free controls, not additional OEM attachment points.
// The stock solver still sets the bend beyond the tie for the 200 mm bundle.
export function sensorHandleRemountExternal(frame,amplitude,join){
 const a=V([-4,6.5,7.5]).applyMatrix4(frame),b=V([-8,6.5,7.5]).applyMatrix4(frame),gate=V([198.5,95,326.750413]),tangent=b.clone().sub(a).normalize();
 const prefix=new T.CubicBezierCurve3(b,b.clone().addScaledVector(tangent,8),gate.clone().add(V([0,-10,0])),gate);
 const mix=T.MathUtils.smoothstep(b.x,196,204),under=[b.clone().addScaledVector(tangent,8),V([198.5,76,310]),V([198.5,88,326.750413]),gate];
 const free=[.25,.5,.75].map((t,i)=>prefix.getPoint(t).lerp(under[i],mix));
 // Keep the free span on the outer side of the 710 mm PTFE as the panel
 // lifts. Follow 72% of the travel past X196, rounding the transition over
 // 2 mm. Dip under the XY lip before returning to the unchanged guide.
 const dx=b.x-196;
 free[0].x+=2.4+1.6*T.MathUtils.smoothstep(b.z,275,305);
 free[1].x+=2.45+.36*(dx+Math.hypot(dx,2));
 free[2].z-=4.5*T.MathUtils.smoothstep(b.x,192,204);
 const out=[a,b,...free,gate];
 // Leave the tie and its exit straight. Take up slack inboard of the
 // four Y motor conductors while the fixed-length solver varies the bend.
 for(const p of[[193.001345,103,326.750413],[193.001345,108.3499999365,326.750413],[193.001345,115,326.750413],[193.001345,125,326.750413],[191.5,142,326.750413],[189,148,323],[189-amplitude,160,312],[182,174,295],[176,179.4,294],join])out.push(V(p));
 return out;
}

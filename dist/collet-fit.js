// SPDX-License-Identifier: MIT
import {Vector3, MathUtils} from 'three';
import {SIDE_PTFE_SEATS} from './side-ptfe-seats.js';

const lipStates=new WeakMap();
const axis=new Vector3(...SIDE_PTFE_SEATS.short.axisOutCAD);
const mouth=new Vector3(...SIDE_PTFE_SEATS.short.mouthCADMM);

// The retaining fingers close while crossing the 2.59 mm radius throat,
// then reopen in the 3.49 mm seat. This is a fit illustration, not a load model.
// Keep the flange, the handle and the undeformed reference positions intact.
export function followInputCollet(viewer,mesh){
 const geometry=mesh.geometry;
 let state=lipStates.get(geometry);
 const operation=viewer.sceneActors?.some(a=>a.nodes?.length===1&&a.nodes[0]===mesh);
 if(!operation&&!state)return;
 const travel=operation?mesh.position.length()*1000:0;
 const compression=MathUtils.smoothstep(travel,.05,1.18)*(1-MathUtils.smoothstep(travel,4.38,5.34));
 if(compression===(state?.last??0))return;
 const position=geometry.attributes.position;
 if(!state){
  const rest=position.array.slice(),delta=new Float32Array(rest.length);
  const vector=new Vector3();
  for(let i=0;i<position.count;i++){
   vector.fromBufferAttribute(position,i).multiplyScalar(1000).sub(mouth);
   const z=vector.dot(axis);
   if(z>=-2.31)continue;
   vector.addScaledVector(axis,-z);
   const r=vector.length();
   const pinch=r>3?.82:r>2.2?.40:.37;
   vector.multiplyScalar(-.001*pinch/r).toArray(delta,i*3);
  }
  state={rest,delta};lipStates.set(geometry,state);
 }
 for(let k=0;k<position.array.length;k++)position.array[k]=state.rest[k]+state.delta[k]*compression;
 position.needsUpdate=true;
 geometry.computeVertexNormals();
 geometry.computeBoundingBox();
 state.last=compression;
}

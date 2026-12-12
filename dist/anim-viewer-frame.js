import {MathUtils} from 'three';

// Both LCD followers request the same world matrices. On the build path the
// first only writes cable vertices, so share one traversal within this call.
// Leave service routes and the printer's own methods untouched.
export function followDisplay(viewer,earth,ribbon){
 if(viewer.state?.flow!=='build'){earth(viewer);ribbon(viewer);return;}
 const {printer,director,fasteners,state,sceneActors,operationScene,operationProgress}=viewer;
 let updated=false;
 const frame={director,fasteners,state,sceneActors,operationScene,operationProgress,
  printer:{matrixWorld:printer.matrixWorld,updateMatrixWorld(){
   if(!updated){printer.updateMatrixWorld(true);updated=true;}
  }}};
 earth(frame);
 ribbon(frame);
}

// The FILAMENT harness and its two rear ties have expensive geometry writers.
// Reuse only the current, unmodified buffers of the same build operation.
const poses=new WeakMap();
function updateHarness(viewer,e,q){
 const {from,to,t}=q,g=e.geometry,{position:p,normal:n}=g.attributes;
 const last=poses.get(e),state=e.mesh.userData.flexState;
 if(last&&last.scene===viewer.operationScene&&last.update===e.update&&last.state===state&&
    last.geometry===g&&e.mesh.geometry===g&&last.p===p&&last.n===n&&
    last.pv===p.version&&last.nv===n.version&&last.key===e.lastKey){
  if(state.from===from&&state.to===to&&state.t===t)return;
  // SideSensorCable holds pose 1 throughout the initial reveal. Only the
  // number of complete tube rings drawn and the playback metadata change.
  if(e===viewer.sideSensorHardware.entities[0]&&state.amount<=1&&from===0&&to===1){
   const amount=MathUtils.lerp(from,to,MathUtils.smoothstep(t,0,1));
   const ring=e.dynamic.count/e.samples;
   g.setDrawRange(0,amount<1?Math.floor(e.plug.start*amount/ring)*ring:p.count);
   last.state=e.mesh.userData.flexState={...state,from,to,t,amount};
   return;
  }
 }
 e.update(from,to,t);
 poses.set(e,{scene:viewer.operationScene,update:e.update,state:e.mesh.userData.flexState,
  geometry:g,p,n,pv:p.version,nv:n.version,key:e.lastKey});
}

export function applyFlexUpdates(viewer,updates){
 for(const [id,q] of updates){
  const e=viewer.fasteners.entities.get(id);
  if(viewer.state?.flow==='build'&&(id==='sensorWire'||id==='bundle1'||id==='bundle2'))updateHarness(viewer,e,q);
  else e.update(q.from,q.to,q.t);
  e.mesh.visible=q.visible;
  e.mesh.userData.active=q.active;
 }
}

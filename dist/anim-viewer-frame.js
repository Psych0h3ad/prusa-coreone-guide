import {MathUtils,PMREMGenerator,Spherical,Vector3} from 'three';

// A hidden tab can stop receiving frame callbacks immediately, so mark both
// clocks at the visibility/context event, not just on the next animation frame.
function suspend(viewer,now){
 if(viewer.playing)viewer.playing.suspendedAt??=now;
 if(viewer.cameraTween)viewer.cameraTween.suspendedAt??=now;
}
function resume(clock,now){
 if(clock?.suspendedAt===undefined)return;
 clock.start+=Math.max(0,now-clock.suspendedAt);
 delete clock.suspendedAt;
}
export function frameSuspended(viewer,now){
 if(viewer.graphicsPaused||document.hidden||!viewer.container.clientWidth||!viewer.container.clientHeight){
  suspend(viewer,now);
  return true;
 }
 resume(viewer.playing,now);resume(viewer.cameraTween,now);
 return false;
}

const recoveryText={
 ja:'3D表示を復旧しています…',
 en:'Restoring the 3D view…',
 de:'3D-Ansicht wird wiederhergestellt…',
 cs:'Obnovuje se 3D zobrazení…'
};
export function installGraphicsRecovery(viewer,RoomEnvironment){
 const {renderer,container,scene}=viewer,canvas=renderer.domElement;
 function lightRoom(){
  const pmrem=new PMREMGenerator(renderer),room=new RoomEnvironment();
  try{
   const target=pmrem.fromScene(room,.04);
   viewer.environmentTarget?.dispose();viewer.environmentTarget=target;scene.environment=target.texture;
  }finally{room.dispose();pmrem.dispose();}
 }
 lightRoom();
 let timer,status;
 // A driver can also decline to restore a lost context. Release its resources
 // before letting the page offer the same in-place retry as a failed load.
 function failed(){
  if(viewer.disposed||!viewer.graphicsPaused)return;
  const report=viewer.onReady,index=viewer.activeOperation??0,actors=viewer.sceneActors;
  const sourceIndex=actors?.[index]?.sourceIndex;
  // Some viewer adapters only forward the boolean ready flag. Keep the
  // snapshot on the retiring viewer for the synchronous failure callback.
  viewer.retryOperationFrame=viewer.loaded&&Number.isInteger(sourceIndex)&&Number.isFinite(viewer.operationProgress)?
   {state:viewer.state,sourceIndex,fraction:viewer.operationProgress*actors.length-index}:undefined;
  try{viewer.dispose();report?.(false);}finally{viewer.retryOperationFrame=undefined;}
 }
 function visibility(){
  viewer.dirty=true;
  if(document.hidden)suspend(viewer,performance.now());
  clearTimeout(timer);
  if(viewer.graphicsPaused&&!document.hidden)timer=setTimeout(failed,8000);
 }
 function lost(event){
  event.preventDefault();
  if(viewer.disposed||viewer.graphicsPaused)return;
  viewer.graphicsPaused=true;suspend(viewer,performance.now());
  status=document.createElement('div');status.className='model-loading';
  status.dataset.graphicsRecovery='';status.setAttribute('role','status');
  status.textContent=recoveryText[document.documentElement.lang]||recoveryText.en;
  container.append(status);visibility();
 }
 function restored(){
  if(viewer.disposed||!viewer.graphicsPaused)return;
  clearTimeout(timer);
  // The generated environment and cached shadow map have lost all their pixels.
  try{
   lightRoom();renderer.shadowMap.needsUpdate=true;
   status.remove();status=null;viewer.graphicsPaused=false;viewer.resize();viewer.dirty=true;
  }catch(error){
   console.warn('3D context restoration failed',error);viewer.graphicsPaused=true;failed();
  }
 }
 canvas.addEventListener('webglcontextlost',lost);
 canvas.addEventListener('webglcontextrestored',restored);
 viewer.visibility=visibility;document.addEventListener('visibilitychange',visibility);
 return ()=>{
  clearTimeout(timer);status?.remove();
  canvas.removeEventListener('webglcontextlost',lost);
  canvas.removeEventListener('webglcontextrestored',restored);
 };
}

// A splitter drag or a collapsing mobile panel can emit dozens of small
// resizes. Compare with the last fit, not just the previous animation frame.
export function needsCameraFit(viewer,w,h){
 const {lastWidth:x,lastHeight:y}=viewer;
 if(!viewer.manualCamera&&x&&y&&Math.abs(w/x-1)<.2&&Math.abs(h/y-1)<.15&&
    Math.abs(w*y/(h*x)-1)<.08)return false;
 viewer.lastWidth=w;viewer.lastHeight=h;
 return true;
}

// Distance that keeps a centred box inside the four frustum planes during a
// turn. Its support along any normal n is dot(halfExtents, abs(n)). This is
// frameBox's corner test without allocating eight points on each frame.
function fitRadius(half,camera,phi,theta){
 const x=Math.sin(theta),z=Math.cos(theta),s=Math.sin(phi),c=Math.cos(phi);
 const vertical=1.1/Math.tan(MathUtils.degToRad(camera.fov)/2),horizontal=vertical/camera.aspect;
 const depth=half.x*Math.abs(x)+half.z*Math.abs(z);
 let distance=0;
 for(let side=-1;side<=1;side+=2){
  distance=Math.max(distance,
   half.x*Math.abs(x*s+side*horizontal*z)+half.y*Math.abs(c)+half.z*Math.abs(z*s-side*horizontal*x),
   depth*Math.abs(s+side*vertical*c)+half.y*Math.abs(c-side*vertical*s));
 }
 return distance;
}

// World-space chords fly through the printer between opposite views. Orbit
// the moving target instead. Cable/connector followers can update to/toT on
// every frame, so only cache the starting angles and the reusable scratch.
export function advanceCamera(viewer,now){
 const {camera,controls,cameraTween:q}=viewer;
 const position=camera.position,target=controls.target;
 if(now>=q.start+600){
  position.copy(q.to);target.copy(q.toT);camera.lookAt(target);viewer.cameraTween=null;
  return;
 }
 const t=MathUtils.clamp((now-q.start)/600,0,1),e=t*t*(3-2*t);
 if(!q.origin){
  q.origin=new Spherical().setFromVector3(position.subVectors(q.from,q.fromT));
  q.destination=new Spherical();
  const box=viewer.sceneBounds||viewer.defaultBounds;
  if(box&&!box.isEmpty()&&box.getCenter(position).distanceToSquared(q.fromT)<1e-8){
   q.half=box.getSize(new Vector3()).multiplyScalar(.5);
  }
 }
 const a=q.origin,b=q.destination.setFromVector3(position.subVectors(q.to,q.toT));
 // Unwrap about the previous turn so a moving target crossing +/- PI
 // cannot reverse the orbit mid-flight.
 const prior=q.turn||0,delta=b.theta-a.theta-prior;
 q.turn=prior+Math.atan2(Math.sin(delta),Math.cos(delta));
 const theta=a.theta+q.turn*e,phi=MathUtils.lerp(a.phi,b.phi,e);
 let radius=MathUtils.lerp(a.radius,b.radius,e);
 if(q.half&&q.fromT.distanceToSquared(q.toT)<1e-8){
  // Retain deliberate close-ups instead of snapping back at either end.
  const start=Math.min(1,a.radius/fitRadius(q.half,camera,a.phi,a.theta));
  const end=Math.min(1,b.radius/fitRadius(q.half,camera,b.phi,b.theta));
  radius=Math.max(radius,fitRadius(q.half,camera,phi,theta)*MathUtils.lerp(start,end,e));
 }
 target.lerpVectors(q.fromT,q.toT,e);
 position.setFromSphericalCoords(radius,phi,theta).add(target);
 camera.lookAt(target);
}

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

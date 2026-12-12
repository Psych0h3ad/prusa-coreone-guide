import {coverLead} from './kit-cover-leads.js';
import {createRetainedLane} from './kit-native-heater-clip.js';
import {clipClock} from './kit-clip-passage.js';
// SPDX-License-Identifier: MIT
import * as T from 'three';
import {createSeatedHeaterLane} from './kit-native-heater.js';
import {FLOWS} from '../data.js';
import {canWriteLoadedCurvedPort} from '../loaded-curved-port.js';
import {socketSeatLeaf,socketSeatWithdrawal,writeSocketSeatLatch} from './kit-socket-seat.js';
import {molexSocketFrame} from '../molex-frames.js';
import * as j1Seat from './kit-j1-seat.js';
import * as p1Seat from './kit-p1-seat.js';
import {updateWireBounds,writeLayeredGeometry} from '../loaded-layered-geometry.js';
import {MaterialPolyline,CurvedTermination} from '../loaded-material-curve.js';
import {loadedCurvedAssets} from '../loaded-curved-assets.js';
import {createKitMaterialLead} from './heater-material.js';

const V=a=>new T.Vector3(...a);
const route={"hotendHeater0":{"direction":[0,-1,-0.7],"handle":20,"entry":-2,"window":0,"retainedMM":4},"hotendHeater1":{"direction":[0,-1,0],"handle":15,"entry":2,"window":0,"retainedMM":4},"hotendThermistor0":{"direction":[0,-1,0.7],"handle":10,"entry":-2,"window":0,"retainedMM":6},"hotendThermistor1":{"direction":[0,-1,0.38],"handle":20,"entry":-2,"window":0,"retainedMM":8}};
const parkAngles={"heater":3.141592653589793,"thermistor":1.5707963267948966};
const stages=new Set([1130511,1130545,1130623,1130653]);
const ids=['hotendHeater0','hotendHeater1','hotendThermistor0','hotendThermistor1'];
const targets={"heater":[-62,-96,312],"thermistor":[-62,-106,330]};

// These are free-hand preparation poses, not OEM clamp or cable-cut datums.
// The ordinary source updater keeps ownership of every buffer and terminal.
export function createKitHotendLeads(viewer,heaterOwners){
 const records=ids.map((id,wire)=>{
  const e=viewer.fasteners.entities.get(id);
  e.lastKey='';e.update(1,1,1);
  const g=e.geometry,mesh=e.mesh,update=e.update,r=e.loadedCurved;
  const attributes=Object.fromEntries(['position','normal','uv'].filter(k=>g.attributes[k]).map(k=>[k,{ref:g.attributes[k],array:g.attributes[k].array,source:g.attributes[k].array.slice()}]));
  const index=g.index,indices=index.array,owner=heaterOwners.find(w=>w.e===e),stagesRef=e.routeStages;
  const pointRefs=stagesRef.map(s=>s.points.slice()),numbers=pointRefs.flatMap(a=>a.flatMap(p=>p.toArray()));
  const stock=r?r.stockMM[0]:e.curve.getLength()*1000,radius=e.radius;
  const sourceFrame=r?r.nativeFrameMM.clone():heaterOwners[0].sourceFrame.clone();
  const sourceCurve=e.curve.clone(),cfg=r?loadedCurvedAssets().stocks[id]:null;
  const source=r?new CurvedTermination(new MaterialPolyline(r.sourcePaths[0].points),stock,sourceFrame,r.slots[0],r.curves[0].prefixMM,cfg.bankHandleFraction,cfg.bankTurnRadians[0],cfg.bankDirectionNative):{
   getLength:()=>stock,getPointAt:(u,out=new T.Vector3())=>sourceCurve.getPointAt(u,out).multiplyScalar(1000),getTangentAt:(u,out=new T.Vector3())=>sourceCurve.getTangentAt(u,out)
  };
  const target=targets[r?'thermistor':'heater'],origin=new T.Vector3().setFromMatrixPosition(sourceFrame);
  const M=new T.Matrix4().makeTranslation(...target).multiply(new T.Matrix4().makeRotationX(parkAngles[r?'thermistor':'heater'])).multiply(new T.Matrix4().makeRotationZ(Math.PI)).multiply(new T.Matrix4().makeTranslation(...origin.negate().toArray()));
  return {id,e,g,mesh,update,r,layout:r?.layout,attributes,index,indices,owner,stagesRef,pointRefs,numbers,stock,radius,sourceFrame,source,M,wire:wire%2,cache:null,report:null,written:false,solves:0,hits:0};
 });
 let active=true,enabled=false,connecting=false,installed=false;
 const checkIndex=FLOWS.build.steps.findIndex(step=>step.officialId===1130803);
 let tucked=false;
 const connectionIndex=FLOWS.build.steps.findIndex(step=>step.officialId===1130653);
 const j1Inverse=molexSocketFrame('J1').invert();
 function owns(c){
  if(!active||viewer.disposed||viewer.fasteners.entities.get(c.id)!==c.e||c.e.update!==c.update||c.e.mesh!==c.mesh||c.e.geometry!==c.g||c.mesh.geometry!==c.g||c.g.index!==c.index||c.index.array!==c.indices||c.e.radius!==c.radius)return false;
  if(!Object.entries(c.attributes).every(([k,a])=>c.g.attributes[k]===a.ref&&a.ref.array===a.array))return false;
  if(c.owner&&(!c.owner.owns()||c.owner.sourceGeometry!==c.g))return false;
  if(c.r){
   const live=c.e.loadedCurved;
   if(!live||live.layout!==c.layout||!canWriteLoadedCurvedPort(c.e)||
      live.stockMM.length!==1||live.stockMM[0]!==c.stock||
      live.radiiMM.length!==1||live.radiiMM[0]!==c.radius||
      live.slots.length!==1||live.slots[0]!==c.r.slots[0])return false;
  }
  // Routes are mutable. Check identity and every original component even on a cache hit.
  if(c.e.routeStages!==c.stagesRef || c.stagesRef.length!==c.pointRefs.length)return false;
  let n=0;
  for(let w=0;w<c.stagesRef.length;w++){
   const points=c.stagesRef[w].points,refs=c.pointRefs[w];
   if(points.length!==refs.length)return false;
   for(let j=0;j<points.length;j++,n+=3){
    const p=points[j];
    if(p!==refs[j] || !Object.is(p.x,c.numbers[n]) || !Object.is(p.y,c.numbers[n+1]) || !Object.is(p.z,c.numbers[n+2]))return false;
   }
  }
  return true;
 }
 function copyRange(c,a,b,M=null){
  const {position,normal,uv}=c.attributes;
  if(uv)uv.array.set(uv.source.subarray(a*2,b*2),a*2);
  if(!M){
   position.array.set(position.source.subarray(a*3,b*3),a*3);
   normal.array.set(normal.source.subarray(a*3,b*3),a*3);
   return;
  }
  const p=new T.Vector3(),n=new T.Vector3();
  for(let i=a*3;i<b*3;i+=3){
   p.fromArray(position.source,i).multiplyScalar(1000).applyMatrix4(M).multiplyScalar(.001);
   n.fromArray(normal.source,i).transformDirection(M);
   position.ref.setXYZ(i/3,p.x,p.y,p.z);normal.ref.setXYZ(i/3,n.x,n.y,n.z);
  }
 }
 function build(c){
  const {direction,handle,entry,window,retainedMM=10}=route[c.id];
  const N=256,sides=8,loaded=!!c.r,prefix=loaded?retainedMM:Math.round(retainedMM/c.stock*N)/N*c.stock,tail=loaded?5:(N-Math.floor((c.stock-5)/c.stock*N))/N*c.stock;
  
  const curve=createKitMaterialLead(c.source,c.stock,prefix,tail,c.M,direction,1,handle,entry,window);
  draw(c,curve,c.M,prefix,tail);
  c.cache={arrays:Object.fromEntries(Object.entries(c.attributes).map(([k,a])=>[k,a.array.slice()])),curve,prefix,tail};
  c.solves++;
 }
 function draw(c,curve,transform,prefix,tail,contactAngle=0,seatedRoll=0){
  const N=256,sides=8,loaded=!!c.r;
  if(loaded){
   const nativeFrame=transform.clone().multiply(c.sourceFrame),seed=new T.Vector3().fromArray(c.attributes.normal.source,c.layout.layouts[0].outer*3);
   writeLayeredGeometry(c.layout,{curves:[curve],radii:c.r.radiiMM,seeds:[seed],nativeFrame,slots:c.r.slots,contactAngle,kitRestoresFrame:true});
   const l=c.layout.layouts[0],ring=Math.floor(prefix/(c.stock-1.7)*N);
   for(const start of [l.outer,l.inner,l.core])copyRange(c,start,start+(ring+1)*9);
   copyRange(c,l.jacketCaps,l.jacketCaps+18);copyRange(c,l.coreCaps,l.coreCaps+10);
   // Complete crimp/frame and housing are rigid. The complete spring leaf is
   // written above in its unloaded pose, with the original topology intact.
   copyRange(c,l.frame,l.leaf,transform);copyRange(c,c.layout.housingOffset,c.attributes.position.ref.count,transform);
  }else{
   const pa=c.attributes.position.ref,na=c.attributes.normal.ref,frames=curve.computeFrenetFrames(N,false),first=Math.round(prefix/c.stock*N),last=Math.round((c.stock-tail)/c.stock*N),normal=new T.Vector3();
   const angle=(i,wanted)=>{const t=frames.tangents[i],a=frames.normals[i].clone().negate(),b=wanted.clone().projectOnPlane(t).normalize();return Math.atan2(t.dot(a.clone().cross(b)),a.dot(b));};
   const a0=angle(first,new T.Vector3().fromArray(c.attributes.normal.source,first*9*3));let a1=angle(last,new T.Vector3().fromArray(c.attributes.normal.source,last*9*3).transformDirection(transform));
   while(a1-a0>Math.PI)a1-=Math.PI*2;while(a1-a0<-Math.PI)a1+=Math.PI*2;
   copyRange(c,0,(first+1)*9);
   for(let i=first+1;i<last;i++){
    const centre=curve.getPointAt(i/N).multiplyScalar(.001),u=(i-first)/(last-first),turn=new T.Quaternion().setFromAxisAngle(frames.tangents[i],a0+(a1-a0)*u*u*(3-2*u)+(seatedRoll?seatedRoll*c.seatedLane.roll[i]:0));
    for(let j=0;j<=sides;j++){const k=i*9+j,a=j/sides*Math.PI*2;normal.copy(frames.normals[i]).multiplyScalar(-Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a)).applyQuaternion(turn);pa.setXYZ(k,centre.x+normal.x*c.radius*.001,centre.y+normal.y*c.radius*.001,centre.z+normal.z*c.radius*.001);na.setXYZ(k,normal.x,normal.y,normal.z);}
   }
   copyRange(c,last*9,pa.count,transform);
  }
 }
 function framesFor(c){
  return {kind:c.r?'thermistor':'heater',parkFrame:c.M.clone().multiply(c.sourceFrame),seatedFrame:c.sourceFrame};
 }
 function installedCurve(c){
  if(!c.fittedCurve){
   const options={id:c.id,stockMM:c.stock,source:c.source};
   const source=c.r?c.source:(c.socketReference=createSeatedHeaterLane(options));
   c.fittedCurve=createRetainedLane({...options,source});
  }
  return c.fittedCurve;
 }
 // Lazily build the two installed lanes on the source-owned geometry. Rigid ends
 // and plug vertices keep their seated bytes. The prep owner keeps its parked input.
 function seated(c){
  const packed=tucked&&c.r;
  const key=packed?'coverLane':'seatedLane';
  if(c[key])return c[key];
  const curve=packed?coverLead(installedCurve(c),c.wire):installedCurve(c);
  if(c.r){
   // Use the same tube frames on the last moving frame and on later steps.
   // Keep both annular end caps in phase with their jacket and copper rings.
   const arrays=Object.fromEntries(Object.entries(c.attributes).map(([name,a])=>[name,a.source.slice()]));
   const leaf=socketSeatLeaf(c.sourceFrame,j1Inverse,c.r.slots,0);
   draw(c,curve,new T.Matrix4(),route[c.id].retainedMM,5,leaf);
   const end=c.layout.layouts[0].frame*3;
   for(const name of ['position','normal'])
    arrays[name].set(c.attributes[name].array.subarray(0,end));
   return c[key]={arrays,curve};
  }
  const identity=new T.Matrix4();
  draw(c,curve,identity,32/256*c.stock,10/256*c.stock);
  for(const [k,a] of Object.entries(c.attributes)){
   if(k==='uv')a.array.set(a.source);
   else {
    a.array.set(a.source.subarray(0,33*9*3));
    a.array.set(a.source.subarray(246*9*3),246*9*3);
   }
  }
  const arrays=Object.fromEntries(Object.entries(c.attributes).map(([k,a])=>[k,a.array.slice()]));
  // Calibrate only radial phase for the approach to the stationary lane.
  // Both banks use the same source tube writer and keep exactly the same radius.
  const routePrefix=Math.round(4/c.stock*256)/256*c.stock;
  const routeTail=(256-Math.floor((c.stock-5)/c.stock*256))/256*c.stock;
  draw(c,curve,identity,routePrefix,routeTail);
  const roll=new Float64Array(257),current=new T.Vector3(),target=new T.Vector3(),cross=new T.Vector3();
  for(let i=0;i<=256;i++){
   const tangent=curve.getTangentAt(i/256);
   current.fromArray(c.attributes.normal.array,27*i).projectOnPlane(tangent).normalize();
   target.fromArray(arrays.normal,27*i).projectOnPlane(tangent).normalize();
   roll[i]=Math.atan2(tangent.dot(cross.crossVectors(current,target)),current.dot(target));
  }
  c.seatedLane={curve,arrays,roll};
  return c.seatedLane;
 }
 function write(c){
  // Each detail starts with its plug aligned at the socket. The other plug
  // stays where the preceding operation left it until its own detail opens.
  let clock=installed?2:0;
  if(connecting){
   const seat2=clipClock(viewer.operationProgress).seat2;
   if(c.r)clock=1+Math.min(seat2,1);
   else if(seat2>=1)clock=Math.min(seat2,2);
  }
  // No write or solve is needed on an unchanged seated drawing. Validate the
  // complete source binding below before any write, including an invalidation.
  if(clock===2&&c.clock===2&&c.versions&&viewer.fasteners.entities.get(c.id)===c.e&&
     c.e.geometry===c.g&&c.mesh.geometry===c.g&&c.e.mesh===c.mesh&&c.e.update===c.update&&
     c.g.index===c.index&&c.index.array===c.indices&&Object.entries(c.attributes).every(([k,a])=>
       c.g.attributes[k]===a.ref&&a.array===a.ref.array&&a.ref.version===c.versions[k])){c.hits++;return;}
  if(!owns(c))throw Error('Kit hotend source ownership changed: '+c.id);
  if(c.clock===clock&&c.versions&&Object.entries(c.attributes).every(([k,a])=>a.ref.version===c.versions[k])){c.hits++;return;}
  const first=!c.cache;
  if(first&&!installed)build(c);
  const prefix=c.cache?.prefix??0,tail=c.cache?.tail??(14/256*c.stock);
  let curve=c.cache?.curve,frame=c.M.clone().multiply(c.sourceFrame);
  if(clock===2){
   const end=seated(c);
   for(const [k,a] of Object.entries(c.attributes))a.array.set(end.arrays?.[k]??a.source);
   curve=end.curve;
   frame=c.sourceFrame;
  }else if(clock>0){
   const t=clock-1;
   const options={...framesFor(c),source:seated(c).curve,socketReference:c.socketReference,stockMM:c.stock,phase:'seat',t,wire:c.wire,tailMM:tail,prefixMM:prefix};
   const target=c.r?j1Seat:p1Seat;
   const result=target.createKitInsertionCurve(options);
   curve=result.curve;frame=result.frame;
   const drawPose=(pose,key)=>{
    const transform=pose.frame.clone().multiply(c.sourceFrame.clone().invert());
    const withdrawal=socketSeatWithdrawal(pose.frame,c.sourceFrame);
    const leaf=c.r?socketSeatLeaf(pose.frame,j1Inverse,c.r.slots,withdrawal):0;
    draw(c,pose.curve,transform,prefix,tail,leaf,c.r?0:key*key*(3-2*key));
    writeSocketSeatLatch(c,pose.frame,withdrawal);
   };
   if(c.r)drawPose(result,t);
   else p1Seat.writeHeaterSeatSweep(c,t,key=>{
    if(key===1){
     for(const [name,a] of Object.entries(c.attributes))a.array.set(c.seatedLane.arrays[name]);
    }else drawPose(key===t?result:p1Seat.createP1Seat({...options,t:key}),key);
   });
  }else if(!first){
   for(const[k,a]of Object.entries(c.attributes))a.array.set(c.cache.arrays[k]);
   c.hits++;
  }
  for(const a of Object.values(c.attributes))a.ref.needsUpdate=true;
  updateWireBounds(c.g);c.versions=Object.fromEntries(Object.entries(c.attributes).map(([k,a])=>[k,a.ref.version]));
  c.clock=clock;
  c.e.gen2KitMaterial=c.report={id:c.id,stockMM:c.stock,measuredMM:curve.measuredMM??curve.getLength(),radiusMM:c.radius,prefixMM:prefix,rigidTerminalMM:tail,curve,frameMM:frame,clock};c.written=true;
 }
 function restore(c){
  if(c.written&&owns(c)){const q=c.mesh.userData.flexState;c.e.lastKey='';if(q)c.update.call(c.e,q.from,q.to,q.t);}
  if(c.e.gen2KitMaterial===c.report)delete c.e.gen2KitMaterial;c.report=null;c.written=false;c.versions=null;
 }
 return {get active(){return active;},get stats(){return records.map(c=>({id:c.id,solves:c.solves,hits:c.hits,stationaryLanes:c.seatedLane?1:0,cacheEntries:c.cache?1:0,cacheBytes:c.cache?Object.values(c.cache.arrays).reduce((n,a)=>n+a.byteLength,0):0}));},
  clipTracks(kind,topMM){
   if(!active)throw Error('Cannot draw cable tracks after viewer disposal');
   // Crop the two installed wire centerlines to the retaining fingers at
   // the top of the clip. Read the fit without moving the live wire mesh.
   return records.filter(c=>(c.r?'thermistor':'heater')===kind).map(c=>{
    const curve=installedCurve(c),points=[];
    const heights=[topMM-12,topMM-10,topMM-8,topMM-6,topMM-4,topMM-2,topMM,topMM+2,topMM+4];
    let previous=curve.getPointAt(0);
    for(let i=1;i<=256&&points.length<heights.length;i++){
     const next=curve.getPointAt(i/256);
     while(previous.z<=heights[points.length]&&heights[points.length]<=next.z&&next.z>previous.z){
      const fraction=(heights[points.length]-previous.z)/(next.z-previous.z);
      points.push(previous.clone().lerp(next,fraction).toArray());
     }
     previous=next;
    }
    if(points.length!==heights.length)throw Error('Installed wire does not span the cable clip: '+c.id);
    return {points,ownerId:c.id,targetIndex:5};
   });
  },
  guide(kind,phase){
   const record=records.find(c=>(c.r?'thermistor':'heater')===kind);
   const options=framesFor(record);
   const points=[];
   for(let i=0;i<=32;i++){
    const point=new T.Vector3().setFromMatrixPosition((kind==='thermistor'?j1Seat:p1Seat).kitInsertionFrame({...options,phase,t:i/32}));
    if(!points.length||point.distanceToSquared(points.at(-1))>1e-12)points.push(point);
   }
   return points.map(point=>point.toArray());
  },
  sync(state){const flow=FLOWS[state.flow],step=flow?.steps[state.index],next=active&&state.flow==='build'&&flow.manualID===2454&&!state.explore&&state.comparison!=='before'&&stages.has(step?.officialId);const later=active&&state.flow==='build'&&flow.manualID===2454&&!state.explore&&state.comparison!=='before'&&state.index>connectionIndex;
   if((enabled||installed)&&!next&&!later)for(const c of records)restore(c);

   const pack=later&&checkIndex>=0&&state.index>=checkIndex;
   if(tucked!==pack)for(const c of records)if(c.r)c.versions=null;
   tucked=pack;
   enabled=next;installed=later;connecting=next&&step.officialId===1130653;},
  follow(){
   if(!active||(!enabled&&!installed))return;
   for(const c of records){
    if(installed&&(!c.mesh.visible||c.mesh.userData.flexState?.amount!==1)){
     if(c.written)restore(c);
     continue;
    }
    write(c);
   }
  },
  retire(){if(!active)return;for(const c of records){restore(c);c.cache=null;c.coverLane=null;c.seatedLane=null;c.fittedCurve=null;}enabled=false;active=false;}
 };
}

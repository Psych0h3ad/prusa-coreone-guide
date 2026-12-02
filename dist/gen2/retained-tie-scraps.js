import * as T from 'three';
import {FLOWS} from '../data.js?v=20261112-113';

// These are the existing, ALREADY DETACHED remnants of the retained Plus build.
// Neither the attached strip nor its lock/passage/endpoints are moved. The full
// original geometry, indices, material and 100mm stock partition remain present.
const owners=new WeakMap();let source;
const definitions=Object.freeze([
 {id:'box4',cutStep:995519,cutLine:995557,storeXYMM:[-70,-228]},
 {id:'box5',cutStep:986647,cutLine:986709,storeXYMM:[-60,-228]}
]);
export function bindGen2RetainedTrimSource(build,plans){
 if(build?.steps.length!==379)throw Error('Actual retained Plus379 build required for old trim stock');
 for(const d of definitions)if(!build.steps.some(s=>s.officialId===d.cutStep)||!plans[d.cutStep]?.actors.some(a=>a.flex?.length===1&&a.flex[0]===d.id&&a.to===5))throw Error('Actual previous cut programme required:'+d.id);
 if(source&&(source.build!==build||source.plans!==plans))throw Error('Retained trim source producer changed');
 source={build,plans};
}
function stockPart(e){
 const g=e.geometry,ix=g.index,activeStart=g.drawRange.start,activeEnd=Math.min(ix.count,activeStart+g.drawRange.count);let first,count;
 if(e.id==='box4'){
  if(!e.box4Close277?.active||!e.box4Close277.field.cut||!(e.box4Close277.field.offcutLength>0))throw Error('Existing cut box4 source owner required');
  first=e.offcutIndex;count=e.offcutCount;
 }else{
  const part=g.userData.parts?.find(p=>p.name==='newTrimOffcut');
  if(!e.crossflow13||!part||e.mesh.userData.flexState.state?.oldPresent||!e.mesh.userData.flexState.state?.newPresent)throw Error('Actual Crossflow13 newTrimOffcut required');
  first=part.startTriangle*3;count=part.triangles*3;
 }
 if(first<activeStart||count<=0||first+count>activeEnd)throw Error('Whole detached part must be in actual active draw range');
 const vertices=[...new Set(ix.array.subarray(first,first+count))],selected=new Set(vertices);
 for(let i=activeStart;i<activeEnd;i++)if((i<first||i>=first+count)&&selected.has(ix.array[i]))throw Error('Trim part still shares a vertex with attached stock');
 if(vertices.some(i=>i>=g.attributes.position.count))throw Error('Detached trim vertex outside source storage');
 return{first,count,vertices,stockMM:100,stripMM:e.mesh.userData.flexState.stripLength,offcutMM:100-e.mesh.userData.flexState.stripLength};
}
function current(r){return r.e.geometry===r.g&&r.e.mesh.geometry===r.g&&r.g.attributes.position===r.p&&r.g.attributes.normal===r.n&&r.g.index===r.ix&&r.p.array===r.pa&&r.n.array===r.na&&r.ix.array===r.ia;}
function restore(r){
 if(!current(r)||r.outputP!==r.p.version||r.outputN!==r.n.version)return false;
 for(let j=0;j<r.part.vertices.length;j++){const k=r.part.vertices[j]*3;r.pa.set(r.positions.subarray(j*3,j*3+3),k);r.na.set(r.normals.subarray(j*3,j*3+3),k);}
 r.p.needsUpdate=r.n.needsUpdate=true;r.g.computeBoundingBox();r.g.computeBoundingSphere();r.outputP=r.outputN=null;return true;
}
function create(viewer,runtime){
 if(!source)throw Error('Bind retained Plus trim source before rendering Gen2');
 const floor=viewer.scene.children.find(m=>m.isMesh&&m.geometry?.type==='PlaneGeometry'&&m.material?.isShadowMaterial);
 if(!floor)throw Error('Actual Viewer display floor required for retained removed-stock placement');
 const records=new Map();let active=true;
 const api={get active(){return active&&!viewer.disposed&&viewer.gen2Runtime===runtime&&runtime.active;},receipt:[],
  follow(){
   if(!api.active)return;
   const flow=FLOWS[viewer.state?.flow],enabled=viewer.state?.flow==='upgrade'&&flow?.manualID===2435;
   if(!enabled){for(const r of records.values())restore(r);return;}
   const receipts=[];
   for(const d of definitions){
    const e=viewer.fasteners?.entities.get(d.id),state=e?.mesh.userData.flexState;
    if(flow.retainedFlexStates?.[d.id]!==5)throw Error('Retained cut state required:'+d.id);
    const actorOwns=(viewer.sceneActors??[]).some(a=>a.flex?.includes(d.id));
    if(!e||state?.cut!==true||actorOwns){const r=records.get(d.id);if(r)restore(r);continue;}
    let r=records.get(d.id);
    if(r&&(r.e!==e||!current(r)))throw Error('Retained trim stock acquired by another owner:'+d.id);
    if(!r){const g=e.geometry;r={e,g,p:g.attributes.position,n:g.attributes.normal,ix:g.index,pa:g.attributes.position.array,na:g.attributes.normal.array,ia:g.index.array,part:stockPart(e),outputP:null,outputN:null,frame:null};records.set(d.id,r);}
    e.mesh.updateWorldMatrix(true,false);viewer.printer.updateWorldMatrix(true,false);floor.updateWorldMatrix(true,false);
    const frame=viewer.printer.matrixWorld.clone().invert().multiply(e.mesh.matrixWorld),key=frame.elements.join(':')+'|'+viewer.printer.matrixWorld.elements.join(':')+'|'+floor.matrixWorld.elements.join(':');
    const unchanged=r.outputP===r.p.version&&r.outputN===r.n.version;
    if(!unchanged){
     const part=stockPart(e);if(part.first!==r.part.first||part.count!==r.part.count||part.vertices.length!==r.part.vertices.length||part.vertices.some((v,i)=>v!==r.part.vertices[i]))throw Error('Retained source trim partition changed');
     r.part=part;r.positions=new Float32Array(part.vertices.length*3);r.normals=new Float32Array(part.vertices.length*3);
     for(let j=0;j<part.vertices.length;j++){const k=part.vertices[j]*3;r.positions.set(r.pa.subarray(k,k+3),j*3);r.normals.set(r.na.subarray(k,k+3),j*3);}
    }
    if(!unchanged||r.frame!==key){
     const box=new T.Box3(),v=new T.Vector3();for(let j=0;j<r.part.vertices.length;j++)box.expandByPoint(v.fromArray(r.positions,j*3).applyMatrix4(frame));
     const centre=box.getCenter(new T.Vector3());
     // Exact proper quarter-turn about CAD Y lays the existing cut strip beside
     // the printer. This is a rigid stock transfer, not a centreline/shape solve.
     const turn=new T.Matrix4().set(0,0,1,0,0,1,0,0,-1,0,0,0,0,0,0,1);
     if(floor.parent!==viewer.scene)throw Error('Display support plane retired');floor.updateWorldMatrix(true,false);
     const rootInverse=viewer.printer.matrixWorld.clone().invert(),floorPoint=new T.Vector3().setFromMatrixPosition(floor.matrixWorld).applyMatrix4(rootInverse),floorNormal=new T.Vector3(0,0,1).applyMatrix3(new T.Matrix3().getNormalMatrix(floor.matrixWorld)).applyMatrix3(new T.Matrix3().setFromMatrix4(viewer.printer.matrixWorld).transpose()).normalize();
     if(floorNormal.z===0)throw Error('Current physical printer frame cannot use this horizontal removed-stock placement');
     let support=Infinity;for(let j=0;j<r.part.vertices.length;j++)support=Math.min(support,v.fromArray(r.positions,j*3).applyMatrix4(frame).sub(centre).applyMatrix4(turn).dot(floorNormal));
     const placement=new T.Vector3(d.storeXYMM[0]*.001,d.storeXYMM[1]*.001,0);placement.z=(floorPoint.dot(floorNormal)-support-floorNormal.x*placement.x-floorNormal.y*placement.y)/floorNormal.z;
     const local=frame.clone().invert().multiply(new T.Matrix4().makeTranslation(...placement.toArray())).multiply(turn).multiply(new T.Matrix4().makeTranslation(...centre.clone().negate().toArray())).multiply(frame),normal=new T.Matrix3().getNormalMatrix(local);
     for(let j=0;j<r.part.vertices.length;j++){const k=r.part.vertices[j]*3;v.fromArray(r.positions,j*3).applyMatrix4(local).toArray(r.pa,k);v.fromArray(r.normals,j*3).applyMatrix3(normal).normalize().toArray(r.na,k);}
     r.p.needsUpdate=r.n.needsUpdate=true;r.outputP=r.p.version;r.outputN=r.n.version;r.frame=key;r.g.computeBoundingBox();r.g.computeBoundingSphere();
     r.receipt={id:d.id,priorCutStepID:d.cutStep,priorCutLineID:d.cutLine,sourceOwner:d.id==='box4'?'Box4Close277 phase1':'Crossflow13 newTrimOffcut',firstIndex:r.part.first,indexCount:r.part.count,vertices:r.part.vertices.slice(),fullOriginalStockMM:100,attachedStripMM:r.part.stripMM,detachedStockMM:r.part.offcutMM,storeCADMM:placement.toArray().map(x=>x*1000),actualFloorPointCADMM:floorPoint.toArray().map(x=>x*1000),localRigidMatrix:local.toArray(),qualification:'Existing detached trim only, source cut predates this upgrade. Authored removed-stock placement beside the printer at the actual display floor, not a new cut,OEM location,static stability,elastic bend or measured force. Attached/lock/passage vertices and all indices/draw/groups are unchanged.'};
    }
    receipts.push(r.receipt);
   }
   api.receipt=receipts;
  },
  retire(){if(!active)return;active=false;if(viewer.gen2Runtime===runtime)for(const r of records.values())restore(r);records.clear();if(owners.get(viewer)===api)owners.delete(viewer);if(runtime.retainedTieScraps===api)delete runtime.retainedTieScraps;}
 };
 return api;
}
export function followGen2RetainedTieScraps(viewer){
 const runtime=viewer.gen2Runtime;if(!runtime?.active||viewer.disposed)return;
 let api=owners.get(viewer);if(!api){if(viewer.state?.flow!=='upgrade'||FLOWS[viewer.state.flow]?.manualID!==2435)return;api=create(viewer,runtime);owners.set(viewer,api);runtime.retainedTieScraps=api;}api.follow();
}
export function retireGen2RetainedTieScraps(viewer,runtime){if(viewer.gen2Runtime===runtime)owners.get(viewer)?.retire();}

// SPDX-License-Identifier: MIT
// Independent full-stock NTC reference. CAD-derived support/port datums are not
// physical specimen measurements or an OEM cut-length/fit specification.
import * as T from 'three';
import {createClipLeadMotion} from './upgrade-clip-ntc.js';
import {canWriteLoadedCurvedPort} from '../loaded-curved-port.js';
import {writeLayeredGeometry} from '../loaded-layered-geometry.js';
import {MaterialPolyline,CurvedTermination} from '../loaded-material-curve.js';
import {loadedCurvedAssets} from '../loaded-curved-assets.js';
import {createPairedNtcRoutes,ntcHookCenter} from './ntc-paired-route.js';
import {clikMateMotion} from '../clik-mate-plug.js';

const V=a=>new T.Vector3(...a),names=['position','normal','uv'];
export function createPairedNtcWriter(viewer){
 const id='lbNtcLead',e=viewer.fasteners.entities.get(id),mesh=e?.mesh,g=e?.geometry,update=e?.update;
 if(!e?.loadedCurved||mesh?.geometry!==g||!canWriteLoadedCurvedPort(e))throw Error('Current complete NTC source owner required');
 e.lastKey='';update.call(e,1,1,1);
 const r=e.loadedCurved,definition=e.definition,poses=e.poses,posePoints=poses.map(p=>p.points.slice()),poseNumbers=posePoints.flatMap(a=>a.flatMap(p=>p.toArray()));
 const storage=Object.fromEntries(names.filter(k=>g.attributes[k]).map(k=>[k,{attribute:g.attributes[k],array:g.attributes[k].array}])),index=g.index,indices=index.array;
 const sourceFrame=r.nativeFrameMM.clone(),inverse=sourceFrame.clone().invert(),cfg=loadedCurvedAssets().stocks[id],stocks=r.stockMM.slice(),radii=r.radiiMM.slice(),slots=r.slots.slice(),paths=r.sourcePaths.slice(),pointRefs=paths.map(p=>p.points.slice()),sourceNumbers=pointRefs.flatMap(a=>a.flatMap(p=>p.toArray()));
 const sources=paths.map((p,w)=>new CurvedTermination(new MaterialPolyline(p.points.map(p=>p.clone())),stocks[w],sourceFrame,slots[w],r.curves[w].prefixMM,cfg.bankHandleFraction,cfg.bankTurnRadians[w],cfg.bankDirectionNative));
 const per=(r.layout.samples+1)*(r.layout.sides+1),seeds=sources.map((_,w)=>new T.Vector3().fromBufferAttribute(storage.normal.attribute,w*per));
 const rigidRanges=r.layout.layouts.map((l,w)=>[l.frame,w+1<r.layout.layouts.length?r.layout.layouts[w+1].inner:r.layout.housingOffset]);rigidRanges.push([r.layout.housingOffset,storage.position.attribute.count]);
 const buffers=Object.fromEntries(Object.entries(storage).map(([k,s])=>[k,rigidRanges.map(([a,b])=>new s.array.constructor((b-a)*s.attribute.itemSize))]));
 const withdrawMM=definition.withdraw;if(withdrawMM!==8)throw Error('Known complete native NTC axial-reference withdrawal required');const heldFrame=sourceFrame.clone();heldFrame.elements[13]-=withdrawMM;
 let clipMotion=null,active=true,enabled=false,cache=null,report=null,lastNativeReceipt=null,solves=0,hits=0;
 function owns(){return active&&!viewer.disposed&&viewer.fasteners.entities.get(id)===e&&e.mesh===mesh&&e.geometry===g&&mesh.geometry===g&&e.loadedCurved?.layout===r.layout&&e.update===update&&g.index===index&&index.array===indices&&names.every(k=>!storage[k]?!g.attributes[k]:g.attributes[k]===storage[k].attribute&&g.attributes[k].array===storage[k].array)&&canWriteLoadedCurvedPort(e);}
 function sourceMatches(){const live=e.loadedCurved;let n=0;return e.definition===definition&&Object.is(definition.withdraw,withdrawMM)&&e.poses===poses&&poses.every((p,w)=>p.points.length===posePoints[w].length&&p.points.every((q,j)=>q===posePoints[w][j]&&q.toArray().every(x=>Object.is(x,poseNumbers[n++]))))&&live.layout===r.layout&&live.stockMM.every((x,w)=>Object.is(x,stocks[w]))&&live.radiiMM.every((x,w)=>Object.is(x,radii[w]))&&live.slots.every((x,w)=>Object.is(x,slots[w]));}
 function clear(){if(e.gen2NtcMaterial===report)delete e.gen2NtcMaterial;report=null;cache=null;clipMotion=null;lastNativeReceipt=null;}
 function restore(){clear();if(owns()){const q=mesh.userData.flexState;e.lastKey='';if(q)update.call(e,q.from,q.to,q.t);}}
 return {e,mesh,geometry:g,resources:[],get active(){return active;},get stats(){return{solves,hits,cacheEntries:cache?1:0};},
  motionGuide(from,to){const points=Array.from({length:65},(_,i)=>{const a=clikMateMotion(from,to,i/64).amount;if(from<0||to<0)return ntcHookCenter(T.MathUtils.clamp(-a,0,1));const physical=Math.max(.55,Math.min(1,a)),j=Math.max(1,poses.findIndex(p=>p.at>=physical)),left=poses[j-1],right=poses[j],u=(physical-left.at)/(right.at-left.at),end=left.points.at(-1).clone().lerp(right.points.at(-1),u),delta=end.sub(poses.at(-1).points.at(-1)),M=new T.Matrix4().makeTranslation(...delta.toArray());return sources[0].getPointAt(1).add(sources[1].getPointAt(1)).multiplyScalar(.5).applyMatrix4(M);});return points.filter((p,i)=>i===0||!p.equals(points[i-1]));},
  enable(on){if(!on){enabled=false;restore();return;}if(!owns())throw Error('NTC source owner changed');enabled=true;},
  write(clearance=0){
   if(!enabled)return false;if(!owns()||!sourceMatches())throw Error('NTC source identity/storage or scalar inputs changed');
   const q=mesh.userData.flexState;if(!Number.isFinite(q?.amount))throw Error('Finite actual NTC source clock required');
   const live=e.loadedCurved,frame=q.amount>=.55?live.nativeFrameMM.clone():heldFrame.clone();if(!frame||!frame.elements.every(Number.isFinite))throw Error('Actual current NTC terminal frame required');
   const release=T.MathUtils.clamp(-q.amount,0,1),freeFraction=T.MathUtils.clamp((sourceFrame.elements[13]-frame.elements[13])/withdrawMM,0,1),key=[...frame.elements,release,freeFraction,clearance];
   const bodyDelta=frame.clone().multiply(live.nativeFrameMM.clone().invert()),bodyMove=new T.Vector3().setFromMatrixPosition(bodyDelta);for(const k of[0,1,2,4,5,6,8,9,10])if(bodyDelta.elements[k]!==([0,5,10].includes(k)?1:0))throw Error('NTC source orientation changed');
   if(clearance && release!==1)throw Error('Unhook the NTC leads before removing 857');
   if(live!==lastNativeReceipt){for(const[k,s]of Object.entries(storage))for(let j=0;j<rigidRanges.length;j++)buffers[k][j].set(s.array.subarray(rigidRanges[j][0]*s.attribute.itemSize,rigidRanges[j][1]*s.attribute.itemSize));lastNativeReceipt=live;}
   let built;
   if(cache&&key.every((x,j)=>Object.is(x,cache.key[j]))){storage.position.array.set(cache.position);storage.normal.array.set(cache.normal);built=cache.built;hits++;}
   else{
    const route=()=>createPairedNtcRoutes({sources,stocks,terminalPoseMM:frame.clone().multiply(inverse),release,freeFraction});
    if(clearance){
     clipMotion??=createClipLeadMotion(route());
     built=clipMotion(clearance);
    }else built=route();
    writeLayeredGeometry(r.layout,{curves:built.curves,radii,seeds,nativeFrame:frame,slots,contactAngle:live.contact.angleRadians,contactAngles:live.contact.rows.map(x=>x.angleRadians)});
    cache={key,position:storage.position.array.slice(),normal:storage.normal.array.slice(),built};solves++;
   }
   if(clearance)frame.premultiply(built.pose);
   // These complete terminals/leaves belong to the live loaded source writer.
   // Complete rigid parts move together by the actual axial held-reference
   // frame plus the free plug's common rigid motion during clip removal.
   for(const[k,s]of Object.entries(storage))for(let j=0;j<rigidRanges.length;j++){const a=buffers[k][j],start=rigidRanges[j][0]*s.attribute.itemSize;if(k==='position'&&(bodyMove.x!==0||bodyMove.y!==0||bodyMove.z!==0)){for(let i=0;i<a.length;i+=3){s.array[start+i]=a[i]+bodyMove.x*.001;s.array[start+i+1]=a[i+1]+bodyMove.y*.001;s.array[start+i+2]=a[i+2]+bodyMove.z*.001;}}else s.array.set(a,start);}
   if(clearance){
    const p=new T.Vector3();
    for(const [lo,hi] of rigidRanges)for(let i=lo*3;i<hi*3;i+=3){
     p.fromArray(storage.position.array,i).multiplyScalar(1000).applyMatrix4(built.pose).multiplyScalar(.001).toArray(storage.position.array,i);
     p.fromArray(storage.normal.array,i).transformDirection(built.pose).toArray(storage.normal.array,i);
    }
   }
   if(clearance)bodyMove.setFromMatrixPosition(frame).sub(new T.Vector3().setFromMatrixPosition(live.nativeFrameMM));
   storage.position.attribute.needsUpdate=storage.normal.attribute.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
   e.gen2NtcMaterial=report={sourceSteps:[1111073,1111108],sourceLines:[1111673,1111765],amount:q.amount,stockMM:stocks.slice(),measuredMM:built.curves.map(c=>c.measuredMM),radiusMM:radii.slice(),frameMM:frame.clone(),fullFaces:index.count/3,curves:built.curves,guidePoints:built.guidePoints,sourceSupport:'Same complete left857hook; independently authored free-stock allocation and native806 +Y exit. No OEM stock/force/continuous-fit claim.',sourceFrameMM:sourceFrame.clone(),ordinaryFrameMM:live.nativeFrameMM.clone(),axialWithdrawMM:sourceFrame.elements[13]-frame.elements[13],bodyTranslationFromOrdinaryMM:bodyMove.toArray(),currentEndMM:built.curves.map(c=>c.getPointAt(1).toArray()),stripPointsMM:built.curves.map((c,w)=>c.getPointAt((stocks[w]-1.7)/stocks[w]).toArray()),remaining:'Finite whole-surface and actual callback qualification only; no continuous/manufacturing or new-heater-cohort claim.'};
   return report;
  },
  retire(){if(!active)return;const clean=owns(),q=mesh.userData.flexState;enabled=false;active=false;clear();if(clean&&q){e.lastKey='';update.call(e,q.from,q.to,q.t);}}
 };
}

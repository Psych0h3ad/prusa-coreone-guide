// SPDX-License-Identifier: MIT
// Authored finite cable-handling reference for actual2454/1130545 line1130615.
// The complete native fan housing and both thumbscrews remain rigid and unchanged.
import {createKitFanExit} from './kit-fan-exit.js';
import * as T from 'three';
import {FLOWS} from '../data.js';
const SOURCE=[{"vertices":270,"positionFNV":502427123,"normalFNV":1741783581,"indexFNV":4001715599,"kind":"sleeve","x0":19.999999552965164,"end":26.491275057196617,"sourceP":"48868a0f3ab5dc1c137ed6ddc6f8572618d8b4ee2b7475409ed86f005c04e6ad","sourceN":"a1770fbdcbb1174c9f739f6ef6471a64476c83278751a1a5747aefb9f5b07cbe","sourceI":"dedff03c464258ab6f50b68f841c29480ddb1af77cff690b57359517c1fc07ea"},{"vertices":404,"positionFNV":1894147009,"normalFNV":2501501325,"indexFNV":3367192886,"kind":"wire","x0":19.999999552965164,"end":26.491275057196617,"sourceP":"07febe13a667696515ecbaf6d8199739f6267c36583ab6b57a43d9540c009a0e","sourceN":"12353a2a21731cecb6adf4c1ab20ca6ba2f8b34ae3082eec69ba9848c4977038","sourceI":"ea38d028cbccfb24363b64bcef201cbbe25344950fe954c63b2a82af759ebcd4","y":-11.998382396996021,"z":4.640000022947788},{"vertices":420,"positionFNV":720258122,"normalFNV":1188770341,"indexFNV":2741902969,"kind":"wire","x0":19.999999552965164,"end":26.491275057196617,"sourceP":"ac05e7b643dac72d6d85c47e2a7241d909721a28bbe8c5e34edddc09b838fc15","sourceN":"9528c73242f5067050c4c4a76f45849120ead24ca595134d76caa5bd3bb98aad","sourceI":"263be61bc4fd5572d466692482a15393e0d570229e45fa50ee21972a48931d92","y":-10.336745530366898,"z":4.640000022947788}];
const X=new T.Vector3(1,0,0),N=new T.Vector3(0,Math.SQRT1_2,-Math.SQRT1_2),A=X.clone().cross(N),alias='gen2KitFanCable';
const smooth=x=>(x=T.MathUtils.clamp(x,0,1))*x*(3-2*x);
function digest(a){let h=2166136261;for(const x of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^x,16777619);return h>>>0;}
// Full source triangles are partitioned, never discarded. This only refines the
// two source straight cylinders so a finite curved surface can be represented.
function refine(g,source){
 const p=g.attributes.position.array,n=g.attributes.normal.array,ids=g.index.array,vertices=[],normals=[],faces=[];
 const cuts=[source.x0,...Array.from({length:25},(_,i)=>source.x0+(source.end-source.x0)*(i+1)/26),source.end];
 const mix=(a,b,t)=>({p:a.p.map((x,i)=>x+(b.p[i]-x)*t),n:a.n.map((x,i)=>x+(b.n[i]-x)*t)});
 function clip(poly,x,above){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=above?a.p[0]>=x:a.p[0]<=x,ib=above?b.p[0]>=x:b.p[0]<=x;if(ia)out.push(a);if(ia!==ib)out.push(mix(a,b,(x-a.p[0])/(b.p[0]-a.p[0])));}return out;}
 for(let f=0;f<ids.length;f+=3){const tri=Array.from(ids.subarray(f,f+3),i=>({p:Array.from(p.subarray(i*3,i*3+3),v=>v*1000),n:Array.from(n.subarray(i*3,i*3+3))}));let pending=tri;
  for(const cut of [...cuts,Infinity]){const lower=cut===Infinity?pending:clip(pending,cut,false);if(lower.length>=3)for(let i=1;i<lower.length-1;i++){const tri=[lower[0],lower[i],lower[i+1]],a=new T.Vector3(...tri[1].p).sub(new T.Vector3(...tri[0].p)),b=new T.Vector3(...tri[2].p).sub(new T.Vector3(...tri[0].p));if(a.cross(b).lengthSq()===0)continue;for(const v of tri){vertices.push(...v.p);normals.push(...v.n);faces.push(f/3);}}if(cut!==Infinity)pending=clip(pending,cut,true);}
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices.length),3).setUsage(T.DynamicDrawUsage));geometry.setAttribute('normal',new T.BufferAttribute(new Float32Array(normals.length),3).setUsage(T.DynamicDrawUsage));geometry.setIndex(Array.from({length:vertices.length/3},(_,i)=>i));
 return{geometry,P:vertices,N:normals,sourceFaces:faces};
}
function section(s,theta,length,radius){
 const arc=radius*theta,straight=length-2*arc,c=Math.cos(theta),n=Math.sin(theta);
 if(s<=arc){const q=s/radius;return{x:radius*Math.sin(q),h:radius*(1-Math.cos(q)),angle:q,k:1/radius};}
 if(s<=arc+straight){const u=s-arc;return{x:radius*n+u*c,h:radius*(1-c)+u*n,angle:theta,k:0};}
 const q=theta-(s-arc-straight)/radius;return{x:radius*n+straight*c+radius*(n-Math.sin(q)),h:radius*(1-c)+straight*n+radius*(Math.cos(q)-c),angle:q,k:-1/radius};
}
export function createKitHotendFanRouting(viewer){
 const native=viewer.director.resolve([791]),rows=[];let active=true,last=-1;
 for(const source of SOURCE){const matches=native.filter(m=>m.geometry.attributes.position.count===source.vertices&&digest(m.geometry.attributes.position.array)===source.positionFNV&&digest(m.geometry.attributes.normal.array)===source.normalFNV&&digest(m.geometry.index.array)===source.indexFNV);if(matches.length!==1)throw Error('Exact native791 cable member required');const mesh=matches[0],original=mesh.geometry;
  if(mesh.userData.component!==undefined)throw Error('Native791 cable already has a component owner');mesh.userData.component=alias;
  const refined=source.kind==='sleeve'?{geometry:original.clone(),P:Array.from(original.attributes.position.array,v=>v*1000),N:Array.from(original.attributes.normal.array),sourceFaces:null}:refine(original,source),geometry=refined.geometry;
  const map=viewer.preparationGeometries;if(!(map instanceof Map))throw Error('Current central geometry collector required');const listener=()=>{geometry.removeEventListener('dispose',listener);map.delete(geometry);};geometry.addEventListener('dispose',listener);map.set(geometry,listener);
  rows.push({source,mesh,original,...refined});
 }
 const length=SOURCE[0].end-SOURCE[0].x0,radius=(length-Math.sqrt(3.5**2+3.5**2))/(Math.PI-2);
 if(!(radius>.5))throw Error('Positive complete .5mm conductor bend required');
 const leadExit=createKitFanExit(viewer,rows,section);
 function write(amount){
  if(!active||viewer.disposed)return false;if(amount===last)return true;
  const theta=Math.PI/2*smooth(amount),end=section(length,theta,length,radius),delta=X.clone().multiplyScalar(end.x-length).addScaledVector(N,end.h),q=new T.Quaternion(),p=new T.Vector3(),normal=new T.Vector3(),offset=new T.Vector3();
  for(const row of rows){const{mesh,geometry,original,P,source}=row;
   if(mesh.geometry!==original&&mesh.geometry!==geometry)throw Error('Native791 cable geometry owner changed');
   if(amount===0){mesh.geometry=original;continue;}
   mesh.geometry=geometry;const position=geometry.attributes.position,normals=geometry.attributes.normal;
   for(let i=0;i<P.length;i+=3){p.fromArray(P,i);normal.fromArray(row.N,i);
    if(source.kind==='sleeve'||p.x>=source.end){p.add(delta);}
    else if(p.x>source.x0){const f=section(p.x-source.x0,theta,length,radius);q.setFromAxisAngle(A,f.angle);offset.set(0,p.y-source.y,p.z-source.z);const scale=1-f.k*offset.dot(N);if(!(scale>0))throw Error('Native cable section folded');p.set(source.x0+f.x,source.y,source.z).addScaledVector(N,f.h).add(offset.applyQuaternion(q));normal.x/=scale;normal.applyQuaternion(q).normalize();}
    position.setXYZ(i/3,p.x*.001,p.y*.001,p.z*.001);normals.setXYZ(i/3,normal.x,normal.y,normal.z);
   }
   position.needsUpdate=normals.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
  last=amount;api.receipt={amount,theta,freeStockMM:length,freeRadiusMM:.5,bendRadiusMM:radius,endShiftLocalMM:delta.toArray(),targetTransverseLocalMM:[0,3.5,-3.5],fullSourceMembers:3,rootPlaneLocalMM:SOURCE[0].x0,sourceLine:1130615,qualification:'Authored source-supported flexible cable handling; no OEM force/material-fit claim. Original native cable geometry is retained and restored.'};return true;
 }
 const api={rows,receipt:null,follow(){if(!active||viewer.disposed)return false;const state=viewer.state,step=FLOWS[state.flow]?.steps[state.index],kit=state.flow==='build'&&FLOWS.build.manualID===2454&&state.edition==='core-one-plus-gen2';let amount=0;
  if(kit&&state.comparison!=='before'){const here=FLOWS.build.steps.findIndex(s=>s.officialId===1130545);if(state.index>here||state.explore)amount=1;else if(step?.officialId===1130545){const actors=viewer.sceneActors,at=actors.findIndex(a=>a.gen2KitFanRoute);if(at<0)throw Error('Source-bound fan cable action required');amount=T.MathUtils.clamp(viewer.operationProgress*actors.length-at,0,1);}}
  const ok=write(amount);leadExit.follow(kit,state,step,api.receipt);return ok;},retire(){if(!active)return;leadExit.retire();for(const r of rows){if(r.mesh.geometry===r.geometry)r.mesh.geometry=r.original;if(r.mesh.userData.component===alias)delete r.mesh.userData.component;}active=false;last=-1;},get active(){return active&&!viewer.disposed;}};
 return api;
}

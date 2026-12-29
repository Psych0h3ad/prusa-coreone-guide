import {registerBedCoverPoses} from './bed-cover-model.js';
import * as THREE from 'three';
import {CAD_TRANSPORT} from './core-cad-transfer.js';
import {CAD_SURFACE_READY as READY} from './cad-surface-ready-binding.js';
import {decodeSurfacePack} from './surface-pack.js';
import {createSurfacePool} from './surface-pool.js';
import {requestAssetBuffer} from './asset-request.js';
const pause=()=>new Promise(resolve=>setTimeout(resolve,0));
async function readManifest(signal,onRetry){
 const buffer=await requestAssetBuffer(READY.manifestURL,{signal,onRetry,fetcher:globalThis.fetch});
 if(globalThis.crypto?.subtle){const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),hash=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');if(hash!==READY.manifestSHA256)throw Error('Prepared CAD surface index checksum mismatch');}
 const data=JSON.parse(new TextDecoder().decode(buffer));
 if(data.format!=='PCADSUR1'||data.nativeCADSHA256!==READY.nativeCADSHA256||data.nativeCADSHA256!==CAD_TRANSPORT.sha256||data.meshes.length!==READY.parts)throw Error('Prepared CAD surfaces do not match this source model');
 return data.meshes;
}
function readPart(pool,spec){
 return pool.read(spec.preparedURL,{rawURL:spec.rawURL,decodedBytes:spec.decodedBytes,sha256:spec.sha256});
}
// During cable preparation, open the same workers used by the main pass.
// Only a bounded prefix is allowed before CAD transforms can be validated.
// No meshes are modified until all checks below pass.
export function beginSurfaceRead(signal){
 if(typeof Worker!=='function'||!signal||signal.aborted||globalThis.navigator?.connection?.saveData)return;
 const warm={jobs:new Map()};
 warm.close=()=>{
  signal.removeEventListener('abort',warm.close);
  warm.pool?.dispose();
  warm.jobs.clear();
 };
 signal.addEventListener('abort',warm.close,{once:true});
 warm.manifest=readManifest(signal,s=>warm.retry?.(s)).then(specs=>{
  if(signal.aborted)return;
  warm.pool=createSurfacePool({overlapSmall:true,onRetry:s=>warm.retry?.(s),onActivity:s=>warm.activity?.(s)});
  const budget=warm.pool.stats.limit===1?3:16;
  let bytes=0;
  for(const spec of specs){
   bytes+=spec.decodedBytes;
   if(bytes>budget*1024*1024)break;
   const job=readPart(warm.pool,spec);
   // Registration can follow an early failure. Keep the original rejection
   // for the normal load error and retry UI without an unhandled rejection.
   job.catch(()=>{});
   warm.jobs.set(spec,job);
  }
  return specs;
 });
 warm.manifest.catch(()=>{});
 return warm;
}
export async function restoreCADSurfaces(meshes,{onProgress=()=>{},isCurrent=()=>true,onPool=()=>{},onActivity=()=>{},signal,onRetry,warm}={}){
 if(!isCurrent())return false;
 if(warm){warm.retry=onRetry;warm.activity=onActivity;}
 const specs=await (warm?.manifest??readManifest(signal,onRetry));if(!isCurrent()||signal?.aborted)return false;
 const jobs=specs.map(spec=>{
  const source=meshes.find(m=>m.userData.cadIndex===spec.cadIndex),targets=meshes.filter(m=>spec.cadIndices.includes(m.userData.cadIndex));
  if(!source||targets.length!==spec.cadIndices.length)throw Error('Missing source CAD surface');source.updateMatrix();
  if(!source.matrix.elements.every((x,i)=>x===spec.sourceMatrix[i]))throw Error('Prepared CAD surface source frame mismatch');
  return {spec,source,targets,geometry:null};
 });
 let pool,tasks=[],prepared=0,adopted=false;
 const undo=[];const current=()=>{if(!isCurrent())throw new DOMException('Preparation stopped','AbortError');};
 try{
  onProgress({done:0,total:specs.length});await pause();current();
  pool=warm?.pool??createSurfacePool({onActivity,onRetry,overlapSmall:true});onPool(pool);current();
  tasks=jobs.map(async job=>{
   current();const spec=job.spec,buffer=await (warm?.jobs.get(spec)??readPart(pool,spec));current();
   const {positions,normals,solidRanges}=decodeSurfacePack(buffer,spec),g=new THREE.BufferGeometry();job.geometry=g;
   g.setAttribute('position',new THREE.BufferAttribute(positions,3));g.setAttribute('normal',new THREE.BufferAttribute(normals,3));g.userData.cadSolidRanges=solidRanges;
   prepared++;if(prepared<specs.length)onProgress({done:prepared,total:specs.length,name:spec.sourcePart});
   await pause();current();
  });
  await Promise.all(tasks);current();
  // No pending geometry is attached to the Viewer before the entire verified
  // batch is ready. Viewer close cannot dispose half a batch while it decodes.
  for(const {spec,source}of jobs){source.updateMatrix();if(!source.matrix.elements.every((x,i)=>x===spec.sourceMatrix[i]))throw Error('CAD surface frame changed during preparation');}
  for(const {spec,targets,geometry}of jobs)for(const mesh of targets){
   undo.push({mesh,geometry:mesh.geometry,sourceGeometry:Object.getOwnPropertyDescriptor(mesh.userData,'sourceGeometry'),surfaceSource:Object.getOwnPropertyDescriptor(mesh.userData,'surfaceSource')});
   mesh.userData.sourceGeometry??=mesh.geometry;mesh.geometry=geometry;mesh.userData.surfaceSource=spec.source;
  }
  registerBedCoverPoses(meshes);adopted=true;onProgress({done:specs.length,total:specs.length});return true;
 }catch(error){
  pool?.dispose();await Promise.allSettled(tasks);
  if(!adopted){for(const r of undo.reverse()){r.mesh.geometry=r.geometry;for(const key of['sourceGeometry','surfaceSource']){if(r[key])Object.defineProperty(r.mesh.userData,key,r[key]);else delete r.mesh.userData[key];}}for(const j of jobs)j.geometry?.dispose();}
  if(!isCurrent()&&error.name==='AbortError')return false;
  throw error;
 }finally{pool?.dispose();warm?.close();onPool(null);}
}

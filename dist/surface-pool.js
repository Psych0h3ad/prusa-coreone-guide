// SPDX-License-Identifier: MIT
import {readSurfaceBuffer} from './surface-transfer.js';
export function surfaceConcurrency(){
 const cores=Number(globalThis.navigator?.hardwareConcurrency)||2,memory=Number(globalThis.navigator?.deviceMemory),coarse=globalThis.matchMedia?.('(pointer:coarse)').matches;
 return coarse||memory>0&&memory<=4||cores<4?1:2;
}
export function createSurfacePool({concurrency=surfaceConcurrency(),onActivity=()=>{},onRetry,overlapSmall=false}={}){
 const limit=Math.max(1,Math.min(2,Math.floor(concurrency)||1)),queue=[],slots=Array.from({length:limit},()=>({worker:null,job:null,ahead:null,failed:false}));let closed=false,sequence=0,completed=0,decodedBytes=0;
 const stats=()=>({
  active:slots.filter(s=>s.job).length,limit,
  workerActive:slots.filter(s=>s.job&&s.worker).length,workers:slots.filter(s=>s.worker).length,
  inFlight:slots.reduce((n,s)=>n+(s.ahead?2:s.job?1:0),0),queued:queue.length,completed,decodedBytes,closed
 });
 const notify=()=>{try{onActivity(stats());}catch{}};
 function settle(slot,job,error,buffer){
  if(closed)return;
  // Replies can arrive in either order. Retain the unfinished job in the slot.
  if(job===slot.job)slot.job=slot.ahead;
  slot.ahead=null;job.controller=null;
  if(error)job.reject(error);
  else{completed++;decodedBytes+=buffer.byteLength;job.resolve(buffer);}
  notify();pump();
 }
 function fallback(slot){
  slot.worker?.terminate();slot.worker=null;slot.failed=true;
  if(slot.ahead){queue.unshift(slot.ahead);slot.ahead=null;}
  const job=slot.job;
  if(closed||!job)return;
  job.controller=new AbortController();
  readSurfaceBuffer(job.url,job.options,job.controller.signal,onRetry).then(
   buffer=>settle(slot,job,null,buffer),error=>settle(slot,job,error)
  );
 }
 function worker(slot,job){
  if(slot.failed||typeof Worker!=='function')return false;
  try{
   if(!slot.worker){
    const w=new Worker(new URL('./surface-worker.js?v=guide-d032753a2dbca6',import.meta.url),{type:'module'});slot.worker=w;
    w.onmessage=({data})=>{
     if(closed||w!==slot.worker)return;
     const job=data.id===slot.job?.id?slot.job:slot.ahead;
     if(!job||data.id!==job.id)return;
     if(data.retry){onRetry?.(data.retry);return;}
     if(data.error)settle(slot,job,Object.assign(new Error(data.error.message),{name:data.error.name}));
     else if(data.buffer instanceof ArrayBuffer)settle(slot,job,null,data.buffer);
     else settle(slot,job,new Error('Invalid surface worker response'));
    };
    w.onerror=event=>{event.preventDefault?.();if(w!==slot.worker)return;fallback(slot);notify();};
   }
   slot.worker.postMessage({id:job.id,url:job.url,options:job.options});return true;
  }catch{return false;}
 }
 // Keep at most two jobs on each worker. With two workers, only
 // overlap small pairs (at most 1 MiB extra per worker).
 const small=job=>job.options.decodedBytes>0&&job.options.decodedBytes<=1024*1024;
 function pump(){
  if(closed)return;
  for(const slot of slots){
   if(!slot.job&&queue.length){
    slot.job=queue.shift();
    if(!worker(slot,slot.job))fallback(slot);
   }
   if(overlapSmall&&slot.worker&&slot.job&&!slot.ahead&&queue.length&&
      (limit===1?small(slot.job)||small(queue[0]):small(slot.job)&&small(queue[0]))){
    slot.ahead=queue.shift();
    if(!worker(slot,slot.ahead))fallback(slot);
   }
  }
  notify();
 }
 return{
  read(url,options={}){if(closed)return Promise.reject(new DOMException('Preparation stopped','AbortError'));return new Promise((resolve,reject)=>{queue.push({id:++sequence,url:String(url),options,resolve,reject});pump();});},
  get stats(){return stats();},
  dispose(){
   if(closed)return;
   closed=true;
   const error=new DOMException('Preparation stopped','AbortError');
   for(const job of queue.splice(0))job.reject(error);
   for(const slot of slots){
    slot.worker?.terminate();slot.worker=null;
    slot.job?.controller?.abort();slot.job?.reject(error);slot.ahead?.reject(error);
    slot.job=slot.ahead=null;
   }
   notify();
  }
 };
}

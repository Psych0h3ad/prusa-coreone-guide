// SPDX-License-Identifier: MIT
// The Pages build fills this table from the verified distribution files.
// A source checkout and browsers without streaming gzip use the original URLs.
const packs={};
const base=new URL('.',import.meta.url);
function localPath(url){
 const target=new URL(url,globalThis.document?.baseURI??base);
 if(target.origin!==base.origin||!target.pathname.startsWith(base.pathname))return;
 return decodeURIComponent(target.pathname.slice(base.pathname.length));
}
function lookup(url){
 if(typeof DecompressionStream!=='function'||!globalThis.crypto?.subtle)return;
 const path=localPath(url);
 if(!path||path==='metadata')return;
 return Object.hasOwn(packs,path)?packs[path]:undefined;
}
async function unpack([digest,size],signal){
 const url=new URL('assets/transfer/'+digest+'.gz',base);
 const response=await fetch(url,{signal});
 if(!response.ok||!response.body)throw Error('Compressed file unavailable');
 const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
 const buffer=await new Response(stream).arrayBuffer();
 if(buffer.byteLength!==size)throw Error('Incomplete geometry');
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
 if(bytes.some((b,i)=>b!==parseInt(digest.slice(2*i,2*i+2),16)))throw Error('Geometry hash mismatch');
 return buffer;
}
// Only after the user opens the model. Stage order follows the shared assembly
// pipeline. Missing packs and variant-specific parts stay on demand.
const stages=[
 /^nextruder\/printhead-cover-left/, /^nextruder\/printhead-cover-rear/,
 /^nextruder\/loveboard-mount-r2-assembled/, /^sensor\/M3x10-cap/,
 /^nextruder\/print-fan-m3x20/, /^sensor\/M3nS/,
 /^upgrade\/(?!.*VENT_BLOCK)/, /^hardware\/M3x1[02]rT/,
 /^door\/(?:magnet20|m3x5rt|hinge-pin)/, /^(?:molex|j13)\//,
 /^nextruder\/(?:main-plate-R2|PG-assembly-adapter)/, /^hotend\//,
 /^nextruder\/sensor-holder/, /^corexy\/(?:left-|xy-idler-)/,
 /^xy-mount\/assembly-multi-tool-r2/, /^sensor\/(?:M3-washer|M3x8-cap|IR-\d)/,
 /^sensor\/old-/, /^sensor\/M3x10-button/, /^nextruder\/ptfe-motion-centers/,
 /^nextruder\/(?:m5-4-|bowden-bend-r1\.stl)/
];
let current;
export function prepareHardware(){
 const noop=()=>{};
 if(current||!Object.keys(packs).length||typeof DecompressionStream!=='function'||
    !globalThis.crypto?.subtle||globalThis.navigator?.connection?.saveData)return noop;
 const pending=new Map(),owner=new AbortController(),queue=[];
 for(const [path,entry] of Object.entries(packs)){
  if(!path.startsWith('assets/'))continue;
  const rank=stages.findIndex(re=>re.test(path.slice(7)));
  if(rank>=0)queue.push({rank,entry});
 }
 queue.sort((a,b)=>a.rank-b.rank);
 // Reserve the decoded size, including active requests. Claiming a buffer
 // transfers ownership to its parser. No retained copies or shared mutable views.
 const limit=(globalThis.navigator?.deviceMemory<=4?8:12)*1024*1024;
 let reserved=0,active=0;
 function pump(){
  while(!owner.signal.aborted&&active<3&&queue.length){
   const {entry}=queue[0],size=entry[1];
   if(size>limit){queue.shift();continue;}
   if(reserved+size>limit)return;
   queue.shift();reserved+=size;active++;
   pending.set(entry,unpack(entry,owner.signal).catch(()=>null).finally(()=>{active--;pump();}));
  }
 }
 current=entry=>{
  const job=pending.get(entry);
  if(job){pending.delete(entry);reserved-=entry[1];}
  else{
   const index=queue.findIndex(row=>row.entry===entry);
   if(index<0)return;
   queue.splice(index,1);
  }
  pump();
  return job;
 };
 pump();
 return ()=>{
  if(owner.signal.aborted)return;
  current=undefined;queue.length=0;pending.clear();owner.abort();
 };
}
// One extra attempt for transient transport errors. Requests already using a
// custom loader retain its own retry policy and cancellation.
async function readAsset(url,type,signal){
 for(let attempt=0;attempt<2;attempt++){
  signal?.throwIfAborted();
  let response;
  try{
   response=await fetch(url,{signal,cache:attempt?'reload':'default'});
   if(!response.ok)throw Error('HTTP '+response.status);
   return await response[type]();
  }catch(error){
   signal?.throwIfAborted();
   const status=response?.status;
   const transient=!response||response.ok||status===408||status===429||status>=500;
   if(attempt||!transient||error.name==='AbortError'){
    throw new Error('CAD asset unavailable: '+url,{cause:error});
   }
   await new Promise(resolve=>setTimeout(resolve,180));
  }
 }
}
export async function readCadJSON(url){
 const path=localPath(url);
 // Source checkouts keep individual JSON files. On Pages the catalogue
 // holds their original text, so every caller receives its own mutable copy.
 if(path&&packs.metadata&&Object.hasOwn(packs.metadata,path))return JSON.parse(packs.metadata[path]);
 return readAsset(url,'json');
}
export async function readBinary(url,original,signal){
 const entry=lookup(url);
 signal?.throwIfAborted();
 if(entry){
  try{
   const buffer=await (current?.(entry)??unpack(entry,signal));
   signal?.throwIfAborted();
   if(buffer)return buffer;
  }catch{signal?.throwIfAborted();}
 }
 // Preserve caller retry, cancellation and status handling on fallback.
 if(original)return original();
 return readAsset(url,'arrayBuffer',signal);
}
export async function loadPackedSTL(loader,url){
 if(!lookup(url))return loader.loadAsync(url);
 return loader.parse(await readBinary(url));
}
export async function loadPackedGlb(loader,url){
 if(!lookup(url))return loader.loadAsync(url);
 return loader.parseAsync(await readBinary(url),new URL('.',new URL(url,document.baseURI)).href);
}

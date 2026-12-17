// SPDX-License-Identifier: MIT
// Shared by the page and its workers; no renderer or DOM dependency.
import {requestAssetBuffer} from './asset-request.js';
export async function readSurfaceBuffer(url,{decodedBytes,sha256}={},signal,onRetry){
 // These URLs are already packed and pinned. Retry only the transfer, never
 // decoding, size or hash errors, and do not look for a second gzip wrapper.
 let buffer=await requestAssetBuffer(url,{signal,onRetry,fetcher:globalThis.fetch});
 const prefix=new Uint8Array(buffer,0,Math.min(2,buffer.byteLength));
 if(prefix[0]===0x1f&&prefix[1]===0x8b){
  if(typeof DecompressionStream==='function')buffer=await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  else {const {gunzipSync}=await import('./vendor/fflate.module.js?v=20261117-187');if(signal?.aborted)throw new DOMException('Preparation stopped','AbortError');const data=gunzipSync(new Uint8Array(buffer));buffer=data.byteOffset===0&&data.byteLength===data.buffer.byteLength?data.buffer:data.slice().buffer;}
 }
 if(signal?.aborted)throw new DOMException('Preparation stopped','AbortError');
 if(!Number.isSafeInteger(decodedBytes)||decodedBytes<1||buffer.byteLength!==decodedBytes)throw Error('Incomplete surface data');
 if(sha256&&globalThis.crypto?.subtle){const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),actual=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');if(actual!==sha256)throw Error('Surface data checksum mismatch');}
 return buffer;
}

import {readPackedResponse} from './surface-pack.js';
const pending=new Map();
async function responseBytes(url){const response=await fetch(url);if(!response.ok)throw Error('Cable data unavailable');return new Uint8Array(await response.arrayBuffer());}
async function checked(buffer,spec){
 if(buffer.byteLength!==spec.bytes)throw Error('Incomplete cable data');
 if(globalThis.crypto?.subtle){const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),hex=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');if(hex!==spec.sha256)throw Error('Cable data checksum mismatch');}
 return new Float64Array(buffer);
}
async function load(spec){
 if(typeof DecompressionStream==='function'){
  try{
   const response=await fetch(spec.compressed,{cache:globalThis.crypto?.subtle?'force-cache':'default'});
   if(!response.ok)throw Error('Cable data unavailable');
   const packed=new Uint8Array(await readPackedResponse(response,{decodedBytes:spec.bytes+16}));
   const header=new DataView(packed.buffer,packed.byteOffset,16),count=spec.bytes/8;
   if(header.getUint32(0,true)!==0x31464252||header.getUint32(4,true)!==count||header.getUint32(8,true)!==spec.stride||header.getUint32(12,true)!==spec.bytes)throw Error('Invalid packed cable data');
   const bytes=new Uint8Array(spec.bytes);
   for(let p=0;p<8;p++){const start=16+p*count;for(let i=0;i<count;i++)bytes[i*8+p]=packed[start+i];}
   // Each difference spans a complete Float64 lane. XOR is bitwise, so
   // reconstruction can process four bytes per iteration on either endian.
   const words=new Uint32Array(bytes.buffer),stride=spec.stride*2;
   for(let i=stride;i<words.length;i++)words[i]^=words[i-stride];
   return await checked(bytes.buffer,spec);
  }catch{}
 }
 const bytes=await responseBytes(spec.original);return checked(bytes.buffer,spec);
}
export function loadRouteBank(spec){const key=spec.original.href;let job=pending.get(key);if(!job){job=load(spec);pending.set(key,job);}return job;}

// Original codec: MIT. Packed Prusa CAD derivatives retain their source terms.
export const SURFACE_PACK_FORMAT='PCADSUR1';
export function decodeSurfacePack(buffer,spec){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==spec.decodedBytes||buffer.byteLength<32)throw Error('Incomplete prepared CAD surface');
 if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Prepared CAD surfaces require little-endian Float32');
 const bytes=new Uint8Array(buffer,0,8),view=new DataView(buffer);
 if(Array.from(bytes,c=>String.fromCharCode(c)).join('')!==SURFACE_PACK_FORMAT)throw Error('Invalid prepared CAD surface format');
 const vertices=view.getUint32(8,true),pBytes=view.getUint32(12,true),nBytes=view.getUint32(16,true);
 if(vertices!==spec.vertexCount||vertices%3||pBytes!==vertices*12||nBytes!==pBytes||32+pBytes+nBytes!==buffer.byteLength||view.getUint32(20,true)!==0||view.getUint32(24,true)!==0||view.getUint32(28,true)!==0)throw Error('Prepared CAD surface layout mismatch');
 const solidRanges=spec.cadSolidRanges.map(r=>({...r}));let first=0;
 for(const r of solidRanges){if(!Number.isInteger(r.triangles)||r.triangles<=0||r.firstTriangle!==first)throw Error('Invalid prepared CAD solid range');first+=r.triangles;}
 if(first*3!==vertices)throw Error('Prepared CAD solid ranges do not cover the surface');
 return {positions:new Float32Array(buffer,32,vertices*3),normals:new Float32Array(buffer,32+pBytes,vertices*3),solidRanges};
}

// Stream into the final transferable buffer. Some hosts already decode gzip.
// Only an interrupted response body is a retryable TypeError, never a broken
// gzip stream, invalid length or failed integrity check.
export async function readPackedResponse(response,{decodedBytes,sha256},signal){
 if(!Number.isSafeInteger(decodedBytes)||decodedBytes<1||!response.body)throw Error('Incomplete surface data');
 signal?.throwIfAborted();
 const source=response.body.getReader(),initial=[];
 let count=0,reader,networkError;
 async function next(){
  try{return await source.read();}
  catch(error){networkError=error;throw error;}
 }
 try{
  const prefix=new Uint8Array(2);
  while(count<2){
   const {done,value}=await next();
   if(done)break;
   if(!value.length)continue;
   prefix.set(value.subarray(0,2-count),count);
   initial.push(value);count+=value.length;
  }
  const stream=new ReadableStream({
   start(controller){for(const chunk of initial)controller.enqueue(chunk);},
   async pull(controller){const {done,value}=await next();if(done)controller.close();else controller.enqueue(value);},
   cancel(reason){return source.cancel(reason);}
  });
  const gzip=prefix[0]===0x1f&&prefix[1]===0x8b;
  reader=(gzip?stream.pipeThrough(new DecompressionStream('gzip')):stream).getReader();
  const bytes=new Uint8Array(decodedBytes);
  let offset=0;
  for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   if(value.length>decodedBytes-offset)throw Error('Incomplete surface data');
   bytes.set(value,offset);offset+=value.length;
  }
  if(offset!==decodedBytes)throw Error('Incomplete surface data');
  signal?.throwIfAborted();
  if(sha256&&globalThis.crypto?.subtle){
   const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
   if(Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('')!==sha256)throw Error('Surface data checksum mismatch');
  }
  signal?.throwIfAborted();
  return bytes.buffer;
 }catch(error){
  await (reader??source).cancel(error).catch(()=>{});
  if(error instanceof TypeError&&error!==networkError)throw new Error('Invalid packed data',{cause:error});
  throw error;
 }
}

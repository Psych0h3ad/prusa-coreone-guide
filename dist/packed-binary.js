// SPDX-License-Identifier: MIT
// The Pages build fills this table from the verified distribution files.
// A source checkout and browsers without streaming gzip use the original URLs.
const packs={};
const base=new URL('.',import.meta.url);
function lookup(url){
 if(typeof DecompressionStream!=='function'||!globalThis.crypto?.subtle)return;
 const target=new URL(url,globalThis.document?.baseURI??base);
 if(target.origin!==base.origin||!target.pathname.startsWith(base.pathname))return;
 const path=decodeURIComponent(target.pathname.slice(base.pathname.length));
 return Object.hasOwn(packs,path)?packs[path]:undefined;
}
async function unpack([digest,size]){
 const url=new URL('assets/transfer/'+digest+'.gz',base);
 const response=await fetch(url);
 if(!response.ok||!response.body)throw Error('Compressed file unavailable');
 const stream=response.body.pipeThrough(new DecompressionStream('gzip'));
 const buffer=await new Response(stream).arrayBuffer();
 if(buffer.byteLength!==size)throw Error('Incomplete geometry');
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
 if(bytes.some((b,i)=>b!==parseInt(digest.slice(2*i,2*i+2),16)))throw Error('Geometry hash mismatch');
 return buffer;
}
export async function readBinary(url){
 const entry=lookup(url);
 if(entry){
  try{return await unpack(entry);}catch{/* CDNs can serve stale or auto-decoded copies. */}
 }
 const response=await fetch(url);
 if(!response.ok)throw Error('File unavailable: '+url);
 return response.arrayBuffer();
}
export async function loadPackedSTL(loader,url){
 if(!lookup(url))return loader.loadAsync(url);
 return loader.parse(await readBinary(url));
}
export async function loadPackedGlb(loader,url){
 if(!lookup(url))return loader.loadAsync(url);
 return loader.parseAsync(await readBinary(url),new URL('.',new URL(url,document.baseURI)).href);
}

// SPDX-License-Identifier: MIT
// A dedicated worker does not inherit the guide's import map.
import {requestAssetBuffer} from './asset-request.js?v=guide-275276d6ce43fc';
import {readPackedResponse} from './surface-pack.js?v=guide-dbc854a7541658';
self.onmessage=async({data})=>{
 const {id,url,options}=data;
 const onRetry=retry=>self.postMessage({id,retry});
 try{
  let buffer;
  if(typeof DecompressionStream==='function'){
   const readBuffer=response=>readPackedResponse(response,options);
   buffer=await requestAssetBuffer(url,{fetcher:globalThis.fetch,onRetry,readBuffer});
  }else{
   const {readSurfaceBuffer}=await import('./surface-transfer.js?v=guide-2c8c81011ccd75');
   buffer=await readSurfaceBuffer(url,options,undefined,onRetry);
  }
  self.postMessage({id,buffer},[buffer]);
 }catch(error){self.postMessage({id,error:{name:error.name,message:error.message}});}
};

// SPDX-License-Identifier: MIT
// A dedicated worker does not inherit the guide's import map.
import {readSurfaceBuffer} from './surface-transfer.js?v=guide-2c8c81011ccd75';
self.onmessage=async({data})=>{
 const {id,url,options}=data;
 try{
  const buffer=await readSurfaceBuffer(url,options,undefined,retry=>self.postMessage({id,retry}));
  self.postMessage({id,buffer},[buffer]);
 }catch(error){self.postMessage({id,error:{name:error.name,message:error.message}});}
};

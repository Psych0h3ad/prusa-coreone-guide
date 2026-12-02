// SPDX-License-Identifier: MIT
// Copyright (c) 2026 CORE One Community Guide contributors
// node capture.mjs <git checkout> <headless Chromium executable> <output directory>
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const require=createRequire(import.meta.url);
const playwright=require(process.env.PLAYWRIGHT_CORE_PATH||'playwright-core');
const publication='5a99f7fd7e693cc5797d82df76116d5ae4cd0438';
if(process.argv.length!==5)throw Error('Usage: node capture.mjs <git checkout> <Chromium executable> <output directory>');
const root=path.resolve(process.argv[2]),executable=path.resolve(process.argv[3]),outputDir=path.resolve(process.argv[4]);
fs.mkdirSync(outputDir,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const git=(...args)=>execFileSync('git',['-C',root,...args],{maxBuffer:128*1024*1024});
const tree=new Map(git('ls-tree','-rz',publication+':dist').toString().split('\0').filter(Boolean).map(row=>[row.split('\t')[1],row.split(' ')[2].split('\t')[0]]));
const prefix='https://psych0h3ad.github.io/prusa-coreone-guide/';
const entry='index.html?flow=build&step=983329&variant=screw&explore=1&view=guide&lang=en';
const inputs=new Map(),errors=[],missing=[];
const types={js:'text/javascript',css:'text/css',html:'text/html',json:'application/json',ttf:'font/ttf',png:'image/png',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp',wasm:'application/wasm'};
const B=await playwright.chromium.launch({executablePath:executable,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
try{
 const ctx=await B.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,reducedMotion:'reduce'});
 await ctx.route('**/*',async route=>{
  const url=route.request().url();
  if(!url.startsWith(prefix))return route.abort();
  const key=decodeURIComponent(new URL(url).pathname.slice(new URL(prefix).pathname.length))||'index.html';
  if(!tree.has(key)){missing.push(key);return route.fulfill({status:404});}
  const file=path.join(root,'dist',key);
  let bytes=fs.existsSync(file)?fs.readFileSync(file):null;
  const gitHash=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
  if(!bytes||gitHash(bytes)!==tree.get(key))bytes=git('cat-file','blob',tree.get(key));
  assert.equal(gitHash(bytes),tree.get(key));
  inputs.set(key,sha(bytes));
  await route.fulfill({body:bytes,contentType:types[key.split('.').pop()]??'application/octet-stream'});
 });
 const p=await ctx.newPage();p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await p.goto(prefix+entry,{waitUntil:'domcontentloaded'});
 await p.locator('#instructions .step-meta').waitFor({state:'attached',timeout:120000});
 // Get the instance that the normal app creates, without patching its modules.
 await p.evaluate(async()=>{
  const {createViewerLoader}=await import('./viewer-loader.js?v=20261113-118');
  const {PrinterViewer}=await createViewerLoader()();
  const original=PrinterViewer.prototype.setState;
  PrinterViewer.prototype.setState=function(...args){
   globalThis.directoryViewer=this;
   PrinterViewer.prototype.setState=original;
   return original.apply(this,args);
  };
 });
 await p.locator('button[data-mobile-view=model]').click();
 await p.waitForFunction(()=>globalThis.directoryViewer?.loaded&&directoryViewer.operationScene?.full,null,{timeout:160000});
 const output=await p.evaluate(async()=>{
  const T=await import('three'),v=globalThis.directoryViewer;
  v.seek(1);v.setLabels(false);v.setGhost(false);v.holdCamera();
  v.arrowLayer.visible=false;
  for(const o of v.scene.children)if(o.isGridHelper||o.type==='GridHelper'||o.geometry?.type==='PlaneGeometry')o.visible=false;
  v.scene.background.set('#f5f5f1');
  v.scene.updateMatrixWorld(true);
  // The crop uses actual visible vertices and keeps the complete model inside the frame.
  const meshes=[];v.printer.traverseVisible(m=>{if(m.isMesh&&m.geometry?.attributes.position)meshes.push(m);});
  const vertices=[],pt=new T.Vector3(),box=new T.Box3();
  for(const m of meshes){
   const g=m.geometry,p=g.attributes.position,i=g.index,range=g.drawRange;
   const used=new Set(),start=range.start,end=Math.min(start+range.count,i?.count??p.count);
   for(let k=start;k<end;k++)used.add(i?i.getX(k):k);
   for(const n of used){
    pt.fromBufferAttribute(p,n).applyMatrix4(m.matrixWorld);box.expandByPoint(pt);vertices.push(pt.x,pt.y,pt.z);
   }
  }
  const camera=v.camera,target=box.getCenter(new T.Vector3());
  const dir=new T.Vector3(.53,.27,1).normalize();
  camera.aspect=1;camera.fov=29;camera.near=1;camera.far=6000;camera.updateProjectionMatrix();
  const right=new T.Vector3().crossVectors(camera.up,dir).normalize(),up=new T.Vector3().crossVectors(dir,right);
  const tan=Math.tan(T.MathUtils.degToRad(camera.fov/2));
  function extents(distance){
   let lx=Infinity,ly=Infinity,hx=-Infinity,hy=-Infinity;
   for(let i=0;i<vertices.length;i+=3){
    pt.fromArray(vertices,i).sub(target);
    const d=distance-pt.dot(dir),x=pt.dot(right)/d/tan,y=pt.dot(up)/d/tan;
    lx=Math.min(lx,x);ly=Math.min(ly,y);hx=Math.max(hx,x);hy=Math.max(hy,y);
   }
   return [lx,ly,hx,hy];
  }
  let distance=box.getSize(pt).length()*2.25;
  for(let n=0;n<5;n++){
   const [lx,ly,hx,hy]=extents(distance);
   target.addScaledVector(right,(hx+lx)*.5*distance*tan).addScaledVector(up,(hy+ly)*.5*distance*tan);
   distance*=Math.max(hx-lx,hy-ly)/1.84;
  }
  camera.position.copy(target).addScaledVector(dir,distance);camera.lookAt(target);camera.updateMatrixWorld();
  const ndc=extents(distance);
  if(ndc.some(v=>!Number.isFinite(v)||Math.abs(v)>.96))throw Error('Clipped geometry '+ndc.join(','));
  const px=720;
  v.renderer.setPixelRatio(1);v.renderer.setSize(2*px,2*px,false);
  v.renderer.render(v.scene,camera);
  const out=document.createElement('canvas');out.width=out.height=px;
  const c=out.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(v.renderer.domElement,0,0,px,px);
  const master=out.toDataURL('image/png'),light=c.getImageData(0,0,px,px),bg=[245,245,241];
  // Recover actual pixel coverage from two otherwise identical scene renders.
  // This keeps the antialiasing and the transparency of the enclosure glazing.
  v.scene.background.set(0x000000);v.renderer.render(v.scene,camera);
  c.drawImage(v.renderer.domElement,0,0,px,px);const dark=c.getImageData(0,0,px,px);
  for(let i=0;i<light.data.length;i+=4){
   let transmitted=0;
   for(let k=0;k<3;k++)transmitted+=(light.data[i+k]-dark.data[i+k])/bg[k];
   const a=Math.max(0,Math.min(1,1-transmitted/3));
   for(let k=0;k<3;k++)light.data[i+k]=a?dark.data[i+k]/a:0;
   light.data[i+3]=255*a;
  }
  c.putImageData(light,0,0);
  const url=out.toDataURL('image/webp',.93);
  return {url,master,stats:{entry:location.href,state:v.state,full:v.operationScene.full,closedDoor:!v.doorOpen,
   pixels:px,supersample:2,webpQuality:.93,background:'transparent',mattePasses:['#f5f5f1','#000000'],cameraFov:camera.fov,
   eyeWorld:camera.position.toArray(),targetWorld:target.toArray(),directionWorld:dir.toArray(),boundsNDC:ndc,
   modelWorldBounds:[box.min.toArray(),box.max.toArray()],visibleMeshes:meshes.length,vertices:vertices.length/3,
   sceneMeshesByPart:Object.fromEntries([...new Set(meshes.map(m=>m.userData.part??'(unassigned)'))].sort().map(k=>[k,meshes.filter(m=>(m.userData.part??'(unassigned)')===k).length]))}};
 });
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 const image=Buffer.from(output.url.split(',')[1],'base64');assert.equal(image.toString('ascii',8,12),'WEBP');
 fs.writeFileSync(path.join(outputDir,'core-one-plus.webp'),image);
 fs.writeFileSync(path.join(outputDir,'render.png'),Buffer.from(output.master.split(',')[1],'base64'));
 const receipt={release:250,publication,renderer:'Classic CORE One+ complete model',script:'capture.mjs',scriptSHA256:sha(fs.readFileSync(fileURLToPath(import.meta.url))),stats:output.stats,output:{file:'core-one-plus.webp',bytes:image.length,sha256:sha(image)},loadedSHA256:Object.fromEntries([...inputs].sort((a,b)=>a[0].localeCompare(b[0])))};
 fs.writeFileSync(path.join(outputDir,'SCENE.json'),JSON.stringify(receipt,null,2)+'\n');console.log(receipt.output,output.stats.boundsNDC);
}finally{await B.close();}

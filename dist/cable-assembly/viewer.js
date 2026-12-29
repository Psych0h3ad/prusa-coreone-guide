import {beginSurfaceRead} from '../cad-surfaces.js';
import {readBinary,prepareHardware} from '../packed-binary.js';
import{installStep349WorkingView}from'./camera/working-view.js?v=20261113-116';
import{PrinterViewer as SourceViewer}from'../assembly-viewer.js?v=20261113-118';
import{translateDOM}from'./text.js?v=20261112-113';
import{prepareStep349Inputs}from'./inputs.js';
import{prepareSharedFE,createSharedFEOwner}from'../fe-harness-owner.js';
import{FLOWS}from'../data.js?v=20261112-113';
import{isPhysicalFEPlus}from'../fe-source-state.js';
import{createNativeJoinConsumer}from'./native/composition.js';
import{installStep349WithComponent13}from'./proxy/install.js?v=20261113-116';
import{createModelLoading}from'../model-loading.js';
// Loaded only when 3D is requested. Base CAD parsing and required cable inputs
// run together; ready still waits for the complete model and native owners.
export class PrinterViewer extends SourceViewer{
 constructor(container,pick,onReady){super(container,pick,ok=>{if(!ok){onReady?.(false);return;}if(this.disposed)return;installStep349WithComponent13(this,{inputs:this.step349Inputs,native:this.step349PreparedNative});installStep349WorkingView(this);this.step349PreparedNative=undefined;onReady?.(true);});}
 setProgress(progress){
  const scene=this.operationScene,actors=this.sceneActors,last=actors?.at(-1);
  if(!last?.motorReturn||scene.full)return super.setProgress(progress);
  // Rotate the common printer root. Native meshes, loose conductors and fitted
  // hardware keep their local frames even on a direct or reverse seek.
  if(this.motorReturnScene!==scene){
   this.motorReturnScene=scene;
   this.motorReturnOrigin=this.printer.position.clone();
  }
  const t=Math.min(1,Math.max(0,progress*actors.length-(actors.length-1)));
  const angle=Math.PI/2*t*t*(3-2*t),sin=Math.sin(angle),cos=Math.cos(angle);
  const [supportY,lowZ]=scene.plan.motorReturnBounds;
  this.printer.rotation.set(Math.PI+angle,0,0);
  this.printer.position.copy(this.motorReturnOrigin);
  // Keep the lowest corner of the swept CAD envelope above the bench;
  // centre the turn in depth so the assembly stays in the overview.
  this.printer.position.y+=supportY*(cos-1)-lowZ*sin;
  this.printer.position.z+=350*(cos-1);
  this.printer.updateMatrixWorld(true);
  super.setProgress(progress);
  const i=actors.length-1;
  if(this.guideGroups?.[i])this.guideGroups[i].visible=false;
  const callout=this.guideLabels?.find(label=>label.index===i);
  if(callout)callout.el.style.visibility='hidden';
 }
 async load(){
  const loadingUI=createModelLoading(this.container,{stage:'network',withCableInputs:true});this.loadingUI=loadingUI;const loading=loadingUI.element;this.loadingElement=loading;
  let inputsReady=false,files=0;
  let preparedCAD,preparedInputs,adopted=false,released=false;
  const release=()=>{if(!preparedCAD||adopted||released)return;released=true;const geometries=new Set(),materials=new Set(),textures=new Set();preparedCAD.scene.traverse(node=>{if(node.geometry)geometries.add(node.geometry);for(const m of(Array.isArray(node.material)?node.material:[node.material]).filter(Boolean))materials.add(m);});for(const m of materials)for(const value of Object.values(m))if(value?.isTexture)textures.add(value);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());};
  const cad=this.loadSourceCAD(loadingUI.transfer,loadingUI.stage).then(gltf=>{preparedCAD=gltf;if(this.disposed)release();else if(!inputsReady)loadingUI.stage('inputs');return gltf;});
  try{
  const read=async url=>{const b=new Uint8Array(await readBinary(url));loadingUI.files(++files);return b;};const inputsJob=(isPhysicalFEPlus(FLOWS)?prepareSharedFE(read).then(data=>{if(this.disposed)return;this.sharedFE=createSharedFEOwner(this,data);return prepareStep349Inputs(read,{feHarness:this.sharedFE});}):prepareStep349Inputs(read)).then(inputs=>{preparedInputs=inputs;if(this.disposed)inputs?.releaseSourceTemplates?.();inputsReady=true;return inputs;});
  this.warmSurfaces=beginSurfaceRead((this.loadController??=new AbortController()).signal);
  const [gltf,inputs]=await Promise.all([cad,inputsJob]);if(this.disposed){inputs?.releaseSourceTemplates?.();release();return;}this.step349Inputs=inputs;loadingUI.stage('routes');if(!await loadingUI.paint()){release();return;}
  let native;try{native=await createNativeJoinConsumer({root:this.printer,source:this.step349Inputs.boundary.seatedProxyReference,packetOptions:this.step349Inputs.packetOptions});}finally{inputs.releaseSourceTemplates?.();}
  if(this.disposed){native.dispose();release();return;}native.packet.group.visible=false;native.packet.group.removeFromParent();this.step349PreparedNative=native;
  loadingUI.remove();if(this.loadingElement===loading)this.loadingElement=undefined;if(this.loadingUI===loadingUI)this.loadingUI=undefined;
  adopted=true;
  const stop=this.stopHardware=prepareHardware();
  try{return await super.load(gltf);}finally{stop();this.stopHardware=undefined;}
  }catch(error){preparedInputs?.releaseSourceTemplates?.();release();cad.then(release,()=>{});throw error;}
 }
 dispose(){this.stopHardware?.();const native=this.step349PreparedNative;this.step349PreparedNative=undefined;try{return super.dispose();}finally{native?.dispose();}}
}

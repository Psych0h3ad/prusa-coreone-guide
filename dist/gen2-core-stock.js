import * as T from'three';
import{GLTFLoader}from'./vendor/GLTFLoader.js';
import{PARTS}from'./data.js?v=20261112-113';
import{gen2CoreLabel}from'./gen2/core-labels.js';

// Complete new stock, not a completed Gen2 printer or a replacement viewer.
// All source meshes/indices/groups remain intact. Installation phase/bed-bundle
// handovers belong to the source-specific assembly owner, not this stock reader.
export async function createGen2CoreStock(viewer){
 if(viewer.disposed||!viewer.loaded||viewer.gen2CoreStock||viewer.gen2CorePreparation)throw Error('One loaded current Root viewer required');
 const models=new Map(),ownedGeometry=new Set(),ownedMaterial=new Set(),parseMaterials=new Set(),ownedTextures=new Set(),added=[],records=new Map(),native=new Map(),borrowed=[],disposedResources=new Set(),delegatedResources=new Set(),controller=new AbortController();let active=true,group;
 const texture=value=>{if(value?.isTexture)ownedTextures.add(value);else if(Array.isArray(value))value.forEach(texture);};
 const trackMaterial=m=>{parseMaterials.add(m);Object.values(m).forEach(texture);Object.values(m.uniforms||{}).forEach(u=>texture(u.value));};
 const trackScene=scene=>scene.traverse(m=>{if(m.geometry)ownedGeometry.add(m.geometry);for(const x of(Array.isArray(m.material)?m.material:[m.material]).filter(Boolean))trackMaterial(x);});
 const disposeOnce=r=>{if(!r||disposedResources.has(r)||delegatedResources.has(r))return;disposedResources.add(r);r.dispose();};
 const cleanup=()=>{
  for(const m of added)m.removeFromParent();
  if(Array.isArray(viewer.meshes))viewer.meshes.splice(0,viewer.meshes.length,...viewer.meshes.filter(m=>!added.includes(m)));
  if(Array.isArray(viewer.records))viewer.records.splice(0,viewer.records.length,...viewer.records.filter(r=>!added.includes(r.mesh)));
  // Detach our nodes before the existing Root collector. Foreign borrowers
  // stay live and delegate their shared resources to that collector exactly once.
  const retained=new Set(),keepTexture=value=>{if(value?.isTexture)retained.add(value);else if(Array.isArray(value))value.forEach(keepTexture);},visit=node=>{
   if(node.geometry)retained.add(node.geometry);
   for(const key of ['sourceGeometry','referenceGeometry','guideGeometry20'])if(node.userData?.[key])retained.add(node.userData[key]);
   for(const m of(Array.isArray(node.material)?node.material:[node.material]).filter(Boolean)){retained.add(m);Object.values(m).forEach(keepTexture);Object.values(m.uniforms||{}).forEach(u=>keepTexture(u.value));}
  };
  for(const root of [viewer.scene,viewer.printer,viewer.arrowLayer])root?.traverse(visit);viewer.meshes?.forEach(visit);
  for(const resources of [ownedGeometry,ownedMaterial,parseMaterials,ownedTextures])for(const r of resources){if(retained.has(r))delegatedResources.add(r);else disposeOnce(r);}
 };
 const api={get active(){return active&&!viewer.disposed&&viewer.gen2CoreStock===api;},records,native,receipt:null,
  retire(){active=false;if(viewer.gen2CorePreparation===api)delete viewer.gen2CorePreparation;if(viewer.gen2CoreStock===api)delete viewer.gen2CoreStock;controller.abort();cleanup();records.clear();native.clear();}
 };
 // Register synchronously, before metadata or GLTF can yield to ordinary close.
 viewer.gen2CorePreparation=api;
 const assertOpen=()=>{if(!active||viewer.disposed||viewer.gen2CorePreparation!==api){const e=new Error('Gen2 stock preparation was closed');e.name='AbortError';throw e;}};
 const get=async p=>{const r=await fetch(new URL(p,import.meta.url),{signal:controller.signal});assertOpen();if(!r.ok)throw Error('Missing Gen2 source '+p);const value=await r.json();assertOpen();return value;};
 try{
 const[core,official,nominal,installed]=await Promise.all([get('./gen2-installed-core.json'),get('./assets/edition-gen2/manifest.json'),get('./assets/edition-gen2/nominal-manifest.json'),get('./assets/gen2-installed/nominal-manifest.json')]);
 assertOpen();
 const manifests=[['./assets/edition-gen2/',official],['./assets/edition-gen2/',nominal],['./assets/gen2-installed/',installed]],assets=new Map();
 for(const[prefix,m]of manifests)for(const part of m.parts)assets.set(part.key,{...part,url:new URL(prefix+part.file.replace(/^\.\//,''),import.meta.url)});
 group=viewer.group('gen2Hardware');
 PARTS.gen2Hardware??={name:'Gen2の部品',en:'Gen2 components',icon:'wrench',color:'#9ba09e',gen2:true};
 // Fetch independent parts in small groups. Track every completed scene
 // before checking for cancellation, and settle the group before cleanup.
 // Frame registration below still follows the original source order.
 const loader=new GLTFLoader(),roles=[...new Set(core.frames.map(f=>f.geometryRole).filter(key=>!key.startsWith('native-full:')))];
 for(let i=0;i<roles.length;i+=4){
  const results=await Promise.allSettled(roles.slice(i,i+4).map(async role=>{
   const spec=assets.get(role);
   if(!spec)throw Error('Missing complete geometry role '+role);
   const {scene}=await loader.loadAsync(spec.url.href);
   trackScene(scene);
   assertOpen();
   scene.updateMatrixWorld(true);
   return [role,scene];
  }));
  assertOpen();
  const failed=results.find(r=>r.status==='rejected');
  if(failed)throw failed.reason;
  for(const r of results)models.set(...r.value);
 }
  for(const frame of core.frames){
   if(frame.geometryRole.startsWith('native-full:')){const id=Number(frame.geometryRole.split(':')[1]),nodes=viewer.director.resolve([id]);if(nodes.length!==1)throw Error('Complete native fastener is not a single source leaf: '+id);native.set(frame.id,{frame,mesh:nodes[0]});borrowed.push(nodes[0]);continue;}
   const spec=assets.get(frame.geometryRole);if(!spec)throw Error('Missing complete geometry role '+frame.geometryRole);
   const meshes=[],placement=new T.Matrix4().fromArray(frame.matrixColumnMajorMetres);
   models.get(spec.key).traverse(source=>{if(!source.isMesh)return;
    const material=Array.isArray(source.material)?source.material.map(m=>m.clone()):source.material.clone();for(const m of Array.isArray(material)?material:[material]){ownedMaterial.add(m);if(frame.displayColor)m.color.set(frame.displayColor);m.userData.originalColor=m.color.clone();m.userData.originalOpacity=m.opacity;}
    const mesh=new T.Mesh(source.geometry,material),matrix=placement.clone().multiply(source.matrixWorld);matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
    mesh.name=frame.id;mesh.visible=false;mesh.castShadow=mesh.receiveShadow=true;
    mesh.userData={part:'gen2Hardware',component:frame.id,componentOnly:true,toolOnly:!!frame.toolOnly,manualExcluded:true,supplement:true,gen2Stock:true,gen2GeometryRole:frame.geometryRole,gen2Source:frame.source,gen2Nominal:spec.manufacturerCAD===false,restPosition:mesh.position.clone(),restQuaternion:mesh.quaternion.clone(),cadPath:[],cadName:frame.displayName??gen2CoreLabel(frame.id)};
    group.add(mesh);viewer.meshes.push(mesh);viewer.records.push({key:'gen2Hardware',name:gen2CoreLabel(frame.id),mesh,id:mesh.uuid});added.push(mesh);meshes.push(mesh);
   });
   if(!meshes.length)throw Error('Empty Gen2 source '+spec.key);
   records.set(frame.id,{frame,spec,meshes});
  }
 // Source GLTF materials were not attached; the per-instance display materials
 // above preserve independent operation highlighting. Close those parse-only
 // materials now. Runtime geometries remain under the actual Root scene owner.
 assertOpen();parseMaterials.forEach(disposeOnce);

 api.receipt={sourceFrames:core.frames.length,newStockRecords:records.size,reusedActualNativeRecords:native.size,geometryRoles:[...models.keys()],completeGeometry:true,childMillimetreScaleRetained:true,sourceNativePosesChanged:false,installedPhaseOwner:false,centreScrewQualification:'Source1123379 says M3x14bT. Existing native723 is named M3x12b (DIN7991), while the old manual uses cT. Letter spelling alone is not a head-shape conflict. New14mm head/thread dimensions remain disclosed nominal reference geometry, not OEM metrology.',topLatchQualification:'Not loaded by this core-only stock reader. Separate cover03/snap04 retain complete-closing HOLD; no unsafe trial is adopted.'};
 assertOpen();viewer.gen2CoreStock=api;delete viewer.gen2CorePreparation;return api;
 }catch(e){api.retire();throw e;}
}

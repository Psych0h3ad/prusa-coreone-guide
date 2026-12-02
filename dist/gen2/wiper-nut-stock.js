import * as T from'three';
import{PARTS}from'../data.js?v=20261112-113';
import{gen2InstalledPlacement}from'../gen2-installed-frames.js';

// One new complete physical nut instance for one procedure. Native93 remains
// mounted in its original assembly and is used only as an immutable geometry
// template. The metal and nylon leaves stay together; none is retargeted.
export function createGen2WiperNutStock(viewer,variant){
 if(!['kit','upgrade'].includes(variant))throw Error('Select kit or upgrade wiper nut');
 if(!viewer.loaded||viewer.disposed||!viewer.director||viewer.gen2WiperNut)throw Error('One loaded Viewer and one wiper-nut owner required');
 const id=variant==='kit'?'gen2WiperKitNut':'gen2WiperUpgradeNut',frame=gen2InstalledPlacement(id);
 if(frame.geometryRole!=='native-full:93')throw Error('Source1143455/photo1143446 require the complete M3nN93 family');
 const donors=viewer.director.resolve([93]);if(!donors.length||(donors.length<2&&!donors.some(m=>Array.isArray(m.material)&&m.material.length>=2)))throw Error('Complete native93 metal and nylon source family required');
 PARTS.gen2Hardware??={name:'Gen2の部品',en:'Gen2 components',icon:'wrench',color:'#9ba09e',gen2:true};
 const group=viewer.group('gen2Hardware'),meshes=[],materials=new Set(),matrix=new T.Matrix4().fromArray(frame.matrixColumnMajorMetres);let active=true;
 try{for(const[sourceIndex,donor]of donors.entries()){
  const clone=m=>{const c=m.clone();c.userData.originalColor=(m.userData.originalColor??m.color)?.clone?.();c.userData.originalOpacity=m.userData.originalOpacity??m.opacity;materials.add(c);return c;};
  const material=Array.isArray(donor.material)?donor.material.map(clone):clone(donor.material),m=new T.Mesh(donor.geometry,material);matrix.decompose(m.position,m.quaternion,m.scale);m.name=id+'-leaf'+sourceIndex;m.visible=false;m.castShadow=m.receiveShadow=true;
  m.userData={part:'gen2Hardware',component:id,componentOnly:true,gen2Stock:true,gen2WiperNutVariant:variant,sourceNativeCAD:93,sourceNativeLeaf:sourceIndex,sourceFamily:'M3nN metal+nylon',cadPath:[],cadName:'M3nN',restPosition:m.position.clone(),restQuaternion:m.quaternion.clone(),gen2Source:frame.source};
  group.add(m);viewer.meshes.push(m);viewer.records.push({key:'gen2Hardware',name:id,mesh:m,id:m.uuid});meshes.push(m);
 }}catch(e){for(const m of meshes)m.removeFromParent();viewer.meshes.splice(0,viewer.meshes.length,...viewer.meshes.filter(m=>!meshes.includes(m)));viewer.records.splice(0,viewer.records.length,...viewer.records.filter(r=>!meshes.includes(r.mesh)));materials.forEach(m=>m.dispose());throw e;}
 const api={id,variant,frame,meshes,get active(){return active&&!viewer.disposed&&viewer.gen2WiperNut===api;},
  receipt:{sourceNativeFamily:93,physicalInstances:1,completeLeaves:meshes.length,selectedProcedure:variant,stock:'M3nN',sourceDonorMoved:false,sourceGeometryBorrowedUnmodified:true,independentMaterials:materials.size,plain679Selected:false},
  setVisible(show){if(this!==api||!api.active)return false;if(typeof show!=='boolean')throw Error('Explicit wiper nut visibility required');for(const m of meshes)m.visible=show;viewer.dirty=true;return true;},
  retire(){if(!active)return;active=false;if(viewer.gen2WiperNut===api)delete viewer.gen2WiperNut;for(const m of meshes)m.removeFromParent();viewer.meshes.splice(0,viewer.meshes.length,...viewer.meshes.filter(m=>!meshes.includes(m)));viewer.records.splice(0,viewer.records.length,...viewer.records.filter(r=>!meshes.includes(r.mesh)));viewer.director?.cache.clear();if(!viewer.disposed)materials.forEach(m=>m.dispose());}
 };viewer.gen2WiperNut=api;viewer.director.cache.clear();return api;
}

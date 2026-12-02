import * as T from 'three';
import {GEN2_UPGRADE_RIVETS as D} from './upgrade-rivet-data.js';
import {chamberRivetHalves,rightRivetHalves} from './upgrade-rivet-geometry.js';

export function gen2RivetCarryFields(spec,nodes){
 if(!spec.gen2UpgradeRivetCarry)return {};
 if(spec.gen2Source?.manualID!==2435||nodes.some(m=>!m.userData.gen2UpgradeRivet))throw Error('Known upgrade rivet workpiece required');
 return{carriedOffsets:new Map(nodes.map(m=>[m,new T.Vector3(...(spec.carriedOffsetRefs[m.userData.component]||[0,0,0])).multiplyScalar(.001)]))};
}

export function createGen2UpgradeRivets(viewer,stock){
 if(viewer.disposed||!stock?.active||viewer.gen2CoreStock!==stock||viewer.gen2UpgradeRivets)throw Error('One current Gen2 stock preparation required');
 const templates={},meshes=[],records=[],byRef=new Map(),resources=new Set();let active=true;
 const group=viewer.group('gen2Hardware');
 const remove=()=>{for(const m of meshes)m.removeFromParent();viewer.meshes.splice(0,viewer.meshes.length,...viewer.meshes.filter(m=>!meshes.includes(m)));viewer.records.splice(0,viewer.records.length,...viewer.records.filter(r=>!records.includes(r)));};
 const release=()=>{const retained=new Set();for(const root of[viewer.scene,viewer.printer,viewer.arrowLayer])root?.traverse(m=>{if(m.geometry)retained.add(m.geometry);for(const x of[m.material].flat())if(x)retained.add(x);});for(const r of resources)if(!retained.has(r))r.dispose();};
 try{
  templates.chamber=chamberRivetHalves();templates['side-ir']=rightRivetHalves();
  for(const item of D.rivets){
   const template=templates[item.profile],q=new T.Quaternion().setFromUnitVectors(template.axis,new T.Vector3(...item.outAxis)),p=new T.Vector3(...item.centreMM).multiplyScalar(.001);
   for(const half of['body','pin']){
    const ref=item[half],material=new T.MeshStandardMaterial({color:item.profile==='chamber'?'#24272a':half==='body'?'#222526':'#292d2c',roughness:item.profile==='chamber'?.8:.55});material.userData.originalColor=material.color.clone();material.userData.originalOpacity=1;resources.add(material);const leaves=[];
    for(const shape of template[half]){
     const geometry=shape.clone();resources.add(geometry);const mesh=new T.Mesh(geometry,material);mesh.position.copy(p);mesh.quaternion.copy(q);mesh.visible=false;
     mesh.userData={part:'gen2Hardware',component:ref,componentOnly:true,toolOnly:false,cadPath:[],manualExcluded:false,gen2UpgradeRivet:true,gen2RivetID:item.id,gen2RivetHalf:half,sourceCarrier:item.carrier,sourceHoleRadiusMM:item.sourceHoleRadiusMM,manufacturerCAD:false,reference:true,cadName:half==='body'?'ナイロンリベット本体':'ナイロンリベット中心ピン',restPosition:p.clone(),sourceRestPosition:p.clone(),restQuaternion:q.clone(),sourceRestQuaternion:q.clone()};
     group.add(mesh);viewer.meshes.push(mesh);meshes.push(mesh);leaves.push(mesh);const record={key:'gen2Hardware',name:mesh.userData.cadName,sourceName:ref,mesh,id:mesh.uuid};records.push(record);viewer.records.push(record);
    }
    byRef.set(ref,leaves);
   }
  }
  const api={meshes,records,byRef,get active(){return active&&!viewer.disposed&&viewer.gen2UpgradeRivets===api;},receipt:{independentRivets:40,physicalHalves:80,meshLeaves:meshes.length,nativeRivetAliases:0,borrowedServiceOwners:0},retire(){if(!active)return;active=false;if(viewer.gen2UpgradeRivets===api)delete viewer.gen2UpgradeRivets;remove();release();viewer.director?.cache.clear();}};
  viewer.gen2UpgradeRivets=api;return api;
 }catch(error){remove();release();throw error;}
 finally{for(const template of Object.values(templates))for(const g of[...template.body,...template.pin])g.dispose();}
}

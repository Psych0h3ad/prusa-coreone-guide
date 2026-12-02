import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {jigText} from './jig-labels.js';
import {JIG} from './jig-plan.js';

// The same complete official R1 asset and preferred STL are already distributed with this base.
export async function prepareBedJig(viewer){
 const model=await new GLTFLoader().loadAsync(new URL('../assets/edition-gen2/expansion-joint-tool.glb',import.meta.url).href);
 const leaves=[];model.scene.updateMatrixWorld(true);model.scene.traverse(node=>{if(node.isMesh)leaves.push(node);});
 const imported=new Set(leaves.flatMap(m=>[].concat(m.material)));for(const material of imported)material.dispose();
 const geometry=new Set(leaves.map(m=>m.geometry));
 if(viewer.disposed){for(const g of geometry)g.dispose();return;}
 const material=new T.MeshStandardMaterial({color:0x292b2c,roughness:.8});
 material.userData.originalColor=material.color.clone();material.userData.originalOpacity=material.opacity;
 const members=new Set();
 for(const original of leaves){
  const m=new T.Mesh(original.geometry,material);original.matrixWorld.decompose(m.position,m.quaternion,m.scale);
  m.name=JIG;m.visible=false;m.castShadow=m.receiveShadow=true;
  m.userData={part:'gen2Hardware',component:JIG,componentOnly:true,toolOnly:true,gen2Stock:true,kitBedJig:true,cadPath:[],cadName:jigText.name[0],restPosition:m.position.clone(),restQuaternion:m.quaternion.clone()};
  viewer.group('gen2Hardware').add(m);viewer.meshes.push(m);viewer.records.push({key:'gen2Hardware',id:m.uuid,name:jigText.name[0],mesh:m});members.add(m);
 }
 viewer.director.cache.clear();
 viewer.retireBedJig=()=>{
  for(const m of members)m.removeFromParent();
  viewer.records.splice(0,viewer.records.length,...viewer.records.filter(r=>!members.has(r.mesh)));
  viewer.meshes.splice(0,viewer.meshes.length,...viewer.meshes.filter(m=>!members.has(m)));
  for(const g of geometry)g.dispose();material.dispose();viewer.director.cache.clear();delete viewer.retireBedJig;
 };
}

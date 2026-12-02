import {FINISHES} from '../cad-finishes.js';
import * as T from 'three';
import {GLTFLoader} from '../vendor/GLTFLoader.js';
import {createGen2WiperNutStock} from './wiper-nut-stock.js';
import {createWiperKeyGeometry,wiperKeyFrame} from './wiper-key.js';
import {wiperPlacement} from './wiper-registration.js';
import {createWiperLiner,foamGeometry,pressPad} from './wiper-soft.js';
import {positions,indices} from './wiper-pad.js';
import {ids,lowerWiperDrive,benchJoint} from './kit-wiper-plan.js';

const frame=id=>new T.Matrix4().fromArray(wiperPlacement(id).matrixColumnMajorMetres);
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const names={holder:'ノズルワイパーホルダー',joint:'エクスパンションジョイント',short:'M3×6r',long:'M3×10',nut:'M3nN',
 pad:'ノズルワイパーパッド',film:'保護シート',key:'2 mm六角レンチ',lowerKey:'2.5 mm六角レンチ',foam:'梱包用フォーム'};
const mat=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:metalness?.37:.8});
export async function createKitWiperStock(viewer){
 const group=viewer.group('gen2Hardware'), records=new Map(),materials=new Set(),geometries=new Set(),loader=new GLTFLoader();
 const nut=createGen2WiperNutStock(viewer,'kit');
 records.set('nut',nut.meshes);
 const material=(m,key)=>{
  if(key==='holder'){
   m.color.set(FINISHES.polymer.color);m.roughness=FINISHES.polymer.roughness;m.metalness=FINISHES.polymer.metalness;
  }else if(key==='joint'){
   m.color.set('#2b2c2d');
  }
  materials.add(m);m.userData.originalColor=m.color.clone();m.userData.originalOpacity=m.opacity;return m;};
 const add=(key,geometry,appearance,matrix,qualifier)=>{
  const id=ids[key],m=new T.Mesh(geometry,appearance);
  matrix.decompose(m.position,m.quaternion,m.scale);m.name=id;m.visible=false;m.receiveShadow=m.castShadow=true;
  m.userData={part:'gen2Hardware',component:id,componentOnly:true,gen2Stock:true,kitWiper:true,toolOnly:['foam','lowerKey','key','film'].includes(key),
   cadPath:[],cadName:names[key],restPosition:m.position.clone(),restQuaternion:m.quaternion.clone(),wiperOrigin:qualifier};
  group.add(m);viewer.meshes.push(m);viewer.records.push({key:'gen2Hardware',name:names[key],id:m.uuid,mesh:m});
  if(!records.has(key))records.set(key,[]);records.get(key).push(m);return m;
 };
 const own=g=>{geometries.add(g);return g;};
 const api={records,retire(){
  if(viewer.kitWiper!==api)return;
  delete viewer.kitWiper;const removed=new Set([...records].filter(([k])=>k!=='nut').flatMap(([,arr])=>arr));
  for(const m of removed)m.removeFromParent();
  viewer.meshes.splice(0,viewer.meshes.length,...viewer.meshes.filter(m=>!removed.has(m)));
  viewer.records.splice(0,viewer.records.length,...viewer.records.filter(r=>!removed.has(r.mesh)));
  nut.retire();for(const s of [...materials,...geometries])s.dispose();records.clear();viewer.director.cache.clear();
 }};
 viewer.kitWiper=api;
 try{
  for(const key of ['holder','short']){
   const asset=key==='holder'?'wiper-holder.glb':'nominal-m3x6r.glb';
   const model=await loader.loadAsync(new URL('../assets/edition-gen2/'+asset,import.meta.url).href);
   const srcMaterials=new Set();model.scene.updateMatrixWorld(true);model.scene.traverse(m=>{
    if(!m.isMesh)return;
    for(const entry of [].concat(m.material))srcMaterials.add(entry);
    if(viewer.kitWiper!==api||viewer.disposed){m.geometry.dispose();return;}
    add(key,own(m.geometry),Array.isArray(m.material)?m.material.map(x=>material(x.clone(),key)):material(m.material.clone(),key),
     frame(ids[key]).multiply(m.matrixWorld),key==='holder'?'Official Prusa R1, file 7692195':'Nominal M3×6r');
   });for(const each of srcMaterials)each.dispose();
   if(viewer.kitWiper!==api||viewer.disposed)return;
  }
  for(const [key,cad] of [['joint',642],['long',480]])for(const m of viewer.director.resolve([cad])){
   const mats=Array.isArray(m.material)?m.material.map(x=>material(x.clone(),key)):material(m.material.clone(),key);
   add(key,m.geometry,mats,frame(ids[key]),'Native CAD '+cad);
  }
  for(const m of nut.meshes){frame(ids.nut).decompose(m.position,m.quaternion,m.scale);m.userData.restPosition.copy(m.position);m.userData.restQuaternion.copy(m.quaternion);m.userData.kitWiper=true;m.userData.cadName=names.nut;}
  const pad=own(new T.BufferGeometry());pad.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(positions)),3));pad.setIndex(new T.BufferAttribute(new Uint16Array(bytes(indices)),1));pad.computeVertexNormals();
  const scale=new T.Matrix4().makeScale(.001,.001,.001);
  add('pad',pad,material(mat(0x525455)),frame(ids.pad).multiply(scale),'Assembly Lab nominal ribbed elastomer');
  api.press=pressPad(pad);
  const liner=createWiperLiner(),filmFrame=frame(ids.pad).multiply(new T.Matrix4().makeTranslation(0,0,-.00012)).multiply(scale);
  add('film',own(liner.geometry),material(mat(0x35afcf)),filmFrame,'Photo-based removable backing');api.peel=liner.peel;
  const keyG=own(createWiperKeyGeometry()),toolMat=material(mat(0x848b8e,.72));
  add('key',keyG,toolMat,wiperKeyFrame(wiperPlacement(ids.short)),'2 mm across flats, illustrative arm lengths');
  const lower=new T.Matrix4().makeRotationZ(Math.PI/6).multiply(new T.Matrix4().makeRotationX(Math.PI));
  lower.setPosition(new T.Vector3().setFromMatrixPosition(frame(ids.long)).add(new T.Vector3(0,0,-.0021)));
  const compact=own(createWiperKeyGeometry({acrossFlatsMM:2.5,longStraightMM:10,shortStraightMM:52,bendCentreRadiusMM:3,bendSegments:32}));
  add('lowerKey',compact,toolMat,lower,'2.5 mm across flats, short end in socket; arm lengths illustrative');
  add('foam',own(foamGeometry()),material(mat(0x343537)),new T.Matrix4(),'Photo-based soft support');
  viewer.director.cache.clear();return api;
 }catch(e){api.retire();throw e;}
}
export function updateWiperFlex(v,i,t){
 const stock=v.kitWiper;if(!stock?.peel)return;
 const plan=v.operationScene?.plan,stage=plan?.sourceStepID;
 if(!plan?.gen2WiperProgram){stock.peel(0);stock.press(0,1);return;}
 stock.peel(stage===1142493?(i===0?t:1):0);
 const pad=stock.records.get('pad')[0],gapMM=(pad.position.z-(pad.userData.sceneRestPosition??pad.userData.restPosition).z)*1000;
 const seat=stage===1142493&&i>0?Math.max(0,Math.min(1,1-gapMM/.24)):0;
 stock.press(stage===1142493&&i===2?t:0,seat);
 const a=v.sceneActors[i];
 if(a?.wiperDrive){
  const key=stock.records.get('lowerKey')[0],p=lowerWiperDrive(t,true);
  key.position.copy(key.userData.sceneRestPosition).sub(p.pivot).applyQuaternion(p.rotation).add(p.pivot).add(p.offset);
  key.quaternion.copy(p.rotation).multiply(key.userData.sceneRestQuaternion);
 }
 if(stage===1142391&&i<=3){
  const smooth=t*t*(3-2*t),delta=(i===3?benchJoint(1).multiplyScalar(1-smooth):benchJoint(i===2?t:0)).multiplyScalar(.001);
  for(const m of stock.records.get('joint')){m.position.copy(m.userData.sceneRestPosition).add(delta);m.quaternion.copy(m.userData.sceneRestQuaternion);}
 }
}

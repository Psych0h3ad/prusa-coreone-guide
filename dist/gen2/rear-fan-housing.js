import * as T from 'three';
import {FLOWS} from '../data.js';
import {vertices,triangles} from './rear-fan-cover-mesh.js';
import {makeSensor} from './rear-fan-sensor.js';

const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const owners=new WeakMap();
function housing(mesh){
 const mm=new Float32Array(bytes(vertices)), positions=Float32Array.from(mm,n=>n*.001);
 const indexed=new T.BufferGeometry();
 indexed.setAttribute('position',new T.BufferAttribute(positions,3));indexed.setIndex(new T.BufferAttribute(new Uint16Array(bytes(triangles)),1));
 const rest=new T.Matrix4().compose(mesh.userData.restPosition,mesh.userData.restQuaternion,mesh.scale);
 const geometry=indexed.toNonIndexed().applyMatrix4(rest.invert());
 geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();indexed.dispose();
 return geometry;
}
function install(v){
 const [shell,...other]=v.director.resolve([71]);
 if(!shell||other.length)throw Error('Expected one native rear grille');
 const entities=v.fasteners.entities,oldTie=entities.get('thermistor'),oldWire=entities.get('thermistorWire');
 const shellG=shell.geometry,shellM=shell.material,shellName=shell.userData.cadName;
 const wireG=oldWire.mesh.geometry,wireM=oldWire.mesh.material,tieG=oldTie.mesh.geometry;
 const g=housing(shell),mat=shellM.clone();mat.color.setHex(0x272729);mat.roughness=.76;mat.metalness=.04;
 mat.userData.originalColor=mat.color.clone();mat.userData.originalOpacity=1;
 const wire=makeSensor(oldWire);
 const dx=7.341+.026,dz=353.291-353.041,len=Math.hypot(dx,dz);
 const tie=new oldTie.constructor({id:'thermistor',name:oldTie.name,p:[3.6575,179.32,353.166],u:[dx/len,0,dz/len],v:[0,1,0],span:len/2,
   width:2.4,thickness:.5,depth:2.05,rise:3.35,headHeight:3.15,loose:13,length:100,tailDirection:[0,-.77,-.638],tailBend:3});
 tie.mesh.material.dispose();tie.mesh=oldTie.mesh;
 const record=v.records.find(r=>r.mesh===shell),recordName=record?.name;
 const name='Gen2 chamber fan cover · photo-based visual reconstruction';
 shell.geometry=g;shell.material=mat;shell.userData.cadName=name;if(record)record.name=name;
 oldWire.mesh.geometry=wire.geometry;oldWire.mesh.material=wire.material;oldTie.mesh.geometry=tie.geometry;
 entities.set('thermistorWire',wire);entities.set('thermistor',tie);
 wire.update(1,1,1);tie.lastKey='';tie.update(4,4,1);
 return {retire(){
  shell.geometry=shellG;shell.material=shellM;shell.userData.cadName=shellName;if(record)record.name=recordName;
  oldWire.mesh.geometry=wireG;oldWire.mesh.material=wireM;oldTie.mesh.geometry=tieG;
  entities.set('thermistorWire',oldWire);entities.set('thermistor',oldTie);
  oldWire.lastKey='';oldTie.lastKey='';
  const retired=v.retiredResources??=new WeakSet();
  for(const resource of [g,mat,wire.geometry,wire.material,tie.geometry]){
   if(!retired.has(resource)){retired.add(resource);resource.dispose();}
  }
 }};
}
export function syncRearFanHousing(v,state){
 const enabled=state.flow==='build'&&FLOWS.build.manualID===2454&&state.comparison!=='before';
 if(!enabled){retireRearFanHousing(v);return;}
 if(!owners.has(v))owners.set(v,install(v));
}
export function retireRearFanHousing(v){
 const owner=owners.get(v);if(owner){owner.retire();owners.delete(v);}
}

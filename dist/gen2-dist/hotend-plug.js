import * as T from 'three';
import {createClikMatePlug}from './clik-mate-plug.js?v=20261111-94';
import {createMicroFitPlug}from './micro-fit-plug.js';

// Two open contact channels. These are assembly illustrations; the board's
// connector frames and pin spacing determine the mating pose.
export function attachHotendPlug(geometry,heater){
 let microFit=heater?createMicroFitPlug():null,positions=microFit?.positions,normals=microFit?.normals,clikMate;
 if(!heater){
  clikMate=createClikMatePlug(2);const p=new T.Vector3(),m=new T.Matrix4().set(0,0,1,0,0,1,0,0,-1,0,0,0,0,0,0,1);
  for(const name of ['positions','pressedPositions','normals','pressedNormals'])for(let i=0;i<clikMate[name].length;i+=3)p.fromArray(clikMate[name],i).applyMatrix4(m).toArray(clikMate[name],i);
  positions=clikMate.positions;normals=clikMate.normals;
 }
 const offset=geometry.attributes.position.count,indices=Array.from(geometry.index.array),wireIndices=indices.length;
 for(const name of ['position','normal']){const old=geometry.attributes[name],data=new Float32Array(old.array.length+positions.length);data.set(old.array);geometry.setAttribute(name,new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage));}
 for(let i=0;i<positions.length/3;i++)indices.push(offset+i);geometry.setIndex(indices);geometry.deleteAttribute('uv');geometry.clearGroups();geometry.addGroup(0,wireIndices,0);geometry.addGroup(wireIndices,indices.length-wireIndices,1);
 const axis=new T.Vector3(),across=new T.Vector3(),side=new T.Vector3(),centre=new T.Vector3(),p=new T.Vector3(),pressed=new T.Vector3(),q=new T.Matrix4(),normalMatrix=new T.Matrix3();
 const release=microFit??clikMate;
 return {clikMate,microFit,loadedNativeFrame:null,write(curve,peerEnd,latch=0){
  const end=curve.getPointAt(1);centre.copy(end).add(peerEnd).multiplyScalar(.5);axis.copy(curve.getTangentAt(1)).normalize();across.copy(peerEnd).sub(end).addScaledVector(axis,-peerEnd.clone().sub(end).dot(axis)).normalize();side.crossVectors(across,axis).normalize();q.makeBasis(axis,side,across);normalMatrix.setFromMatrix4(q);this.frameMM=q.clone().setPosition(centre.clone().multiplyScalar(1000));this.loadedNativeFrame=this.frameMM.clone().multiply(new T.Matrix4().set(0,1,0,0,0,0,1,-1.25,1,0,0,0,0,0,0,1));
  const pos=geometry.attributes.position,norm=geometry.attributes.normal;
  for(let i=0;i<positions.length/3;i++){p.fromArray(positions,i*3);if(release)p.lerp(pressed.fromArray(release.pressedPositions,i*3),latch);p.multiplyScalar(.001).applyMatrix4(q).add(centre);pos.setXYZ((geometry.userData.loadedShellOffset??offset)+i,p.x,p.y,p.z);p.fromArray(normals,i*3);if(release)p.lerp(pressed.fromArray(release.pressedNormals,i*3),latch);p.applyMatrix3(normalMatrix).normalize();norm.setXYZ((geometry.userData.loadedShellOffset??offset)+i,p.x,p.y,p.z);}
 }};
}

import * as THREE from 'three';
import {FLOWS} from '../data.js';
import {edgeColour} from './kit-wiper-board-marks.js';

const steps=new Set([1142321,1142391,1142440,1142493,1123636,1123678,1123740,1123818,1123872]);
const palette={
 board:{color:0x323236,metalness:.04,roughness:.73},
 pad:{color:0x656468,metalness:0,roughness:.90},
};
function boardShader(material){
 const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'|gen2-board-substrate';
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer);
  shader.uniforms.substrate={value:new THREE.Color(edgeColour)};
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying float boardWall;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nboardWall=1.0-smoothstep(.15,.65,abs(normal.z));');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 substrate; varying float boardWall;')
   .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,substrate,boardWall);');
 };
}
function prepare(viewer){
 const rows=[];
 for(const [role,meshes] of [['board',viewer.director.resolve([659])],['pad',viewer.kitWiper.records.get('pad')]]){
  for(const mesh of meshes){
   const source=mesh.material,style=palette[role];
   const adapt=original=>{
    const m=original.clone();m.color.setHex(style.color);m.metalness=style.metalness;m.roughness=style.roughness;
    m.userData={...original.userData,originalColor:m.color.clone(),kitBedFinish:role};
    if(role==='board')boardShader(m);
    return m;
   };
   const finish=Array.isArray(source)?source.map(adapt):adapt(source);
   rows.push({mesh,source,finish});
  }
 }
 const owner={rows,active:false};
 viewer.kitBedFinish=owner;return owner;
}
export function syncKitBedFinish(viewer){
 const state=viewer.state,flow=FLOWS.build;
 const active=state?.flow==='build'&&state.comparison!=='before'&&flow.manualID===2454&&steps.has(flow.steps[state.index]?.officialId)&&Boolean(viewer.kitWiper?.records.get('pad'));
 const owner=viewer.kitBedFinish??(active?prepare(viewer):null);
 if(!owner||owner.active===active)return;
 for(const row of owner.rows){
  if(active&&row.mesh.material===row.source)row.mesh.material=row.finish;
  if(!active&&row.mesh.material===row.finish)row.mesh.material=row.source;
 }
 owner.active=active;
}
export function retireKitBedFinish(viewer){
 const owner=viewer.kitBedFinish;if(!owner)return;
 for(const row of owner.rows){
  if(row.mesh.material===row.finish)row.mesh.material=row.source;
  for(const m of [].concat(row.finish))m.dispose();
 }
 delete viewer.kitBedFinish;
}

// SPDX-License-Identifier: MIT
import * as T from 'three';
import {rigidMotion} from './assembly-director.js';
import {ORIGINAL_ROD_HOLDERS as rodData} from './original-rod-holder-data.js';
import {withOriginalRodHolders} from './original-rod-holder-plan.js';


// Prusa LM10LUU exterior, 19 × 55 mm on a 10 mm shaft. The hidden seat is
// relieved by .035 mm radially for the faceted housing. The bore polygon
// circumscribes the shaft so a rotating display cannot expose a chord clash.
function bearingGeometry() {
  const segments=128;
  const bore=5.001/Math.cos(Math.PI/segments);
  const profile=[
    [9.12,-27.5],[9.5,-27.12],[9.5,-22.65],[9,-22.65],[9,-21.35],[9.5,-21.35],
    [9.465,-20.65],[9.465,20.65],[9.5,21.35],[9,21.35],[9,22.65],[9.5,22.65],
    [9.5,27.12],[9.12,27.5],[8.3,27.5],[8.25,27.32],[bore,27.32],
    [bore,-27.32],[8.25,-27.32],[8.3,-27.5],[9.12,-27.5],
  ];
  const geometry=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*.001,y*.001)),segments);
  const colors=[],steel=new T.Color(0xa7aeb1),seal=new T.Color(0x373a39);
  for(let i=0;i<=segments;i++)for(let j=0;j<profile.length;j++){
    const c=j>=15&&j<=18?seal:steel;
    colors.push(c.r,c.g,c.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geometry;
}

function bearingInHousing(housing,rod,side,geometry,material) {
  const rest=new T.Matrix4().compose(housing.userData.restPosition,housing.userData.restQuaternion,housing.scale);
  housing.geometry.computeBoundingBox();
  const middle=housing.geometry.boundingBox.clone().applyMatrix4(rest).getCenter(new T.Vector3());
  const axis=rod.userData.restPosition;
  const mesh=new T.Mesh(geometry,material);
  mesh.name='LM10LUU '+side;
  mesh.userData.part=housing.userData.part;
  mesh.userData.cadName='LM10LUU';
  mesh.userData.railBearing='LM10LUU-'+side;
  mesh.castShadow=mesh.receiveShadow=true;
  const target=new T.Matrix4().makeTranslation(axis.x,middle.y,axis.z);
  rest.invert().multiply(target).decompose(mesh.position,mesh.quaternion,mesh.scale);
  housing.add(mesh);
  return mesh;
}

// The retained bundle starts upstream of the door lead's end. Join the two
// source tubes at that end ring and retain the downstream bundle triangles.
function joinDoorLead(bundle,lead) {
  const source=bundle.geometry,tip=lead.geometry.attributes.position;
  const p=source.attributes.position,n=source.attributes.normal;
  const sides=source.parameters.radialSegments,stride=sides+1,end=tip.count-stride;
  if(sides!==lead.geometry.parameters.radialSegments)throw Error('Door lead ring mismatch');
  let next=stride;
  while(next<p.count&&p.getY(next)<tip.getY(end)+.002)next+=stride;
  if(next>=p.count)throw Error('Door lead outside bundle');
  const offset=next-stride,count=p.count-offset;
  const xyz=p.array.slice(3*offset),normal=n.array.slice(3*offset);
  const delta=new T.Vector3(),point=new T.Vector3().fromBufferAttribute(p,next);
  let closest=0;
  for(let i=1;i<sides;i++){
    if(delta.fromBufferAttribute(tip,end+i).distanceToSquared(point)<
       delta.fromBufferAttribute(tip,end+closest).distanceToSquared(point))closest=i;
  }
  for(let i=0;i<stride;i++){
    const k=end+(closest+i)%sides;
    delta.fromBufferAttribute(tip,k).toArray(xyz,3*i);
    delta.fromBufferAttribute(lead.geometry.attributes.normal,k).toArray(normal,3*i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.BufferAttribute(normal,3));
  g.setAttribute('uv',new T.BufferAttribute(source.attributes.uv.array.slice(2*offset),2));
  const ix=source.index.array.slice(offset/stride*sides*6).map(i=>i-offset);
  g.setIndex(new T.BufferAttribute(ix,1));
  g.computeBoundingBox();g.computeBoundingSphere();
  const originalSamples=bundle.samples,originalGuide=bundle.guide;
  // Use centres of the rendered rings, including the rephased seam.
  const centres=[];
  for(let j=0;j<count;j+=stride){
    const c=new T.Vector3();
    for(let k=0;k<sides;k++)c.add(delta.fromArray(xyz,(j+k)*3));
    centres.push(c.multiplyScalar(1/sides));
  }
  bundle.guide=()=>centres.map(p=>p.clone());
  bundle.geometry=bundle.mesh.geometry=g;bundle.samples=count/stride-1;bundle.lastKey='';
  return ()=>{
    bundle.geometry=bundle.mesh.geometry=source;bundle.samples=originalSamples;bundle.lastKey='';
    bundle.guide=originalGuide;g.dispose();
  };
}

export function installYCarriageStock(viewer) {
  const resolve=ref=>viewer.director.resolve([ref])[0];
  const geometry=bearingGeometry();
  const bearings=[['left','leftBearingHolder',377],['right',378,566]].map(([side,holder,shaft])=>{
    const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.38});
    return bearingInHousing(resolve(holder),resolve(shaft),side,geometry,material);
  });
  const entities=viewer.fasteners.entities;
  const restoreBundle=joinDoorLead(entities.get('xyWires'),entities.get('doorWireLead'));
  const rear=[[565,482],[376,480]].map(refs=>refs.map(resolve));
  return {bearings,restoreBundle,rear};
}

export function syncBearingMaterials(viewer,highlight) {
  for(const mesh of viewer.yCarriageStock?.bearings||[]){
    const housing=mesh.parent;
    const reference=Array.isArray(housing.material)?housing.material[0]:housing.material;
    const material=mesh.material;
    material.color.set(0xffffff);
    if(housing.userData.active)material.color.lerp(highlight,viewer.inspectionNodes?.has(housing)?.72:.28);
    material.emissive.copy(reference.emissive);
    material.emissiveIntensity=reference.emissiveIntensity;
    material.opacity=reference.opacity;
    material.transparent=reference.transparent;
    material.depthWrite=reference.depthWrite;
  }
}

export function addBearingGhost(viewer,housing,ghost) {
  const bearing=viewer.yCarriageStock?.bearings.find(mesh=>mesh.parent===housing);
  if(!bearing)return;
  const sleeve=new T.Mesh(bearing.geometry,ghost.material.clone());
  sleeve.position.copy(bearing.position);
  sleeve.quaternion.copy(bearing.quaternion);
  sleeve.scale.copy(bearing.scale);
  sleeve.renderOrder=ghost.renderOrder;
  ghost.add(sleeve);
}

// At step 5.12 the side assembly is loosely supported. The rear packet
// passes below the bent back edge while its shaft is coaxial with the sleeve.
// The rigid workpiece returns level before the shaft reaches the front clamp.
const tiltPivot=new T.Vector3(0,-.130,.318);
const lateralAxis=new T.Vector3(1,0,0);
export function tiltLooseRodFeed(actions,current) {
  for(const [i,actor] of actions.entries()){
    const feed=actor.looseRodFeed;
    if(!feed||current.index<feed.supportIndex||current.index>i)continue;
    const u=T.MathUtils.smoothstep(current.t,0,1);
    let tilt=1;
    if(current.index===feed.supportIndex)tilt=u;
    if(current.index===i)tilt=1-T.MathUtils.smoothstep(76.5*u,24,38);
    if(!tilt)continue;
    const rotation=new T.Quaternion().setFromAxisAngle(lateralAxis,-4*tilt*Math.PI/180);
    for(const mesh of feed.nodes){
      mesh.position.sub(tiltPivot).applyQuaternion(rotation).add(tiltPivot);
      mesh.quaternion.premultiply(rotation);
    }
  }
}

// Plus exposes two shareable rod operations. Use the same physical submotions
// as the Original kit while keeping those two public clocks and their keys.
export function withPlusYHolders(viewer,scene,state,source,original) {
  if(original||state.flow==='upgrade')return scene;
  const isFeed=state.flow==='build'&&!scene.full&&source.officialId===989448;
  if(!isFeed&&!scene.full&&state.flow==='build'&&(source.chapter<4||source.chapter===4&&source.officialStep<12))return scene;
  const stock=viewer.yCarriageStock;
  if(!stock||!stock.rear.some(([holder])=>scene.visible.includes(holder)))return scene;
  const offsets=Object.entries(rodData.frame.offsetsMM).map(([id,offset])=>({cadIndex:Number(id),offset}));
  const instanceOffsets=[...(scene.instanceOffsets||[]),...offsets];
  if(state.flow==='service')return {...scene,instanceOffsets};
  const includeScrews=nodes=>{
    const extra=stock.rear.filter(([holder,screw])=>nodes.includes(holder)&&!nodes.includes(screw)).map(([,screw])=>screw);
    return extra.length?[...nodes,...extra]:nodes;
  };
  const frame={...scene,visible:includeScrews(scene.visible),instanceOffsets,
    actors:scene.actors.map(a=>({...a,nodes:includeScrews(a.nodes)}))};
  if(!isFeed)return frame;
  const motions=withOriginalRodHolders({actors:[],workpiecePoses:[]},{chapter:4,officialStep:12,officialId:844362});
  const resolve=refs=>viewer.director.resolve(refs);
  const actions=motions.actors.map(a=>({...a,nodes:resolve(a.refs),
    path:(a.waypoints||[]).map(p=>new T.Vector3(...p).multiplyScalar(.001)),
    looseRodFeed:a.looseRodFeed&&{supportIndex:a.looseRodFeed.supportIndex,nodes:resolve(a.looseRodFeed.refs)}}));
  const starts=actions.filter(a=>a.looseRodFeed).map(a=>a.looseRodFeed.supportIndex);
  const actors=frame.actors.map((a,i)=>({...a,nodes:actions[starts[i]+2].nodes,
    guideGhost:false,focusMotion:true,
    focusBounds:i===0?[-201,-201,252,-110,224,365]:[109,-201,252,201,224,365],
    camera:'bottom-bench-perspective'}));
  return {...frame,actors,plan:{...frame.plan,pose:'underside',camera:'bottom-bench-perspective',
    workpiecePoses:motions.workpiecePoses,focus:[377,566,374,375]},
    rodPlayback:{actions,rightStart:starts[1]}};
}

export function posePlusRodFeed(scene,current) {
  const {actions,rightStart}=scene.rodPlayback;
  const clock=current.index===0?current.t*rightStart:rightStart+current.t*(actions.length-rightStart);
  const index=Math.min(actions.length-1,Math.floor(clock)),t=clock-index;
  const posed=new Set(),previewed=new Set();
  for(const [i,action] of actions.entries()){
    const before=i>index,{offset,rotation,pivot}=rigidMotion(action,before?0:i<index?1:t);
    for(const m of action.nodes){
      if(before&&(posed.has(m)||action.carry||action.reuse&&previewed.has(m)))continue;
      m.visible=!before||action.showBefore===true;
      m.position.copy(m.userData.sceneRestPosition).sub(pivot).applyQuaternion(rotation).add(pivot).add(offset);
      m.quaternion.copy(rotation).multiply(m.userData.sceneRestQuaternion);
      m.userData.active=!action.handling&&i===index&&clock<actions.length;
      if(!before)posed.add(m);else if(action.showBefore)previewed.add(m);
    }
  }
  tiltLooseRodFeed(actions,{index,t});
  scene.rodPlayback.phase=index;
}

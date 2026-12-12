import*as T from'three';
import {loadNativePacketAssets} from './native-packet-assets.js';
import{readFrozenBoundary}from'./boundary/frozen-boundary-reader.js';import{bindSharedBoundary}from'./routing/boundary-interface.js';import{createCoordinatedEntry}from'./entry-earth/compose-entry.js';import{createFrozenEventFe}from'./boundary/entry-fe-interface.js';import{createFastMaterialRenderer}from'./material/fast-material.js';import{Spline,Metres}from'./routing/blue-curve.js';
const B=new URL('./boundary/frozen-boundary-v1/',new URL("../../cable-assembly/inputs.js",import.meta.url).href),P=new URL('./',new URL("../../cable-assembly/inputs.js",import.meta.url).href),json=b=>JSON.parse(new TextDecoder().decode(b)),floats=b=>new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));let pending;
export function prepareStep349Inputs(read=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Step349 input unavailable: '+url);return new Uint8Array(await r.arrayBuffer());}){
 return pending??=prepare(read).catch(e=>{pending=undefined;throw e;});
}
async function prepare(read){const state=json(await read(new URL('state.json',B))),names=[state.materialProfiles,'material-position.bin','material-normal.bin','unjoined-model.json',state.unjoinedModel,state.seatedProxy,...state.surfaces.map(s=>s.file)],bytes=new Map(await Promise.all(names.map(async n=>[n,await read(new URL(n,B))]))),params=readFrozenBoundary(state,n=>bytes.get(n)),boundary=bindSharedBoundary(params),
 [other,packet]=await Promise.all([
  Promise.all(['./earth/rest-data.json','./bundle/blue3-route.json','./route/boxLower-source-position.bin','./route/boxLower-source-normal.bin','event-fe.json','event-fe.bin'].map(name=>read(new URL(name,P)))),
  loadNativePacketAssets(read)
 ]),feData=json(other[0]),fe=createFrozenEventFe({referenceData:feData,eventState:state}),blueRoute=json(other[1]),incomingBlue={positions:floats(other[2]),normals:floats(other[3]),curve:new Metres(new Spline(blueRoute))},event=json(other[4]),eventBytes=other[5];
 return{state,boundary,feData,program:createCoordinatedEntry({boundary,fe}),writer:createFastMaterialRenderer(params.materialSource),blueRoute,incomingBlue,event,eventBytes,
  packetOptions:{calibration:packet.calibration,anatomy:packet.anatomy,loadScene:async url=>packet.scenes[url.includes('2-215083-4')?0:1].scene},
  createFeGroup(){const group=new T.Group();group.name='step349 frozen FE event';const staticGroup=new T.Group();staticGroup.scale.setScalar(.001);group.add(staticGroup);const steel=new T.MeshStandardMaterial({color:'#bdc1c0',metalness:.72,roughness:.33}),black=new T.MeshStandardMaterial({color:'#303432',roughness:.72});
   for(const r of event.rows){const b=eventBytes.slice(r.offset,r.offset+r.count*12),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(floats(b),3));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();const mesh=new T.Mesh(g,r.kind==='wire'?black:steel);mesh.name=r.label;mesh.userData={step349Supplement:true,eventSourceSHA256:r.sha256,part:r.label};staticGroup.add(mesh);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(feData.positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(feData.normals,3));const ix=[];for(let i=1;i<=512;i++)for(let j=1;j<=8;j++){const a=9*(i-1)+j-1,b=9*i+j-1;ix.push(a,b,a+1,b,b+1,a+1);}g.setIndex(ix);const mesh=new T.Mesh(g,black);mesh.name='feWire45';mesh.userData={step349Supplement:true,part:'feWire45'};group.add(mesh);return{group,entity:{mesh,radius:1.1,samples:512},materials:[steel,black]};}
 };
}

// SPDX-License-Identifier: MIT
import * as T from 'three';
import {M54_REMOVAL} from '../gen2-upgrade-a01-port-motion.js';

export const PORT_STEPS={remove:1111084,install:1113772,connect:1113782};
const tubeIDs=['ptfeTube','bowdenBend'];
const lines={
  1111084:[1111627,1111628,1111629,1111630,1111631],
  1113772:[1116107,1116108],1113782:[1113783,1116126,1116127]
};
const x=-2.943578351826,y=-58.395252401324;
const smooth=T.MathUtils.smoothstep;
const left=[-.65,-1,.53],right=[.68,-1,.56];
const inspectionPose=()=>({pivot:new T.Vector3(),offset:new T.Vector3(),rotation:new T.Quaternion()});
const local=(id,label,kind,source,spec={})=>({
  refs:[818],axis:[0,0,1],distance:0,reuse:true,handling:true,showBefore:true,guideGhost:false,
  focusMotion:true,focusRefs:[],operationFocus:[],focusMinDistance:43,focusPadding:3,
  focusBounds:[x-12,y-14,422,x+12,y+12,457],cameraDirectionCAD:left,
  rigidPose:inspectionPose,gen2Port:kind,label,officialLine:id,primaryLineID:id,
  gen2Source:{manualID:2435,guideID:source.gen2Source.guideID,stepID:source.officialId,lineIDs:[id],binding:'exact-line'},...spec
});

// Both fitting pieces retain their original body frame. The tool works one flat
// before the loose thread turns by hand. The free fitting clears the cover
// vertically before crossing towards its existing storage position.
export function removalMotion(u){
  const releaseDegrees=1440;
  const turn=u<.35?30*smooth(u,.15,.35):30+(releaseDegrees-30)*smooth(u,.48,.75);
  // Four illustrative turns clear the complete 3 mm model spigot at .8 mm pitch.
  const threadTravel=turn/360*M54_REMOVAL.nominalMetricCoarsePitchMM;
  const lift=threadTravel+14.8*smooth(u,.75,.83)-12*smooth(u,.94,1);
  return {turn,lift,forward:25*smooth(u,.83,.94)};
}
function fittingPose(m){
  const q=new T.Quaternion();
  if(m.turn%360!==0)q.setFromAxisAngle(new T.Vector3(0,0,1),m.turn*Math.PI/180);
  return {pivot:new T.Vector3(...M54_REMOVAL.pivotCADMM).multiplyScalar(.001),rotation:q,offset:new T.Vector3(0,-m.forward,m.lift).multiplyScalar(.001)};
}
function pressurePose(kind,u){
  if(kind==='removeFitting')return removalMotion(u);
  if(kind==='placeFitting')return removalMotion(1-u*.52);
  return removalMotion(.48*(1-u));
}
export function upgradePortProgram(id,source,previous){
  if(!lines[id])return null;
  const expected=lines[id],g=source.gen2Source;
  if(g.manualID!==2435||g.guideID!==(id===1111084?1110664:1110672)||source.primaryInstructions.map(l=>l.lineID).join()!==expected.join())throw Error('Upgrade PTFE guide or line order changed');
  const program={workspace:'printer',seed:[],chapter:0,step:0,gen2PhysicalDispatch:'none',gen2Generation:'retained-plus',
    focus:[818],focusPadding:13,camera:'service-fan-connect',pendingMechanicalActions:[],gen2PortSource:id};
  const actor=(line,label,kind,spec)=>local(line,label,kind,source,spec);
  const material=(line,label,kind,to,extra={})=>actor(line,label,kind,{refs:undefined,rigidPose:undefined,flex:tubeIDs.slice(),to,gen2A01Guide:true,...extra});
  const fitting=(line,label,kind,extra={})=>actor(line,label,kind,{gen2A01Fitting:true,rigidPose:u=>fittingPose(pressurePose(kind,u)),...extra});
  if(id===PORT_STEPS.remove){
    const inherited=previous(id,source);
    if(inherited.actors.map(a=>a.officialLine).join()!=='1111628,1111630,1111631')throw Error('Retained port primitives changed');
    const lift=material(1111628,'Bowden-bendを上へずらして継手を出す','lift',6);
    const pull=material(1111630,'コレットを押したままPTFEチューブを抜く','pull',8,{focusBounds:[x-14,y-14,426,x+14,y+14,479]});
    return {...program,gen2A01Guide:true,actors:[
      actor(1111627,'プリンターの内側からヘッドの継手を見る','inside',{inspection:true}),
      lift,actor(1111629,'黒いコレットを二本の指で押し下げる','press'),
      pull,fitting(1111631,'ユニバーサルレンチの8 mm口で継手を緩めて外す','removeFitting',{focusBounds:[x-12,y-31,424,x+8,y+5,446],cameraDirectionCAD:[-.74,-.32,1]})
    ]};
  }
  if(id===PORT_STEPS.install)return {...program,actors:[
    fitting(1116107,'外しておいた継手をヒートシンクに入れてねじ込む','placeFitting',{cameraDirectionCAD:right,focusBounds:[x-16,y-37,419,x+16,y+12,453]}),
    fitting(1116108,'ユニバーサルレンチで継手をしっかり締める','tighten',{cameraDirectionCAD:right})
  ]};
  return {...program,actors:[
    material(1113783,'外しておいたPTFEチューブを継手の奥まで差し込む','insert',9,{cameraDirectionCAD:right,focusBounds:[x-12,y-12,425,x+12,y+12,479]}),
    material(1116126,'Bowden-bendを下げて継手にかぶせる','lower',10,{cameraDirectionCAD:right}),
    actor(1116127,'ヘッド側からチューブの経路とねじれを確認する','inspectHead',{inspection:true,focusBounds:[-26,-82,430,68,17,525],cameraDirectionCAD:left}),
    actor(1116127,'反対側のガイドから側面の差込口まで経路を確認する','inspectSide',{inspection:true,focusBounds:[182.8,29,306,202.8,49,326],focusMinDistance:22,focusPadding:1,cameraDirectionCAD:[-.35,.6,.15]})
  ]};
}

function wrenchMesh(){
  // Working 8 mm opening with rendering clearance. Secondary tool notches
  // and the thin plate are illustrative, traced in proportion to photo 1111087.
  const outline=[[6,4],[-4.9,4],[-4.9,-4.08],[6,-4.08],[5,-6.3],[.6,-7.2],[-3.5,-7.2],[-6,-5.1],
    [-14,-4.1],[-18,-3.7],[-38,-3.7],[-42,-5.4],[-47,-4.6],[-46,-2.6],[-42,-2.6],[-41.2,0],[-44,1.8],[-47,1.8],
    [-47.8,4.3],[-44,6.1],[-40,5.8],[-38,3.8],[-15,3.6],[-10,5.2],[-9.3,7.3],[-6,7.1],[-4.2,5.9],[.8,7],[5.2,6.1]];
  const shape=new T.Shape(outline.map(p=>new T.Vector2(...p)));
  const geometry=new T.ExtrudeGeometry(shape,{depth:1.1,bevelEnabled:false});geometry.translate(0,0,-.55);geometry.scale(.001,.001,.001);
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0xadb6bc,metalness:.65,roughness:.35}));
  mesh.name='Universal wrench · 8 mm';mesh.userData.geometryRole='upgradePtfeWrench';mesh.visible=false;
  // The tool is a separate moving prop. Keep it out of the fitting's fit bounds.
  mesh.boundingBox=new T.Box3();return mesh;
}
const owners=new WeakMap();
function portOwner(v,stocks){
  let o=owners.get(v);if(o)return o;
  const body=stocks[0].mesh,collet=stocks[1].mesh;
  if(body.geometry.boundingBox===null)body.geometry.computeBoundingBox();
  if(body.geometry.boundingBox.max.z>.437||collet.geometry===body.geometry)throw Error('Expected ordered M5-4 body and crown');
  const g=body.geometry,p=g.attributes.position;
  const top=[];for(let i=0;i<p.count;i++)if(p.getZ(i)>.4348004)top.push([i,p.getZ(i)]);
  const wrench=wrenchMesh();body.add(wrench);
  o={body,collet,p,top,wrench,press:0};owners.set(v,o);return o;
}
function slide(o,press){
  if(press===o.press)return;
  // The visible nose travels with the rigid crown. Clip its nested section
  // at the fixed shoulder; the hex, bore centre and radial dimensions stay put.
  for(const [i,z] of o.top)o.p.setZ(i,Math.max(.4348004,z-.00065*press));
  o.p.needsUpdate=true;o.press=press;
}
export function clearPort(v){
  const o=owners.get(v);if(!o)return;
  slide(o,0);o.wrench.visible=false;
}
export function retirePort(v){
  const o=owners.get(v);if(!o)return;clearPort(v);o.wrench.removeFromParent();o.wrench.geometry.dispose();o.wrench.material.dispose();owners.delete(v);
}
export function followPort(v){
  const plan=v.operationScene?.plan;
  if(!plan?.gen2PortSource||v.operationScene.full||!v.sceneActors?.length||!v.gen2UpgradeA01Guide?.active)return;
  const o=portOwner(v,v.gen2UpgradeA01Guide.fitting);
  const clock=v.operationProgress*v.sceneActors.length,i=Math.min(v.sceneActors.length-1,Math.floor(clock)),u=clock-i;
  const kind=v.sceneActors[i].gen2Port;
  const press=kind==='press'?smooth(u,0,1):kind==='pull'?1-smooth(u,.65,.84):0;
  slide(o,press);
  // The normal actor writer resets the pair to its absolute pose on every seek.
  if(press)o.collet.position.z-=press*.00065;
  const work=kind==='removeFitting'?u:kind==='tighten'?.48*(1-u):1;
  const tool=o.wrench;tool.visible=(kind==='removeFitting'||kind==='tighten')&&work>0&&work<.48;
  {
    const d=tool.visible?12*(1-smooth(work,0,.15)+smooth(work,.35,.48)):12,angle=Math.PI/3;
    tool.position.set((x-d*Math.cos(angle))*.001,(y-d*Math.sin(angle))*.001,.4299);
    tool.rotation.z=angle;
  }
}


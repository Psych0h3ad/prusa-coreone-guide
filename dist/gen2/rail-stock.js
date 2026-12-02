import * as T from 'three';
import {TieRoute} from '../tie-path.js?v=20261111-94';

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
  const originalSamples=bundle.samples;
  bundle.geometry=bundle.mesh.geometry=g;bundle.samples=count/stride-1;bundle.lastKey='';
  return ()=>{
    bundle.geometry=bundle.mesh.geometry=source;bundle.samples=originalSamples;bundle.lastKey='';
    g.dispose();
  };
}

export function syncKitRailStock(viewer,enabled) {
  const prior=viewer.kitRailStock;
  if(enabled===Boolean(prior))return;
  if(!enabled){
    prior.restoreBundle();
    for(const mesh of prior.bearings)mesh.removeFromParent();
    prior.geometry.dispose();prior.material.dispose();
    for(const [tie,route] of prior.routes){tie.routeModel=route;tie.lastKey='';}
    delete viewer.kitRailStock;
    return;
  }
  const resolve=ref=>viewer.director.resolve([ref])[0];
  const housings=[resolve('leftBearingHolder'),resolve(378)],rods=[resolve(377),resolve(566)];
  const screw=resolve(520),ties=['xy1','xy2','xy3'].map(id=>viewer.fasteners.entities.get(id));
  if(!screw||housings.includes(undefined)||rods.includes(undefined)||ties.some(t=>!t?.routeModel))throw Error('Gen2 rail stock incomplete');
  const restoreBundle=joinDoorLead(viewer.fasteners.entities.get('xyWires'),viewer.fasteners.entities.get('doorWireLead'));
  const routes=ties.map(t=>[t,t.routeModel]);
  for(const [tie,route] of routes){
    // Keep the lock and both plate slots. Turn the emerging free tail down
    // sooner, while retaining the original route's arc-length stock partition.
    tie.routeModel=new TieRoute({...route.def,approachLead:1.15,tailBend:1.8});
    tie.lastKey='';
  }
  const geometry=bearingGeometry(),material=new T.MeshStandardMaterial({vertexColors:true,metalness:.48,roughness:.38});
  const bearings=housings.map((h,i)=>bearingInHousing(h,rods[i],i?'right':'left',geometry,material));
  viewer.kitRailStock={bearings,geometry,material,screw,routes,restoreBundle,
    tie:ties[1].mesh,bundle:viewer.fasteners.entities.get('xyWires').mesh};
}

export function withKitRailWiring(stock,scene,step) {
  // The 5.72 reading card has no actors. Its completed wiring belongs to
  // the next display of the same assembly, including the 5.74 rigid carry.
  const routed=scene.full||step.chapter>4||(step.chapter===4&&step.officialStep>72);
  if(!routed||!scene.visible.includes(stock.tie))return scene;
  const include=nodes=>nodes.includes(stock.bundle)?nodes:[...nodes,stock.bundle];
  const final={xy1:5,xy2:5,xy3:5,xyWires:1};
  return {...scene,visible:include(scene.visible),flexStates:{...scene.flexStates,...final},
    finalFlexStates:{...scene.finalFlexStates,...final},
    actors:scene.actors.map(actor=>!actor.flex&&actor.nodes.includes(stock.tie)
      ?{...actor,nodes:include(actor.nodes)}:actor)};
}

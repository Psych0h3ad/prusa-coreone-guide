import {Quaternion, Vector3} from 'three';
import {poseOnPath} from './assembly-director.js?v=20261113-116';

// Dimensions in printer CAD millimetres. The 802 hinge and 800 axle come
// from the native screws. Solve the transverse joint against the 3 mm hook
// radius, keeping the nut on both M3x30 axes. Angles describe this guide pose.
const hinge = [-12.3941536, -58.4953777, 414.147763];
const axle = [-6.443571, -58.3952524, 377.500413];
const arm = [793, 796, 797, 803, 'idlerBearing1', 'idlerBearing2', 'idlerPin1', 'idlerPin2'];
// CAD 793 is 13.2 mm long. Seat its short end on the adjacent lever-A land.
// On the hinge axis, center the assembled lever between the ring and motor.
const axialPose = (refs,y) => ({refs,pivot:axle,rotation:[0,0,0],offset:[0,y,0]});
const benchSeat = [axialPose([793],-.30)];
const mountedSeat = [...benchSeat,axialPose(arm,.25)];
const fork = [798, 808, 809, 810, 'idlerSwivelSpacer'];
const nut = [799, 801, 802];
const tension = [805, 815];
const armAngle = -1;
const forkAngle = -2.398820385684463;
const nutX = -1.9295216494424354;
// The first lip reached at both screw mouths is x=-13.5942 in the source
// nut frame. Screw tips are x=-13.8436. The opposite molded lip is stepped.
const screwX = nutX + .2494;
const exposedX = 3.8;
const entryX = -3.0;
const pose = (refs, pivot, angle, x) => ({refs,pivot,rotation:[0,angle,0],offset:[x,0,0]});
const rest = [pose(arm,axle,armAngle,0),pose(fork,hinge,forkAngle,nutX),
  pose(nut,hinge,0,nutX),pose(tension,hinge,0,screwX)];

export function classicIdlerScene(viewer,scene,state,step,book) {
  if (state.flow!=='build' || ![982324,860180].includes(book.steps[0]?.officialId)) return scene;
  return idlerMountScene(viewer,scene,step);
}

export function gen2IdlerScene(viewer,scene,state,step,book) {
  if(state.flow!=='build'||book.manualID!==2454)return scene;
  const source=scene.plan?.gen2Source;
  if(source&&(source.manualID!==2454||source.stepID!==step.officialId))return scene;
  return idlerMountScene(viewer,scene,step);
}

function idlerMountScene(viewer,scene,step) {
  if (scene.visible.some(m=>m.userData.cadIndex===793)) {
    const mounted=scene.full || step.chapter>5 || (step.chapter===5 && step.officialStep>=11);
    const seating=mounted?mountedSeat:benchSeat;
    scene={...scene,plan:{...scene.plan,workpiecePoses:[...seating,...(scene.plan.workpiecePoses||[])]}};
  }
  // The usual destination ghost has depth testing disabled. Here it paints
  // the entire future shaft through the opaque cheeks before the screw enters.
  if (!scene.full && [993751,849813,1129141].includes(step.officialId))
    return {...scene,actors:scene.actors.map(actor=>({...actor,guideGhost:false}))};
  if ((!scene.full && (step.chapter<5 || (step.chapter===5 && step.officialStep<11))) ||
      !scene.visible.some(m=>m.userData.cadIndex===796)) return scene;
  if (!scene.full && step.chapter===5 && step.officialStep<18) {
    const plan={...scene.plan,workpiecePoses:[rest[0],...(scene.plan.workpiecePoses||[])]};
    if (step.officialStep!==11) return {...scene,plan};
    return {...scene,plan,idlerAxleEntry:{nodes:viewer.director.resolve(arm),
      origin:new Vector3(...axle).multiplyScalar(.001),axis:new Vector3(0,1,0),turn:new Quaternion()}};
  }
  const plan={...scene.plan, workpiecePoses:[...rest,...(scene.plan.workpiecePoses||[])],
    idlerSpringMinimum:13.9+screwX};
  if (scene.full || ![849851,993789,1129179].includes(step.officialId)) return {...scene,plan};
  const standOff=entryX-nutX, pickup=exposedX-screwX;
  const paths=[
    [[35+pickup,0,0],[pickup,0,0]],
    [[standOff,0,25],[standOff,0,0],[0,0,0]],
    [[pickup,0,0],[0,0,0]]
  ];
  const actors=scene.actors.map((actor,i)=>({...actor,waypoints:paths[i],exactWaypoints:true,
    guideGhost:false,focusMotion:true,focusPadding:5,focusMinDistance:63,
    focusBounds:[[-15,-66,410,53,-51,427],[-36,-69,406,6,-46,446],[-33,-70,406,24,-46,428]][i],
    cameraDirectionCAD:i===0?[-1,-.7,.6]:[-1,-.45,.63],
    guideRadius:2.4,guideTube:.12,guideArrowLength:1.4}));
  return {...scene,plan,actors,idlerPresentation:{
    fork:viewer.director.resolve(fork),
    axis:new Vector3(0,1,0),point:new Vector3(),turn:new Quaternion()
  }};
}

// Rotate about the moving pivot, after the ordinary rigid draw pose.
// Each seek starts from the scene frame, independently of previous seeks.
function unwind(nodes,pivot,degrees,remaining,axis,point,turn) {
  turn.setFromAxisAngle(axis,-degrees*remaining*Math.PI/180);
  for (const m of nodes) {
    point.fromArray(pivot).multiplyScalar(.001).add(m.position).sub(m.userData.sceneRestPosition);
    m.position.sub(point).applyQuaternion(turn).add(point);
    m.quaternion.premultiply(turn);
  }
}
export function followIdlerPresentation(viewer,current) {
  const entry=viewer.operationScene.idlerAxleEntry;
  if (entry && current.index===0 && current.t<.90) {
    const u=Math.max(0,(current.t-.75)/.15);
    const offset=poseOnPath(viewer.sceneActors[0].path,current.t);
    entry.turn.setFromAxisAngle(entry.axis,armAngle*u*u*(3-2*u)*Math.PI/180);
    for (const m of entry.nodes) {
      m.position.copy(m.userData.restPosition);
      m.position.y=m.userData.sceneRestPosition.y; // The entry rotation preserves the seated axial coordinate.
      m.quaternion.copy(m.userData.restQuaternion);
      if (u>0) {
        m.position.sub(entry.origin).applyQuaternion(entry.turn).add(entry.origin);
        m.quaternion.premultiply(entry.turn);
      }
      m.position.add(offset);
    }
  }
  const joint=viewer.operationScene.idlerPresentation;
  if (!joint) return;
  if (current.index===0) {
    // Start with two loose 15 x 5 mm springs beyond the screw tips. Thread
    // each spring over its stationary shank before inserting both screws.
    const actor=viewer.sceneActors[0],t=current.t;
    const fraction=value=>Math.max(0,Math.min(1,value));
    const insert=fraction((t-.60)/.40);
    const stock=poseOnPath(actor.path,t),staged=poseOnPath(actor.path,insert);
    const dx=staged.x-stock.x;
    for(const node of actor.nodes){
      node.position.x+=dx;
      const spring=node.userData.springShape;
      if (!spring)continue;
      const start=spring.screw===805?0:.30;
      const u=fraction((t-start)/.28);
      // Head-to-tip length is 30 mm; allow 2 mm before the first coil.
      node.position.x-=.032*(1-u*u*(3-2*u));
    }
    return;
  }
  if (current.index!==1 || current.t>=1/3) return;
  const u=current.t*3;
  unwind(joint.fork,[hinge[0]+nutX,hinge[1],hinge[2]],forkAngle,1-u*u*(3-2*u),
    joint.axis,joint.point,joint.turn);
}

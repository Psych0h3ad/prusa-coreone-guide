// MIT. One+ 3.45, in printer CAD coordinates (mm).
import * as T from 'three';
import {Arc,Section,join,path} from './cable-assembly/earth/curves.js';
import {roundedCablePath} from './lcd-cable-motion.js';
import {FE12_FRONT_TURN_Y} from './fe-source-carry-curves.js';

const v=(x,y,z)=>new T.Vector3(x,y,z);
const forward=v(0,-1,0),back=v(0,1,0);
const grip=6.2;
const feedBounds=[35,-263,-48,192,175,4];
const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);

export function rightBaseFeedPlan(plan,rest,poseAt){
 const first=plan.actors[0];
 if(first.flex?.[0]!=='earthR')throw Error('Expected right FE feed before the three tie closures');
 const {flex,to,...source}=first;
 const actor={...source,refs:['feTerminal1'],feCarryEvent:'right-base-feed',
  handling:true,showBefore:true,guideGhost:false,focusMotion:true,
  anchors:[new T.Vector3().setFromMatrixPosition(rest).multiplyScalar(1000).toArray()],
  // Sightline from below the base. The two profiles cover this run in projection.
  transparentRefs:[22,6],cameraDirectionCAD:[-.65,-.4,-1],focusBounds:feedBounds,focusPadding:6,rigidPose:poseAt};
 return {...plan,viewBounds:feedBounds,teachingCamera:undefined,feRightBaseFeed:true,seed:[...plan.seed,'feWire12'],actors:[actor,...plan.actors.slice(1)]};
}

export function createRightBaseFeed(span,rest){
 const finalPort=new T.Vector3().setFromMatrixPosition(rest).multiplyScalar(1000);
 const finalAxis=new T.Vector3().setFromMatrixColumn(rest,2).normalize();
 const settled=span.solve(finalPort,finalAxis.clone().negate());
 const reference=settled.curve.curves;
 const fixed=reference.slice(0,3),fixedLength=fixed.reduce((n,c)=>n+c.getLength(),0);
 const arm1=fixed.at(-1).getPointAt(1),arm2=reference[6].getPointAt(0);
 const bendRadius=(arm2.x-arm1.x)/2;

 const finalGrip=finalPort.clone().addScaledVector(finalAxis,-grip);
 let cachedRoute,cachedFrame;

 function route(relaxed){
  if(cachedRoute?.relaxed===relaxed)return cachedRoute;
  // While the rigid nose crosses the bands, keep both its entrance and exit
  // straight and clear of the plate. Relax the routed wire only after exit.
  const inlet=v(180.8,T.MathUtils.lerp(166,122.9,relaxed),T.MathUtils.lerp(-12,-5.3,relaxed));
  const enter=v(46,-156,-19.5).lerp(v(45,-174,-27.2),relaxed);
  const exit=v(40,-219,-19.5).lerp(v(41,-207,-27.2),relaxed);
  // Stay in front of the right motor mount during the sideways transfer.
  // Restore the original diagonal downstream of the forward tie.
  const seatedCorner=v(180.8,FE12_FRONT_TURN_Y,-5.3);
  const bend=v(inlet.x,-128,inlet.z).lerp(seatedCorner,relaxed);
  const diagonal=seatedCorner.lerp(v(45,-174,-27.2),.33);
  const middle=v(136,-128,-13).lerp(diagonal,relaxed);
  const corner=roundedCablePath([inlet,bend,middle,enter,exit,
   finalGrip.clone().addScaledVector(finalAxis,-8),finalGrip]);
  const track=path(corner.curves);
  return cachedRoute={relaxed,track,inlet};
 }

 function at(u){
  if(cachedFrame?.u===u)return cachedFrame;
  if(u===1)return cachedFrame={u,port:finalPort,matrix:rest};
  // Feed the crimp square through the eyes and the front flange. Once the
  // operator holds the plug outside, the free run settles into the 3.46 route.
  const relaxed=smooth(u,.90,1);
  const {track,inlet}=route(relaxed),length=track.getLength();
  const finish=T.MathUtils.clamp((u-.8)/.1,0,1);
  const travel=(Math.min(u,.8)+.1*finish*(1+finish-finish*finish))/.9;
  const fed=T.MathUtils.lerp(6,length,travel);
  const fraction=fed/length,gripStart=track.getPointAt(fraction);
  const aim=-.13*smooth(-gripStart.y,140,158)*(1-smooth(-gripStart.y,208,225));
  const tangent=track.getTangentAt(fraction);
  const axis=v(aim,-1,0).normalize().lerp(tangent,smooth(u,.79,.845)).normalize();
  const port=gripStart.clone().addScaledVector(axis,grip);
  const rotation=new T.Quaternion().setFromUnitVectors(finalAxis,axis);
  const matrix=travel>=1?rest.clone():new T.Matrix4().makeRotationFromQuaternion(rotation).multiply(rest).setPosition(port.clone().multiplyScalar(.001));
  // After the nose has crossed the rear tie, draw the inlet towards that tie
  // without moving the nose. This transfers stock from the return into the run.
  const inletTrim=(inlet.y-122.9)*smooth(u,.37,.78);
  const entry=join(arm2,back,track.getPointAt(inletTrim/length),forward,10);
  // Preserve a straight crimp entry even when the hand moves sideways.
  const neckLength=Math.min(fed*.75,16)*(1-smooth(u,.79,.845));
  const cut=(fed-neckLength)/length,laid=new Section(track,inletTrim/length,cut);
  const neck=neckLength>0?join(track.getPointAt(cut),track.getTangentAt(cut),gripStart,axis,neckLength/3):null;
  const laidLength=laid.getLength()+(neck?.getLength()??0);
  return cachedFrame={u,entry,laid,neck,laidLength,gripStart,port,matrix};
 }

 function wireAt(q){
  if(q.u===1)return settled;
  // The two parallel legs take up exactly the stock that has not yet fed
  // through the eyes. Their semicircular return retains its 8 mm radius.
  const spare=span.stockMM-fixedLength-Math.PI*bendRadius-q.entry.getLength()-q.laidLength-grip;
  const y=(arm1.y+arm2.y-spare)/2;
  if(y>arm2.y)throw Error('Right base feed exceeds FE1–FE2 stock');
  const left=v(arm1.x,y,arm1.z),right=v(arm2.x,y,arm2.z);
  const curve=path([...fixed,new T.LineCurve3(arm1,left),
   new Arc(left.clone().add(v(bendRadius,0,0)),v(-1,0,0),forward,bendRadius,Math.PI),
   new T.LineCurve3(right,arm2),q.entry,q.laid,...(q.neck?[q.neck]:[]),
   new T.LineCurve3(q.gripStart,q.port)]);
  const lengthMM=curve.getLength();
  return {curve,report:{stockMM:span.stockMM,lengthMM,residualMM:lengthMM-span.stockMM,
   radiusMM:1.2,gripMM:grip,startMM:span.start.toArray(),endMM:q.port.toArray()}};
 }
 return {at,wireAt};
}

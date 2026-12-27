// MIT. Source-owned complete FE graph. No secondary Viewer or geometry factory.
import * as T from 'three';
import {resolveFESourceState,createFESourcePositions} from './fe-source-state.js';
import {FLOWS} from './data.js?v=20261112-113';
import {operationAt} from './assembly-director.js?v=20261113-116';
import {createRightBaseFeed,rightBaseFeedPlan} from './fe-right-base-feed.js';
import {sourceCarryPlan} from './fe-source-carry-plan.js';
import {createSourceSpan12,earlySourceSpan45} from './fe-source-carry-curves.js';
import {createFELeaseRegistry} from './fe-service-lease.js';
import {coreXYFE5Frame,guideRearFE45} from './fe5-assembly-clearance.js';
const V=p=>new T.Vector3(...p),mm=.001,smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);},Z=V([0,0,1]);
export function commonFEFrame(viewer,m){if(m.matrixAutoUpdate)m.updateMatrix();let M=m.matrix.clone(),p=m.parent;while(p&&p!==viewer.printer){if(p.matrixAutoUpdate)p.updateMatrix();M.premultiply(p.matrix);p=p.parent;}if(p!==viewer.printer)throw Error('FE anchor left common printer frame');return M;}
const frameMatrix=f=>{const[x,y,z]=f.basisColumns,o=f.originMM;return new T.Matrix4().set(x[0],y[0],z[0],o[0]*mm,x[1],y[1],z[1],o[1]*mm,x[2],y[2],z[2],o[2]*mm,0,0,0,1);};
function rigidFromMatrix(desired,rest){const m=desired.clone().multiply(rest.clone().invert()),offset=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();m.decompose(offset,rotation,scale);return{offset,rotation,pivot:new T.Vector3()};}
export function createFESourceCarry({viewer,owner,prepared,parts,rest,field,motion,pose,writeTube}){
 const sourcePosition=createFESourcePositions(FLOWS.build.steps),span12=createSourceSpan12(),anchor1=viewer.meshes.find(m=>m.userData.part==='lcdFaston'),anchor5=viewer.meshes.find(m=>m.userData.cadPath?.includes(372));if(!anchor1||!anchor5)throw Error('Actual complete FE mating anchors required');
 const local1=commonFEFrame(viewer,anchor1).invert().multiply(frameMatrix(prepared.frames['FE1-mated'])),local5=commonFEFrame(viewer,anchor5).invert().multiply(frameMatrix(prepared.frames['FE5-mated'])),loose1=rest.get('feTerminal1').clone(),leases=createFELeaseRegistry({viewer,owner,parts,preflight:()=>owner.preflight()}),early=field.wire45(motion.at(0),V([0,8,0])).curve;let turn=null,lastKey='',report=null,lastPolicy;
 let rightFeed;
 const target1=()=>commonFEFrame(viewer,anchor1).multiply(local1),target5=()=>commonFEFrame(viewer,anchor5).multiply(local5);
 function event(event,q=operationAt(viewer.operationProgress,viewer.sceneActors?.length||1)){const i=viewer.sceneActors?.findIndex(a=>a.feCarryEvent===event)??-1;return i<0?0:q.index<i?0:q.index>i?1:smooth(q.t);}
 function interpolate(a,b,t){if(t===0)return a.clone();if(t===1)return b.clone();const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),bp=new T.Vector3(),bq=new T.Quaternion(),bs=new T.Vector3();a.decompose(p,q,s);b.decompose(bp,bq,bs);return new T.Matrix4().compose(p.lerp(bp,t),q.slerp(bq,t),s.lerp(bs,t));}
 function fiveMatrix(t){const start=frameMatrix({originMM:motion.at(1).port.toArray(),basisColumns:[[0,-1,0],[1,0,0],[0,0,1]].map(p=>V(p).applyQuaternion(motion.at(1).rotation).toArray())}),end=target5();if(t>.5)return coreXYFE5Frame(t*2-1,end);const via=coreXYFE5Frame(0,end),u=t*2,frame=interpolate(start,via,u);return interpolate(u<.5?start:end,u<.5?end:via,smooth(u<.5?u*2:u*2-1)).setPosition(new T.Vector3().setFromMatrixPosition(frame));}
 function earlyRing(t){const start=V([-142.5,172.1,-30]),via=V([-142.5,172.1,8]),end=V([-134.199394,175.2,18.645974]);return (t<.65?start.clone().lerp(via,t/.65):via.clone().lerp(end,(t-.65)/.35)).sub(V([-134.199394,167.2,18.645974]));}
 function earlyFive(t){const p=motion.at(0),end=p.port.clone(),via=V([-105,172.1,8]),start=V([-105,172.1,-35]);p.port=t<.65?start.clone().lerp(via,t/.65):via.clone().lerp(end,(t-.65)/.35);return p;}
 function undoTurn(){if(!turn)return;const s=viewer.rearSupports;if(s===turn.support){s.matrixAutoUpdate=turn.auto;s.matrix.copy(turn.local);s.position.copy(turn.position);s.quaternion.copy(turn.q);s.scale.copy(turn.scale);}turn=null;}
 function stand(t){if(!viewer.sceneActors?.length)return;if(!turn){viewer.printer.updateMatrixWorld(true);const s=viewer.rearSupports;if(s.matrixAutoUpdate)s.updateMatrix();turn={signature:viewer.sceneSignature,startP:viewer.printer.position.clone(),startQ:viewer.printer.quaternion.clone(),support:s,auto:s.matrixAutoUpdate,local:s.matrix.clone(),position:s.position.clone(),q:s.quaternion.clone(),scale:s.scale.clone(),world:s.matrixWorld.clone()};}const endQ=new T.Quaternion().setFromAxisAngle(V([1,0,0]),-Math.PI/2);viewer.printer.position.copy(turn.startP).lerp(viewer.printerOrigin,t);viewer.printer.position.y+=100*Math.sin(Math.PI*t);viewer.printer.quaternion.copy(turn.startQ).slerp(endQ,t);viewer.printer.updateMatrixWorld(true);const s=turn.support;s.matrixAutoUpdate=false;s.matrix.copy(viewer.printer.matrixWorld.clone().invert().multiply(turn.world));s.matrixWorldNeedsUpdate=true;viewer.printer.updateMatrixWorld(true);}
 const api={leases,get policy(){return lastPolicy;},matingFrames(){return{lcd:target1(),corexy:target5()};},get report(){return report;},planFor(plan,step,flow){
  if(flow==='build'&&step.officialId===986459&&!step.originalSource){
   rightFeed??=createRightBaseFeed(span12,loose1);
   return rightBaseFeedPlan(plan,loose1,t=>rigidFromMatrix(rightFeed.at(smooth(t)).matrix,loose1));
  }
  const p=sourceCarryPlan(plan,step,flow);return p.feSourceCarry?{...p,actors:p.actors.map(spec=>{const e=spec.feCarryEvent;if(e==='oval-five'||e==='insert-five')return{...spec,rigidPose(t){return rigidFromMatrix(fiveMatrix(e==='oval-five'?t*.5:.5+t*.5),rest.get('feTerminal5'));}};if(e==='guide-one'||e==='insert-one')return{...spec,rigidPose(t){const mate=target1(),out=new T.Vector3().setFromMatrixColumn(mate,2),approach=mate.clone();approach.setPosition(new T.Vector3().setFromMatrixPosition(mate).addScaledVector(out,-.012));const desired=e==='guide-one'?interpolate(loose1,approach,smooth(t)):interpolate(approach,mate,smooth(t));return rigidFromMatrix(desired,loose1);}};if(e==='pass-ring')return{...spec,rigidPose(t){return{offset:earlyRing(smooth(t)).multiplyScalar(mm),rotation:new T.Quaternion(),pivot:new T.Vector3()};}};if(e==='pass-five')return{...spec,rigidPose(t){const pp=earlyFive(smooth(t));return rigidFromMatrix(frameMatrix({originMM:pp.port.toArray(),basisColumns:[[0,-1,0],[1,0,0],[0,0,1]].map(v=>V(v).applyQuaternion(pp.rotation).toArray())}),rest.get('feTerminal5'));}};return spec;})}:p;},
 follow(){if(leases.active){report={...report,sourceState:'exclusive-service-lease',leaseEpoch:leases.epoch};return true;}const state=viewer.state,plan=viewer.operationScene?.plan;lastPolicy=resolveFESourceState(state,viewer.operationScene,FLOWS[state?.flow]?.steps[state?.index],sourcePosition);
 if(plan?.feRightBaseFeed&&!lastPolicy.completed&&lastPolicy.supported){
  lastPolicy={...lastPolicy,phase:'right-base-feed',qualification:'Plus 3.45: full FE1 terminal and 1–2 span through the three right base ties.'};
 }
 if(!lastPolicy.supported){undoTurn();throw Error('FE source state requires a separate source owner: '+lastPolicy.phase);}const index=lastPolicy.completed?Infinity:state.index,preBoundary=!lastPolicy.completed&&index<sourcePosition.prepare,prepare=lastPolicy.phase==='prepare'||preBoundary,corexy=lastPolicy.phase==='corexy',lcd=lastPolicy.phase==='lcd';if(!prepare||preBoundary)undoTurn();
 // The loose rear layout is fed out as the actual terminal enters the CoreXY oval;
 // installed and completed-source states retain the native mating route.
 const feed=corexy?.5*event('oval-five')+.5*event('insert-five'):0;field.setCorridorAmount(index<sourcePosition.corexy?1:corexy?1-feed:0);
 // Let the established3.47–3.49 writer keep its literal shared boundary.
 if(index>=sourcePosition.parts&&index<=sourcePosition.route){if(lastKey){owner.invalidateFollowCache();lastKey='';}api.writeOne(loose1);return false;}
 let delta=V([0,0,0]),p5=motion.at(1),M5;
 if(prepare){delta=earlyRing(preBoundary?0:event('pass-ring'));p5=earlyFive(preBoundary?0:event('pass-five'));M5=frameMatrix({originMM:p5.port.toArray(),basisColumns:[[0,-1,0],[1,0,0],[0,0,1]].map(p=>V(p).applyQuaternion(p5.rotation).toArray())});if(!preBoundary)stand(event('stand'));}
 else if(index<sourcePosition.corexy)M5=frameMatrix({originMM:p5.port.toArray(),basisColumns:[[0,-1,0],[1,0,0],[0,0,1]].map(p=>V(p).applyQuaternion(p5.rotation).toArray())});
 else{const t=corexy ? .5*event('oval-five')+.5*event('insert-five'):1;M5=fiveMatrix(t);p5={port:new T.Vector3().setFromMatrixPosition(M5).multiplyScalar(1000),outward:new T.Vector3().setFromMatrixColumn(M5,2).negate().normalize(),entrySide:new T.Vector3().setFromMatrixColumn(M5,1).normalize(),value5:2+t};}
 pose('feGroundRing',delta.clone().multiplyScalar(mm));parts.get('feTerminal5').matrix.copy(M5);for(const key of['feGroundWasher','feGroundScrew'])parts.get(key).matrix.copy(rest.get(key));
 parts.get('feTerminal2').matrix.copy(rest.get('feTerminal2'));parts.get('feTerminal3').matrix.copy(rest.get('feTerminal3'));
 const tag=[lastPolicy.phase,index,plan.feRightBaseFeed?0:viewer.operationProgress,...delta.toArray(),...M5.elements].join('|');if(tag!==lastKey){const r34=owner.span34.write(parts.get('feWire34'),delta),mesh=parts.get('feWire34');mesh.geometry.attributes.position.needsUpdate=mesh.geometry.attributes.normal.needsUpdate=true;mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere();let r45;
 if(prepare&&event('pass-ring')+event('pass-five')<2){const A=V([-135.449394,167.2,18.645974]).add(delta),curve=earlySourceSpan45(early,A,p5.port);writeTube(owner.wire45,curve,p5.port);r45={stockMM:365,lengthMM:curve.getLength(),earlySource:true};}
 else{const post349=!prepare&&index>sourcePosition.route&&(index<sourcePosition.corexy||corexy&&event('oval-five')===0&&event('insert-five')===0),insert=corexy?event('insert-five'):0,rearGuide=insert?(reference,free,end,away)=>guideRearFE45(reference,free,end,away,insert):undefined,result=post349?viewer.step349Inputs.program.at({operation:'entry',progress:1}).feResult:field.wire45(p5,delta,rearGuide,4*smooth((insert-.52)/.1)*(1-smooth((insert-.88)/.09)));result.writeTube(owner.wire45);r45=result.report;}
 lastKey=tag;report={sourceStep:plan.feSourceCarry||(plan.feRightBaseFeed?'right-base-feed':'retained-assembly'),sourceState:lastPolicy,wire34:r34,wire45:r45,stocks:owner.manifest.stockMM,radii:owner.manifest.radiusMM};}
 if(plan.feRightBaseFeed&&!lastPolicy.completed){
  const frame=rightFeed.at(event('right-base-feed'));
  parts.get('feTerminal1').matrix.copy(frame.matrix);
  const result=frame.wire??=rightFeed.wireAt(frame);
  if(owner.wire12.curve!==result.curve)owner.writeSpan12(result.curve,frame.port);
  report.wire12=result.report;
  return true;
 }
 const M1=index<sourcePosition.lcd?loose1:lcd?(()=>{const mate=target1(),away=new T.Vector3().setFromMatrixColumn(mate,2),approach=mate.clone();approach.setPosition(new T.Vector3().setFromMatrixPosition(mate).addScaledVector(away,-.012));return event('guide-one')<1?interpolate(loose1,approach,event('guide-one')):interpolate(approach,mate,event('insert-one'));})():target1();api.writeOne(M1);return true;},
 writeOne(M){parts.get('feTerminal1').matrix.copy(M);const end=new T.Vector3().setFromMatrixPosition(M).multiplyScalar(1000),away=new T.Vector3().setFromMatrixColumn(M,2).negate().normalize(),result=span12.solve(end,away);owner.writeSpan12(result.curve,end);if(report)report.wire12=result.report;return result.report;},retire(){undoTurn();leases.retire();}};return api;
}

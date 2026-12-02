import * as T from 'three';
import {rightHandThreadDegrees} from './fastener-spin.js';
const smooth=x=>(x=T.MathUtils.clamp(x,0,1))*x*(3-2*x);
export const M54_REMOVAL=Object.freeze({axisCAD:[0,0,1],pivotCADMM:[-2.943578351826,-58.395252401324,425.200414260899],nominalMetricCoarsePitchMM:.8,nominalReleaseTurns:2,nominalReleaseMM:1.6,postThreadLiftMM:6,forwardParkMM:25,manufacturerPitchMeasured:false});
// This preserves the existing disclosed M5-4 reference. It never selects the
// raw native818 Festo M5-3 solid or relabels it as manufacturer-verified M5-4.
export function inspectRetainedM54(viewer){
 const nodes=viewer.meshes.filter(m=>m.userData.cadIndex===818&&!m.userData.manualExcluded&&m.userData.supplement);
 if(nodes.length!==2||nodes.some(m=>!m.userData.illustrative||!String(m.userData.cadName).includes('M5-4')))throw Error('The same two complete retained M5-4 reference pieces are required; native M5-3 is not that stock');
 return{nodes,manufacturerCAD:false,qualification:'Current181 two-piece inferred M5-4 display reference, full source geometry/stock retained; exact Prusa black release-jaw CAD and supplier pitch remain unverified.'};
}
export function retainedM54RemovalPose(progress){
 const u=T.MathUtils.clamp(progress,0,1);
 if(u<=0)return{pivot:new T.Vector3(),rotation:new T.Quaternion(),offset:new T.Vector3()};
 const p=M54_REMOVAL,turn=u<.4?smooth(u/.4):1,lift=u<=.4?p.nominalReleaseMM*turn:u<.7?p.nominalReleaseMM+(p.postThreadLiftMM-p.nominalReleaseMM)*smooth((u-.4)/.3):p.postThreadLiftMM,front=u<=.7?0:p.forwardParkMM*smooth((u-.7)/.3),rotation=new T.Quaternion();
 // A completed authored integer rotation has a literal identity endpoint.
 if(u<.4)rotation.setFromAxisAngle(new T.Vector3(0,0,1),T.MathUtils.degToRad(rightHandThreadDegrees(360*p.nominalReleaseTurns,p.nominalReleaseMM))*turn);
 return{pivot:new T.Vector3(...p.pivotCADMM).multiplyScalar(.001),rotation,offset:new T.Vector3(0,-front,lift).multiplyScalar(.001)};
}
export function retainedM54RemovalActor(primary){
 if(primary?.officialId!==1111084||primary.gen2Source?.manualID!==2435||primary.gen2Source.guideID!==1110664)throw Error('Actual source2435/1110664/1111084 required');
 const line=primary.primaryInstructions.find(l=>l.lineID===1111631);if(!line?.text)throw Error('Canonical1111631 instruction missing');
 return{refs:[818],reuse:true,handling:true,showBefore:true,focusMotion:true,guideGhost:false,axis:[0,0,1],distance:0,rigidPose:retainedM54RemovalPose,label:line.text,officialLine:1111631,gen2Source:{manualID:2435,guideID:1110664,stepID:1111084,lineIDs:[1111631]},sourceAction:'source1111631-same-complete-retained-M54-reference-removal',stockRequirement:'Only the same two inferredM54 pieces resolved by inspectRetainedM54. No nativeM53 alias, supplier-CAD or measured-pitch claim.',preconditionSourceLineIDs:[1111629,1111630],motionQualification:'Authored retained-reference motion: nominalM5 coarse two-turn release,6mm vertical handling then25mm forward parking. These are authored kinematics, not measured OEM thread travel. Initial794 threaded-envelope and realR2corner contacts remain unwaived source05 findings; all new whole-surface route contacts must be retained.'};
}

import * as T from 'three';
import {gen2InstalledPlacement} from '../gen2-installed-frames.js';

// Whole source holder pilot: local X[-17.27182198,-10.27182198],
// centre(Y,Z)=(-5.075,5.65), nominal tessellated radius1.325mm.
// Whole reused642: axis nativeY, shaft clearanceY0..1.75, opposite tool
// openingY6.25..8. No source mesh is edited to create these datums.
export const WIPER_THREAD_DATUM=Object.freeze({axis:'holder-X',mouthXMM:-10.271821975708008,centreYMM:-5.075,centreZMM:5.65,jointUnderheadYMM:1.75,nominalShaftEngagementMM:4.25,sourceStepID:1142391,sourceLines:[1142392,1142393,1142394]});
// Kit 2454 / 1142440. The two rotations register the complete R1 stock to
// three measured supports on native 638. The M3 and locknut keep the upright
// axis of the underside bore. Angles describe the rigid reference assembly.
const seatOrigin=new T.Vector3(.120397091738,-.146807008546,.0669360925);
const seatOrientation=new T.Quaternion().setFromEuler(new T.Euler(
 T.MathUtils.degToRad(0.900159829),T.MathUtils.degToRad(1.485874591),0,'ZYX'));
const seatDelta=new T.Matrix4().makeTranslation(seatOrigin.x+(-0.13000000)*.001,
 seatOrigin.y+(0.07500000)*.001,seatOrigin.z+(0.147895077)*.001)
 .multiply(new T.Matrix4().makeRotationFromQuaternion(seatOrientation))
 .multiply(new T.Matrix4().makeTranslation(-seatOrigin.x,-seatOrigin.y,-seatOrigin.z));
export const orientWiperVector=v=>v.applyQuaternion(seatOrientation);
function seatKitPart(id,m){
 if(id==='gen2WiperKitNut'||id==='gen2WiperM3x10'){
  const rise=id==='gen2WiperKitNut'?0.216660171:-.000008;
  return m.premultiply(new T.Matrix4().makeTranslation((-0.071999611)*.001,(0.066000546)*.001,rise*.001));
 }
 return m.premultiply(seatDelta);
}
export function wiperPlacement(id){
 const original=gen2InstalledPlacement(id),pivot=new T.Vector3(.12015709173847812,-.14690700854637566,.0669360925);
 // Photo 1142436 shows the mount hole to the left of the loose holder. The seated
 // long edge is parallel to the bed front in 1142489. Register to the front lip,
 // then take up the small measured bore/pocket play in the insertion direction.
 const screwAxis=['gen2WiperKitNut','gen2WiperM3x10'].includes(id);
 const yaw=new T.Matrix4().makeRotationZ(-Math.atan2(.032968113217040386,.9994564040071525));
 const m=new T.Matrix4().makeTranslation(pivot.x+(screwAxis?.00024:.00032),pivot.y+.00010,pivot.z)
  .multiply(yaw).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z))
  .multiply(new T.Matrix4().fromArray(original.matrixColumnMajorMetres));
 if(!['gen2WiperOldJoint','gen2WiperM3x6r'].includes(id))return {...original,matrixColumnMajorMetres:seatKitPart(id,m).toArray()};
 const d=WIPER_THREAD_DATUM,holder=new T.Matrix4().fromArray(wiperPlacement('gen2WiperHolder').matrixColumnMajorMetres),local=new T.Matrix4();
 if(id==='gen2WiperOldJoint'){
  // NativeY+ is the tool-entry direction; the plain nativeX face is up.
  local.makeBasis(new T.Vector3(0,-1,0),new T.Vector3(1,0,0),new T.Vector3(0,0,1));
  local.setPosition(d.mouthXMM*.001,(d.centreYMM+5)*.001,d.centreZMM*.001);
 }else{
  // Screw local+Z faces the key, shaft points into the measured holder bore.
  local.makeBasis(new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0));
  local.setPosition((d.mouthXMM+d.jointUnderheadYMM)*.001,d.centreYMM*.001,d.centreZMM*.001);
 }
 return {...original,matrixColumnMajorMetres:holder.multiply(local).toArray(),registration:'whole-source-X-pilot-and-native642-clearance-axis',sourceDatum:WIPER_THREAD_DATUM};
}

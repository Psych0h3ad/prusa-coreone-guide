import * as T from 'three';
import {GEN2_INSTALLED} from '../gen2-installed-frames.js';
import {jigText} from './jig-labels.js';
import {ports} from './jig-registration.js';
export const JIG='gen2KitExpansionAligner';
const steps=[1137036,1137096,1137156,1137197,1137241,1137285,1137337,1137382];
const stock=GEN2_INSTALLED.core.joints, joints=ports.map(p=>stock.find(j=>j.name===p.name));
const up=new T.Vector3(0,0,1),V=(...p)=>new T.Vector3(...p),smooth=t=>t*t*(3-2*t);
const rot=degrees=>new T.Quaternion().setFromAxisAngle(up,T.MathUtils.degToRad(degrees));
const between=(a,b,t)=>({p:a.p.clone().lerp(b.p,smooth(t)),r:a.r.clone().slerp(b.r,smooth(t))});
const pivot=k=>V(...joints[k].carrierPortMM);
function frame(k,gap,pre=false){
 const row=ports[k],p=V(...row.stop).addScaledVector(V(...row.out,0),gap),r=rot(row.yaw);
 if(pre&&row.roll){
  const axis=pivot(k),turn=rot(-row.roll);
  p.sub(axis).applyQuaternion(turn).add(axis);r.premultiply(turn);
 }
 return {p,r};
}
function park(k,pre=false){
 const f=frame(k,54,pre);f.p.z+=43;return f;
}
const relative=(base,f)=>({pivot:base.p.clone().multiplyScalar(.001),offset:f.p.clone().sub(base.p).multiplyScalar(.001),rotation:f.r.clone().multiply(base.r.clone().invert())});
function screw(j,depth,turns){
 return {pivot:V(...j.carrierPortMM).multiplyScalar(.001),offset:V(0,0,depth*.001),rotation:rot(-360*turns)};
}
export function alignCornerRest(mesh,step,full){
 if(!step||step.gen2Source?.manualID!==2454)return;
 const k=mesh.userData.component==='gen2JointfrontLeft'?1:mesh.userData.component==='gen2JointfrontRight'?7:-1;
 if(k<0||!full&&(step.chapter<3||step.chapter===3&&step.officialStep<=25+k))return;
 const p=pivot(k).multiplyScalar(.001),q=rot(ports[k].roll);
 mesh.position.sub(p).applyQuaternion(q).add(p);mesh.quaternion.premultiply(q);
}
export function kitBedJig(primary){
 const id=primary.officialId,k=steps.indexOf(id),prep=id===1136970;
 if(!prep&&k<0)return null;
 const src=primary.gen2Source;
 if(src.manualID!==2454||src.guideID!==1117439||src.stepID!==id)throw Error('Expansion aligner source mismatch');
 const local=prep?park(0):frame(k,10,true);
 const plan={workspace:'carrier',chapter:4,step:prep?24:25+k,gen2KitBedJig:true,seed:[],focus:[JIG],gen2BedBuilt:true,
  gen2UnseatedBedScrews:joints.slice(prep?0:k).map(j=>j.nativeBedScrew),pendingMechanicalActions:[],
  workpiecePoses:[{refs:[JIG],pivot:[0,0,0],rotation:[0,0,0],quaternion:local.r.toArray(),offset:local.p.toArray()}],actors:[]};
 function act(label,lines,refs,motion,extra={}){
  if(!lines.every(n=>src.lineIDs.includes(n)))throw Error('Missing aligner line '+lines);
  plan.actors.push({refs,label:jigText[label][0],axis:[0,0,1],distance:0,reuse:true,guideGhost:false,focusMotion:true,focusMinDistance:94,focusPadding:5,
   cameraDirectionCAD:prep?[.25,-1,.85]:[ports[k].out[0]+.16,ports[k].out[1]-.12,.85],officialLine:lines[0],
   gen2Source:{...src,lineIDs:lines},rigidPose:motion,...extra});
 }
 const tool=(key,lines,fn,extra)=>act(key,lines,[JIG],t=>relative(local,fn(t)),extra);
 if(prep){
  const ready=park(0),pick={p:ready.p.clone().add(V(-22,-12,-18)),r:rot(-30)},upward={p:pick.p.clone().add(V(0,0,12)),r:rot(-30)};
  tool('prepare',[1136971,1136972],t=>between(pick,upward,t));
  tool('orient',[1136973,1136974,1136975,1136976],t=>between(upward,ready,t));
  return plan;
 }
 if(k===0){
  for(const j of stock)act('start'+joints.indexOf(j),[1137037],[j.nativeBedScrew],t=>{
   const engaged=t<.55?0:smooth((t-.55)/.45),approach=smooth(Math.min(1,t/.55));
   return screw(j,(1-approach)*14+.5*(1-engaged),engaged);
  },{spin:360});
 }
 const row=ports[k],j=joints[k],lines=src.lineIDs;
 const move=k?lines.slice(0,1):[1137038,1137039],insert=k?lines[1]:1137040,edge=k?lines[2]:1137041,clamp=k?lines[3]:1137042;
 const from=k?park(k-1):park(0),high=park(k,true),outer=frame(k,54,true);
 tool('move'+k,move,t=>t<.65?between(from,high,t/.65):between(high,outer,(t-.65)/.35),{showBefore:true});
 tool(k===3||k===5?'angled':'straight',[insert],t=>between(outer,local,t));
 if(row.roll)act('sweep',[insert],[JIG,'gen2Joint'+row.name],t=>({pivot:pivot(k).multiplyScalar(.001),offset:V(),rotation:rot(row.roll*smooth(t))}),{showBeforeRefs:['gen2Joint'+row.name]});
 tool('stop',[insert,edge],t=>between(frame(k,10),frame(k,0),t));
 act('light',[clamp],[j.nativeBedScrew],undefined,{showBefore:k>0,motionPivot:j.carrierPortMM,
  posePath:[{offset:[0,0,0],rotation:[0,0,360]},{offset:[0,0,-.5],rotation:[0,0,0]}]});
 const leave=t=>t<.65?between(frame(k,0),frame(k,54),t/.65):between(frame(k,54),park(k),(t-.65)/.35);
 const last=k===7;
 tool(last?'finish':'out',[clamp],t=>leave(last?1-t:t),last?{remove:true,destination:'tools'}:{});
 return plan;
}

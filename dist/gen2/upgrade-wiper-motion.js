import * as T from 'three';
import {ids,benchJoint} from './kit-wiper-plan.js';
import {wiperPlacement,orientWiperVector} from './wiper-registration.js';
import {upgradeWiperDatum as datum} from './upgrade-wiper-datum.js';

export {ids};
export const stages=[1117016,1117086,1143454,1117160];
export const fitted=['holder','joint','short','nut','long','pad'];
export const ref=k=>k==='joint'?642:ids[k];
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const z=v(0,0,1),mm=x=>x.clone().multiplyScalar(.001);
const s=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
function registration(rows){
 const m=new T.Matrix4().set(...rows.flat());
 for(const i of [12,13,14])m.elements[i]*=.001;
 return m;
}
const holder=registration(datum.holderDeltaMM),screw=registration(datum.screwDeltaMM),nut=registration(datum.nutDeltaMM);
export const correction=k=>k==='long'||k==='lowerKey'?screw:k==='nut'?nut:holder;
export const carrierRise=datum.carrierRiseMM;
const origin=k=>new T.Vector3().setFromMatrixPosition(correction(k).clone().multiply(new T.Matrix4().fromArray(wiperPlacement(ids[k]).matrixColumnMajorMetres))).addScaledVector(z,carrierRise*.001);
const hq=new T.Quaternion().setFromRotationMatrix(holder);
const axis=new T.Vector3().setFromMatrixColumn(new T.Matrix4().fromArray(wiperPlacement(ids.short).matrixColumnMajorMetres),2).applyQuaternion(hq).normalize();
const side=new T.Vector3().setFromMatrixColumn(new T.Matrix4().fromArray(wiperPlacement(ids.holder).matrixColumnMajorMetres),2).applyQuaternion(hq).normalize();
const px=orientWiperVector(v(1,0,0)).applyQuaternion(hq);
const bench=v(0,-45,45),staged=v(15,-23,10),entry=v(15,-23,0),near=v(3,-3,0);
const lerp=(a,b,t)=>a.clone().lerp(b,s(t));
const joint=t=>benchJoint(t).applyQuaternion(hq);
const keyStock=joint(0),play=axis.clone().multiplyScalar(1.25);
const loose={holder:bench,joint:bench.clone().add(keyStock),short:bench.clone().add(keyStock).add(play).addScaledVector(side,14),
 nut:bench.clone().add(v(12,20,7)),long:v(25,-100,48),pad:v(-8,-66,54),film:v(-8,-66,54)};
const pose=(offset=v(),rotation=new T.Quaternion(),pivot=v())=>({offset:mm(offset),rotation,pivot});
const turn=(axis,r)=>new T.Quaternion().setFromAxisAngle(axis,r);
const longPivot=origin('long'),padPivot=origin('pad');
const driveAxis=v(0,0,-1);
function drive(t,key){
 const time=Math.max(0,(t-.20)/.80)*14,cycle=Math.min(13,Math.floor(time)),u=time-cycle,last=cycle===13;
 const stroke=last?s(u):s(u/.58),span=last?.3:.5,done=cycle*.5+stroke*span;
 const depth=t<.20?11+(3.4-11)*s(t/.20):3.4-.5*done;
 const out=last||u<.58?0:u<.69?s((u-.58)/.11):u<.87?1:1-s((u-.87)/.13);
 const reset=last||u<.69?0:s((u-.69)/.18);
 return pose(driveAxis.clone().multiplyScalar(depth+(key?out*2.8:0)),turn(driveAxis,2*Math.PI*(6.8-(key?(stroke-reset)*span:done))),longPivot);
}
function padPose(t){
 const q=turn(px,Math.PI*(1-s(t/.55)));
 const off=t<.65?lerp(loose.pad,v(0,0,9),t/.65):lerp(v(0,0,9),v(),(t-.65)/.35);
 return pose(off,q,padPivot);
}
const prepared=['holder','pad','nut','short','long','joint'];
export function samplePart(stage,k,i,t){
 if(stage===0){
  const a=prepared.indexOf(k==='film'?'pad':k);
  if(a<0||i<a)return null;
  if(k==='pad'||k==='film'){const p=padPose(0);if(i===a)p.offset.add(mm(v(0,-6,9)).multiplyScalar(1-s(t)));return p;}
  return pose(loose[k].clone().addScaledVector(v(0,-6,9),i===a?1-s(t):0));
 }
 if(stage===1){
  if(['pad','film'].includes(k))return padPose(0);
  if(k==='nut'||k==='long'||k==='holder')return pose(loose[k]);
  if(k==='joint')return pose(bench.clone().add(i<2?keyStock:i===2?joint(t):i===3?joint(1).multiplyScalar(1-s(t)):v()));
  if(k!=='short'&&k!=='key')return null;
  if(k==='key'&&(i===0||i===4&&t>=1))return null;
  if(i===0)return pose(lerp(loose.short,bench.clone().add(keyStock).add(play),t));
  if(i===1)return pose(bench.clone().add(keyStock).add(play).addScaledVector(axis,k==='key'?20*(1-s(t)):0));
  if(i===2)return pose(bench.clone().add(joint(t)).add(play));
  if(i===3){const depth=4.25*(1-s(t));return pose(bench.clone().add(joint(1).add(play).multiplyScalar(1-s(t))),turn(axis,-2*Math.PI*Math.max(0,4-depth)/.5),origin('short'));}
  return pose(bench.clone().addScaledVector(axis,k==='key'?23*s(t):0));
 }
 if(stage===2){
  if(k==='pad'||k==='film')return padPose(0);
  if(k==='key')return null;
  if(k==='long'||k==='lowerKey'){
   if(i<4)return k==='long'?pose(loose.long):null;
   if(i===4){
    const d=drive(0,k==='lowerKey');
    if(k==='long'){
     const way=[loose.long,v(25,-57,48),v(0,-57,48),v(0,-57,-15),v(0,0,-15),v(0,0,-11)];
     const u=Math.min(5,t/.82*5),j=Math.min(4,Math.floor(u));
     d.offset.copy(mm(lerp(way[j],way[j+1],u-j)));
     d.rotation.slerpQuaternions(new T.Quaternion(),drive(0,false).rotation,s(t/.24));
    }else{
     if(t<.82)return null;
     d.offset.addScaledVector(driveAxis,.014*(1-s((t-.82)/.18)));
    }
    return d;
   }
   if(i===5)return drive(t,k==='lowerKey');
   if(k==='lowerKey'&&t>=1)return null;
   const p=drive(1,k==='lowerKey');if(k==='lowerKey')p.offset.addScaledVector(driveAxis,.014*s(t));return p;
  }
  if(k==='nut'&&i===0){const high=bench.clone().add(v(0,0,7));return pose(t<.5?lerp(loose.nut,high,t*2):lerp(high,bench,t*2-1));}
  if(i===0)return pose(bench);
  if(i===1)return pose(lerp(bench,staged,t));
  if(i===2)return pose(t<.45?lerp(staged,entry,t/.45):lerp(entry,near,(t-.45)/.55));
  return pose(i===3?lerp(near,v(),t):v());
 }
 if(stage===3){
  if(k==='film')return i===0&&t<1?padPose(0):null;
  if(k==='pad')return padPose(i===0?0:i===1?t:1);
  return fitted.includes(k)?pose():null;
 }
 return fitted.includes(k)?pose():null;
}

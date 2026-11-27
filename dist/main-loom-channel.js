// SPDX-License-Identifier: MIT
// CORE One+ bench loom. Cut centres at material clocks 3 and 4, in CAD mm.
import * as T from 'three';
import {closeLinks615} from './main-link-material.js';
import {closeMaterial615} from './main-material.js';
const raised=new T.Vector3(22.7097111543,-7.761434108,416.0004272461);
const seated=new T.Vector3(26.7819922765,-19.4128475189,416.0004272461);
export function channelPoint(t){
  const p=raised.clone().lerp(seated,t);
  p.x-=.8*Math.sin(Math.PI*t);
  p.x+=.09*T.MathUtils.smootherstep(t,.73,.85)*(1-T.MathUtils.smootherstep(t,.925,1));
  return p;
}
export function dressChannel(amount,strands,jacket,baseDelta){
  const d=channelPoint(amount-3).sub(baseDelta);
  const centre=new T.Vector3();
  for(let j=0;j<24;j++)centre.add(new T.Vector3().fromArray(jacket,j*3));
  d.sub(centre.divideScalar(24));
  for(const strand of strands){
    const a=strand.points;
    // Translate the lip and every contained station together. Allow the
    // outside bend below the board to take up stock before the pin fan-out.
    for(let i=0;i<57;i++)a[i].addScaledVector(d,1-T.MathUtils.smoothstep(i,25,57));
    const length=h=>{
      let l=0;
      for(let i=1;i<a.length;i++){
        const u=a[i-1],v=a[i];
        l+=Math.hypot(v.x-u.x,v.y-u.y,v.z-u.z-h*(bend[i]-bend[i-1]));
      }
      return l;
    };
    let lo=-2,hi=2;
    if(length(lo)>strand.referenceMM||length(hi)<strand.referenceMM)throw Error('Main-cable bend outside stock bracket');
    for(let k=0;k<35;k++){
      const h=(lo+hi)/2;
      if(length(h)<strand.referenceMM)lo=h;else hi=h;
    }
    const h=(lo+hi)/2;strand.lengthMM=length(h);
    for(let i=32;i<68;i++)a[i].z-=h*bend[i];
  }
  return d;
}
const bend=Array.from({length:81},(_,i)=>T.MathUtils.smoothstep(i,31,51)*(1-T.MathUtils.smoothstep(i,54,68)));
// Roll the loose loom slightly about the J13 pin rows as the fold passes the
// underside of the mount. The jacket and contained wire rings share one rigid
// transform. Only the exposed fan-out returns to its fixed terminal frames.
export function clearFold(amount,strands,lead,jacket){
  const weight=T.MathUtils.smootherstep(amount,1.22,1.265)*(1-T.MathUtils.smootherstep(amount,1.292,1.34));
  if(!weight)return;
  const pivot=strands.reduce((p,s)=>p.add(s.points[79]),new T.Vector3()).multiplyScalar(1/22);
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-7.5*weight*Math.PI/180);
  const scratch=new T.Vector3(),normal=new T.Vector3();
  const lp=lead.attributes.position,ln=lead.attributes.normal;
  for(const [w,s] of strands.entries()){
    const a=s.points,old=a.map(p=>p.clone()),links=old.slice(1).map((p,i)=>p.distanceTo(old[i]));
    for(let i=0;i<=79;i++)a[i].sub(pivot).applyQuaternion(rotation).add(pivot);
    const residual=old[79].clone().sub(a[79]);
    for(let i=76;i<=79;i++)a[i].addScaledVector(residual,T.MathUtils.smoothstep(i,75,79));
    a[79].copy(old[79]);closeLinks615(a,links,{first:75,end:79,iterations:80});
    s.lengthMM=closeMaterial615(a,s.referenceMM,{first:76,last:78,limit:.1}).lengthMM;
    for(let i=0;i<79;i++){
      const frame=rotation.clone();
      if(i>75){
        const before=old[i+1].clone().sub(old[i-1]).normalize().applyQuaternion(rotation);
        const after=a[i+1].clone().sub(a[i-1]).normalize();
        frame.premultiply(new T.Quaternion().setFromUnitVectors(before,after));
      }
      for(let j=0;j<7;j++){
        const k=(w*81+i)*7+j;
        scratch.fromBufferAttribute(lp,k).multiplyScalar(1000).sub(old[i]).applyQuaternion(frame).add(a[i]).multiplyScalar(.001);
        lp.setXYZ(k,scratch.x,scratch.y,scratch.z);
        normal.fromBufferAttribute(ln,k).applyQuaternion(frame);ln.setXYZ(k,normal.x,normal.y,normal.z);
      }
    }
  }
  const jp=jacket.attributes.position,jn=jacket.attributes.normal;
  for(let i=0;i<jp.count;i++){
    scratch.fromBufferAttribute(jp,i).sub(pivot).applyQuaternion(rotation).add(pivot);jp.setXYZ(i,scratch.x,scratch.y,scratch.z);
    normal.fromBufferAttribute(jn,i).applyQuaternion(rotation);jn.setXYZ(i,normal.x,normal.y,normal.z);
  }
  for(const g of [lead,jacket]){
    g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();
  }
}

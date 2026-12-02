// SPDX-License-Identifier: MIT
import * as T from 'three';
import {FLOWS} from '../data.js';
import {closeLinks615} from '../main-link-material.js';
import {closeMaterial615} from '../main-material.js';

const stepID=1129759;
// CAD mm. Surveyed cut centres at the beginning and end of the channel pass.
const raised=new T.Vector3(22.7097111543,-7.761434108,416.0004272461);
const seated=new T.Vector3(26.7819922765,-19.4128475189,416.0004272461);
function channelPoint(t){
  const p=raised.clone().lerp(seated,t);
  p.x-=.8*Math.sin(Math.PI*t);
  p.x+=.09*T.MathUtils.smootherstep(t,.73,.85)*(1-T.MathUtils.smootherstep(t,.925,1));
  return p;
}
function dressChannel(amount,strands,jacket,baseDelta){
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
function clearFold(amount,strands,lead,jacket){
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
const actions=[
  [1129773,'メインケーブルを半回転ひねる'],
  [1129781,'ケーブルをLoveBoardの上で反対側へ折り返す'],
  [1129789,'LoveBoardとマウントを一緒に裏返す'],
  [1129797,'メインケーブルをLoveBoardの上からマウントの溝に通す']
];
const note='メインケーブルを接続したまま、LoveBoardの上からマウントの溝へ導きます。';
export function kitHeadDuct(primary,primitive){
  const s=primary.gen2Source;
  if(s?.manualID!==2454||s.guideID!==1117463||s.stepID!==stepID||s.lineIDs?.length!==4||
     !primitive?.mainLoomFlip||primitive.workspace!=='loveboard'||primitive.actors?.length!==4||
     !actions.every(([id],i)=>s.lineIDs[i]===id&&primitive.actors[i].to===i+1&&
       primitive.actors[i].flex?.join(',')==='assemblyMainLead,assemblyMainSleeve'))
    throw Error('Expected the four material operations for the LoveBoard mount');
  return {...primitive,note,pendingMechanicalActions:[],actors:primitive.actors.map((a,i)=>({
    ...a,officialLine:actions[i][0],label:actions[i][1],
    ...(i===3?{flexGuidePathsCAD:[{points:Array.from({length:49},(_,j)=>{
      const p=channelPoint(j/48);
      return [p.x,-24.6-(p.z-408),408+p.y+24.6];
    }),targetIndex:48}]}:{}),
    gen2Source:{manualID:2454,guideID:1117463,stepID,lineIDs:[actions[i][0]],photoIDs:s.photoIDs,binding:'exact-line'}
  }))};
}

// The native bench sleeve ends in an open 24-sided surface. Give the cut a
// textile wall so its edge and material rotation read at the channel entrance.
// The outer rim uses the displayed sleeve vertices, including the native
// material owner's current displacement. All new material lies on its inside.
export function createKitDuctRim(viewer){
  const model=viewer.mainLoom.model,sleeve=model.jacketMesh;
  const sides=sleeve.geometry.parameters.radialSegments,rows=3;
  const shape=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(rows*sides*3),3);
  const color=new T.Float32BufferAttribute(new Float32Array(rows*sides*3),3);
  const faces=[];
  for(let j=0;j<sides;j++){
    const k=(j+1)%sides;
    faces.push(j,k,sides+j,k,sides+k,sides+j,sides+j,sides+k,2*sides+j,sides+k,2*sides+k,2*sides+j);
  }
  shape.setIndex(faces);shape.setAttribute('position',pos);shape.setAttribute('color',color);
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95});
  const rim=new T.Mesh(shape,material);
  // The entire rim is inside its parent's measured bounds. During scene
  // setup Three also traverses children before their next follow() callback.
  // Exclude the previous clock's cut from that preliminary bench fit.
  rim.boundingBox=new T.Box3();
  rim.name='Kit main sleeve cut';rim.userData.geometryRole='kitHeadDuctRim';rim.visible=false;sleeve.add(rim);
  const p=new T.Vector3(),centre=[new T.Vector3(),new T.Vector3()];
  let enabled=false,routing=false,lastVersion=-1,lastTwist=NaN;
  const entry=new T.Vector3(-3.6255552113554383,-367.5047462558285,-25.292585059811444);
  const exit=new T.Vector3(8.663494697163351,-367.5047462558285,-25.292585059811444);
  const held=new T.Vector3(10.699635139057882,-215.30023159980772,-23.907414940188747);
  const offset=new T.Vector3(),labels=new WeakMap();
  return {
    sync(state){
      const id=FLOWS[state.flow]?.steps[state.index]?.officialId;
      enabled=state.flow==='build'&&FLOWS.build.manualID===2454&&!state.explore&&[1129713,stepID,1129813].includes(id);
      rim.visible=enabled;
      routing=enabled&&id===stepID&&state.comparison!=='before';
      model.kitDuctRoute=routing?dressChannel:undefined;
      model.kitDuctFold=routing?clearFold:undefined;
    },
    follow(){
      if(!enabled||viewer.disposed)return;
      if(routing&&viewer.operationScene?.plan.mainLoomFlip&&!viewer.operationScene.full){
        const a=model.amount,origin=viewer.printer.position;
        if(a<1)origin.copy(entry).lerp(held,T.MathUtils.smootherstep(a,0,1));
        else origin.copy(held).lerp(exit,T.MathUtils.smootherstep(a,3,4));
        viewer.printer.updateMatrixWorld(true);
        offset.subVectors(origin,held);
        for(const group of viewer.guideGroups??[])group.position.copy(offset);
        for(const label of viewer.guideLabels??[]){
          if(!labels.has(label))labels.set(label,label.point.clone());
          label.point.copy(labels.get(label)).add(offset);
        }
      }
      const src=sleeve.geometry.attributes.position,twist=model.current.twist??0;
      if(src.version===lastVersion&&twist===lastTwist)return;
      for(let r=0;r<2;r++){
        centre[r].set(0,0,0);
        for(let j=0;j<sides;j++)centre[r].add(p.fromBufferAttribute(src,r*(sides+1)+j));
        centre[r].divideScalar(sides);
      }
      for(let j=0;j<sides;j++){
        const a=2*Math.PI*j/sides-twist;
        const thickness=.22+.035*Math.cos(3*a)+.018*Math.cos(5*a);
        const tone=.12+.045*Math.cos(a)+.025*Math.cos(5*a);
        for(let row=0;row<rows;row++){
          const r=row===2?1:0,k=row*sides+j;
          p.fromBufferAttribute(src,r*(sides+1)+j);
          if(row){p.sub(centre[r]);p.multiplyScalar(1-thickness/p.length()).add(centre[r]);}
          pos.setXYZ(k,p.x,p.y,p.z);color.setXYZ(k,tone*.94,tone*.98,tone);
        }
      }
      pos.needsUpdate=color.needsUpdate=true;shape.computeVertexNormals();shape.computeBoundingSphere();shape.computeBoundingBox();
      lastVersion=src.version;lastTwist=twist;
    },
    retire(){
      if(model.kitDuctRoute===dressChannel)delete model.kitDuctRoute;
      if(model.kitDuctFold===clearFold)delete model.kitDuctFold;
      rim.removeFromParent();shape.dispose();material.dispose();enabled=false;
    }
  };
}


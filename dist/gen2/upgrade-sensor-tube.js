import * as T from 'three';
import {writePreparationPtfeLift} from '../gen2-preparation-ptfe-material.js';

const states=new WeakMap();
const point=(a,i)=>new T.Vector3().fromArray(a,i*3);
const smooth=t=>t*t*(3-2*t);

// The long tube stays in the sensor collet while the panel is handled. It
// slides through the upper guides as the free span takes up the difference.
export function followRemountTube(viewer){
  const tube=viewer.fasteners.entities.get('ptfeTube');
  if(tube?.mesh.userData.flexState?.phase!==7)return;
  const step=viewer.operationScene.plan.sourceStepID;
  const active=[1143784,1143818,1143872,1143900].includes(step);
  let cache=states.get(tube);
  if(!active&&!cache?.changed)return;
  const body=viewer.sidePtfeCompletion?.baseMatrices;
  const sensor=body&&[...body.keys()].find(m=>m.userData.part==='sensorBody');
  if(!sensor)return;
  sensor.updateMatrix();
  const delta=sensor.matrix.clone().multiply(body.get(sensor).clone().invert());
  for(const i of [12,13,14])delta.elements[i]*=1000;
  if(!active||delta.elements.every((v,i)=>Math.abs(v-(i%5===0?1:0))<1e-6)){
    if(cache?.changed){writePreparationPtfeLift(tube,0);cache.changed=false;cache.key=null;}
    return;
  }
  const version=tube.geometry.attributes.position.version,key=delta.elements.join(',');
  if(cache?.key===key&&cache.version===version)return;
  if(!cache){
    writePreparationPtfeLift(tube,0);
    cache={base:Array.from({length:1025},(_,i)=>point(tube.points,i)),
      skin:tube.geometry.attributes.position.array.slice(),normals:tube.geometry.attributes.normal.array.slice()};states.set(tube,cache);
  }
  const base=cache.base,ps=base.map(p=>p.clone()),end=ps.length-1;
  for(let i=900;i<=end;i++){
    const u=smooth(Math.min(1,(i-900)/83));
    ps[i].lerp(base[i].clone().applyMatrix4(delta),u);
  }
  // Keep the fitting, guide eye, collet and material inside the socket on
  // their datums. Adjust the bow of the free run ahead of the retained wraps.
  const spans=[[8,308],[490,899]].map(([start,stop])=>{
    const a=base[start],b=base[stop],ta=base[start+1].clone().sub(a).normalize(),tb=b.clone().sub(base[stop-1]).normalize();
    const c=new T.CubicBezierCurve3(a,a.clone().addScaledVector(ta,4),b.clone().addScaledVector(tb,-4),b);
    return {start,stop,points:c.getSpacedPoints(stop-start)};
  });
  const lengths=new Float64Array(ps.length);
  const measure=k=>{
    for(const s of spans)for(let i=s.start+1;i<s.stop;i++)ps[i].copy(base[i]).lerp(s.points[i-s.start],k);
    for(let i=1;i<=end;i++)lengths[i]=lengths[i-1]+ps[i].distanceTo(ps[i-1]);
    return lengths[end];
  };
  let lo=-1,hi=1;
  for(let i=0;i<24;i++){const mid=(lo+hi)/2;if(measure(mid)>710)lo=mid;else hi=mid;}
  const total=measure((lo+hi)/2);
  let j=1;
  for(let i=0;i<=end;i++){
    const arc=total*i/end;
    while(j<end&&lengths[j]<arc)j++;
    ps[j-1].clone().lerp(ps[j],(arc-lengths[j-1])/(lengths[j]-lengths[j-1])).toArray(tube.points,i*3);
  }
  tube.surface.update(tube.points);
  const pos=tube.geometry.attributes.position,nor=tube.geometry.attributes.normal,ring=tube.spec.radialSegments+1,layer=ring*ps.length;
  const rigid=delta.clone(),p=new T.Vector3(),q=new T.Quaternion().setFromRotationMatrix(delta);
  for(const i of [12,13,14])rigid.elements[i]*=.001;
  // Preserve both source skins and the end cap in the collet's own frame.
  for(let i=0;i<pos.count;i++){
    if(i<2*layer?Math.floor((i%layer)/ring)<983:i<2*layer+2*ring)continue;
    p.fromArray(cache.skin,i*3).applyMatrix4(rigid);pos.setXYZ(i,p.x,p.y,p.z);
    p.fromArray(cache.normals,i*3).applyQuaternion(q);nor.setXYZ(i,p.x,p.y,p.z);
  }
  pos.needsUpdate=true;nor.needsUpdate=true;
  tube.geometry.computeBoundingBox();tube.geometry.computeBoundingSphere();
  cache.changed=true;cache.key=key;cache.version=tube.geometry.attributes.position.version;
  tube.lastKey='';
  tube.mesh.userData.remountTubeLengthMM=total;
}

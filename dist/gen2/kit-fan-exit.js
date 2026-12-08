// SPDX-License-Identifier: MIT
// Source-side continuation for the same full three-conductor fan lead. Its
// existing 96-ring spans, contacts, plug and latch remain in their native writer.
import * as T from 'three';
import {fanPlacement} from './fan-placement.js';
import {canWriteLoadedCurvedPort} from '../loaded-curved-port.js';

const id='serviceHotendFanLead';
const stages=new Set([1130545,1130623,1130653]);
const leads=[
  {port:0,stock:35,bowDegrees:-10},
  {port:1,stock:35,bowDegrees:5},
  {port:2,stock:35,bowDegrees:20}
];
const outerSteps=64, trunkSteps=40, sides=6, ring=sides+1;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const radialLayers=['outer','inner','core'];
const radii=[.32,.22,.22];

function exitSections(rows) {
  const sleeve=rows.find(r=>r.source.kind==='sleeve');
  const wires=rows.filter(r=>r.source.kind==='wire').map(r=>r.source).sort((a,b)=>a.y-b.y);
  if(wires.length!==2||!sleeve) throw Error('Expected the two native 791 wire ends');
  // Each front rim has 45 unique points at the maximum local X plane.
  const p=sleeve.original.attributes.position;
  sleeve.original.computeBoundingBox();
  const xmax=sleeve.original.boundingBox.max.x;
  const ports=wires.map(w=>{
    const unique=new Map();
    for(let i=0;i<p.count;i++) {
      if(p.getX(i)!==xmax||Math.abs(p.getY(i)*1000-w.y)>.4) continue;
      const v=V().fromBufferAttribute(p,i).multiplyScalar(1000);
      unique.set(v.toArray().join(','),v);
    }
    if(unique.size!==45) throw Error('Unexpected 791 outlet rim');
    return [...unique.values()].reduce((sum,v)=>sum.add(v),V()).divideScalar(unique.size);
  });
  // The catalogue fan has two native pigtails. Carry the third conductor
  // alongside them from the same verified flat housing face.
  const third=ports[1].clone().add(V(0,1.95,-.60));
  return {sleeve,ports:[ports[0],ports[1],third],x0:wires[0].x0,bendEnd:wires[0].end};
}

function makeSurface(nativeLayout) {
  const g=new T.BufferGeometry(),indices=[],spans=[];
  let count=0;
  for(const {port} of leads) {
    const steps=outerSteps+(port===2?trunkSteps:0), stride=(steps+1)*ring;
    const offsets=radialLayers.map((_,j)=>count+j*stride);
    for(const [layer,offset] of offsets.entries()){
      const start=indices.length;
      for(let r=0;r<steps;r++)for(let j=0;j<sides;j++){
        const a=offset+r*ring+j,b=a+ring;
        if(layer===1) indices.push(a,b,b+1,a,b+1,a+1);
        else indices.push(a,a+1,b,b,a+1,b+1);
      }
      g.addGroup(start,indices.length-start,layer===2?nativeLayout.materials:spans.length);
    }
    spans.push({offsets,steps});
    count+=3*stride;
  }
  for(const key of ['position','normal'])
    g.setAttribute(key,new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage));
  g.setIndex(indices);
  return {g,spans};
}

export function createKitFanExit(viewer,rows,section) {
  const e=viewer.fasteners.entities.get(id), native=e?.geometry, layout=e?.loadedCurved?.layout;
  if(!layout||layout.winding!==1||layout.sides!==sides||layout.layouts.length!==3||native!==e.mesh.geometry)
    throw Error('Complete three-wire J6 lead required');
  const {sleeve,ports,x0,bendEnd}=exitSections(rows);
  const {g,spans}=makeSurface(layout);
  const mesh=new T.Mesh(g,e.mesh.material);
  mesh.name='Hotend fan lead · source-side stock';
  mesh.visible=false;mesh.userData={geometryRole:'fanLeadSourceRun',flexId:id};
  const passage=fanPlacement(e);
  let active=true, prior=null, lastLift=null, lastFrame=null, lastClock=null;
  // Cache the native flat caps; only their location changes. The distal
  // end of the added run uses the existing uncapped wire rings verbatim.
  const caps=layout.layouts.flatMap(l=>[[l.jacketCaps,2*ring],[l.coreCaps,ring+1]]);
  const capBuffers=['position','normal'].map(k=>caps.map(([i,n])=>new Float32Array(n*3)));
  function transferCaps(save) {
    for(const [j,key] of ['position','normal'].entries()){
      const a=native.attributes[key];
      for(const [k,[i,n]] of caps.entries()){
        if(save) capBuffers[j][k].set(a.array.subarray(i*3,(i+n)*3));
        else a.array.set(capBuffers[j][k],i*3);
      }
      if(!save) a.needsUpdate=true;
    }
  }
  function clear() {
    if(!mesh.visible) return;
    if(prior===e.loadedCurved && canWriteLoadedCurvedPort(e)) {
      transferCaps(false);native.computeBoundingBox();native.computeBoundingSphere();
    }
    passage.restore();lastClock=null;mesh.removeFromParent();mesh.visible=false;delete e.gen2KitFanExit;prior=null;lastFrame=null;
  }
  function write(receipt,M,step,t) {
    if(e.loadedCurved!==prior) transferCaps(true);
    const point=p=>p.clone().multiplyScalar(.001).applyMatrix4(M).multiplyScalar(1000);
    const mouths=ports.map(p=>point(p.clone().add(V().fromArray(receipt.endShiftLocalMM))));
    const r=passage.place(mouths,t,step);
    const pos=g.attributes.position,nrm=g.attributes.normal,np=native.attributes.position,nn=native.attributes.normal;
    const report=[];
    for(const [w,def] of leads.entries()){
      const port=ports[def.port], third=def.port===2, l=layout.layouts[w], span=spans[w];
      const shift=V().fromArray(receipt.endShiftLocalMM);
      const start=point(port.clone().add(shift));
      const end=r.curves[w].getPointAt(0),bank=r.photoPassage[w].prefix;
      const trunk=third?port.x-x0:0;
      const centres=[],tangents=[];
      if(third) for(let i=0;i<trunkSteps;i++){
        const s=trunk*i/trunkSteps, bend=bendEnd-x0;
        const f=section(Math.min(s,bend),receipt.theta,bend,receipt.bendRadiusMM);
        const h=f.h*Math.SQRT1_2;
        centres.push(point(V(x0+f.x+Math.max(0,s-bend),port.y+h,port.z-h)));
        tangents.push(V(Math.cos(f.angle),Math.sin(f.angle)*Math.SQRT1_2,-Math.sin(f.angle)*Math.SQRT1_2).transformDirection(M));
      }
      for(let i=0;i<=outerSteps;i++){
        const u=i/outerSteps;
        centres.push(bank.getPointAt(u));tangents.push(bank.getTangentAt(u));
      }
      const radial=V().fromBufferAttribute(nn,l.outer),rot=new T.Quaternion(),side=V(),normal=V(),p=V();
      for(let i=span.steps;i>=0;i--){
        if(i<span.steps) radial.applyQuaternion(rot.setFromUnitVectors(tangents[i+1],tangents[i]));
        side.crossVectors(tangents[i],radial).normalize();
        for(let j=0;j<=sides;j++){
          const a=j*Math.PI*2/sides;
          normal.copy(radial).multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a));
          for(const [k,offset] of span.offsets.entries()){
            const at=offset+i*ring+j;
            if(i===span.steps){
              const source=l[radialLayers[k]]+j;
              pos.setXYZ(at,np.getX(source),np.getY(source),np.getZ(source));
              nrm.setXYZ(at,nn.getX(source),nn.getY(source),nn.getZ(source));
            } else {
              p.copy(centres[i]).addScaledVector(normal,radii[k]).multiplyScalar(.001);
              pos.setXYZ(at,p.x,p.y,p.z);
              const sign=k===1?-1:1;
              nrm.setXYZ(at,sign*normal.x,sign*normal.y,sign*normal.z);
            }
          }
        }
      }
      const capNormal=tangents[0].clone().negate();
      for(let j=0;j<ring;j++)for(const [k,to] of [l.jacketCaps,l.jacketCaps+ring,l.coreCaps].entries()){
        const from=span.offsets[k]+j;
        np.setXYZ(to+j,pos.getX(from),pos.getY(from),pos.getZ(from));
        nn.setXYZ(to+j,capNormal.x,capNormal.y,capNormal.z);
      }
      p.copy(centres[0]).multiplyScalar(.001);np.setXYZ(l.coreCaps+ring,p.x,p.y,p.z);
      nn.setXYZ(l.coreCaps+ring,capNormal.x,capNormal.y,capNormal.z);
      report.push({startMM:centres[0],joinMM:end,tipMM:r.coreEndsMM[w],originalMM:r.stockMM[w],addedMM:trunk+def.stock,
        measuredMM:trunk+bank.measuredMM+r.measuredMM[w]});
    }
    np.needsUpdate=nn.needsUpdate=pos.needsUpdate=nrm.needsUpdate=true;
    for(const geometry of [native,g]) {geometry.computeBoundingBox();geometry.computeBoundingSphere();}
    if(!mesh.parent) e.mesh.add(mesh);
    mesh.visible=true;prior=r;lastLift=receipt.amount;lastFrame=M;
    e.gen2KitFanExit={mesh,spans,conductors:report,lift:receipt.amount};
  }
  return {
    follow(kit,state,step,receipt) {
      const alreadyConnected=viewer.operationScene?.flexStates?.[id]===1;
      if(!active||viewer.disposed) return;
      if(!kit||state.comparison==='before'||(!stages.has(step?.officialId)&&!alreadyConnected)||!e.mesh.visible||!sleeve.mesh.visible) {
        clear();return;
      }
      if(viewer.fasteners.entities.get(id)!==e||!canWriteLoadedCurvedPort(e)) throw Error('J6 source owner changed');
      sleeve.mesh.updateWorldMatrix(true,false);e.mesh.updateWorldMatrix(true,false);
      const M=e.mesh.matrixWorld.clone().invert().multiply(sleeve.mesh.matrixWorld);
      const stage=step?.officialId===1130545?49:step?.officialId===1130623?50:51;
      const t=stage<51?viewer.operationProgress:1,clock=stage+t;
      if(prior!==e.loadedCurved||receipt.amount!==lastLift||!M.equals(lastFrame)||clock!==lastClock){write(receipt,M,stage,t);lastClock=clock;}
    },
    retire() {if(active){clear();mesh.removeFromParent();g.dispose();active=false;}}
  };
}

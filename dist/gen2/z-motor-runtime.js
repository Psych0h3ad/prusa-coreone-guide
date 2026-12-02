import {GEN2_Z_MOTOR_SOURCE as S} from './z-motor-source.js';

// A dependent owner of the existing Gen2 runtime. No late dispose wrapper.
// Each native motor keeps its full geometry and index; only whole shaft facets
// rotate. The stationary housing and shoulder do not move with the shaft.
export function createGen2ZMotorMotion(viewer){
 let active=true;const rows=[];
 function prepare(){
  if(rows.length)return;
  const pending=[];
  for(const group of S.groups){
   const meshes=viewer.director.resolve([group.motor]);
   if(meshes.length!==1)throw Error('Complete native Z motor identity changed: '+group.motor);
   const mesh=meshes[0],original=mesh.geometry,p=original.attributes.position,n=original.attributes.normal,ix=original.index;
   if(!ix||ix.count!==4168*3||p.count!==4204||n.count!==p.count)throw Error('Native Z motor source topology changed');
   const moving=new Set(),fixed=new Set();let faces=0;
   for(let k=0;k<ix.count;k+=3){
    const vs=[ix.getX(k),ix.getX(k+1),ix.getX(k+2)],ys=vs.map(i=>p.getY(i));
    const yes=Math.min(...ys)>=S.shaft.shoulderYMetres&&Math.max(...ys)>S.shaft.shoulderYMetres;
    if(yes)faces++;for(const i of vs)(yes?moving:fixed).add(i);
   }
   if(faces!==S.shaft.faces||moving.size!==S.shaft.vertices||[...moving].some(i=>fixed.has(i)))throw Error('Native whole shaft boundary changed');
   pending.push({id:group.motor,mesh,original,moving:[...moving],sourcePosition:p.array.slice(),sourceNormal:n.array.slice()});
  }
  rows.push(...pending);for(const row of rows){row.geometry=row.original.clone();row.mesh.geometry=row.geometry;}
 }
 function restore(row){row.geometry.attributes.position.array.set(row.sourcePosition);row.geometry.attributes.normal.array.set(row.sourceNormal);row.geometry.attributes.position.needsUpdate=true;row.geometry.attributes.normal.needsUpdate=true;}
 const api={get active(){return active&&!viewer.disposed;},rows,
  follow(){
   if(!active||viewer.disposed)return;
   const plan=viewer.operationScene?.plan,actors=viewer.sceneActors;
   const enabled=plan?.sourceStepID===S.stepID&&plan.gen2Source?.manualID===S.manualID&&!viewer.operationScene.full&&actors?.length;
   if(!enabled){for(const row of rows)restore(row);return;}
   prepare();for(const row of rows)restore(row);
   const q=Math.max(0,Math.min(1,viewer.operationProgress))*actors.length,index=Math.min(actors.length-1,Math.floor(q)),t=q>=actors.length?1:q-Math.floor(q),actor=actors[index];
   if(!actor.gen2ZRodCheck||t<=0||t>=1)return;
   const row=rows.find(r=>r.id===actor.gen2ZRodCheck);if(!row)throw Error('Unknown native Z shaft actor');
   const angle=Math.PI*.5*Math.sin(Math.PI*2*t),c=Math.cos(angle),s=Math.sin(angle),p=row.geometry.attributes.position,n=row.geometry.attributes.normal;
   for(const i of row.moving){const k=i*3,x=row.sourcePosition[k],z=row.sourcePosition[k+2],nx=row.sourceNormal[k],nz=row.sourceNormal[k+2];p.array[k]=c*x+s*z;p.array[k+2]=-s*x+c*z;n.array[k]=c*nx+s*nz;n.array[k+2]=-s*nx+c*nz;}
  },
  retire(){if(!active)return;active=false;for(const row of rows){restore(row);row.mesh.geometry=row.original;}
   const retained=new Set(),visit=node=>{if(node.geometry)retained.add(node.geometry);for(const key of ['sourceGeometry','referenceGeometry','guideGeometry20'])if(node.userData?.[key])retained.add(node.userData[key]);};
   for(const root of [viewer.scene,viewer.printer,viewer.arrowLayer])root?.traverse(visit);viewer.meshes?.forEach(visit);
   for(const row of rows)if(!retained.has(row.geometry))row.geometry.dispose();
  }
 };return api;
}

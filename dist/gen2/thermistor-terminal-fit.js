// SPDX-License-Identifier: MIT
// Render the original analytic J1 terminal in the same large CAD coordinates
// as its retained wire and shared housing. Stock and mounting frames stay fixed.
import * as T from 'three';
import {yCrimpFrame} from '../loaded-y-crimp-frame.js';
import {canWriteLoadedCurvedPort} from '../loaded-curved-port.js';

const entries=new WeakMap(), receipts=new WeakMap();
const halfFloatSpacing=2**-24;

function terminalEntries(e,loaded) {
 const layout=loaded.layout;
 let rows=entries.get(layout);
 if(rows)return rows;
 const frame=layout.frame,offset=layout.layouts[0].frame,slot=loaded.slots[0];
 const original=frame.positions, circumscribed=yCrimpFrame(frame).positions;
 rows=[];
 for(let i=0;i<original.length;i+=3){
  const x=original[i],y=original[i+1],z=original[i+2];
  // The analytic exporter includes every cap and web duplicate of both
  // conductor bore faces. Keep the looser insulation support as supplied.
  if(y<1.5 || y>2.7 || (x===circumscribed[i] && z===circumscribed[i+2]))continue;
  rows.push({vertex:offset+i/3,point:new T.Vector3(circumscribed[i]+slot,y+.05,circumscribed[i+2]),
   direction:new T.Vector3(x,0,z-1.25).normalize()});
 }
 if(!rows.length)throw Error('Missing J1 conductor crimp boundary');
 if(layout.housingCount){
  const housing=e.plug.clikMate,stop=Math.fround(6.95),count=rows.length;
  for(let i=0;i<housing.positions.length;i+=3){
   const x=housing.positions[i];
   if(x!==stop)continue;
   const y=housing.positions[i+1],z=housing.positions[i+2];
   if(x!==housing.pressedPositions[i] || y!==housing.pressedPositions[i+1] || z!==housing.pressedPositions[i+2])
    throw Error('Expected a stationary stop on the two-position housing');
   // In the loaded frame the two terminal noses seat at Y=6.95 mm.
   // Round the housing stop outward, keeping each spring and nose together.
   rows.push({vertex:layout.housingOffset+i/3,point:new T.Vector3(z,x,y+1.25),
    direction:new T.Vector3(0,1,0)});
  }
  if(rows.length===count)throw Error('Missing shared J1 housing stop');
 }
 entries.set(layout,rows);
 return rows;
}

export function releaseThermistorTerminal(e){
 const old=receipts.get(e);
 if(!old)return;
 receipts.delete(e);
 if(e.loadedCurved!==old.loaded || e.gen2ThermistorParking!==old.parking || !canWriteLoadedCurvedPort(e))return;
 const attr=e.geometry.attributes.position;
 for(let j=0;j<old.rows.length;j++)
  attr.array.set(old.previous.subarray(3*j,3*j+3),3*old.rows[j].vertex);
 attr.needsUpdate=true;
 e.geometry.computeBoundingBox();
 e.geometry.computeBoundingSphere();
}

export function fitThermistorTerminal(e){
 const loaded=e?.loadedCurved,parking=e?.gen2ThermistorParking;
 if(!loaded || !canWriteLoadedCurvedPort(e))return;
 const old=receipts.get(e);
 if(old?.loaded===loaded && old.parking===parking)return;
 const attr=e.geometry.attributes.position;
 const frame=parking?.frameMM??loaded.nativeFrameMM,rows=terminalEntries(e,loaded);
 const previous=old?.previous?.length===3*rows.length?old.previous:new Float32Array(3*rows.length);
 // A rotated J1 point is within 10 mm of this frame's origin. Bound the
 // Euclidean Float32 rounding of both contacting surfaces in CAD mm.
 const origin=frame.elements.slice(12,15);
 const bound=2*Math.hypot(...origin.map(x=>(Math.abs(x)+10)*halfFloatSpacing));
 const point=new T.Vector3();
 for(let j=0;j<rows.length;j++){
  const row=rows[j],i=row.vertex,k=3*i;
  previous[j*3]=attr.array[k];previous[j*3+1]=attr.array[k+1];previous[j*3+2]=attr.array[k+2];
  point.copy(row.point).addScaledVector(row.direction,bound);
  point.applyMatrix4(frame).multiplyScalar(.001);
  attr.setXYZ(i,point.x,point.y,point.z);
 }
 attr.needsUpdate=true;
 e.geometry.computeBoundingBox();
 e.geometry.computeBoundingSphere();
 receipts.set(e,{loaded,parking,rows,previous});
}

// SPDX-License-Identifier: MIT
import {Matrix3, Matrix4, Vector3, MathUtils} from 'three';
import {mountedContactForPort} from '../loaded-curved-port.js';
import {clikMatePress} from '../clik-mate-plug.js';
import {microFitPress} from '../micro-fit-plug.js';

// Convert the attached CLIK-Mate cable frame to the source native frame.
// Direction transformations below use only the rotational block.
const nativeToAttachment = new Matrix4().set(0,1,0,0, 0,0,1,-1.25, 1,0,0,0, 0,0,0,1).invert();
const activeSpans = new WeakMap();

function springSpans(skin) {
  if (activeSpans.has(skin)) return activeSpans.get(skin);
  let spans;
  if (skin.releaseSkin) {
    spans = [];
    const faces = skin.releaseSkin.roles;
    for (let start=0; start<faces.length;) {
      const moving=faces[start];
      let stop=start+1;
      while (stop<faces.length && faces[stop]===moving) stop++;
      if (moving) spans.push([3*start,3*stop]);
      start=stop;
    }
  } else {
    spans=skin.roles.filter(group=>group.role==='lever'||group.role==='spring')
      .map(group=>[group.start,group.start+group.count]);
  }
  activeSpans.set(skin,spans);
  return spans;
}

export function socketSeatWithdrawal(frame, installed) {
  const a=frame.elements,b=installed.elements;
  return Math.hypot(a[12]-b[12],a[13]-b[13],a[14]-b[14]);
}

export function socketSeatLeaf(frame, inverseSocket, slots, withdrawal) {
  const relative=inverseSocket.clone().multiply(frame);
  // Solve the native pin contour for the individual slot. Reserve the last
  // few Float32 write units in the contact normal before committing to CAD
  // position storage. Both material surfaces are expressed in millimetres.
  const origin=frame.elements.slice(12,15);
  const maxStorageM=(Math.max(...origin.map(Math.abs))+12)*.001;
  const unitMM=1000*2**(Math.floor(Math.log2(maxStorageM))-23);
  relative.elements[14]-=4*unitMM*MathUtils.smoothstep(withdrawal,0,0.05);
  return mountedContactForPort('J1',relative,slots).rows[0].angleRadians;
}

export function writeSocketSeatLatch(c,frame,withdrawal) {
  const plug=c.e.plug;
  if (!plug) return;
  const skin=c.r?plug.clikMate:plug.microFit;
  if (!skin) throw Error('Missing seating release skin for '+c.id);
  const press=(c.r?clikMatePress:microFitPress)({press:MathUtils.smoothstep(withdrawal,0,0.20)},withdrawal);
  if (!press) return;
  const basis=c.r?frame.clone().multiply(nativeToAttachment):frame;
  const off=c.r?c.layout.housingOffset:c.attributes.position.ref.count-skin.positions.length/3;
  if(off+skin.positions.length/3!==c.attributes.position.ref.count) throw Error('Socket housing range mismatch');
  const rotation=new Matrix3().setFromMatrix4(basis);
  const p=new Vector3(),q=new Vector3(),n=new Vector3();
  const pa=c.attributes.position.ref,na=c.attributes.normal.ref;
  // Write only authored compliant parts in their attached native frame.
  // draw() has already written every rigid face and reset the latch to rest.
  for (const [first,last] of springSpans(skin)) for(let i=first;i<last;i++){
    const j=3*i;
    p.fromArray(skin.pressedPositions,j).sub(q.fromArray(skin.positions,j)).applyMatrix3(rotation);
    q.fromBufferAttribute(pa,off+i).addScaledVector(p,.001*press);
    pa.setXYZ(off+i,q.x,q.y,q.z);
    n.fromArray(skin.pressedNormals,j).sub(q.fromArray(skin.normals,j)).applyMatrix3(rotation);
    q.fromBufferAttribute(na,off+i).addScaledVector(n,press).normalize();
    na.setXYZ(off+i,q.x,q.y,q.z);
  }
}


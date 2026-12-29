// SPDX-License-Identifier: MIT
import {Euler, MathUtils, Quaternion, Vector3} from 'three';

// Manual 2435, step 1111108. Follow the mouth of 857 in printer coordinates.
// Time, XYZ mm, rotation about that mouth (degrees, YZX order), finger opening.
// Lift off the locating shoulder, feed the two heater leads through the mouth,
// then dip the empty hook below the retained upper thumbscrew before levelling.
const keys = [
  [0,    -2.30, -47.450, 361,      0,  0,   0,    0],
  [.022, -2.42, -47.465, 361.08,   0,  0,   0,  .40],
  [.165, -2.52, -47.460, 361.09,   0,  0,   0,  .77],
  [.240, -2.75, -47.170, 359.8,    0,  6, 3.1,    1],
  [.337, -4.55, -47.170, 355.85,   0, 21,   4,    1],
  [.395, -5.85, -47.170, 353.4,    0, 28,   4,    1],
  [.460, -8.50, -47.170, 350,      0, 33, 2.7,    1],
  [.505,-10.40, -46.880, 348,   -3.3, 36, 4.2,    0],
  [.560,-13.00, -47.050, 345,     -3, 38, 2.4,    0],
  [.657,-22.00, -46.100, 345,      0, 35,   0,    0],
  [1,   -52.30, -47.450, 355,      0,  0,   0,    0]
];
const mouth = new Vector3().fromArray(keys[0], 1);
function sample(t) {
  let i = 1;
  while (i < keys.length - 1 && t > keys[i][0]) i++;
  const a = keys[i - 1], b = keys[i];
  const s = MathUtils.clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  const ease = Math.max(0,2*s-1);
  const u = i === keys.length - 1 ? s + .5*ease*ease*(1-ease) : s;
  const row = a.map((v,j) => MathUtils.lerp(v,b[j],u));
  // Round only the neighbourhood of a corner, with continuous velocity.
  for (const k of [i-1,i]) {
    if (k === 0 || k === keys.length-1) continue;
    const [l,m,r] = [keys[k-1],keys[k],keys[k+1]];
    const dt = t-m[0], width = .12*Math.min(m[0]-l[0],r[0]-m[0]);
    if (Math.abs(dt) >= width) continue;
    for (let j=1;j<m.length;j++) {
      const v = (m[j]-l[j])/(m[0]-l[0]), w = (r[j]-m[j])/(r[0]-m[0]);
      row[j] = m[j]+v*dt+(w-v)*(dt+width)**2/(4*width);
    }
  }
  return row;
}

export function clipReleasePose(t) {
  const row = sample(t);
  const rotation = new Quaternion().setFromEuler(new Euler(
    ...row.slice(4,7).map(MathUtils.degToRad), 'YZX'
  ));
  const offset = new Vector3().fromArray(row,1).sub(mouth).multiplyScalar(.001);
  return {pivot: mouth.clone().multiplyScalar(.001), rotation, offset};
}

// The seated mouth is 1.50 mm wide for 1.75 mm jackets. Spread the two
// cantilevers at their tips, retaining their roots, thickness and all faces.
// These displacements illustrate handling, not a force or materials model.
function flexibleFingers(mesh, rest) {
  const original = mesh.geometry, flex = original.clone();
  const src = original.attributes, dst = flex.attributes;
  const p = new Vector3(), normal = new Vector3(), inverse = rest.clone().invert();
  const vertices = [];
  for (let i=0;i<src.position.count;i++) {
    p.fromBufferAttribute(src.position,i).applyMatrix4(rest).multiplyScalar(1000);
    if (p.x <= -6.30 || p.z < 356.4) continue;
    const f = Math.min(1,(p.x+6.30)/3.70);
    const tip = p.y > -47.4 ? .24 : -.29;
    vertices.push([i,tip*f*f*(3-2*f),tip*6*f*(1-f)/3.70]);
  }
  let last;
  function set(fraction) {
    if (!fraction) {
      if (mesh.geometry === flex) mesh.geometry = original;
      return;
    }
    if (mesh.geometry !== original && mesh.geometry !== flex) throw Error('Clip source changed');
    mesh.geometry = flex;
    if (last === fraction) return;
    for (const [i,dy,slope] of vertices) {
      p.fromBufferAttribute(src.position,i).applyMatrix4(rest);
      p.y += fraction*dy*.001;
      p.applyMatrix4(inverse);
      dst.position.setXYZ(i,p.x,p.y,p.z);
      normal.fromBufferAttribute(src.normal,i).transformDirection(rest);
      normal.x -= normal.y*fraction*slope;
      normal.transformDirection(inverse);
      dst.normal.setXYZ(i,normal.x,normal.y,normal.z);
    }
    dst.position.needsUpdate = dst.normal.needsUpdate = true;
    flex.computeBoundingBox();
    flex.computeBoundingSphere();
    last = fraction;
  }
  return {set, dispose(){set(0);flex.dispose();}};
}

export function createClipRelease(viewer, sourceMatrix) {
  let fingers;
  return {
    reset(){fingers?.set(0);},
    retire(){fingers?.dispose();},
    follow(){
      const actors = viewer.sceneActors;
      const index = viewer.operationScene?.gen2NextruderState?.sourceStepID === 1111108
        ? actors.findIndex(a=>a.gen2NextruderPose?.to === 'clipOut') : -1;
      const t = index < 0 ? 0 : viewer.operationProgress*actors.length-index;
      if (!(t>0 && t<1)) {fingers?.set(0);return 0;}
      const mesh = actors[index].nodes[0];
      fingers ??= flexibleFingers(mesh,sourceMatrix(viewer,mesh));
      fingers.set(sample(t)[7]);
      // Pass the already released NTC pair around the outside of the hook.
      // Give the plug's quarter turn more time than the short lateral pull.
      const u = Math.min(1,t/.26,(1-t)/.27);
      return u*(.42+.58*u);
    }
  };
}

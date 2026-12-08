// SPDX-License-Identifier: MIT
// Seated fan wiring in the hotend CAD coordinate system (mm).
import * as T from 'three';
import { frame as seatedFrame, points as samples } from './j6-placed-data.js';

const clamp = u => Math.max(0, Math.min(1, u));
class MaterialSpan extends T.Curve {
  constructor(full, start, end) {
    super();
    this.full = full;
    this.offset = start;
    this.measuredMM = this.stockMM = end - start;
    this.entryMM = 3.75;
  }
  getLength() { return this.stockMM; }
  getPointAt(u, out = new T.Vector3()) {
    return this.full.sample(this.offset + clamp(u) * this.stockMM, out);
  }
  getPoint(u, out) { return this.getPointAt(u, out); }
  getTangentAt(u, out = new T.Vector3()) {
    return this.full.tangent(this.offset + clamp(u) * this.stockMM, out);
  }
}

function placedCore(coords, pinAxis) {
  const points = coords.map(p => new T.Vector3().fromArray(p));
  const arc = [0];
  for (let i=1; i<points.length; i++) {
    arc.push(arc[i-1] + points[i].distanceTo(points[i-1]));
  }
  const measuredMM = arc.at(-1);
  const full = {
    points, measuredMM,
    sample(mm, out = new T.Vector3()) {
      let a=0, b=arc.length-1;
      while (b-a>1) {
        const i=(a+b)>>1;
        if (arc[i]>mm) b=i;
        else a=i;
      }
      const u=clamp((mm-arc[a])/(arc[b]-arc[a]));
      return out.copy(points[a]).lerp(points[b],u);
    },
    tangent(mm, out = new T.Vector3()) {
      if (mm<=1e-8) return out.set(-1,0,0);
      if (mm>=measuredMM-3.75) return out.copy(pinAxis);
      const before=this.sample(mm-.025);
      return this.sample(mm+.025,out).sub(before).normalize();
    }
  };
  return {prefix:new MaterialSpan(full,0,35), parent:new MaterialSpan(full,35,measuredMM), full};
}

export function createPlacedJ6() {
  const frame=new T.Matrix4().fromArray(seatedFrame);
  const pinAxis=new T.Vector3().setFromMatrixColumn(frame,1);
  return {frame, cores:samples.map(wire => placedCore(wire,pinAxis))};
}

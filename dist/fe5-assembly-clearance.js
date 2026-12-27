import * as T from 'three';
import {join,path,Section} from './cable-assembly/earth/curves.js';
import {blendSourceCurves} from './fe-upper-column.js';

const ease = t => T.MathUtils.smootherstep(t, 0, 1);
const point = (x, y, z) => new T.Vector3(x, y, z);

// Leave the oval before approaching the tab. The last leg is parallel to
// the real receptacle axis so the mouth travels squarely over the blade.
export function coreXYFE5Frame(t, mate) {
 const end = new T.Vector3().setFromMatrixPosition(mate).multiplyScalar(1000);
 const axis = new T.Vector3().setFromMatrixColumn(mate, 2).normalize();
 const approach = end.clone().addScaledVector(axis, -11);
 const guides = [point(-129, 180.7, 299), point(-162, 180.7, 299), approach, end];
 const times = [0, .52, .75, 1];
 const leg = times.findIndex((limit, i) => i > 0 && t <= limit) - 1;
 const centre = guides[leg].lerp(guides[leg + 1], ease((t - times[leg]) / (times[leg + 1] - times[leg])));
 const pitch = -Math.PI / 2 * (1 - ease((t - .52) / .23));
 return new T.Matrix4().makeRotationY(pitch).multiply(mate).setPosition(centre.multiplyScalar(.001));
}

export function guideRearFE45(reference, free, end, away, progress) {
 const weight = ease((-end.x - 155.5) / 3) * (1 - ease((progress - .8) / .2));
 if (!weight) return free;
 const trunk = reference.trunk;
 let lo = 0, hi = 1;
 for (let i = 0; i < 30; i++) {
  const mid = (lo + hi) / 2;
  if (trunk.getPoint(mid).z < 243) lo = mid;
  else hi = mid;
 }
 const cut = (lo + hi) / 2, start = trunk.getPoint(cut);
 const entry = point(-145, 180.7, 299), exit = point(-155.5, 180.7, 299), across = point(-1, 0, 0);
 const route = path([
  new Section(trunk, 0, cut),
  join(start, trunk.getTangent(cut), entry, across, 12),
  new T.LineCurve3(entry, exit),
  join(exit, across, end, away.clone().negate(), Math.min(4, exit.distanceTo(end) / 3))
 ]);
 return weight === 1 ? route : blendSourceCurves(free, route, weight);
}

import * as T from 'three';

// Bending the pair puts one wire on the outside of the turn. Pay that
// difference out of the existing free bow, keeping both terminations fixed.
function matchStock(points, stock) {
 const first = 24, last = points.length - 7;
 const offsets = points.map(() => new T.Vector3());
 for (let i = first + 1; i < last; i++) {
  const u = (i - first) / (last - first);
  const chord = offsets[i].lerpVectors(points[first], points[last], u);
  chord.sub(points[i]).multiplyScalar(-(Math.sin(Math.PI * u) ** 2));
 }
 const segment = new T.Vector3(), delta = new T.Vector3();
 for (let pass = 0; pass < 5; pass++) {
  let length = 0, derivative = 0;
  for (let i = 1; i < points.length; i++) {
   segment.subVectors(points[i], points[i-1]);
   length += segment.length();
   derivative += segment.normalize().dot(delta.subVectors(offsets[i], offsets[i-1]));
  }
  if (Math.abs(stock-length) < 1e-8 || Math.abs(derivative) < 1e-8) break;
  const scale = T.MathUtils.clamp((stock-length)/derivative, -.5, .5);
  for (let i = first + 1; i < last; i++) points[i].addScaledVector(offsets[i], scale);
 }
}

// The two conductors leave the cartridge together. Bend the centreline by
// rotating successive segments, and carry each cross-section with the bend.
// The last cross-section carries both wire ends and the connector.
export function hangHotendPair(points, peerA, peerB, u, amount, heater) {
 const mate = new T.Vector3();
 const last = points.length - 1;
 const other = new T.Vector3();
 const readMate = i => mate.fromArray(peerA[i]).lerp(other.fromArray(peerB[i]), u).multiplyScalar(.001);
 const roll = T.MathUtils.degToRad(40) * (1 - T.MathUtils.smoothstep(amount, 0, .46));
 const exitYaw = T.MathUtils.degToRad(heater ? 95 : 35) * (1 - T.MathUtils.smoothstep(amount, .34, .85));
 const pitch = T.MathUtils.degToRad(-150) * (1 - T.MathUtils.smoothstep(amount, .1, .78));
 if (!exitYaw && !pitch && !roll) return readMate(last);
 let stock = 0;
 for (let i = 1; i <= last; i++) stock += points[i].distanceTo(points[i-1]);

 const x = new T.Vector3(1, 0, 0), y = new T.Vector3(0, 1, 0), z = new T.Vector3(0, 0, 1);
 const previous = points[0].clone().lerp(readMate(0), .5);
 const bent = previous.clone(), centre = new T.Vector3(), segment = new T.Vector3();
 const rotation = new T.Quaternion(), twist = new T.Quaternion();
 for (let i = 1; i <= last; i++) {
  const point = points[i];
  centre.copy(point).lerp(readMate(i), .5);
  // Leave the collar and its straight exit fixed. Spread the bend over the
  // flexible insulation before turning the remainder as a rigid span.
  const weight = T.MathUtils.smoothstep(i, 4, heater ? 10 : 11);
  const span = T.MathUtils.smoothstep(i, heater ? 14 : 12, heater ? 34 : 27);
  // Turn the exit sideways first. The longer free span hangs below it
  // and lifts around the outside of the printhead as the plug is routed.
  rotation.setFromAxisAngle(y, pitch * weight * span)
   .multiply(twist.setFromAxisAngle(x, roll * weight * span))
   .premultiply(twist.setFromAxisAngle(z, exitYaw * weight * (1 - span)));
  bent.add(segment.subVectors(centre, previous).applyQuaternion(rotation));
  point.sub(centre).applyQuaternion(rotation).add(bent);
  previous.copy(centre);
 }
 matchStock(points, stock);
 return mate.sub(previous).applyQuaternion(rotation).add(bent);
}

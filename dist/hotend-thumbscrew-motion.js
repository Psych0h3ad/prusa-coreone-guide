import * as THREE from 'three';

// Native screw tip centres in printer CAD coordinates (mm). Both right-hand
// screws advance along +X, clockwise when seen from their heads on the -X side.
const tipCentres = new Map([
 [795, [-4.943441, -58.395249, 339.500411]],
 [807, [-4.943437, -58.395250, 362.500411]]
]);
const pitchMM = 0.5;
const entryX = -7; // Tip at the heatsink's outer face, relative to its installed position.
const looseX = entryX + 2 * pitchMM;
const axis = new THREE.Vector3(1, 0, 0);

export function withHotendThumbscrewMotion(actor) {
 if (actor.refs?.length !== 2 || !actor.refs.every(id => tipCentres.has(id))) return actor;
 const first = !actor.reuse;
 const pivots = actor.nodes.map(mesh => {
  const id = actor.refs.find(ref => mesh.userData.cadPath.includes(ref));
  return new THREE.Vector3(...tipCentres.get(id)).multiplyScalar(0.001);
 });
 const stops = first ? [-17, entryX, looseX] : [looseX, 0];
 const offsets = stops.map(x => [x, 0, 0]);
 const rotation = new THREE.Quaternion();
 return {
  ...actor,
  anchors: actor.refs.map(id => tipCentres.get(id)),
  waypoints: offsets,
  motionPivot: [0, 0, 0],
  posePath: offsets.map(offset => ({offset, rotation: [0, 0, 0]})),
  poseTiming: first ? [1, 2] : [1],
  // The guide and both meshes share axial travel. Spin only the real screws,
  // each around its own centreline, after the viewer restores their base pose.
  applyThreadRotation(offset) {
   const turns = Math.max(0, (offset.x * 1000 - entryX) / pitchMM);
   const angle = (turns % 1) * 2 * Math.PI;
   if (!angle) return;
   rotation.setFromAxisAngle(axis, angle);
   actor.nodes.forEach((mesh, i) => {
    mesh.position.sub(pivots[i]).applyQuaternion(rotation).add(pivots[i]);
    mesh.quaternion.premultiply(rotation);
   });
  }
 };
}

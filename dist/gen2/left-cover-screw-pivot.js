import {Box3, Vector3} from 'three';

export function leftCoverScrewPivotMM(spec, screw, sourceCAD, originMM) {
  if (spec.gen2Source?.stepID !== 1111073 || spec.gen2NextruderScrew?.id !== 879) return originMM;

  // The round screw head defines the transverse extents. Its axis runs along
  // CAD X, 0.15 mm above the imported origin in the retained model.
  const positions = screw.geometry.getAttribute('position');
  const bounds = new Box3();
  const point = new Vector3();
  for (let i = 0; i < positions.count; i++) {
    bounds.expandByPoint(point.fromBufferAttribute(positions, i).applyMatrix4(sourceCAD));
  }
  return bounds.getCenter(point).multiplyScalar(1000).setX(originMM.x);
}

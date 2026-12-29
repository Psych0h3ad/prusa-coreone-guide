import {Box3, Vector3} from 'three';

export function leftCoverScrewPivotMM(spec, screw, sourceCAD, originMM) {
  const step = spec.gen2Source?.stepID, id = spec.gen2NextruderScrew?.id;
  const cover = step === 1111073 && id === 879;
  const clip = step === 1111108 && (id === 882 || id === 884);
  if (!cover && !clip) return originMM;

  // 879 is mounted along CAD X. The two clip fasteners turn along CAD Y.
  // Their imported origins belong to a remote parent, so use the round
  // head's transverse extents in the original, unanimated printer frame.
  const positions = screw.geometry.getAttribute('position');
  const bounds = new Box3();
  const point = new Vector3();
  for (let i = 0; i < positions.count; i++) {
    bounds.expandByPoint(point.fromBufferAttribute(positions, i).applyMatrix4(sourceCAD));
  }
  bounds.getCenter(point).multiplyScalar(1000);
  return cover ? point.setX(originMM.x) : point;
}

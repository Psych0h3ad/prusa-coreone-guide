import * as T from 'three';

// The 6.5 mm flange cannot enter the 6.4 mm driver opening in the A5 mount.
// Feed it through the adjacent connector slot with the Faston held in place.
// Each row gives the tip displacement from its seat in mm, the tilt vector in
// degrees about the two in-plane axes, and the time weight to the next pose.
const entry = [
 [-8.83, 2.30,20.58, -13.4,-22.3, 6],
 [-7.69, 1.78,13.40, -17.5,-30.3, 3],
 [-5.84, 1.04,11.57, -27.5,-39.3, 3],
 [-4.12,  .80, 9.77, -35.1,-32.7, 4],
 [ -.85,  .85, 9.07, -36.8,-30.9, 2],
 [ -.25,  .25, 8.45, -34.5,-28.9, 2],
 [  .30, -.43, 7.60, -34.5,-28.9, 1],
 [  .48, -.68, 7.16, -33.4,-27.1, 2],
 [  .45, -.75, 6.45, -29.0,-19.6, 2],
 [  .42, -.83, 5.81, -24.9,-14.9, 2],
 [  .31, -.60, 5.17, -18.2,-10.5, 2],
 [  .06, -.12, 4.61,  -9.5, -5.5, 1],
 [  .02, -.04, 4.00,  -5.2, -3.0, 1],
 // Centre the tapered tip at the cover pilot before the full shank enters.
 [ .010,-.018, 3.46,  -3.1, -1.8, .95],
 [ .019,-.034, 2.81,  -2.1, -1.2, .68],
 [ .014,-.024, 2.49,  -1.1, -.66, .37],
 [    0,    0, 2.42,     0,    0, 1],
 [    0,    0, 1.40,     0,    0, 6]
];

export function xlcdFastonScrewMotion(actor,screw){
 const normal=new T.Vector3(...actor.axis).normalize();
 const right=new T.Vector3(1,0,0),across=normal.clone().cross(right);
 const cad=(x,y,z)=>right.clone().multiplyScalar(x).addScaledVector(across,y).addScaledVector(normal,z).toArray();
 // The registered origin is under the head, already offset by the 0.8 mm plate.
 const seat=screw.userData.restPosition.clone().multiplyScalar(1000);
 const tip=seat.clone().addScaledVector(normal,-8);
 const posePath=entry.map(([x,y,z,rx,ry])=>({offset:cad(x,y,z),rotation:cad(rx,ry,0)}));
 // Only turn once the shank is coaxial with the pilot.
 posePath.push({offset:[0,0,0],rotation:cad(0,0,-360)});
 // Look into the slot from the connector side as the head passes under the rib.
 return {...actor,motionPivot:tip.toArray(),posePath,poseTiming:entry.map(row=>row[5]),
  cameraDirectionCAD:cad(-.4,-.2,1),
  anchors:[seat.toArray()],guideAtAnchor:true,guideArrowLength:3,guideTube:.3};
}

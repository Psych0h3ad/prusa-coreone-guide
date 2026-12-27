// Same native hinge axis and moving leaves as the viewer's door control.
// A 3° opening leaves room behind the handle throughout the bevel sweep.
export const hingeMM=[-178.44637203304407,-208.27588698405032,0];
export const openingDegrees=-3;
export const GLUED_DOOR_OPENING_RADIANS=openingDegrees*Math.PI/180;
const cos=Math.cos(GLUED_DOOR_OPENING_RADIANS),sin=Math.sin(GLUED_DOOR_OPENING_RADIANS);
export const rotateDirection=([x,y,z])=>[x*cos-y*sin,x*sin+y*cos,z];
export function onOpenDoor(point){
 const rotated=rotateDirection(point.map((value,i)=>value-hingeMM[i]));
 return rotated.map((value,i)=>value+hingeMM[i]);
}
export const GLUED_DOOR_OPEN_ORIGIN_MM=onOpenDoor([0,0,0]);

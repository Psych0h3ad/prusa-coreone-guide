// Guide the loose ZR housing past the FE45 lead before turning it for mating.
export function splitterZrLiftAlongFe(actor){
 const path=actor.posePath;
 const lift=path[4],waypoints=[[85,0],[106,-7],[132,-7],[151,0]];
 const clearance=waypoints.map(([height,shift])=>({
  ...lift,offset:[lift.offset[0],lift.offset[1]+shift,height-actor.motionPivot[2]]
 }));
 return {...actor,posePath:[...path.slice(0,5),...clearance,...path.slice(5)]};
}

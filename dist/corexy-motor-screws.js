// SPDX-License-Identifier: MIT
// CORE One+ kit, manual 2321, chapter 982276, steps 991321 and 991605.
const mounts = [
  {stepID:991321, axis:"Y", motor:567, holder:559, screws:[472,474,476,478], centerX:180.00135},
  {stepID:991605, axis:"X", motor:387, holder:386, screws:[464,466,468,470], centerX:-179.99865},
];
const plans = new WeakMap();
// Use a shallower view at the last Y screw to clear the rear rod holder.
const screwViews = {Y:[-.7,-.65,-1], X:[.75,-.25,-1], rearY:[-.75,-.25,-1]};

// The CAD screw has its head at low Z. Its tip at Z369.0004 passes the
// motor's Z364.3004 bore entrance during the final 4.7 mm of travel.
// At the native seat the tip extends 0.2 mm past the modeled bore floor.
function screwActor(mount, ref, index) {
  const engagement = 4.7, pitch = 0.5, approach = 40;
  const phase = -360 * engagement / pitch;
  const x = mount.centerX + (index % 2 ? 15.5 : -15.5);
  const y = index < 2 ? 125.8 : 156.8;
  return {
    refs:[ref], label:`裏側からM3×35を締める（${index+1}/4）`,
    axis:[0,0,-1], motionPivot:[x,y,334.0004],
    // Retain the native seated orientation, including the fractional last turn.
    posePath:[
      {offset:[0,0,-approach], rotation:[0,0,phase]},
      {offset:[0,0,-engagement], rotation:[0,0,phase]},
      {offset:[0,0,0], rotation:[0,0,0]},
    ],
    poseTiming:[1,2], guideGhost:false, focusMotion:true,
    focusRefs:[mount.motor], focusPadding:5, focusMinDistance:120,
    cameraDirectionCAD:ref===478?screwViews.rearY:screwViews[mount.axis],
  };
}

export function withCoreXYMotorScrews(bank, flows) {
  if (flows.build.manual !== 'https://help.prusa3d.com/manual/prusa-core-one-kit-assembly_2321') return bank;
  if (plans.has(bank.build)) return plans.get(bank.build);
  const build = {...bank.build};
  for (const mount of mounts) {
    const plan = build[mount.stepID];
    const [motor] = plan.actors;
    // The pulley and motor are already in the bracket. Keep the motor scope
    // and action identity so links to the existing motor operation still work.
    build[mount.stepID] = {
      ...plan, benchLift:mount.axis==="Y"?44.3:0,
      // Upright support edge (max Y) and horizontal underside (min Z), CAD mm.
      motorReturnBounds:mount.axis==="Y"?[248.3,294.39]:[204.1,296.70],
      motorYLeadParkDegrees:mount.axis==="Y"?60:0, pose:'back-inner', camera:'front', settledFocus:[373], focus:[mount.motor,mount.holder],
      actors:[
        {...motor, label:`立てたCoreXYの${mount.axis}モーターを支える`, distance:0, focusMotion:true, focusRefs:[mount.holder],
         guideGhost:false, cameraDirectionCAD:[0,-0.08,-1]},
        ...mount.screws.map((ref,i)=>screwActor(mount,ref,i)),
        {refs:[373], label:'CoreXYを水平に戻す', axis:[1,0,0], distance:0,
         handling:true, reuse:true, showBefore:true, focusMotion:true,
         operationFocus:[373], camera:'top-perspective', guideGhost:false, motorReturn:true},
      ],
    };
  }
  const result = {...bank,build};
  plans.set(bank.build,result);
  plans.set(build,result);
  return result;
}

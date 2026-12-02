// SPDX-License-Identifier: MIT
import { Curve, CubicBezierCurve3, Matrix4, Quaternion, Vector3 } from 'three';

const clamp = x => Math.max(0, Math.min(x, 1));
const ease = x => x * x * (3 - 2 * x);
const bell = x => 16 * x * x * (1 - x) * (1 - x);
const position = frame => new Vector3().setFromMatrixPosition(frame);
// Keep the parked-side heater sweep until both jackets clear the fan.
const lateralBlend = (a, kind) => kind === 'heater' ? ease(clamp((a - 0.317) / 0.50)) : 1;
// Mid-route displacements in printer CAD mm. Both ends of the motion have
// zero displacement. The two wire lanes open only in the moving span.
const transitOffsets = {
  heater: {plug:[5,5,-7], joint:[-24,-7,-15], root:[-22,10,-12], tip:[-17,-2,10],
    lane:6, held:[[-3,-2,-6],[10,-6,6]]},
  thermistor: {plug:[-12,6,-5], joint:[-11,2,-15], root:[-32,6,-19], tip:[-4,-9,-3],
    lane:-10, held:[[0,0,0],[0,-2,0]]},
};
const layIn = {
  thermistor0: {ready:0.471, rollTime:0.099, feedStart:0.468, feedEnd:0.56, gatherStart:0.65,
    lead:4.496, width:28.017, angle:0.531, side:0.418, endSide:-0.914, shorten:8.359,
    lift:[7.004, 2.915, 4.343], joint:[-20.423, -8.535, -7.474]},
  thermistor1: {ready:0.407, rollTime:0.088, feedStart:0.441, feedEnd:0.568, gatherStart:0.65,
    lead:1.38, width:45.536, angle:0.283, side:5.386, endSide:-0.994, shorten:7.592,
    lift:[-26.854, 33.073, 24.59], joint:[-14.933, -6.605, -4.396]},
  heater0: {ready:0.736, rollTime:0.08, feedStart:0.721, feedEnd:0.956, gatherStart:0.699,
    lead:2.71, width:59.924, angle:0.394, side:2.18, endSide:-0.352, shorten:10.596,
    lift:[-14.394, -5.19, 29.289], joint:[-28.973, -38.322, 20.101]},
  heater1: {ready:0.785, rollTime:0.15, feedStart:0.833, feedEnd:0.968, gatherStart:0.81,
    lead:6.274, width:56.587, angle:0.208, side:0.215, endSide:-1.17, shorten:12.954,
    lift:[5.473, 0.84, -9.19], joint:[-43.521, -1.778, -11.615]},
};

// Material and clock spline coefficients in hundredths of a millimetre.
// Rows run from the cartridge towards the plug. Each XYZ triple is one clock knot.
const clearanceBends = {
  heater0: [
    [0,0,0,0,0,0,-2,5,1,4,-14,-3,2,17,2,15,128,24,20,63,71,110,-97,174,181,-277,471,-320,-415,487,-707,-145,165,-186,-1,44,-66,-20,216,-76,0,-41,23,42,17,-13,34,-6,-1,5,1],
    [0,0,0,-1,-1,0,0,0,0,-1,1,3,-8,14,-9,-18,-37,-31,-3,-39,-15,13,-52,-13,-12,-107,-63,-82,-71,21,-80,-2,34,-88,-8,17,-108,-11,29,83,6,-38,-23,3,23,-29,43,-38,5,9,0],
    [0,0,0,0,0,0,1,0,-1,2,-8,-8,14,-31,-22,4,-63,-26,-1,-40,-14,-5,-41,-35,-39,-56,-85,-77,-138,21,-299,-73,194,-196,-2,90,-213,-24,89,-173,-12,57,0,76,-47,-21,119,28,6,6,-10],
    [0,0,0,0,0,-1,1,-1,0,2,-3,-4,0,-9,-14,-5,-17,-2,3,-48,-18,-8,-15,-9,-3,-72,-46,-81,0,37,-9,-38,94,13,-72,-33,-149,-228,24,6,131,-16,-100,15,-12,69,75,-13,-4,1,8],
    [0,1,0,1,1,-1,-2,0,0,-14,-4,0,-16,-18,14,-10,-10,11,-22,-12,-11,17,-30,0,-30,9,31,3,129,88,-463,71,270,-327,-184,121,97,71,-86,-85,-234,25,-44,216,-4,-54,-130,-62,-1,6,9],
    [1,-1,-1,1,0,0,-3,1,-1,-34,-13,0,-100,-39,-20,-92,-22,-38,-8,-11,1,-37,-8,0,10,27,64,-111,104,127,234,154,51,165,127,-99,78,-103,-58,-162,12,43,74,-60,-55,-2,87,112,34,13,28],
    [1,0,-1,2,1,0,-7,-1,-1,-17,-1,-3,-75,-23,-10,-48,-41,-6,1,-24,40,30,-11,-9,-82,-4,54,38,-15,-256,192,-138,-30,-49,135,34,-83,272,-29,1,-136,62,-308,334,-49,408,520,246,66,14,35],
    [0,1,1,0,2,-1,-1,-1,1,-15,-6,0,-32,-11,10,-14,0,12,-5,3,0,6,-19,4,74,62,-156,4,-18,-170,72,166,269,12,-51,-264,41,-303,-79,-193,255,94,289,-176,-6,-28,150,142,38,-2,-8],
    [0,0,0,0,0,0,-4,0,1,-6,-7,-4,0,-22,-12,4,-37,4,-10,2,17,18,-18,-18,46,25,-105,43,-276,63,62,141,-40,-81,455,114,-78,308,221,104,-99,40,248,-111,106,61,-123,67,8,-8,-2],
    [0,0,0,2,1,0,-1,-1,-1,-12,-7,3,-14,-20,-4,-10,0,-9,-4,0,-2,-3,3,14,52,-45,72,16,193,-22,56,343,-82,79,191,-996,78,-144,378,303,-239,259,4,72,-125,80,-33,91,-5,1,8],
    [0,1,1,0,-2,0,-2,-1,1,-12,-6,-2,-20,-4,-10,-6,-7,-34,-14,48,-9,10,22,44,46,-36,-10,41,78,-77,96,-27,-256,196,71,-168,8,-127,-18,126,51,135,130,22,-32,76,27,44,1,3,-2],
    [0,-1,0,0,0,1,0,-2,1,-7,-4,3,-15,-3,-6,-16,28,-25,13,42,-93,31,-12,-62,33,-6,151,30,59,-87,86,122,-132,184,146,-142,55,-59,60,153,-4,155,141,30,-25,61,27,15,2,4,0],
    [0,0,0,0,1,1,0,-2,1,3,-2,4,1,-1,-3,-1,19,-22,-10,44,-74,-34,53,-18,53,-37,57,39,50,-240,100,-34,-116,199,-67,-59,75,-28,54,42,-21,42,70,10,9,18,5,8,2,1,-1],
    [0,0,0,-1,1,1,1,-1,0,-3,-2,2,-2,-3,0,-11,0,1,-4,5,2,-16,36,-19,-37,92,-78,-37,111,-15,54,-20,-104,150,-28,-44,0,-21,37,8,-7,13,0,4,8,5,-6,-3,0,0,0],
    [0,0,0,-1,1,0,-1,1,1,0,-3,-2,1,-2,-1,-6,-4,-2,-16,2,2,-29,66,-44,2,138,-48,-27,53,-6,-6,21,17,5,-15,-8,13,10,1,8,-5,3,4,-6,0,0,5,2,0,0,0],
  ],
  heater1: [
    [0,0,0,-2,-3,2,8,7,4,51,-33,85,104,-384,272,46,-686,301,-87,-137,-16,177,221,-311,227,91,-492,299,47,-296,287,-40,-100,79,8,1,55,59,-270,10,-86,-395,57,23,-14,25,43,51,-1,2,2],
    [0,3,-1,-1,1,4,3,2,0,4,-5,24,9,-58,43,19,-72,20,-6,-44,-6,17,24,-42,9,-45,-17,10,-52,-147,158,-8,-140,123,21,197,14,-16,128,-35,8,-45,34,3,-19,10,54,18,-4,8,6],
    [0,-1,0,0,1,-2,2,3,8,16,-14,16,29,-27,18,18,-16,2,-7,3,-25,11,-53,-2,-17,-156,51,-124,-115,93,88,1,-83,181,3,182,-130,-8,129,-42,-43,-74,-26,2,3,-34,-44,-9,-6,6,0],
    [0,0,0,1,2,-1,-1,-1,-1,-1,2,-2,-21,5,1,-12,-15,20,-10,15,-12,1,12,4,-18,-84,114,-47,-22,31,199,-82,-78,279,-31,80,-65,152,142,-104,150,-35,126,-38,-63,-110,28,66,-22,4,-15],
    [0,1,0,-2,2,-2,2,0,2,-7,-6,-9,18,-24,-13,40,-13,-9,-8,-8,-11,-5,4,-23,14,-64,-81,-239,-26,-38,-558,-102,17,556,79,93,-156,100,130,-138,82,5,-99,161,-13,-108,79,-127,0,-2,-23],
    [-1,-2,-1,-1,2,2,4,-3,0,43,12,18,148,103,43,113,130,20,57,47,-3,-46,-27,1,-114,33,-102,-541,-356,-151,155,156,33,137,-196,87,-172,162,195,-71,213,-49,-179,47,32,-74,-28,-155,7,-4,6],
    [0,1,0,0,1,-1,2,-1,3,11,1,3,9,-9,6,21,-10,-1,-1,14,5,25,-10,-46,-104,-56,-70,23,177,13,-223,-40,3,201,-2,110,-153,614,145,-58,75,-21,-69,-43,-13,-453,-145,-164,-38,-7,-2],
    [0,1,0,0,-1,-1,1,2,0,1,-2,5,7,-2,11,1,2,9,-3,5,2,-21,-8,-20,-73,-28,-89,-26,-274,-222,-63,12,112,249,-121,125,-186,277,187,-134,268,-74,65,89,111,-930,-663,-269,-46,28,1],
    [0,0,0,1,-1,1,-1,2,-2,1,2,1,4,-4,7,16,-8,11,4,4,-50,-13,7,-92,-79,-112,-122,15,38,-19,-333,49,-435,254,185,369,-277,292,-242,-16,8,-151,-163,-178,24,424,436,15,71,86,112],
    [0,1,0,-2,-1,-1,2,0,0,1,4,0,2,-1,4,2,0,31,31,-63,29,-26,18,-145,-130,49,-220,-72,-115,-219,-26,-180,-15,349,159,345,-653,282,-431,92,53,44,-14,285,2,-128,-525,88,30,-66,150],
    [0,0,0,1,-1,0,-1,1,-2,6,3,-3,1,0,3,9,0,17,-32,1,136,17,-50,201,8,19,31,105,-153,119,-191,73,-266,223,-163,84,30,83,-182,-357,87,-225,-159,447,-62,140,-185,61,-12,-30,45],
    [0,-1,0,0,1,-1,2,0,-1,1,2,-4,4,-2,0,5,9,26,-4,-12,80,-16,3,87,38,-38,8,-17,34,-21,77,-84,130,96,-147,-136,53,34,33,49,472,33,-58,-340,-30,-132,70,93,10,-12,-2],
    [0,0,0,0,1,0,0,0,-1,0,0,-4,3,2,-1,7,-2,17,24,-14,23,42,-96,38,43,-71,41,36,-28,16,-10,7,48,153,-19,5,-2,2,-248,-156,-1,32,96,147,143,-14,-55,142,17,-14,-1],
    [0,0,0,-1,0,0,0,-1,0,0,0,-1,-1,0,-7,2,2,4,12,-12,22,17,-38,12,40,-101,23,42,-80,60,83,-23,74,148,14,4,40,15,-85,-178,-69,-261,6,4,-178,9,31,-31,-4,9,1],
    [0,0,0,-1,1,0,-1,1,0,1,-1,-1,1,4,-1,-9,-7,2,20,-1,42,124,-197,38,207,-400,-23,126,-244,14,27,-12,40,18,-14,44,-83,-7,-77,-264,25,-211,-137,-70,-63,-18,-6,-15,-2,2,0],
  ],
  thermistor0: [
    [1,0,0,1,-3,1,-1,3,1,4,8,-2,1,-23,9,-28,-30,12,-41,-8,-63,-67,-16,12,109,36,31,-65,20,-2,-77,37,-100,5,11,-2,-30,92,24,25,16,-7,-9,7,-8,12,1,4,1,0,0],
    [-6,-1,0,-5,8,-4,-2,3,-2,-4,11,0,7,-28,-2,-19,-54,46,-22,-12,-23,-97,26,20,-57,-84,-6,34,27,4,4,-37,-86,6,15,22,-2,68,28,-16,-23,18,-1,-1,43,3,19,19,2,-1,0],
    [2,-3,4,-2,2,-1,-2,3,2,14,-10,11,18,-73,17,-36,-99,-22,-48,-57,5,-109,10,19,-139,-69,96,-77,238,-58,-99,86,-77,13,23,-27,-75,250,131,65,196,270,-2,37,58,22,12,23,3,-2,-1],
    [41,-11,24,28,-1,19,-3,-1,7,15,-4,8,16,-66,40,-16,-101,-3,-87,-107,-37,-125,-97,36,-125,14,25,30,60,19,151,-213,-47,-32,22,-147,-39,581,446,86,212,87,20,98,37,23,6,-5,-12,4,1],
    [27,-7,16,13,0,8,12,-2,10,-3,-6,-5,-2,-22,-59,-38,-221,-97,0,-19,17,-37,91,17,96,-231,-5,24,60,-80,-64,134,65,-30,-111,-276,-100,846,757,101,10,21,-17,90,70,57,-9,-13,-19,7,5],
    [2,-15,9,1,-1,-4,6,-23,-19,2,-8,-44,26,-72,-61,-149,2,177,28,113,8,-30,-94,41,-139,30,10,-93,189,11,-47,122,88,-99,254,176,-14,462,406,70,255,229,42,57,44,-17,20,-8,10,-4,-4],
    [4,4,-1,14,-12,1,44,-2,-2,51,-54,-51,45,-42,-20,-129,-117,-50,20,-282,-89,-66,164,26,-73,-26,-51,201,-112,282,-87,120,218,-101,166,302,103,292,311,64,202,83,20,59,16,-3,25,4,5,-3,-4],
    [5,8,-3,22,-10,16,23,6,2,138,-16,42,-43,-33,-75,-17,-344,-168,-140,-128,-160,104,159,302,55,-234,110,50,73,307,39,-74,176,58,53,95,156,169,165,66,107,43,-17,27,-1,-1,14,2,-3,0,1],
    [2,-3,3,6,-4,-1,12,6,1,-21,11,5,-46,41,52,177,-48,101,-177,15,210,77,-17,-258,-130,95,-3,86,82,240,36,10,-8,80,-26,53,171,97,58,29,43,7,-10,10,8,-7,6,-6,-2,0,3],
    [-2,-6,3,1,2,-2,-3,11,4,-15,9,8,59,33,68,92,-7,147,191,-292,117,119,60,163,-152,79,178,94,195,-14,3,82,-3,76,20,2,130,38,0,3,4,0,-1,3,4,-10,1,-2,0,0,0],
    [-2,-4,1,2,4,-2,5,3,-3,-3,11,10,0,-10,0,72,-50,43,57,-121,193,165,-91,66,-13,-50,-196,-16,246,-37,26,75,-21,37,59,-8,64,-19,-18,-2,-11,0,2,-3,-1,-7,-1,2,0,0,-2],
    [0,0,-1,1,-2,-2,2,2,-3,8,-4,-5,-37,9,12,-15,-17,17,63,-35,13,88,52,-24,10,-81,-8,-18,52,-22,4,54,-13,16,22,-9,2,1,-1,-6,-9,4,-6,-4,-1,-2,-2,2,0,0,-1],
    [1,-1,1,1,0,-3,0,-3,-1,-8,2,0,13,10,22,19,31,14,49,39,30,98,70,-17,-2,63,-44,76,7,-7,4,-27,8,4,4,-4,-6,0,2,-6,-7,4,-3,-3,0,-1,-2,1,0,0,0],
    [-1,0,-1,1,1,0,0,0,-1,7,5,2,-7,-1,2,96,61,51,83,134,45,76,67,1,46,4,10,-1,-21,5,7,4,1,-3,-4,0,-2,2,1,2,-7,0,0,-2,-1,0,-1,0,0,0,0],
    [0,0,0,0,0,0,0,1,-1,-4,4,-1,-1,-1,15,121,107,40,154,124,18,72,-8,28,-19,8,-17,26,-8,6,3,0,-2,-1,0,0,-2,0,-1,2,-4,0,0,-1,0,0,0,1,0,0,0],
  ],
  thermistor1: [
    [-4,-5,0,4,2,-4,-7,2,-13,3,-7,-6,-12,-41,17,-30,17,9,6,40,180,92,-60,-3,258,235,-24,-58,-31,38,14,6,-19,-6,0,17,8,-7,27,-8,-3,42,-2,6,13,-2,0,2,0,0,0],
    [-4,-12,-13,2,9,22,1,-16,4,4,-25,-20,-11,-10,-5,21,-25,89,91,-77,50,97,10,39,0,-78,-34,44,-69,32,-20,43,-46,4,5,14,-6,6,9,2,-1,8,1,0,3,4,-1,2,0,0,0],
    [11,-18,-62,4,-74,-140,4,-42,-68,8,-31,-7,-6,-43,18,-50,10,-80,-169,-82,109,-104,-312,-33,77,-22,16,-57,107,18,-37,76,101,-14,30,20,2,0,9,-2,-2,2,-8,-2,-4,1,0,0,0,0,0],
    [-20,-20,-51,-3,-25,-69,-4,-25,-42,-1,-5,22,10,-36,55,36,161,37,30,101,93,-128,213,101,42,2,-83,-69,114,163,-59,80,30,-10,26,30,-5,3,-1,1,-6,-1,2,-4,0,0,-2,0,0,0,0],
    [-46,15,-39,-40,-4,-12,-1,8,8,12,-39,56,0,119,246,131,142,-56,191,-68,16,196,-47,-73,-77,118,12,23,34,28,5,59,77,2,14,19,5,0,4,2,-8,-3,1,-3,0,1,-2,-1,0,0,0],
    [-12,3,-6,-24,4,-3,6,-9,-3,-51,-5,-22,44,39,105,-260,-16,-63,223,-47,76,-32,-275,-64,64,28,-8,-94,126,152,15,48,55,29,1,24,40,-14,18,11,-9,1,2,-3,2,1,-2,-1,0,0,0],
    [1,16,0,-6,0,14,-20,5,0,-12,-32,-17,47,-30,-392,74,-100,-98,-140,318,155,-101,136,-201,49,0,121,55,60,117,38,26,62,22,6,11,22,-13,2,8,-7,2,1,-3,0,1,-1,1,0,0,0],
    [-2,-1,7,-12,6,1,-11,-9,-2,-79,-21,-113,139,-24,-126,-21,-148,-172,101,-22,292,137,-161,-34,-23,78,357,64,46,34,20,13,21,18,15,12,-7,-4,-10,1,-1,2,-1,-3,-1,1,0,1,0,0,0],
    [0,3,2,-13,2,2,-29,2,-6,-74,-1,-30,-37,10,-93,-46,15,-195,129,-14,72,-146,113,29,150,-30,-43,27,28,37,36,20,17,-3,6,-8,4,6,3,-5,-3,-2,0,0,0,-1,-2,0,0,0,0],
    [-1,0,1,-3,-2,6,-3,-3,8,34,6,-10,-15,-48,-42,-175,146,-220,175,-110,180,154,-108,-78,12,37,-106,52,-5,28,13,14,-12,0,8,-4,0,5,-1,-2,-2,1,0,0,0,-1,0,0,0,0,0],
    [6,3,0,-5,-9,5,2,0,0,-33,14,2,9,-28,-16,43,-167,136,100,-44,102,175,-143,155,157,11,87,-6,27,-45,-4,4,-19,3,9,-5,-3,-1,-1,0,1,1,0,-1,0,0,0,0,0,0,0],
    [1,-3,1,-3,-3,1,-2,-7,-4,6,10,-6,-16,-25,24,-12,-81,9,64,35,105,79,24,50,78,49,18,66,21,10,15,13,-5,-5,-2,-4,-5,0,0,-2,-1,0,0,0,0,0,0,0,0,0,0],
    [-3,1,-2,4,1,0,-7,-6,-2,-4,-1,2,-35,-8,-14,-22,5,1,54,55,64,85,72,0,71,53,14,92,47,-10,14,6,4,1,-1,0,-7,-2,1,-2,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,1,1,-2,-3,1,4,2,3,-2,-2,-32,-8,0,-28,-22,-22,9,34,-39,15,16,-13,50,60,-35,19,2,-5,1,3,4,1,-2,1,-3,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,-2,1,3,3,2,0,-10,-36,-24,34,-102,-101,1,-71,-64,-47,10,21,13,79,50,-53,3,3,6,8,2,-1,-2,0,1,0,-1,0,-1,1,0,0,-1,0,0,0,0,0,0,0],
  ],
};

// Raise the free plug before laying the thermistor pair into the sprung mouth.
// Rejoin the original housing path before the board approach.
function carryClock(t, kind) {
  if (kind === 'heater') return t;
  const bump = t < .40 ? ease(clamp(t/.40)) : 1 - ease(clamp((t-.40)/.43));
  return clamp(t + .23*bump);
}

// Absolute CAD frames, millimetres. Both conductors share this housing motion.
function nominalFrame({parkFrame, seatedFrame, kind, phase, t}) {
  if (kind !== 'heater' && kind !== 'thermistor') throw new RangeError('Unknown plug kind');
  if (phase !== 'route' && phase !== 'seat') throw new RangeError('Unknown insertion phase');
  if (!Number.isFinite(t)) throw new RangeError('Expected finite insertion progress');
  const a = ease(phase === 'route' ? carryClock(clamp(t), kind) : clamp(t));
  if (phase === 'route' && a === 0) return parkFrame.clone();
  if (phase === 'seat' && a === 1) return seatedFrame.clone();

  // The P1 route has a 6 mm axial approach. Use an 8 mm free pose for J1.
  const axis = kind === 'heater' ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const withdrawal = kind === 'heater' ? 6 : 8;
  const free = position(seatedFrame).addScaledVector(axis.transformDirection(seatedFrame),
    -withdrawal * (phase === 'seat' ? 1 - a : 1));
  if (phase === 'seat' || a === 1) return seatedFrame.clone().setPosition(free);

  const start = position(parkFrame);
  // Lift on the parked side before bringing the housing across to the socket.
  const p = start.clone().lerp(free, a - 0.5 * a * (1 - a));
  p.z = start.z + a * (free.z - start.z);
  p.addScaledVector(new Vector3(...transitOffsets[kind].plug), bell(a) * lateralBlend(a, kind));
  const q = new Quaternion().setFromRotationMatrix(parkFrame)
    .slerp(new Quaternion().setFromRotationMatrix(seatedFrame), a);
  return new Matrix4().makeRotationFromQuaternion(q).setPosition(p);
}

// Raise the shared Micro-Fit plug past the J1/J12 housings before its P1 approach.
// Frame axes and both seating strokes retain their native orientation.
function boardOffset({kind, phase, t}) {
  if (kind !== 'heater' || phase !== 'route') return 0;
  // Begin the lift after the paired leads have passed the stationary J1 wires.
  const start = ease(clamp((t - .849) / .007));
  return bell(clamp((t - .83) / .12)) * start;
}
function lifted(frame, weight) {
  if (!weight) return frame;
  const result = frame.clone();
  result.elements[13] -= 2 * weight;
  result.elements[14] += 2 * weight;
  return result;
}
export function kitInsertionFrame(options) {
  return lifted(nominalFrame(options), boardOffset(options));
}

function chordLength(curve, start, end, steps) {
  let p = curve.getPointAt(start), length = 0;
  for (let i = 1; i <= steps; i++) {
    const q = curve.getPointAt(start + (end - start) * i / steps);
    length += q.distanceTo(p);
    p = q;
  }
  return length;
}

// Bend consecutive material chords without stretching them. The section
// below the lay-in front is the exact attached source. Beyond the bend the
// source runs parallel to itself, offset towards the channel mouth.
function layInRun(source, stock, front, end, side, width, angle) {
  const count = Math.max(1, Math.ceil((end - front) * 5));
  const step = (end - front) / count;
  const axis = new Vector3(side, 1, 0).normalize();
  function rotation(s) {
    const x = clamp((s - front) / width);
    return angle * Math.sin(Math.PI * x) ** 2;
  }
  const rest = [], bent = [];
  for (let i = 0; i <= count; i++) {
    const s = front + step * i;
    const p = source.getPointAt(s / stock);
    rest.push(p.clone());
    bent.push(i ? p.clone().sub(rest[i - 1]).applyAxisAngle(axis, rotation(s - step/2)).add(bent[i - 1]) : p.clone());
  }
  function getPointAt(u, out = new Vector3()) {
    const s = u * stock;
    out.copy(source.getPointAt(u, out));
    if (s <= front || step === 0) return out;
    const i = Math.min(count - 1, Math.floor((s - front) / step));
    return out.sub(rest[i]).applyAxisAngle(axis, rotation((front + step*i + s)/2)).add(bent[i]);
  }
  function getTangentAt(u, out = new Vector3()) {
    return out.copy(source.getTangentAt(u, out)).applyAxisAngle(axis, rotation(u * stock));
  }
  return {getPointAt, getTangentAt};
}

// Fit a single span without moving either boundary or turning its tangent.
// An overlong guide relaxes towards a tangent-matched short cubic. A short
// guide bows in the direction that increases its length fastest. Chord sums
// are convex in either scalar displacement, so each bracket has one exit.
function fitSpan(guide, rest, points, tangent0, tangent1) {
  const n = points.length - 1, mm = rest[n];
  const edge = new Vector3(), gradient = new Vector3();
  let baseLength = 0;
  for (let i = 1; i <= n; i++) {
    edge.subVectors(points[i], points[i - 1]);
    baseLength += edge.length();
    gradient.addScaledVector(edge.normalize(), bell(i / n) - bell((i - 1) / n));
  }
  const expand = baseLength <= mm;
  let correction;
  if (expand) {
    if (gradient.lengthSq() < 1e-20) {
      gradient.set(1, 0, 0).projectOnPlane(tangent0);
      if (gradient.lengthSq() < 1e-10) gradient.set(0, 1, 0).projectOnPlane(tangent0);
    }
    gradient.normalize();
    correction = (x, p, out) => out.copy(gradient).multiplyScalar(bell(x));
  } else {
    const p = points[0], q = points[n], distance = p.distanceTo(q);
    if (distance >= mm) throw new RangeError('Plug exceeds available free wire stock');
    // The control polygon bounds the cubic length, including a tight approach.
    const handle = Math.min(mm * 0.18, (mm - distance) * 0.24);
    const short = new CubicBezierCurve3(p, p.clone().addScaledVector(tangent0, handle),
      q.clone().addScaledVector(tangent1, -handle), q);
    correction = (x, base, out) => short.getPoint(x, out).sub(base);
  }

  const changes = points.map((p, i) => correction(i / n, p, new Vector3()));
  const arc = new Float64Array(n + 1);
  const trial = (amount, save = false) => {
    let length = 0;
    for (let i = 1; i <= n; i++) {
      const a = points[i - 1], b = points[i], c = changes[i - 1], d = changes[i];
      const x = b.x - a.x + amount * (d.x - c.x);
      const y = b.y - a.y + amount * (d.y - c.y);
      const z = b.z - a.z + amount * (d.z - c.z);
      length += Math.sqrt(x*x + y*y + z*z);
      if (save) arc[i] = length;
    }
    return length;
  };
  let lo = 0, hi = expand ? mm : 1;
  for (let i = 0; i < 36; i++) {
    const mid = (lo + hi) / 2;
    if ((trial(mid) < mm) === expand) lo = mid;
    else hi = mid;
  }
  const amount = (lo + hi) / 2, measuredMM = trial(amount, true);
  if (Math.abs(measuredMM - mm) > 1e-6) throw new RangeError('Wire stock solve failed');
  const offset = new Vector3();
  function point(x, out) {
    const f = clamp(x) * n, i = Math.min(Math.floor(f), n - 1);
    const length = rest[i] + (rest[i + 1] - rest[i]) * (f - i);
    let left = 0, right = n;
    while (right - left > 1) {
      const mid = (left + right) >>> 1;
      if (arc[mid] <= length) left = mid;
      else right = mid;
    }
    const v = (left + clamp((length - arc[left]) / (arc[right] - arc[left] || 1))) / n;
    guide(v, out);
    return out.addScaledVector(correction(v, out, offset), amount);
  }
  return {point, measuredMM};
}

function movingSpan({source, parked, stockMM, start, end, a, tailTransform, kind, wire, held, entry}) {
  const span = end - start;
  const u = x => (start + span * x) / stockMM;
  const p = new Vector3(), q = new Vector3();
  const mixedTangent = x => parked.getTangentAt(u(x)).clone().lerp(source.getTangentAt(u(x)), a);
  const tangent0 = mixedTangent(0).normalize(), tangent1 = mixedTangent(1);
  const shift = new Vector3(), turn = new Vector3();
  if (tailTransform) {
    const tip = source.getPointAt(u(1));
    shift.copy(tip).applyMatrix4(tailTransform).sub(parked.getPointAt(u(1)).clone().lerp(tip, a));
    const axis = source.getTangentAt(u(1)).clone().transformDirection(tailTransform);
    turn.subVectors(axis, tangent1).multiplyScalar(span);
    tangent1.copy(axis);
  }
  tangent1.normalize();
  // Hermite end correction follows the rotating terminal, with zero value
  // and slope where the free wire leaves the clip.
  // Keep the intermediate loop on the parked (-X) side as the parked and
  // installed bends turn past each other. This bias fades at both poses.
  const offsets = transitOffsets[kind], weight = bell(a);
  const lift = new Vector3(...(tailTransform ? offsets.tip : offsets.root));
  lift.z += (2 * wire - 1) * offsets.lane;
  const lateral = lateralBlend(a, kind);
  lift.lerpVectors(new Vector3(-0.27 * span, -0.054 * span, 0), lift, lateral).multiplyScalar(weight);
  if (tailTransform) lift.addScaledVector(new Vector3(...offsets.held[wire]), held * lateral);
  const joint = new Vector3(...offsets.joint);
  if (!tailTransform) {
    const lane = layIn[kind + wire];
    lift.addScaledVector(new Vector3(...lane.lift), weight);
    joint.add(new Vector3(...lane.joint));
  }
  joint.multiplyScalar(weight * lateral);
  const startPoint = parked.getPointAt(u(0)).clone().lerp(source.getPointAt(u(0)), a);
  const endPoint = parked.getPointAt(u(1)).clone().lerp(source.getPointAt(u(1)), a).add(shift);
  (tailTransform ? startPoint : endPoint).add(joint);
  const entryShift = new Vector3(), entryTurn = new Vector3();
  if (entry) {
    entryShift.subVectors(entry.point, startPoint);
    entryTurn.subVectors(entry.tangent, mixedTangent(0)).multiplyScalar(span);
    startPoint.copy(entry.point);
    tangent0.copy(entry.tangent);
  }
  const handle = span * 0.22, mid = new Vector3();
  const transit = new CubicBezierCurve3(startPoint, startPoint.clone().addScaledVector(tangent0, handle),
    endPoint.clone().addScaledVector(tangent1, -handle), endPoint);
  const blend = (x, from, to, out) => out.lerpVectors(from, to, a)
    .addScaledVector(shift, ease(x)).addScaledVector(turn, x*x*(x - 1))
    .addScaledVector(joint, tailTransform ? 1 - ease(x) : ease(x))
    .addScaledVector(entryShift, 1 - ease(x)).addScaledVector(entryTurn, x * (1-x) * (1-x))
    .lerp(transit.getPoint(x, mid), weight)
    .addScaledVector(lift, bell(x));
  const guide = (x, out) => blend(x, parked.getPointAt(u(x), p), source.getPointAt(u(x), q), out);
  const n = Math.max(64, Math.ceil(span * 8)), points = [], rest = new Float64Array(n + 1);
  const prevP = new Vector3(), prevQ = new Vector3();
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    const from = parked.getPointAt(u(x), p), to = source.getPointAt(u(x), q);
    points.push(blend(x, from, to, new Vector3()));
    if (i) rest[i] = rest[i-1] + (1-a)*from.distanceTo(prevP) + a*to.distanceTo(prevQ);
    prevP.copy(from);
    prevQ.copy(to);
  }
  // Use the inputs' own material rulers. This also reproduces their small
  // native arc-table errors continuously at both ends of the animation.
  return {...fitSpan(guide, rest, points, tangent0, tangent1), endPoint, endTangent:tangent1};
}


function cubicWeight(distance) {
  const d = Math.abs(distance);
  if (d < 1) return (4 - 6*d*d + 3*d*d*d) / 6;
  return d < 2 ? (2-d)**3 / 6 : 0;
}

// Time center, half-duration, material center/half-width in mm, then XYZ offset in mm.
const thermistorZeroFan = [0.351, 0.026, 66.607, 10.696, -1.091, 2.73, 1.357];
const aroundLip = [0.396, 0.039, 45.276, 9.996, 0.11, -0.341, -0.348];
const aroundFan = [0.348, 0.057, 73.17, 10.474, -1.406, 1.187, 0.936];

const reliefsByWire = {thermistor0:[thermistorZeroFan, aroundLip], thermistor1:[aroundFan],
  heater0:[], heater1:[]};

// Deflect the unlaid material. Both windows have zero displacement and slope
// at their boundaries. Refit stock before returning to the fixed terminal.
function clearanceCurve(base, start, end, clock, controls, reliefs) {
  const stock = base.stockMM, span = end - start;
  const fade = ease(clamp(clock/.12)) * ease(clamp((.90-clock)/.12));
  if (!fade || span <= 0) return base;
  const time = clock*16;
  const rows = controls.map(row => {
    const p = new Vector3();
    for (let i = Math.max(0, Math.floor(time)-1); i <= Math.min(16, Math.floor(time)+2); i++) {
      const w = cubicWeight(time-i) * fade * .01;
      p.x += w*row[3*i]; p.y += w*row[3*i+1]; p.z += w*row[3*i+2];
    }
    return p;
  });
  const material = x => (start + span*x)/stock;
  function guide(x, out) {
    const k = x*14, mask = ease(clamp(x/.09))*ease(clamp((1-x)/.09));
    base.getPointAt(material(x), out);
    for(let j=Math.max(0,Math.floor(k)-1); j<=Math.min(14,Math.floor(k)+2); j++)
      out.addScaledVector(rows[j], cubicWeight(k-j)*mask);
    for (const relief of reliefs) {
      const [center, duration, arc, width, dx, dy, dz] = relief;
      const w = mask * bell(clamp(.5 + (clock-center)/(2*duration)))
        * bell(clamp(.5 + (material(x)*stock-arc)/(2*width)));
      out.x += dx*w; out.y += dy*w; out.z += dz*w;
    }
    return out;
  }
  const count = Math.max(80, Math.ceil(span*5));
  const rest = new Float64Array(count+1), points = [];
  let prev = base.getPointAt(material(0));
  for(let i=0; i<=count; i++) {
    const x = i/count;
    const p = base.getPointAt(material(x));
    if (i) rest[i] = rest[i-1] + p.distanceTo(prev);
    points.push(guide(x,new Vector3()));
    prev = p;
  }
  const fit = fitSpan(guide,rest,points,base.getTangentAt(material(0)),base.getTangentAt(material(1)));
  function point(u,out) {
    const x = (u*stock-start)/span;
    return x <= 0 || x >= 1 ? base.getPointAt(u,out) : fit.point(x,out);
  }
  const left = new Vector3();
  function tangent(u,out) {
    if (u*stock <= start || u*stock >= end) return base.getTangentAt(u,out);
    point(u-1e-6,left);
    return point(u+1e-6,out).sub(left).normalize();
  }
  return new InsertionCurve(stock,point,tangent,base.measuredMM + fit.measuredMM-rest[count]);
}
class InsertionCurve extends Curve {
  constructor(stockMM, point, tangent, measuredMM) {
    super();
    Object.assign(this, {stockMM, point, tangent, measuredMM});
  }
  getLength() { return this.stockMM; }
  getPointAt(u, out = new Vector3()) { return this.point(clamp(u), out); }
  getPoint(u, out) { return this.getPointAt(u, out); }
  getTangentAt(u, out = new Vector3()) { return this.tangent(clamp(u), out); }
  getTangent(u, out) { return this.getTangentAt(u, out); }
}

// Keep the clip run and the loop above it fixed. Refit 20 mm of existing wire
// behind the last 12 mm, which follows the plug as a rigid translation.
function clearBoard(curve, weight, tailMM, clip) {
  if (!weight) return curve;
  const stock = curve.stockMM, tailStart = stock - tailMM;
  const end = stock - 12 > clip ? Math.min(stock - 12, tailStart) : tailStart;
  const start = Math.max(clip, end - 20), span = end - start;
  const shift = new Vector3(0, -2 * weight, 2 * weight);
  const u = x => (start + span*x) / stock;
  const guide = (x, out) => curve.getPointAt(u(x), out).addScaledVector(shift, ease(x));
  const n = 160, points = [], rest = new Float64Array(n+1);
  let previous = curve.getPointAt(u(0));
  for (let i = 0; i <= n; i++) {
    const x = i/n, p = curve.getPointAt(u(x));
    if (i) rest[i] = rest[i-1] + p.distanceTo(previous);
    points.push(p.clone().addScaledVector(shift, ease(x)));
    previous = p;
  }
  const fitted = fitSpan(guide, rest, points, curve.getTangentAt(u(0)), curve.getTangentAt(u(1)));
  function point(v, out) {
    const s = v * stock;
    if (s <= start) return curve.getPointAt(v, out);
    if (s >= end) return curve.getPointAt(v, out).add(shift);
    return fitted.point((s-start)/span, out);
  }
  const left = new Vector3();
  function tangent(v, out) {
    if (v*stock <= start || v*stock >= end) return curve.getTangentAt(v, out);
    point(v-1e-6, left);
    return point(v+1e-6, out).sub(left).normalize();
  }
  return new InsertionCurve(stock, point, tangent, curve.measuredMM+fitted.measuredMM-rest[n]);
}

export function createKitInsertionCurve(options) {
  const {source, parked, stockMM, kind, wire, seatedFrame, phase, tailMM} = options;
  if (wire !== 0 && wire !== 1) throw new RangeError('Unknown conductor');
  const frame = nominalFrame(options), t = clamp(options.t);
  const exact = phase === 'route' && t === 0 ? parked : phase === 'seat' && t === 1 ? source : null;
  if (exact) {
    const mm = exact.measuredMM ?? exact.getLength?.() ?? chordLength(exact, 0, 1, 1024);
    const curve = new InsertionCurve(stockMM, (u, out) => out.copy(exact.getPointAt(u, out)),
      (u, out) => out.copy(exact.getTangentAt(u, out)), mm);
    return {curve, frame};
  }
  const a = phase === 'route' ? ease(carryClock(t, kind)) : 1;
  const prefix = kind === 'heater' ? Math.round(4 / stockMM * 256) / 256 * stockMM : 6 + 2*wire;
  // The heater's 80 mm source run includes the motor-side knee after clip
  // 857. Each J1 conductor's loaded source protects its first 52.5 percent.
  const lane = kind + wire;
  const cfg = layIn[lane];
  const nativeClip = kind === 'heater' ? 80 : 0.525 * stockMM;
  const gather = phase === 'seat' ? 1 : ease(clamp((t - cfg.gatherStart) / (.98 - cfg.gatherStart)));
  const clip = nativeClip - cfg.shorten * (1 - gather);
  const tailStart = stockMM - tailMM;
  if (!(prefix < clip && clip < tailStart && tailMM >= 0)) throw new RangeError('Invalid wire spans');
  const delta = frame.clone().multiply(seatedFrame.clone().invert());
  const held = phase === 'route' ? a*a*a : 1 - ease(t);
  const common = {source, parked, stockMM, a, kind, wire, held};
  const ready = cfg.ready;
  const roll = ease(clamp((t - ready) / cfg.rollTime));
  const feed = phase === 'seat' ? 1 : ease(clamp((t - cfg.feedStart) / (cfg.feedEnd - cfg.feedStart)));
  const front = prefix + cfg.lead + (clip - prefix - cfg.lead) * feed;
  const side = cfg.side * (1 - roll) + (cfg.endSide ?? 0) * roll;
  const channel = feed === 1 ? source : layInRun(source, stockMM, front, clip, side, cfg.width, cfg.angle);
  const prepare = phase === 'route' ? ease(clamp(t/ready)) : 1;
  const approach = prepare < 1 ? movingSpan({...common, source:channel, a:prepare, start:prefix, end:clip}) : null;
  const entry = approach ? {point:approach.endPoint, tangent:approach.endTangent}
    : {point:channel.getPointAt(clip / stockMM), tangent:channel.getTangentAt(clip / stockMM)};
  const free = movingSpan({...common, start:clip, end:tailStart, tailTransform:delta,
    entry:phase === 'route' && t < 1 ? entry : undefined});
  function point(u, out) {
    const s = u * stockMM;
    if (s <= prefix) return out.copy(source.getPointAt(u, out));
    if (!approach && s <= clip) return out.copy(channel.getPointAt(u, out));
    if (s >= tailStart) return out.copy(source.getPointAt(u, out)).applyMatrix4(delta);
    if (s <= clip) return approach.point((s - prefix) / (clip - prefix), out);
    return free.point((s - clip) / (tailStart - clip), out);
  }
  const left = new Vector3();
  function tangent(u, out) {
    const s = u * stockMM;
    if (s <= prefix) return out.copy(source.getTangentAt(u, out));
    if (!approach && s <= clip) return out.copy(channel.getTangentAt(u, out));
    if (s >= tailStart) return out.copy(source.getTangentAt(u, out)).transformDirection(delta);
    point(u - 1e-6, left);
    return point(u + 1e-6, out).sub(left).normalize();
  }
  const measuredMM = chordLength(approach ? source : channel, 0, (approach ? prefix : clip) / stockMM,
    Math.ceil((approach ? prefix : clip) * 8)) + (approach?.measuredMM ?? 0) + free.measuredMM
    + chordLength(source, tailStart / stockMM, 1, Math.max(1, Math.ceil(tailMM * 8)));
  const base = new InsertionCurve(stockMM, point, tangent, measuredMM);
  const fixedEnd = prefix + (front-prefix)*prepare;
  const curve = phase === 'route'
    ? clearanceCurve(base, fixedEnd, tailStart - 2, t, clearanceBends[lane], reliefsByWire[lane])
    : base;
  const weight = boardOffset(options);
  return {curve:clearBoard(curve, weight, tailMM, clip),frame:lifted(frame, weight)};
}

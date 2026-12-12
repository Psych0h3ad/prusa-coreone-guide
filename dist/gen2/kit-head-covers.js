// SPDX-License-Identifier: MIT
import {socketCentre} from '../loveboard-layout.js';

const stepID = 1130838;
const lines = [1130884, 1130892, 1130860, 1130868, 1130876, 1130852];
const leftBearing = [-24.64445, -19.89525, 412.15042];
const upperBearing = [31.45556, -15.54526, 395.20043];
const lowerBearing = [31.45556, -15.54526, 370.20043];

// CAD millimetres. The bearing centres are from the R1 left-cover screw
// placement and the installed ISO 4762 leaves 871 and 873 on the right.
// Advance begins when the screw tip reaches the near face of its captive
// M3nS. The initial clock angle leaves the screw in its native seated pose.
function fixing(ref, outwardX, bearing, freeDistance, engagement) {
  const angle = outwardX * 360 * engagement / 0.5;
  return {
    refs: [ref], axis: [outwardX, 0, 0], distance: freeDistance,
    motionPivot: bearing, anchors: [bearing], guideAtAnchor: true,
    posePath: [
      {offset: [outwardX * freeDistance, 0, 0], rotation: [angle, 0, 0]},
      {offset: [outwardX * engagement, 0, 0], rotation: [angle, 0, 0]},
      {offset: [0, 0, 0], rotation: [0, 0, 0]}
    ],
    poseTiming: [1, 2], guideGhost: false, guideRadius: 2.1, guideTube: .15,
    guideArrowLength: 3, focusMinDistance: 60,
    cameraDirectionCAD: [outwardX, -.58, .25]
  };
}

export function kitHeadCoversProgram(primary, primitive) {
  const source = primary.gen2Source;
  if (primary.officialId !== stepID || source?.stepID !== stepID ||
      source.manualID !== 2454 || source.guideID !== 1117463 ||
      source.lineIDs?.length !== lines.length || !lines.every((id, i) => source.lineIDs[i] === id))
    throw Error('Expected the six ordered kit 6.56 source lines');
  const stock = [[858], [879], ['ventLever'], [870, 872]];
  if (primitive?.workspace !== 'printer' || primitive.chapter !== 6 || primitive.step !== 55 ||
      primitive.actors?.length !== stock.length || !stock.every((refs, i) =>
        primitive.actors[i].refs?.length === refs.length && refs.every((ref, j) => primitive.actors[i].refs[j] === ref)))
    throw Error('Expected the two printhead covers and their three fixings');

  const [left, , right] = primitive.actors;
  const [leftPhoto, rightPhoto, rearPhoto] = source.photoIDs;
  const j14 = socketCentre('J14'), j2 = socketCentre('J2');
  const pinchBounds = [j2[0] - 3, j2[1] - 10, j2[2] - 4, j14[0] + 6, j14[1] + 3, j14[2] + 4];
  const action = (line, photo, label, spec) => ({
    focusMotion: true, focusPadding: 6,
    ...spec, label, officialLine: line,
    gen2Source: {manualID: 2454, guideID: 1117463, stepID, lineIDs: [line], photoIDs: [photo], binding: 'exact-line'}
  });
  return {
    ...primitive, camera: 'left-cover-perspective', settledFocus: undefined,
    viewBounds: [-80, -66, 342, 7, -7, 434], viewMinDistance: 85,
    solidRefs: [...primitive.solidRefs, 'ventLever', 870, 872, 875, 877, 'loveBoard',
      'lbMotorLead', 'lbLoadcellLead', 'lbFilamentLead', 'mainRear'],
    actors: [
      action(lines[0], leftPhoto, '左カバーの下端をケーブルクリップに掛け、上のネジ穴を合わせる', {
        ...left, focusMinDistance: 85, anchors: [leftBearing], guideAtAnchor: true, guideRadius: 2.5
      }),
      action(lines[1], leftPhoto, '左カバーの上側をM3×10ネジ1本で固定する', {
        ...fixing(879, -1, leftBearing, 20, 1.7), cameraDirectionCAD: [-1, .12, .08],
        focusBounds: [-47, -27, 404, -19, -13, 420]
      }),
      action(lines[2], rightPhoto, 'レバーを上にして右カバーの2つの穴を合わせる', {
        ...right, cameraDirectionCAD: [1, -.55, .2], focusMinDistance: 100,
        anchors: [upperBearing, lowerBearing], guideAtAnchor: true, guideRadius: 2.5
      }),
      action(lines[3], rightPhoto, '右カバーの縁に配線が挟まっていないか確認する', {
        refs: ['ventLever'], reuse: true, handling: true, inspection: true, axis: [1, 0, 0], distance: 0,
        transparentRefs: ['ventLever'], cameraDirectionCAD: [1, .7, .3],
        focusBounds: [13, -43, 375, 37, -14, 408], focusMinDistance: 68,
        attentionRefs: ['lbLoadcellLead', 'lbFilamentLead'], attentionBounds: pinchBounds, inspectionPlane: 'yz',
        calloutAvoidBounds: pinchBounds, anchors: [j14]
      }),
      action(lines[4], rightPhoto, '右カバーの上側をM3×6ネジで固定する',
        fixing(870, 1, upperBearing, 15, 1.8)),
      action(lines[4], rightPhoto, '右カバーの下側をM3×6ネジで固定する',
        fixing(872, 1, lowerBearing, 15, 1.8)),
      // The last source line repeats 6.36. The xBuddy end has already
      // been plugged in (6.37) and retained (6.38).
      action(lines[5], rearPhoto, 'xBuddyに接続したまま、背面右上の穴を通るメインケーブルを確認する', {
        refs: ['mainRear'], reuse: true, showBefore: true, inspection: true,
        axis: [0, 1, 0], distance: 0, cameraDirectionCAD: [-.65, 1, .1],
        focusBounds: [145, 173, 285, 160, 188.4, 313], focusMinDistance: 155,
        // The two faces of the vertical flange are at x = 152.2 and 153.
        // Frame the whole upper slot, including the clearance below the cable.
        inspectionPlane: 'yz', attentionBounds: [152.2, 173.5, 286, 153, 188, 311.8],
        anchors: [[152.6, 180.7, 304]]
      })
    ]
  };
}

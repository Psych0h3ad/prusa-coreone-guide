import {withOriginalBedMount} from '../original-bed-mount-plan.js';
import {ORIGINAL_BED_MOUNT as stock} from '../original-bed-mount-data.js';

// Both kits use the same two printed mounts, rear spacer, LM8UU and M3 hardware.
// Compare the operation lines individually. Gen 2 ends 4.19 after the second nut.
const donorStep = new Map([
  [1123097, 842336], [1123149, 863534], [1123211, 865276], [1123237, 842418]
]);

export function kitBedMount(primary, base) {
  const donorID = donorStep.get(primary.officialId);
  if (!donorID) return null;
  const plan = withOriginalBedMount(base, donorID);
  const source = primary.gen2Source;
  const original = stock.sourceSteps[donorID];
  if (source.stepID === 1123237) {
    plan.actors = plan.actors.filter(actor => !actor.carry);
    plan.note = '後部スペーサーの2つの穴にM3nNを1個ずつ入れ、奥まで押し込みます。';
  }
  for (const actor of plan.actors) {
    const indices = actor.originalBedMountSource.lineIDs.map(line => original.lineIDs.indexOf(line));
    const lines = indices.map(index => source.lineIDs[index]);
    if (!lines.length || lines.some(line => !Number.isInteger(line))) throw Error('Unmapped bed-mount operation');
    actor.gen2Source = {manualID:2454, guideID:1117439, stepID:source.stepID, lineIDs:lines, photoIDs:source.photoIDs};
    actor.officialLine = lines[0];
    if (actor.officialInspectionPhotoID) {
      const photoIndex = original.photoIDs.indexOf(actor.officialInspectionPhotoID);
      actor.officialInspectionPhotoID = source.photoIDs[photoIndex];
      if (!actor.officialInspectionPhotoID) throw Error('Missing Gen 2 bearing inspection photo');
    }
    delete actor.originalBedMountSource;
  }
  return plan;
}


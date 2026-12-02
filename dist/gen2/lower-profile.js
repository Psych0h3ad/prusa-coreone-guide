// SPDX-License-Identifier: MIT
export function rightLowerProfile(primary, primitive) {
  const source = primary.gen2Source;
  const required = [1119064, 1119072, 1119080, 1119088];
  const parts = [20, 121, 123];
  if (source?.manualID !== 2454 || source.guideID !== 1117431 ||
      source.stepID !== 1119052 || source.lineIDs.join() !== required.join() ||
      primitive?.actors.length !== parts.length ||
      !primitive.actors.every((actor,index) => actor.refs.length === 1 && actor.refs[0] === parts[index])) {
    throw Error('Unexpected Gen2 right lower profile registration');
  }
  return {...primitive, pendingMechanicalActions: [], actors: primitive.actors.map((actor,index) => ({
    ...actor,
    gen2Source: {manualID: source.manualID, guideID: source.guideID, stepID: source.stepID,
      lineIDs: index === 0 ? required.slice(0,3) : [required[3]], photoIDs: source.photoIDs, binding: 'exact-line'}
  }))};
}


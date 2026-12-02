// SPDX-License-Identifier: MIT
// Manual 2454, back assembly. Both fans face the same way; their cable exits
// occupy different edges at the two inner corners shown in the second photo.
export function kitChamberFanPlacement(primary, primitive) {
  const source = primary.gen2Source;
  const lines = [1121110, 1121118, 1121126, 1121134];
  if (source.stepID !== 1121090 || !lines.every(id => source.lineIDs.includes(id)) ||
      !source.photoIDs.includes(1121093) || primitive.actors.length !== 2) {
    throw new Error('The chamber fan placement source has changed');
  }
  const labels = [
    '1個目はラベルを下にして置き、ケーブルを中央に向ける',
    '2個目もラベルを下に置き、中央で2本のケーブルが動くことを確認する',
  ];
  return {
    ...primitive,
    actors: primitive.actors.map((actor, i) => {
      const id = [70,72][i];
      if (actor.refs.length !== 1 || actor.refs[0] !== id) throw new Error('Unexpected chamber fan');
      const x = i === 0 ? 31.5 : -32.5;
      return {
        ...actor, label: labels[i], officialLine: lines[0],
        gen2Source: {...source, lineIDs: lines, photoIDs: [1121093], binding:'exact-lines'},
        focusMotion:true, focusPadding:8, focusMinDistance:125,
        focusBounds:[x-36,109,338,x+36,207,421],
        cameraDirectionCAD:[-.16,-1,.44],
      };
    }),
  };
}

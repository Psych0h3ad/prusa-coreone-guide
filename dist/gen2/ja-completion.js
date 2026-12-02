// Public primary already carries the reviewed Japanese copy before either registrar runs.
export function prepareGen2JapanesePrimary(primary) {
  if (!primary.steps.every(s=>s.communityReading && s.gen2Source.manualID===primary.manualID))
    throw Error('Missing public Gen2 step');
}
export function localizeGen2JapanesePlan(_manualID, plan) { return plan; }
export function gen2JapaneseDisplay(text) { return text; }

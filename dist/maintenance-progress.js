// SPDX-License-Identifier: MIT
const views = new Set(['guide', 'model', 'screen']);

function parse(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

// Keep the on-disk format compatible with existing task records and directory
// resume links. Revision changes still invalidate only the affected checks.
export function restoreMaintenanceProgress(raw, tasks, symptoms) {
  const records = Object.create(null);
  for (const task of tasks) {
    const row = raw?.records?.[task.id];
    const revision = task.revision || 1;
    records[task.id] = {
      index: Number.isInteger(row?.index) ? Math.max(0, Math.min(task.steps.length - 1, row.index)) : 0,
      revision,
      checked: (row?.revision || 1) === revision && Array.isArray(row?.checked)
        ? [...new Set(row.checked.filter(i => Number.isInteger(i) && i >= 0 && i < task.steps.length))] : [],
      last: typeof row?.last === 'string' && Number.isFinite(Date.parse(row.last)) ? row.last : null
    };
  }
  return {
    task: typeof raw?.task === 'string' && Object.hasOwn(records, raw.task) ? raw.task : (Object.hasOwn(records, 'debris') ? 'debris' : tasks[0].id),
    symptom: symptoms.some(s => s.id === raw?.symptom) ? raw.symptom : 'all',
    records,
    view: views.has(raw?.view) ? raw.view : 'guide'
  };
}

function mergeChecks(before, after, saved) {
  const previous = new Set(before), local = new Set(after), current = new Set(saved);
  let edited = false;
  for (const i of before) if (!local.has(i)) { current.delete(i); edited = true; }
  for (const i of after) if (!previous.has(i)) { current.add(i); edited = true; }
  return {checked: [...current], edited};
}

export function createMaintenanceProgress({key, tasks, symptoms, storage = () => localStorage}) {
  const restore = raw => restoreMaintenanceProgress(raw, tasks, symptoms);
  let raw;
  try { raw = storage().getItem(key); } catch { /* Use session-only progress. */ }
  let baseline = restore(parse(raw)), firstSave = true;

  // A restored history entry describes what this tab was reading, not a new
  // local edit. Keep the latest stored checks, task and cursor until interaction.
  function restoreWorkingView(state) {
    baseline = restore(state);
    firstSave = false;
  }

  function save(state, {discovering = false, selected = false} = {}) {
    const store = storage(), expected = store.getItem(key);
    const latest = restore(parse(expected)), local = restore(state);
    const taskChanged = selected || local.task !== baseline.task;
    let changed = taskChanged, activeEdit = taskChanged;
    for (const field of ['symptom', 'view']) {
      if (local[field] === baseline[field]) continue;
      latest[field] = local[field];
      changed = true;
      if (field === 'symptom') activeEdit = true;
    }

    // Compare to what this tab last saw, not to another tab's current state.
    // Only genuine cursor/check edits take precedence over newer stored data.
    for (const {id} of tasks) {
      const before = baseline.records[id], after = local.records[id], saved = latest.records[id];
      const {checked, edited} = mergeChecks(before.checked, after.checked, saved.checked);
      saved.checked = checked;
      const moved = before.index !== after.index, finished = before.last !== after.last;
      if (moved) saved.index = after.index;
      if (finished && after.last && (!saved.last || Date.parse(after.last) > Date.parse(saved.last))) saved.last = after.last;
      if (moved || finished || edited) {
        changed = true;
        if (id === local.task) activeEdit = true;
      }
    }
    // The directory finder is a search surface, not a resumed procedure.
    // Leave even an absent record untouched until the user chooses a task or
    // actually works on the displayed one after dismissing the finder.
    if ((discovering && !activeEdit) || (!firstSave && !changed && expected === null)) return false;
    if (activeEdit) latest.task = local.task;
    const text = JSON.stringify(latest);
    if (text !== expected) {
      if (store.getItem(key) !== expected) throw Error('Maintenance progress changed in another tab');
      store.setItem(key, text);
    }

    // The live reader stays on their step; update parked cursors and checks
    // so returning to a task sees the most recent saved work.
    for (const {id} of tasks) {
      const current = state.records[id], saved = latest.records[id];
      if (id !== state.task) current.index = saved.index;
      current.checked = saved.checked;
      current.last = saved.last;
    }
    baseline = restore(state);
    const remember = firstSave || changed;
    firstSave = false;
    return remember;
  }

  // A check revoked by another tab cannot authorize advancing or completing
  // from an older screen. Sync checkmarks before evaluating that guard.
  function syncRecord(state, id, saved, resume) {
    const before = baseline.records[id], local = state.records[id];
    local.checked = mergeChecks(before.checked, local.checked, saved.checked).checked;
    before.checked = saved.checked;
    if (local.last === before.last) local.last = saved.last;
    before.last = saved.last;
    if (resume) {
      if (local.index === before.index) local.index = saved.index;
      before.index = saved.index;
    }
  }

  function readRecords() {
    try { return restore(parse(storage().getItem(key))).records; }
    catch { return null; } // Keep in-session editing available when storage is blocked.
  }

  function refreshTask(state, id, resume = false) {
    const records = readRecords();
    if (records) syncRecord(state, id, records[id], resume);
  }

  // A peer's check or completion changes the marks, not the page being read.
  function refreshMarks(state) {
    const records = readRecords();
    if (records) for (const {id} of tasks) syncRecord(state, id, records[id], false);
  }

  function discardOtherPreviewPositions(state) {
    // Explicitly confirming a shared step promotes this task, not unrelated
    // tasks merely browsed beforehand in the same read-only session.
    for (const {id} of tasks) {
      if (id !== state.task) state.records[id].index = baseline.records[id].index;
    }
  }

  return {initial: restore(baseline), restoreWorkingView, save, refreshTask, refreshMarks, discardOtherPreviewPositions};
}

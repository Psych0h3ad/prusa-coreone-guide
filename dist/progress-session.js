// SPDX-License-Identifier: MIT
// The address bar always contains a shareable step URL. Only the local
// history entry carries the working flag; pasting the URL starts a preview.
const stepAddress = url => url.pathname + url.search;

export function isWorkingStep(href) {
  return history.state?.assemblyWorkingStep === stepAddress(new URL(href));
}

export function syncStepHistory(url, mode, preview, retryFrom) {
  if (preview) retryFrom = undefined;
  const changed = location.href !== url.href;
  const marker = preview ? null : stepAddress(url);
  if (!changed && history.state?.assemblyWorkingStep === marker &&
      history.state?.assemblyRetryFrom === retryFrom) return;
  const push = changed && mode === 'push';
  const entry = push ? {} : {...history.state};
  entry.assemblyWorkingStep = marker;
  if (retryFrom) entry.assemblyRetryFrom = retryFrom;
  else delete entry.assemblyRetryFrom;
  history[push ? 'pushState' : 'replaceState'](entry, '', url);
}

export function progressPercent(verified, total) {
  if (!total || !verified) return 0;
  return verified === total ? 100 : Math.max(1, Math.min(99, Math.round(verified / total * 100)));
}

function parse(text) {
  try { return JSON.parse(text); } catch { return undefined; }
}

// Apply only edits since our last read. In particular, a stale tab must not
// put back a check another tab cleared, or erase a check it never saw.
function mergeList(previous, local, incoming) {
  const before = new Set(previous), after = new Set(local);
  const merged = new Set(incoming);
  for (const n of before) if (!after.has(n)) merged.delete(n);
  for (const n of after) if (!before.has(n)) merged.add(n);
  return [...merged];
}

export function createProgressSession(key, flows, restore, encode) {
  let snapshot;
  try { snapshot = localStorage.getItem(key); } catch { /* Session only. */ }
  const initial = parse(snapshot);

  // Only a failed save needs a fingerprint. Keep it in the local history
  // entry, never the share URL. A change to checks alone also cancels retry.
  function retryToken() {
    if (!snapshot) return undefined;
    let hash = 0xcbf29ce484222325n;
    for (let i = 0; i < snapshot.length; i++) {
      hash = BigInt.asUintN(64, (hash ^ BigInt(snapshot.charCodeAt(i))) * 0x100000001b3n);
    }
    return snapshot.length + ':' + hash.toString(16);
  }

  // Reopening a working tab restores what it was reading, not a new edit.
  // Keep that position display-only until the reader navigates or edits.
  // A pasted link has no marker; intentional history navigation stays live.
  function isOlderWorkingReload(href, target, saved) {
    if (!initial || !target.valid || !isWorkingStep(href)) return false;
    if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return false;
    const retry = history.state.assemblyRetryFrom;
    if (retry && retry === retryToken()) return false;
    return target.flow !== saved.flow || target.index !== saved[target.flow].index ||
      (target.variant != null && target.variant !== saved.build.variant);
  }

  function refresh(state, keepOpen = true) {
    let text;
    try { text = localStorage.getItem(key); } catch { return false; }
    if (text === snapshot) return false;
    Object.assign(state, merged(state, text, keepOpen));
    snapshot = text;
    return true;
  }

  // Leaving a guide is not an edit to its cursor. Reconcile both routes
  // before selecting the destination; the next render saves both together.
  function changeFlow(state, flow, preview) {
    if (flow === state.flow) return;
    if (preview) {
      // Discard display-only positions even when storage has not changed.
      // A later check on the destination must not promote the old preview.
      const saved = restore(parse(snapshot), flows);
      state[state.flow].index = saved[state.flow].index;
      state.build.variant = saved.build.variant;
    }
    refresh(state, false);
    state.flow = flow;
  }

  // Live refresh keeps the step being read. On departure or backup only
  // unsaved local edits take precedence over the latest stored positions.
  function merged(state, text, keepOpen) {
    const previous = restore(parse(snapshot), flows);
    const incoming = restore(parse(text), flows);
    for (const [flow, book] of Object.entries(flows)) {
      const old = previous[flow], local = state[flow], next = incoming[flow];
      const keepPosition = keepOpen && flow === state.flow;
      if (keepPosition || local.index !== old.index) next.index = local.index;
      if (flow === 'build' && (keepPosition || local.variant !== old.variant)) next.variant = local.variant;
      const indices = new Set([...Object.keys(old.checks), ...Object.keys(local.checks)]);
      for (const i of indices) {
        const checks = mergeList(old.checks[i], local.checks[i], next.checks[i]);
        if (checks.length) next.checks[i] = checks;
        else delete next.checks[i];
      }
      next.done = mergeList(old.done, local.done, next.done).filter(i =>
        (book.steps[i].checks || ['']).every((_, n) => next.checks[i]?.includes(n))
      );
    }
    incoming.flow = state.flow;
    return incoming;
  }

  // Opening a shared URL may change the active chapter, handle and cursor.
  // Read the latest saved copy without rebasing the preview or moving this
  // tab's save baseline. A cancelled dialog must have no side effects.
  function transfer(state, preview) {
    const flow = state.flow, before = state[flow];
    let source = state, expected = snapshot;
    try { expected = localStorage.getItem(key); } catch { /* Last readable copy. */ }
    if (preview) {
      source = restore(parse(expected), flows);
      source.flow = flow;
    } else if (expected !== snapshot) {
      source = merged(state, expected, false);
    }
    return {
      state: source,
      replace(current, local) {
        if (current.flow !== flow || current[flow] !== before) throw Error('Guide changed');
        const next = {...source, [flow]: local};
        save(next, expected);
        return next;
      }
    };
  }

  function save(state, expected = snapshot) {
    const text = JSON.stringify(encode(state, flows));
    // A concurrent update during rendering must not be overwritten. The
    // caller shows the session-only status; refresh rebases on the next edit.
    if (localStorage.getItem(key) !== expected) throw Error('Progress changed in another tab');
    if (text !== expected) localStorage.setItem(key, text);
    snapshot = text;
  }

  return {initial, isOlderWorkingReload, retryToken, refresh, changeFlow, save, transfer};
}

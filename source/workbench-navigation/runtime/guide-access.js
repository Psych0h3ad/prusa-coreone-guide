// SPDX-License-Identifier: MIT
const names = {ja: 'ガイド一覧', en: 'All guides', cs: 'Všechny návody', de: 'Alle Anleitungen'};

export function localizeGuideLinks(lang) {
  for (const label of document.querySelectorAll('[data-guide-label]')) {
    if (label.textContent !== names[lang]) label.textContent = names[lang];
  }
}

// Dialog content is created after the native language-link update.
export function guideLink(lang) {
  return `<a class="guide-access-link" data-no-translate href="./guides.html?lang=${lang}">${names[lang]}</a>`;
}

// Keep all of the assembly guide's language controls usable while a catalog
// is loading. A delayed request must not undo a more recent choice.
export function bindGuideLanguageControls({load, current, render, failed}) {
  const controls = () => document.querySelectorAll('[data-language]');
  let attempt = 0, lastError = '';
  document.addEventListener('change', async event => {
    if (!event.target.matches?.('[data-language]')) return;
    const next = event.target.value, token = ++attempt;
    const status = document.querySelector('#toast');
    if (lastError && status.textContent === lastError) status.classList.remove('visible');
    lastError = '';
    for (const select of controls()) {
      select.value = next;
      select.setAttribute('aria-busy', 'true');
    }
    try {
      if (await load(next) && token === attempt) render();
    } catch {
      if (token === attempt) {
        failed(next);
        lastError = status.textContent;
      }
    } finally {
      if (token === attempt) for (const select of controls()) {
        select.value = current();
        select.removeAttribute('aria-busy');
      }
    }
  });
}

export function rememberGuide(route) {
  const key = 'prusa-assembly-lab-last-guide-v1';
  try {
    if (localStorage.getItem(key) !== route) localStorage.setItem(key, route);
  } catch {}
}

// Rebuilding a scene resets its door and guided view. Re-rendering the
// same scene (e.g. a language change) preserves both viewer settings.
export function syncSceneControls(viewer) {
  const door = document.getElementById('door-toggle');
  const available = Boolean(viewer?.loaded && viewer.operationScene?.full);
  const open = available && viewer.doorOpen;
  door.disabled = !available;
  door.setAttribute('aria-pressed', String(open));
  door.classList.toggle('active', open);
  const view = viewer?.currentView || 'perspective';
  for (const button of document.querySelectorAll('#camera-presets [data-view]')) {
    const selected = button.dataset.view === view;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
}

// The model is nested in the workspace. Disable only siblings of the
// expanded path, after the operation panel and step controls have moved.
// Keep native dialogs and live announcements available above the viewer.
const modelBackground = new Set();
export function syncModelBackground(stage, expanded) {
  if (!expanded) {
    for (const element of modelBackground) element.inert = false;
    modelBackground.clear();
    return;
  }
  for (let branch = stage; branch && branch !== document.body; branch = branch.parentElement) {
    for (const sibling of branch.parentElement.children) {
      if (sibling === branch || sibling.inert || sibling.matches('dialog, script, style, [role="status"]')) continue;
      sibling.inert = true;
      modelBackground.add(sibling);
    }
  }
}

// A tablet can hide the opener while the library stays open. If native
// dialog focus restoration had no visible target, hand focus to its alternate.
export function createPartsLibraryReturn(dialog, desktop, mobile) {
  let opener, generation = 0;
  const usable = button => button.isConnected && !button.disabled &&
    button.getClientRects().length > 0 && getComputedStyle(button).visibility === 'visible' &&
    !button.closest('[inert]');
  return {
    opened(event) { generation++; opener = event.currentTarget === desktop ? desktop : mobile; },
    forget() { generation++; opener = undefined; },
    closed() {
      const original = opener, closing = ++generation;
      opener = undefined;
      if (!original || !dialog.querySelector('#library-search')) return;
      // Native close can fire before focus finishes leaving the dialog.
      requestAnimationFrame(() => {
        const focused = document.activeElement;
        if (generation !== closing || dialog.open || document.querySelector('dialog[open]') ||
            (focused !== document.body && !dialog.contains(focused))) return;
        const alternative = original === desktop ? mobile : desktop;
        const target = usable(original) ? original : alternative;
        if (usable(target)) target.focus({preventScroll: true});
      });
    }
  };
}

// History rebuilds the old step and usually closes its dialog. Rehome
// lost keyboard focus without moving focus from a surviving control.
export function createHistoryStepFocus(targets) {
  let pending = false, generation = 0;
  const root = node => node === document.body || node === document.documentElement;
  const usable = node => node?.isConnected && !root(node) && !node.matches(':disabled') &&
    !node.closest('[inert]') && node.getClientRects().length > 0 &&
    getComputedStyle(node).visibility === 'visible';
  return () => {
    const active = document.activeElement, ticket = ++generation;
    pending ||= Boolean(active && !root(active));
    return (navigated = true) => {
      if (ticket !== generation) return;
      if (!navigated) { pending = false; return; }
      if (!pending) return;
      requestAnimationFrame(() => {
        if (ticket !== generation) return;
        pending = false;
        if (document.querySelector('dialog[open]') || usable(document.activeElement)) return;
        const target = targets().find(usable);
        if (!target) return;
        if (target.tabIndex < 0) target.tabIndex = -1;
        target.focus({preventScroll: true});
      });
    };
  };
}

// Re-evaluate the boundary controls: loading the model, rotating the screen
// or changing steps can all add, hide or disable controls while expanded.
function wrapModelTab(stage, event) {
  const stops = [...stage.querySelectorAll('button, input, select, textarea, summary, a[href], [tabindex]')]
    .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') &&
      el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
  const first = stops[0], last = stops.at(-1);
  if (!first || (stops.includes(document.activeElement) &&
      document.activeElement !== (event.shiftKey ? first : last))) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus({preventScroll: true});
}

// A Gen 2 reading-only step hides the model controls, including the
// direction buttons that remain connected. Do not move surviving focus.
export function restoreStepNavigationFocus(previous) {
  const visible = node => node?.isConnected && !node.matches(':disabled') && !node.closest('[inert]') &&
    node.getClientRects().length > 0 && getComputedStyle(node).visibility === 'visible';
  if (visible(previous)) return;
  // The browser can still report focus on the hidden button until layout.
  const focused = document.activeElement;
  if (focused !== previous && focused !== document.body && focused !== document.documentElement) return;
  const current = document.querySelector('#step-dots .step-dot[aria-current="step"]');
  const footer = previous.matches('#mobile-previous, #mobile-next');
  if (!footer && visible(current)) {
    current.focus({preventScroll: true});
    return;
  }
  const heading = document.querySelector('#instructions h2');
  if (!visible(heading)) {
    // In compact 3D view the reading pane is hidden; keep focus in the toolbar.
    if (footer) {
      const other = document.getElementById(previous.id === 'mobile-next' ? 'mobile-previous' : 'mobile-next');
      if (visible(other)) other.focus({preventScroll: true});
    }
    return;
  }
  heading.tabIndex = -1;
  heading.classList.add('step-focus-fallback');
  heading.focus({preventScroll: true});
}

// A boundary disables the button used to get there. Only transfer keyboard
// focus: a tap or mouse click should not redirect the user's reading position.
export function bindStepDirection(button, navigate) {
  button.onclick = event => {
    const keyboard = event.detail === 0 && !event.pointerType && document.activeElement === button;
    navigate();
    if (keyboard) restoreStepNavigationFocus(button);
  };
}

// Plain arrows belong to the guide. Leave browser history, text selection,
// IME composition and keys handled by the active control to their owners.
export function installGuideShortcuts(move, closeModelFullscreen) {
  document.addEventListener('keydown', event => {
    const {key, target} = event;
    const stage = document.getElementById('stage');
    const fullscreen = document.fullscreenElement === stage || stage.classList.contains('is-expanded');
    if (key === 'Tab' && fullscreen && !event.defaultPrevented && !event.isComposing &&
        !event.altKey && !event.ctrlKey && !event.metaKey && !document.querySelector('dialog[open]')) {
      wrapModelTab(stage, event);
      return;
    }
    if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'Escape') return;
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // A photo owns its horizontal arrows, including a single image and both
    // ends of a gallery. The enlarged image itself keeps native viewport pan.
    const openDialog = document.querySelector('dialog[open]');
    if (key !== 'Escape' && (!openDialog || target.closest?.('dialog[open]')) &&
        !target.isContentEditable && !target.closest?.('input, textarea, select, [popover]') &&
        target.closest?.('.manual-figure, .manual-gallery-controls, .manual-thumbnails')) {
      const gallery = target.closest('#instructions [data-step-photos], dialog[open] [data-step-photos], dialog[open] [data-manual-gallery]');
      if (gallery) {
        if (target.closest('.manual-zoomed .manual-image-viewport')) return;
        event.preventDefault();
        const arrow = gallery.querySelector(key === 'ArrowRight' ? '[data-manual-next]' : '[data-manual-previous]');
        if (arrow && !arrow.disabled) arrow.click();
        return;
      }
    }
    // The link-sharing dialog lives outside the main guide dialog. Its link
    // is a snapshot and must not diverge from the step behind the dialog.
    if (openDialog || target.closest?.('dialog, [popover]')) return;
    if (key === 'Escape' && fullscreen) {
      if (stage.querySelector('[popover]') && stage.querySelector(':popover-open')) return;
      event.preventDefault();
      closeModelFullscreen();
      return;
    }
    if (target.isContentEditable || target.closest?.('input, textarea, select')) return;
    if (key === 'Escape') {
      document.getElementById('selected-card').hidden = true;
      return;
    }
    event.preventDefault();
    // Keep the keyboard reader at the new step, even through a series of
    // reading-only steps, without moving focus from surviving controls.
    const restoreFocus = target === document.activeElement &&
      target.matches?.('#step-dots .step-dot, #model-panel .step-navigation :is(#previous, #next), #mobile-previous, #mobile-next, #instructions h2.step-focus-fallback');
    // Sidebar rows survive within a chapter but are replaced at its boundary.
    // Follow the reading cursor only when the shortcut began on its current row.
    const sidebarRow = '#chapters .chapter-step[aria-current="step"]';
    const followSidebar = target === document.activeElement && target.matches?.(sidebarRow);
    move(key === 'ArrowRight' ? 1 : -1);
    if (followSidebar && (document.activeElement === target || document.activeElement === document.body)) {
      const next = document.querySelector(sidebarRow);
      if (next && next !== target) next.focus({preventScroll: true});
    }
    if (restoreFocus) restoreStepNavigationFocus(target);
  });
}

// Both assembly runtimes share these controls; Gen 2 supplies its projected titles.
const actions = {
  ja: {jump: '確認欄へ移動', hint: '作業後にチェックを入れてください。', resume: '未確認の', first: '最初の未確認手順へ', done: 'すべて確認済み'},
  en: {jump: 'Go to checklist', hint: 'Check each item after doing the work.', resume: 'Resume at', first: 'First unfinished step', done: 'All steps complete'},
  cs: {jump: 'Přejít ke kontrole', hint: 'Po dokončení práce zaškrtněte jednotlivé položky.', resume: 'Pokračovat od', first: 'První nedokončený krok', done: 'Vše hotovo'},
  de: {jump: 'Zur Checkliste', hint: 'Nach der Arbeit die einzelnen Punkte abhaken.', resume: 'Weiter bei', first: 'Erster offener Schritt', done: 'Alle Schritte erledigt'}
};
const stepNumber = step => (step.chapter + 1) + '.' + step.officialStep;
const originalCaption = new WeakMap();

export function updateGuideControls(steps, navigation, lang, t, translateDOM, project = step => step) {
  const words = actions[lang] ?? actions.en;
  const primary = document.getElementById('complete-step');
  const unchecked = document.querySelector('#instructions [data-check]:not(:checked)');
  const jump = !!unchecked && !primary?.classList.contains('completed');
  if (primary) {
    if (jump) {
      // Keep the original icon and translated caption nodes, not serialized HTML.
      if (!originalCaption.has(primary)) originalCaption.set(primary, [...primary.childNodes]);
      primary.textContent = words.jump;
      primary.disabled = false;
    } else if (originalCaption.has(primary)) {
      primary.replaceChildren(...originalCaption.get(primary));
      originalCaption.delete(primary);
      if (lang !== 'ja') translateDOM(primary);
    }
    primary.classList.toggle('jump-to-check', jump);
  }

  for (const direction of ['previous', 'next']) {
    const button = document.getElementById('mobile-' + direction);
    const target = steps[navigation[direction]];
    const label = t(direction === 'previous' ? '前の手順' : '確認済みにせず次の手順');
    const number = stepNumberForButton(button);
    button.disabled = !target;
    number.textContent = target ? stepNumber(target) : '';
    button.dataset.noTranslate = '';
    button.setAttribute('aria-label', target ? label + ' · ' + number.textContent + ' ' + project(target).title : label);
  }

  // A model preview must still offer "read first" rather than a hidden checkbox.
  const jumpToCheck = jump && navigation.disabled && !navigation.readFirst && !navigation.previewNext;
  const mobile = document.getElementById('mobile-complete');
  mobile.disabled = navigation.disabled && !jumpToCheck;
  mobile.textContent = jumpToCheck ? words.jump : navigation.label;
  mobile.classList.toggle('jump-to-check', jumpToCheck);
  mobile.setAttribute('aria-describedby', 'mobile-action-hint');
  return jumpToCheck ? words.hint : '';
}

function stepNumberForButton(button) {
  let number = button.querySelector('.step-destination');
  if (!number) {
    number = document.createElement('span');
    number.className = 'step-destination';
    button.append(number);
  }
  return number;
}

function finishText(finished, total) {
  const all = finished === total;
  return {
    heading: all ? 'すべての手順を確認しました' : '未確認の手順があります',
    detail: all ? 'すべてのステップを確認しました。' : `${finished} / ${total} 手順を確認済みです。未確認の工程にも戻って練習できます。`
  };
}

export function guideFinishContent(icon, finished, total) {
  const {heading, detail} = finishText(finished, total);
  return `<div class="complete-icon">${icon('shield-check')}</div>
    <h2 class="modal-title" data-finish-heading style="text-align:center">${heading}</h2>
    <p class="modal-intro" style="text-align:center"><span data-finish-detail role="status">${detail}</span><br>実機では校正とセルフテストの結果を確認してください。</p>
    <button type="button" class="primary-button finish-resume" data-first-unfinished data-no-translate${finished === total ? ' hidden disabled' : ''}></button>
    <button class="primary-button" data-close-modal>ガイドに戻る ${icon('arrow-right')}</button>`;
}

// Repaint peer progress without replacing a focused chapter button or closing its index.
const chapterRefresh = new WeakMap();
export function updateGuideResume(book, record, active, lang, project = step => step, peer = false, translate = String) {
  const words = actions[lang] ?? actions.en;
  const {steps} = book;
  const done = new Set(record.done);
  const host = document.querySelector('#modal[open] #chapter-menu') ?? document.getElementById('chapters');
  if (peer) {
    for (const index of document.querySelectorAll('.chapter-index')) chapterRefresh.get(index)?.(done);
  } else mountChapterIndex(host, book, record, active, done, lang);
  const first = active.find(i => !done.has(i));
  const target = steps[first];
  const block = document.querySelector('.progress-block');
  const track = block.querySelector('.progress-track');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-labelledby', 'progress-label');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', String(active.length));
  const finished = active.filter(i => done.has(i)).length;
  track.setAttribute('aria-valuenow', String(finished));

  let shortcut = block.querySelector('[data-first-unfinished]');
  if (!shortcut) {
    shortcut = document.createElement('button');
    shortcut.type = 'button';
    shortcut.className = 'guide-resume';
    shortcut.dataset.firstUnfinished = '';
    block.append(shortcut);
  }
  // A peer can resolve the unfinished step without navigating this reader.
  const focused = peer ? document.activeElement : null;
  shortcut.hidden = !target || first === record.index;
  const label = target ? words.resume + ' ' + stepNumber(target) + (lang === 'ja' ? ' へ' : '') : words.done;
  const title = target ? project(target).title : '';
  const description = target ? words.first + ' · ' + stepNumber(target) + ' ' + title : words.done;
  const modalButton = document.querySelector('#modal[open] [data-first-unfinished]');
  // Keep the existing dialog and focused controls; replace only its progress text.
  if (modalButton?.classList.contains('finish-resume')) {
    const dialog = modalButton.closest('dialog');
    const summary = finishText(finished, active.length);
    for (const [selector, source] of [['[data-finish-heading]', summary.heading], ['[data-finish-detail]', summary.detail]]) {
      const field = dialog.querySelector(selector), value = translate(source);
      if (field.textContent !== value) field.textContent = value;
    }
    modalButton.hidden = !target;
  }
  for (const button of [shortcut, modalButton]) {
    if (!button) continue;
    button.dataset.noTranslate = '';
    button.disabled = !target;
    button.textContent = label;
    button.title = description;
    button.setAttribute('aria-label', target ? label + ' · ' + title : label);
  }
  if (focused === shortcut && shortcut.hidden) {
    const heading = document.querySelector('#instructions h2');
    const destination = heading?.getClientRects().length ? heading : track;
    if (destination === heading) heading.classList.add('step-focus-fallback');
    destination.tabIndex = -1;
    destination.focus({preventScroll: true});
  } else if (focused && focused === modalButton && modalButton.disabled) {
    const dialog = modalButton.closest('dialog[open]');
    const destination = dialog?.querySelector('.chapter-here') ?? dialog?.querySelector('[data-close-modal]');
    destination?.focus({preventScroll: true});
  }
}

// The toolbar sticks to the screen. Scrolling it into view while it is stuck
// leaves the reader halfway down the next step. Anchor to the real content.
export function revealGuideStart() {
  const bar = document.getElementById('mobile-workbar').getBoundingClientRect();
  const workspace = document.getElementById('workspace').getBoundingClientRect();
  const heading = document.querySelector('#instructions h2').getBoundingClientRect();
  const footer = document.querySelector('.mobile-bottom').getBoundingClientRect();
  // Leave the progress shortcut visible when possible. On very short screens
  // prioritize the heading over the progress and comparison bars above it.
  const fitHeading = Math.min(heading.top - bar.height - 4, heading.bottom + 12 - footer.top);
  const top = window.scrollY + Math.max(workspace.top - bar.height, fitHeading);
  window.scrollTo({top, behavior: 'instant'});
}

// A long chapter can contain more than a hundred rows. Keep a chapter index
// within reach without a second modal or a second source of progress data.
const chapterWords = {
  ja: {list: '章一覧', now: '現在', here: '現在の手順を表示', checked: '確認済み', next: '未確認', review: '見直す'},
  en: {list: 'Chapters', now: 'Now', here: 'Show current step', checked: 'Checked', next: 'Pending', review: 'Review'},
  cs: {list: 'Kapitoly', now: 'Nyní', here: 'Zobrazit aktuální krok', checked: 'Hotovo', next: 'Krok', review: 'Zopakovat'},
  de: {list: 'Kapitel', now: 'Jetzt', here: 'Aktuellen Schritt anzeigen', checked: 'Geprüft', next: 'Offen', review: 'Ansehen'}
};
function chapterElement(tag, name, text) {
  const el = document.createElement(tag);
  el.className = name;
  if (tag === 'button') el.type = 'button';
  if (text) el.textContent = text;
  return el;
}

function mountChapterIndex(host, book, record, active, done, lang) {
  const words = chapterWords[lang] || chapterWords.en;
  const current = book.steps[record.index];
  const groups = book.chapters.map(() => []);
  for (const i of active) groups[book.steps[i].chapter].push(i);
  const count = group => group.filter(i => done.has(i)).length + ' / ' + group.length;
  const targetText = group => {
    const pending = group.find(i => !done.has(i));
    const label = pending === undefined ? words.review : words.next;
    return words.checked + ' ' + count(group) + ' · ' + label + ' ' + stepNumber(book.steps[pending ?? group[0]]);
  };
  const title = chapter => (chapter + 1) + '. ' + book.chapters[chapter];

  host.querySelector(':scope > .chapter-locator')?.remove();
  host.querySelector(':scope > .chapter-index')?.remove();
  const bar = chapterElement('div', 'chapter-locator');
  const toggle = chapterElement('button', 'chapter-toggle');
  const here = chapterElement('button', 'chapter-here', stepNumber(current));
  const index = chapterElement('div', 'chapter-index');
  bar.dataset.noTranslate = index.dataset.noTranslate = '';
  index.id = host.id + '-index';
  index.hidden = true;
  toggle.setAttribute('aria-controls', index.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.title = words.list + ' · ' + title(current.chapter);
  const tally = chapterElement('small', '');
  toggle.append(chapterElement('span', '', title(current.chapter)), tally);
  const refresh = latest => {
    done = latest;
    const chapterCount = count(groups[current.chapter]);
    toggle.setAttribute('aria-label', toggle.title + ' · ' + words.checked + ' ' + chapterCount);
    tally.textContent = words.list + ' · ' + chapterCount;
    for (const item of index.children) item.lastElementChild.textContent = targetText(groups[Number(item.dataset.resumeChapter)]);
  };
  refresh(done);
  chapterRefresh.set(index, refresh);
  here.title = words.here + ' · ' + here.textContent;
  here.setAttribute('aria-label', words.now + ' · ' + here.title);
  here.prepend(chapterElement('small', '', words.now));
  bar.append(toggle, here);
  host.prepend(bar, index);

  function showCurrent(focus) {
    const row = host.querySelector('[aria-current="step"]');
    if (!bar.isConnected || !row || !host.clientHeight || !index.hidden) return;
    const details = row.closest('details');
    if (focus && details) details.open = true;
    const item = row.getBoundingClientRect();
    const top = bar.getBoundingClientRect().bottom, bottom = host.getBoundingClientRect().bottom;
    if (focus || item.top < top || item.bottom > bottom) {
      host.scrollTop += item.top - top - Math.max(0, (bottom - top - item.height) / 2);
    }
    if (focus) row.focus({preventScroll: true});
  }
  function open(expanded, focus = false) {
    index.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    if (!expanded) return showCurrent(focus);
    if (!index.childElementCount) {
      groups.forEach((group, chapter) => {
        if (!group.length) return;
        const item = chapterElement('button', 'chapter-target');
        item.dataset.resumeChapter = String(chapter);
        if (chapter === current.chapter) item.setAttribute('aria-current', 'location');
        item.append(chapterElement('span', '', title(chapter)), chapterElement('small', '', targetText(group)));
        index.append(item);
      });
    }
    host.scrollTop = 0;
  }
  toggle.onclick = () => open(index.hidden);
  here.onclick = () => open(false, true);
  const keys = event => {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const key = event.key;
    if (key === 'Escape' && !index.hidden) {
      event.preventDefault();
      event.stopPropagation();
      open(false);
      toggle.focus({preventScroll: true});
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') event.stopPropagation();
    if (event.target === toggle && (key === 'ArrowDown' || key === 'ArrowUp')) {
      event.preventDefault();
      if (index.hidden) open(true);
      (key === 'ArrowDown' ? index.firstElementChild : index.lastElementChild)?.focus();
    } else if (index.contains(event.target) && ['Home', 'End', 'ArrowUp', 'ArrowDown'].includes(key)) {
      event.preventDefault();
      if (key === 'Home') index.firstElementChild.focus();
      if (key === 'End') index.lastElementChild.focus();
      if (key === 'ArrowUp') (event.target.previousElementSibling ?? toggle).focus();
      if (key === 'ArrowDown') event.target.nextElementSibling?.focus();
    }
  };
  bar.onkeydown = index.onkeydown = keys;
  requestAnimationFrame(() => showCurrent(false));
}

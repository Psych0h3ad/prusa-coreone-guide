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
    // The link-sharing dialog lives outside the main guide dialog. Its link
    // is a snapshot and must not diverge from the step behind the dialog.
    if (document.querySelector('dialog[open]') || target.closest?.('dialog, [popover]')) return;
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
    move(key === 'ArrowRight' ? 1 : -1);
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

export function updateGuideResume(book, record, active, lang, project = step => step) {
  const words = actions[lang] ?? actions.en;
  const {steps} = book;
  const done = new Set(record.done);
  const host = document.querySelector('#modal[open] #chapter-menu') ?? document.getElementById('chapters');
  mountChapterIndex(host, book, record, active, done, lang);
  const first = active.find(i => !done.has(i));
  const target = steps[first];
  const block = document.querySelector('.progress-block');
  const track = block.querySelector('.progress-track');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-labelledby', 'progress-label');
  track.setAttribute('aria-valuemin', '0');
  track.setAttribute('aria-valuemax', String(active.length));
  track.setAttribute('aria-valuenow', String(active.filter(i => done.has(i)).length));

  let shortcut = block.querySelector('[data-first-unfinished]');
  if (!shortcut) {
    shortcut = document.createElement('button');
    shortcut.type = 'button';
    shortcut.className = 'guide-resume';
    shortcut.dataset.firstUnfinished = '';
    block.append(shortcut);
  }
  shortcut.hidden = !target || first === record.index;
  const label = target ? words.resume + ' ' + stepNumber(target) + (lang === 'ja' ? ' へ' : '') : words.done;
  const title = target ? project(target).title : '';
  const description = target ? words.first + ' · ' + stepNumber(target) + ' ' + title : words.done;
  const modalButton = document.querySelector('#modal[open] [data-first-unfinished]');
  for (const button of [shortcut, modalButton]) {
    if (!button) continue;
    button.dataset.noTranslate = '';
    button.disabled = !target;
    button.textContent = label;
    button.title = description;
    button.setAttribute('aria-label', target ? label + ' · ' + title : label);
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
  toggle.setAttribute('aria-label', toggle.title + ' · ' + words.checked + ' ' + count(groups[current.chapter]));
  toggle.append(chapterElement('span', '', title(current.chapter)), chapterElement('small', '', words.list + ' · ' + count(groups[current.chapter])));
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
        const target = group.find(i => !done.has(i));
        const item = chapterElement('button', 'chapter-target');
        item.dataset.resumeChapter = String(chapter);
        if (chapter === current.chapter) item.setAttribute('aria-current', 'location');
        const label = target === undefined ? words.review : words.next;
        const number = stepNumber(book.steps[target ?? group[0]]);
        item.append(chapterElement('span', '', title(chapter)), chapterElement('small', '', words.checked + ' ' + count(group) + ' · ' + label + ' ' + number));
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

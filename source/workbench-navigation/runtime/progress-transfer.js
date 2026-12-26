// SPDX-License-Identifier: MIT
// A portable file describes ONE manual. No device data, translated labels,
// array offsets, executable content or other guides travel with it.
const format = 'prusa-assembly-progress';
const maxBytes = 256 * 1024;
const manualID = book => book.manualID ?? Number(book.manual?.match(/_(\d+)$/)?.[1]);
const checkCount = step => step.checks?.length || 1;
const applicable = (step, variant) => !step.variant || step.variant === variant;

function requireValid(value, reason = 'invalid') {
  if (!value) throw Error(reason);
}

export function exportGuideProgress(book, flow, local) {
  const steps = [], done = new Set(local.done);
  for (const [i, step] of book.steps.entries()) {
    const checks = local.checks[i];
    if (checks?.length) steps.push({
      id: step.officialId, revision: step.verificationRevision,
      checks, verified: done.has(i)
    });
  }
  return JSON.stringify({
    format, version: 1, manualID: manualID(book), flow,
    cursor: book.steps[local.index].officialId,
    variant: flow === 'build' ? local.variant : null, steps
  });
}

export function importGuideProgress(book, flow, text) {
  requireValid(typeof text === 'string' && text.length <= maxBytes);
  const data = JSON.parse(text.replace(/^\uFEFF/, ''));
  requireValid(data?.format === format && data.version === 1);
  requireValid(data.manualID === manualID(book) && data.flow === flow, 'wrongGuide');
  const {variant, steps} = data;
  requireValid(flow === 'build'
    ? (data.manualID === 2251 ? variant === 'glued' : ['screw', 'glued'].includes(variant))
    : variant === null);
  requireValid(Array.isArray(steps) && steps.length <= book.steps.length);

  const indices = new Map(book.steps.map((step, i) => [step.officialId, i]));
  const index = indices.get(data.cursor);
  requireValid(index !== undefined && applicable(book.steps[index], variant));
  const local = {index, checks: {}, done: [], checkRevisions: {}};
  if (flow === 'build') local.variant = variant;
  for (const step of book.steps) local.checkRevisions[step.officialId] = step.verificationRevision;

  let skipped = 0;
  const seen = new Set();
  for (const entry of steps) {
    const i = indices.get(entry?.id);
    requireValid(i !== undefined && !seen.has(i));
    seen.add(i);
    const {checks, revision, verified} = entry;
    requireValid(typeof verified === 'boolean' && typeof revision === 'string' && revision.length > 0);
    requireValid(Array.isArray(checks) && checks.length > 0 && new Set(checks).size === checks.length);
    requireValid(checks.every(n => Number.isSafeInteger(n) && n >= 0));
    const step = book.steps[i];
    // Check indices are meaningful only against exactly the same source revision.
    if (revision !== step.verificationRevision) { skipped++; continue; }
    requireValid(checks.every(n => n < checkCount(step)));
    requireValid(!verified || checks.length === checkCount(step));
    local.checks[i] = checks;
    if (verified) local.done.push(i);
  }
  requireValid(!skipped || skipped < steps.length, 'outdated');
  return {local, skipped};
}

const labels = {
  ja: {
    title: '進捗の保存・復元', action: '進捗を移す',
    pending: '未確認リスト', list: '未確認リスト・印刷', chapter: '章を選択', all: '全章', back: '戻る', print: '印刷 / PDF保存',
    hint: '閲覧・印刷用の一覧です。手順名から公式ガイドを開けます。', official: '公式ガイドを別タブで開く',
    count: (n, total) => '未確認の手順：全' + total + '件のうち' + n + '件を表示', complete: 'すべての手順を確認済みです。',
    confirmStep: '全項目にチェック済み。ガイドでこの手順を確認済みにしてください。',
    intro: 'このガイドの進捗をファイルに保存できます。別の端末で続けるには、同じガイドを開き、このファイルを選んでください。',
    current: '現在', incoming: 'ファイル', done: '確認済み', started: '確認中', step: '手順',
    screw: 'ネジ固定式', glued: '接着式', download: 'JSONを保存', choose: 'ファイルを選択',
    caution: 'このガイドの進捗を置き換えます。元の進捗を残すには、先に「JSONを保存」を押してください。',
    replace: 'この進捗に置き換える', cancel: 'キャンセル', restored: '進捗を復元しました',
    invalid: '有効な進捗ファイルを選んでください（JSON、256 KB以下）。',
    wrongGuide: '別のガイドのファイルです。機種と組み立て・アップグレードの区分を確認してください。',
    outdated: '確認項目がすべて変更されています。現在の進捗は変更しません。',
    skipped: '確認項目が変わったため、次の件数の手順を未確認に戻します：',
    resetStorage: 'リセット内容を保存できませんでした。ブラウザーの空き容量や保存設定を確認して、もう一度リセットしてください。',
    resetConflict: 'リセットしませんでした。別のタブでの変更やブラウザーの保存設定を確認してから、この画面を開き直してください。',
    retryStorage: 'ブラウザーに保存できませんでした。空き容量や保存設定を確認してから、もう一度「この進捗に置き換える」を押してください。',
    conflict: '復元できませんでした。別タブの変更やブラウザーの保存設定を確認して、開き直してください。'
  },
  en: {
    title: 'Save and restore progress', action: 'Transfer progress',
    pending: 'Unverified steps', list: 'Checklist & print', chapter: 'Choose chapter', all: 'All chapters', back: 'Back', print: 'Print / Save PDF',
    hint: 'This checklist is read-only. Step titles open the official guide in a new tab.', official: 'Open official guide in a new tab',
    count: (n, total) => 'Unverified steps shown: ' + n + ' / ' + total, complete: 'All steps verified.',
    confirmStep: 'All items checked. Confirm this step in the guide.',
    intro: 'Save a file for this guide. To continue on another device, open the same guide there and choose the file.',
    current: 'Current', incoming: 'From file', done: 'Verified', started: 'In progress', step: 'Step',
    screw: 'Screwed handle', glued: 'Glued handle', download: 'Save JSON', choose: 'Choose file',
    caution: 'This replaces progress for this guide only. To keep the original, save your current JSON file first.',
    replace: 'Replace progress', cancel: 'Cancel', restored: 'Progress restored',
    invalid: 'Choose a valid progress file (JSON, up to 256 KB).',
    wrongGuide: 'This file belongs to a different guide. Check the model and whether this is assembly or an upgrade.',
    outdated: 'All saved checks have changed. Current progress is unchanged.',
    skipped: 'Steps to check again because the checklist changed: ',
    resetStorage: 'The reset could not be saved. Check available storage or browser permissions, then try the reset again.',
    resetConflict: 'Nothing was reset. Check for changes in another tab or blocked storage, then reopen this dialog.',
    retryStorage: 'The browser could not save this progress. Check available storage or permissions, then choose Replace progress again.',
    conflict: 'Could not restore. Check for changes in another tab or blocked storage, then reopen this dialog.'
  },
  cs: {
    title: 'Uložit a obnovit postup', action: 'Přenést postup',
    pending: 'Neověřené kroky', list: 'Seznam a tisk', chapter: 'Vybrat kapitolu', all: 'Všechny kapitoly', back: 'Zpět', print: 'Tisk / Uložit PDF',
    hint: 'Seznam je jen pro čtení a tisk. Názvy kroků otevřou oficiální návod na nové kartě.', official: 'Otevřít oficiální návod na nové kartě',
    count: (n, total) => 'Zobrazené neověřené kroky: ' + n + ' / ' + total, complete: 'Všechny kroky jsou ověřené.',
    confirmStep: 'Vše je zaškrtnuto. Potvrďte tento krok v návodu.',
    intro: 'Uložte postup v tomto návodu do souboru. Na jiném zařízení otevřete stejný návod a vyberte tento soubor.',
    current: 'Nyní', incoming: 'Ze souboru', done: 'Ověřeno', started: 'Rozpracováno', step: 'Krok',
    screw: 'Šroubovaná rukojeť', glued: 'Lepená rukojeť', download: 'Uložit JSON', choose: 'Vybrat soubor',
    caution: 'Nahradíte postup pouze v tomto návodu. Pokud si chcete původní postup ponechat, nejprve si uložte soubor JSON.',
    replace: 'Nahradit postup', cancel: 'Zrušit', restored: 'Postup byl obnoven',
    invalid: 'Vyberte platný soubor s postupem (JSON, nejvýše 256 KB).',
    wrongGuide: 'Soubor patří k jinému návodu. Zkontrolujte model a zda jde o sestavení, nebo upgrade.',
    outdated: 'Všechny uložené kontroly se změnily. Aktuální postup zůstává beze změny.',
    skipped: 'Počet kroků k nové kontrole kvůli změně seznamu: ',
    resetStorage: 'Změny se nepodařilo uložit. Zkontrolujte volné místo nebo oprávnění prohlížeče a zkuste vymazání postupu znovu.',
    resetConflict: 'Postup nebyl vymazán. Zkontrolujte změny na jiné kartě a nastavení úložiště a znovu otevřete toto okno.',
    retryStorage: 'Prohlížeč nemohl uložit postup. Zkontrolujte volné místo nebo oprávnění a znovu zvolte „Nahradit postup“.',
    conflict: 'Obnovení se nezdařilo. Zkontrolujte změny na jiné kartě a nastavení úložiště a znovu otevřete toto okno.'
  },
  de: {
    title: 'Fortschritt sichern und laden', action: 'Fortschritt übertragen',
    pending: 'Offene Schritte', list: 'Checkliste und Druck', chapter: 'Kapitel wählen', all: 'Alle Kapitel', back: 'Zurück', print: 'Drucken / PDF speichern',
    hint: 'Diese Liste ist nur zum Lesen und Drucken. Die Schritttitel öffnen die offizielle Anleitung in einem neuen Tab.', official: 'Offizielle Anleitung in neuem Tab öffnen',
    count: (n, total) => 'Angezeigte offene Schritte: ' + n + ' / ' + total, complete: 'Alle Schritte sind geprüft.',
    confirmStep: 'Alle Punkte abgehakt. Bestätige diesen Schritt in der Anleitung.',
    intro: 'Speichere den Fortschritt dieser Anleitung in einer Datei. Öffne dieselbe Anleitung auf dem anderen Gerät und wähle die Datei aus.',
    current: 'Aktuell', incoming: 'Aus Datei', done: 'Geprüft', started: 'Begonnen', step: 'Schritt',
    screw: 'Griff geschraubt', glued: 'Griff geklebt', download: 'JSON speichern', choose: 'Datei auswählen',
    caution: 'Nur der Fortschritt dieser Anleitung wird ersetzt. Speichere zuerst die aktuelle JSON-Datei, wenn du den bisherigen Stand behalten möchtest.',
    replace: 'Fortschritt ersetzen', cancel: 'Abbrechen', restored: 'Fortschritt wiederhergestellt',
    invalid: 'Wähle eine gültige Fortschrittsdatei (JSON, bis 256 KB).',
    wrongGuide: 'Diese Datei gehört zu einer anderen Anleitung. Prüfe das Modell und ob es sich um Montage oder Upgrade handelt.',
    outdated: 'Alle gespeicherten Prüfpunkte wurden geändert. Der aktuelle Stand bleibt erhalten.',
    skipped: 'Anzahl der Schritte, die wegen geänderter Prüfpunkte erneut zu prüfen sind: ',
    resetStorage: 'Das Zurücksetzen konnte nicht gespeichert werden. Prüfe den freien Speicherplatz oder die Browserberechtigungen und versuche es erneut.',
    resetConflict: 'Der Fortschritt wurde nicht zurückgesetzt. Prüfe Änderungen in anderen Tabs und die Speichereinstellungen und öffne den Dialog erneut.',
    retryStorage: 'Der Browser konnte den Fortschritt nicht speichern. Prüfe Speicherkapazität oder Berechtigungen und wähle erneut „Fortschritt ersetzen“.',
    conflict: 'Laden fehlgeschlagen. Prüfe Änderungen in anderen Tabs und die Speichereinstellungen und öffne den Dialog erneut.'
  }
};

function summary(book, local, words) {
  const here = book.steps[local.index], done = new Set(local.done);
  let total = 0, verified = 0, started = 0;
  for (const [i, step] of book.steps.entries()) {
    if (!applicable(step, local.variant)) continue;
    total++;
    if (done.has(i)) verified++;
    else if (local.checks[i]?.length) started++;
  }
  return [
    words.step + ' ' + (here.chapter + 1) + '.' + here.officialStep,
    words.done + ' ' + verified + ' / ' + total,
    started ? words.started + ' ' + started : '',
    book.steps.some(s => s.chooseVariant) ? words[local.variant] : ''
  ].filter(Boolean).join(' · ');
}

function download(book, flow, local) {
  const file = new Blob([exportGuideProgress(book, flow, local)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = 'prusa-' + manualID(book) + '-' + flow + '-' + book.steps[local.index].officialId + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

// This is a read-only snapshot of a single guide. A checked checklist is
// not a verified step until the builder has explicitly confirmed the step.
export function pendingChapters(book, local) {
  const done = new Set(local.done), groups = new Map();
  for (const [index, step] of book.steps.entries()) {
    if (done.has(index) || !applicable(step, local.variant)) continue;
    const chapter = step.chapter;
    if (!groups.has(chapter)) {
      const label = book.chapters[chapter].replace(/^[0-9０-９]+[.．]\s*/, '');
      groups.set(chapter, {chapter, title: (chapter + 1) + '. ' + label, rows: []});
    }
    const checked = new Set(local.checks[index]);
    const items = (step.checks || []).filter((_, n) => !checked.has(n));
    groups.get(chapter).rows.push({
      number: (chapter + 1) + '.' + step.officialStep, title: step.title,
      source: /^https:\/\/help\.prusa3d\.com\/(?:[a-z]{2}\/)?guide\/[^/#]+#\d+$/.test(step.source)
        ? step.source : null,
      items, checked: checked.size
    });
  }
  return [...groups.values()];
}

const checklistStyle = `
#progress-checklist { overflow-wrap:anywhere; line-height:1.5 }
#progress-checklist .pending-tools { display:flex; flex-wrap:wrap; gap:8px; margin:14px 0; background:white }
#progress-checklist :is(select,button) { min-height:44px; font:inherit; padding:7px 10px; border:1px solid #bec3b9; border-radius:5px; background:white; color:var(--ink) }
#progress-checklist select { flex:1 1 100%; width:100%; min-width:0; font-size:16px }
#progress-checklist [data-print] { font-weight:600; color:white; background:var(--ink); border-color:var(--ink) }
#progress-checklist :is(select,a,button):focus-visible { outline:2px solid #9a3400; outline-offset:2px }
#progress-checklist p { color:#50564c; margin:6px 0 }
#progress-checklist h3 { margin:18px 0 4px; font-size:16px; break-after:avoid }
#progress-checklist article { padding:9px 0; border-top:1px solid var(--line); break-inside:avoid }
#progress-checklist article a { display:block; text-decoration:underline; text-underline-offset:3px; color:#863000; padding:3px 0 }
#progress-checklist ul { list-style:none; margin:0; padding:0 }
#progress-checklist li { padding-left:1.6em; margin-top:.3em }
#progress-checklist li::before { content:''; display:inline-block; width:.85em; height:.85em; margin:0 .55em 0 -1.55em; vertical-align:-.08em; border:1px solid currentColor; border-radius:2px }
@media screen and (min-height:500px) {
  #progress-checklist .pending-tools { position:sticky; top:0; z-index:1; padding:5px 0; border-bottom:1px solid var(--line) }
  #progress-checklist article a { scroll-margin-top:130px }
}
@media print {
  html:has(#modal[open] #progress-checklist), body:has(#modal[open] #progress-checklist), #modal[open]:has(#progress-checklist) {
    position:static!important; display:block!important; margin:0!important; padding:0!important; width:auto!important; height:auto!important; overflow:visible!important;
    max-width:none!important; max-height:none!important; border:0; box-shadow:none; background:white; color:black; scrollbar-gutter:auto
  }
  body:has(#modal[open] #progress-checklist) > :not(#modal), #modal:has(#progress-checklist) #modal-close, #progress-checklist .pending-tools, #progress-checklist [data-hint] { display:none!important }
  #modal:has(#progress-checklist)::backdrop { background:none; backdrop-filter:none }
  #progress-checklist { font-size:10pt; line-height:1.3 }
  #progress-checklist article { padding:5pt 0; border-color:#bbb }
  #progress-checklist article a { display:inline; text-decoration:none; color:black; padding:0 }
  #progress-checklist li { margin-top:2pt }
}
`;

function openChecklist(book, readLocal, w, root) {
  const dialog = root.closest('dialog');
  let groups, total, signature;
  const panel = document.createElement('section');
  panel.id = 'progress-checklist';
  panel.dataset.noTranslate = '';
  panel.innerHTML = `<style>${checklistStyle}</style>
    <h2 id="pending-heading" class="modal-title">${w.pending}</h2>
    <strong data-guide></strong>
    <p data-hint>${w.hint}</p>
    <div class="pending-tools">
      <select aria-label="${w.chapter}"></select>
      <button type="button" data-back>${w.back}</button>
      <button type="button" data-print>${w.print}</button>
    </div>
    <p role="status"></p><div data-groups></div>`;
  root.hidden = true;
  root.after(panel);
  dialog.setAttribute('aria-labelledby', 'pending-heading');
  const find = selector => panel.querySelector(selector);
  const picker = find('select'), list = find('[data-groups]'), back = find('[data-back]');
  // The checklist is a read-only view. A peer may check off a row after
  // this dialog opens; both what the reader sees and what prints must agree.
  const events = new AbortController();
  function refresh() {
    if (!panel.isConnected || !dialog.open) { events.abort(); return; }
    const local = readLocal();
    const next = JSON.stringify([local.variant, local.done, local.checks]);
    if (next === signature) return;
    signature = next;
    const oldSelection = picker.value, oldChapter = groups?.find(g => String(g.chapter) === oldSelection);
    const active = document.activeElement, href = list.contains(active) ? active.getAttribute('href') : null;
    const scroll = dialog.scrollTop;
    groups = pendingChapters(book, local);
    total = groups.reduce((sum, group) => sum + group.rows.length, 0);
    const handle = book.steps.some(s => s.chooseVariant) ? w[local.variant] : '';
    find('[data-guide]').textContent = [book.title, handle].filter(Boolean).join(' · ');
    // Keep a selected chapter when its last row is checked. Its zero-count
    // option and printed heading must not silently become another chapter.
    if (oldChapter && !groups.some(g => g.chapter === oldChapter.chapter)) {
      groups.push({chapter:oldChapter.chapter, title:oldChapter.title, rows:[]});
      groups.sort((a,b) => a.chapter - b.chapter);
    }
    picker.replaceChildren(new Option(w.all + ' (' + total + ')', 'all'));
    for (const group of groups) picker.add(new Option(group.title + ' (' + group.rows.length + ')', group.chapter));
    const current = book.steps[local.index].chapter;
    picker.value = oldSelection || String((groups.find(g => g.chapter >= current) || groups[0])?.chapter ?? 'all');
    picker.hidden = find('[data-print]').hidden = find('[data-hint]').hidden = total === 0;
    render();
    if (href) {
      const same = [...list.querySelectorAll('a')].find(a => a.getAttribute('href') === href);
      (same || (total ? picker : back)).focus({preventScroll:true});
    } else if (!total && (active === picker || active === find('[data-print]'))) back.focus({preventScroll:true});
    dialog.scrollTop = scroll;
  }

  function append(parent, tag, text) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.append(node);
    return node;
  }

  function render() {
    const selected = groups.filter(group => picker.value === 'all' ? group.rows.length : group.chapter === Number(picker.value));
    const count = selected.reduce((sum, group) => sum + group.rows.length, 0);
    find('[role=status]').textContent = total ? w.count(count, total) : w.complete;
    list.replaceChildren();
    for (const group of selected) {
      append(list, 'h3', group.title);
      for (const {number, title, source, items, checked} of group.rows) {
        const row = append(list, 'article');
        const name = append(row, source ? 'a' : 'strong', number + '  ' + title);
        if (source) {
          name.href = source;
          name.target = '_blank';
          name.rel = 'noopener noreferrer';
          name.title = w.official;
        }
        if (checked && items.length) append(row, 'small', w.started + ' · ' + checked + ' / ' + (items.length + checked));
        const checks = append(row, 'ul');
        for (const item of items.length ? items : [w.confirmStep]) append(checks, 'li', item);
      }
    }
    dialog.scrollTop = 0;
  }
  picker.onchange = render;
  back.onclick = () => {
    events.abort();
    panel.remove();
    root.hidden = false;
    dialog.setAttribute('aria-labelledby', 'modal-heading');
    dialog.scrollTop = 0;
    root.querySelector('[data-pending]').focus();
  };
  const options = {signal: events.signal};
  window.addEventListener('storage', event => {
    if (event.key === null || event.key.startsWith('prusa-assembly-lab-')) refresh();
  }, options);
  window.addEventListener('beforeprint', refresh, options);
  dialog.addEventListener('close', () => events.abort(), {...options, once:true});
  find('[data-print]').onclick = () => { refresh(); if (total) window.print(); };
  refresh();
  (groups.length ? picker : back).focus({preventScroll:true});
}

// When a breakpoint hides a dialog's opener, return keyboard users to the
// corresponding navigation control. A completed action owns its own focus.
function returnOnDismiss(content, opener, alternate) {
  const dialog = content.closest('dialog');
  function recover() {
    if (!content.isConnected || dialog.open || opener?.getClientRects().length) return;
    const active = document.activeElement;
    // Chrome can still report the hidden dialog control during the close event.
    if ((active === document.body || dialog.contains(active)) && alternate?.getClientRects().length)
      alternate.focus({preventScroll: true});
  }
  dialog.addEventListener('close', recover, {once: true});
  return () => dialog.removeEventListener('close', recover);
}

export function createProgressTransfer({flows, language, icon, modal, read, commit, toast}) {
  const words = () => labels[language()] || labels.ja;
  function showCurrent(node, book, local, w) {
    const text = w.current + ': ' + summary(book, local, w);
    if (node.textContent !== text) node.textContent = text;
  }
  function open(event) {
    // The compact launcher lives inside the chapter picker, not in the sidebar.
    const fromSidebar = event.currentTarget === sidebar;
    const transfer = read(), {state} = transfer, flow = state.flow;
    const book = flows[flow], local = state[flow], w = words();
    modal(`<section data-no-translate id="progress-transfer">
      <h2 class="modal-title">${w.title}</h2>
      <strong data-book></strong>
      <p class="modal-intro" data-current></p>
      <p class="modal-intro">${w.intro}</p>
      <div class="chapter-menu-actions">
        <button type="button" data-download>${w.download}</button>
        <button type="button" data-choose>${w.choose}</button>
        <button type="button" data-pending>${w.list}</button>
        <input type="file" hidden accept=".json,application/json">
      </div>
      <p class="modal-intro" role="status"></p>
      <section data-confirm hidden>
        <strong data-incoming></strong>
        <p class="modal-intro" data-skipped></p>
        <p class="modal-intro tip">${w.caution}</p>
        <p class="modal-intro" data-retry-storage role="status" hidden></p>
        <div class="reset-dialog-actions">
          <button type="button" class="subtle-button" data-close-modal>${w.cancel}</button>
          <button type="button" class="primary-button" data-restore>${w.replace}</button>
        </div>
      </section>
    </section>`);
    const root = document.getElementById('progress-transfer'), dialog = root.closest('dialog');
    const compactLauncher = document.getElementById('mobile-chapters');
    const stopFocusReturn = returnOnDismiss(root, fromSidebar ? sidebar : compactLauncher,
      fromSidebar ? compactLauncher : sidebar);
    const find = selector => root.querySelector(selector);
    const input = find('input'), confirm = find('[data-confirm]'), status = find('[role=status]:not([data-retry-storage])');
    const save = find('[data-download]'), choose = find('[data-choose]'), restore = find('[data-restore]');
    const retryStorage = find('[data-retry-storage]');
    find('[data-book]').textContent = book.title;
    showCurrent(find('[data-current]'), book, local, w);
    dialog.scrollTop = 0;
    save.focus({preventScroll: true});
    // Another tab may have saved since this dialog opened. Read at the
    // point of export without rebasing the original restore confirmation.
    const currentOutput = () => {
      const value = read().state[flow];
      showCurrent(find('[data-current]'), book, value, w);
      return value;
    };
    save.onclick = () => download(book, flow, currentOutput());
    choose.onclick = () => input.click();
    find('[data-pending]').onclick = () => openChecklist(book, currentOutput, w, root);
    let request = 0;
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      input.value = '';
      const id = ++request;
      const active = () => root.isConnected && dialog.open && id === request;
      status.textContent = '';
      retryStorage.hidden = true;
      retryStorage.textContent = '';
      confirm.hidden = true;
      restore.onclick = null;
      try {
        requireValid(file.size <= maxBytes);
        const incoming = importGuideProgress(book, flow, await file.text());
        if (!active()) return;
        find('[data-incoming]').textContent = w.incoming + ': ' + summary(book, incoming.local, w);
        find('[data-skipped]').textContent = incoming.skipped ? w.skipped + incoming.skipped : '';
        confirm.hidden = false;
        // A slow read must not redirect the next keystroke after the user moves on.
        if (document.activeElement === choose) find('[data-close-modal]').focus();
        restore.onclick = () => {
          if (!active()) return;
          const outcome = commit(transfer, incoming.local);
          if (outcome === true) { stopFocusReturn(); toast(w.restored); }
          else if (outcome === 'storage') {
            // Keep the file and the original checked-against snapshot. A
            // later click still rejects any save made by another tab.
            retryStorage.hidden = false;
            retryStorage.textContent = w.retryStorage;
          } else {
            confirm.hidden = true;
            status.textContent = w.conflict;
            choose.focus();
          }
        };
      } catch (error) {
        if (active()) status.textContent = ['wrongGuide', 'outdated'].includes(error.message)
          ? w[error.message] : w.invalid;
      }
    };
  }

  function button() {
    const control = document.createElement('button');
    control.type = 'button';
    control.dataset.noTranslate = '';
    control.setAttribute('aria-haspopup', 'dialog');
    control.onclick = open;
    return control;
  }

  const sidebar = button(), reset = document.getElementById('reset-progress');
  sidebar.className = 'manual-link';
  sidebar.style.cssText = 'margin:0;min-height:34px;font-size:12px';
  sidebar.innerHTML = icon('download') + '<span></span>';
  const footer = reset.parentElement;
  footer.querySelector('.small-icon')?.remove();
  footer.querySelector('p')?.remove();
  reset.before(sidebar);
  return {
    refresh() {
      sidebar.lastElementChild.textContent = words().action;
      sidebar.title = words().title + ' / ' + words().pending;
    },
    refreshSummary(flow, local) {
      // Display the live peer value without changing the snapshot used to restore.
      const node = document.querySelector('dialog[open] #progress-transfer:not([hidden]) [data-current]');
      if (node) showCurrent(node, flows[flow], local, words());
    },
    bindReset(confirm, onSuccess) {
      // Reset is also a replacement. Only erase the snapshot shown when
      // this dialog opened, never edits another tab saved in the meantime.
      const view = read(), {flow} = view.state, local = view.state[flow], w = words();
      const status = document.createElement('p');
      status.className = 'modal-intro';
      status.dataset.noTranslate = '';
      status.setAttribute('role', 'status');
      status.textContent = w.current + ': ' + summary(flows[flow], local, w);
      confirm.parentElement.before(status);
      const stopFocusReturn = returnOnDismiss(confirm, reset, document.getElementById('mobile-chapters'));
      confirm.onclick = () => {
        if (!confirm.closest('dialog[open]')) return;
        const outcome = commit(view, {...local, index: 0, done: [], checks: {}});
        if (outcome === true) {
          stopFocusReturn();
          onSuccess();
        } else if (outcome === 'storage') {
          // Retry only on another explicit confirmation, against the same snapshot.
          status.textContent = w.resetStorage;
        } else {
          status.textContent = w.resetConflict;
          confirm.disabled = true;
          confirm.parentElement.querySelector('[data-close-modal]').focus();
        }
      };
    },
    mountPicker(parent) {
      const transfer = button();
      transfer.textContent = words().action;
      transfer.style.gridColumn = '1 / -1';
      parent.append(transfer);
    }
  };
}

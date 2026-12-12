// SPDX-License-Identifier: MIT
export function createChapterNavigation(host, {icon, esc, titleOf}) {
  let previous;
  function mark(index, current) {
    const button = host.querySelector(`[data-step="${index}"]`);
    button.classList.toggle('current', current);
    if (current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
  return function update(book, active, chapter, index, done, variant) {
    // Localization replaces book.chapters, even when reloading the same language.
    if (previous && previous.chapters === book.chapters && previous.chapter === chapter &&
        previous.variant === variant && previous.done.size === done.length &&
        done.every(i => previous.done.has(i))) {
      if (index !== previous.index) {
        mark(previous.index, false);
        mark(index, true);
        previous.index = index;
      }
      return;
    }
    const completed = new Set(done);
    const groups = book.chapters.map(() => []);
    for (const i of active) groups[book.steps[i].chapter].push(i);
    host.innerHTML = book.chapters.map((title, c) => {
      const open = chapter === c;
      const number = groups[c].every(i => completed.has(i)) ? icon('check') : String(c + 1).padStart(2, '0');
      const header = `<button class="chapter-button ${open?'current':''}" data-chapter="${c}" aria-expanded="${open}"><span class="chapter-number">${number}</span><span>${esc(title)}</span><span class="chapter-arrow">${icon(open?'chevron-down':'chevron-right')}</span></button>`;
      const rows = open ? groups[c].map(i => {
        const step = book.steps[i];
        return `<button class="chapter-step ${i===index?'current':''} ${completed.has(i)?'done':''}" data-step="${i}" ${i===index?'aria-current="step"':''}><span class="official-step-number">${step.officialStep}</span>${esc(titleOf(step).replace('\n',''))}</button>`;
      }).join('') : '';
      return `<div class="chapter">${header}${open?`<div class="chapter-steps">${rows}</div>`:''}</div>`;
    }).join('');
    previous = {chapters:book.chapters, chapter, index, variant, done:completed};
  };
}

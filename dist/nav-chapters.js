// SPDX-License-Identifier: MIT
export function createChapterNavigation(host, {icon, esc, titleOf}) {
  let previous;
  function mark(index, current) {
    const button = host.querySelector(`[data-step="${index}"]`);
    button.classList.toggle('current', current);
    if (current) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
  const badge = (group, done, chapter) => group.every(i => done.has(i)) ? icon('check') : String(chapter + 1).padStart(2, '0');
  return function update(book, active, chapter, index, done, variant) {
    // Localization replaces book.chapters, even when reloading the same language.
    if (previous && previous.chapters === book.chapters && previous.chapter === chapter &&
        previous.variant === variant) {
      if (previous.done.size !== done.length || !done.every(i => previous.done.has(i))) {
        // A reader can be using this sidebar while another tab edits progress.
        // Change the marks in place; replacing the buttons would discard focus.
        const completed = new Set(done);
        for (const row of host.querySelectorAll('.chapter-step[data-step]'))
          row.classList.toggle('done', completed.has(Number(row.dataset.step)));
        for (const header of host.querySelectorAll('.chapter-button[data-chapter]')) {
          const c = Number(header.dataset.chapter), group = previous.groups[c];
          if (group.every(i => completed.has(i)) !== group.every(i => previous.done.has(i)))
            header.querySelector('.chapter-number').innerHTML = badge(group, completed, c);
        }
        previous.done = completed;
      }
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
      const number = badge(groups[c], completed, c);
      const header = `<button class="chapter-button ${open?'current':''}" data-chapter="${c}" aria-expanded="${open}"><span class="chapter-number">${number}</span><span>${esc(title)}</span><span class="chapter-arrow">${icon(open?'chevron-down':'chevron-right')}</span></button>`;
      const rows = open ? groups[c].map(i => {
        const step = book.steps[i];
        return `<button class="chapter-step ${i===index?'current':''} ${completed.has(i)?'done':''}" data-step="${i}" ${i===index?'aria-current="step"':''}><span class="official-step-number">${step.officialStep}</span>${esc(titleOf(step).replace('\n',''))}</button>`;
      }).join('') : '';
      return `<div class="chapter">${header}${open?`<div class="chapter-steps">${rows}</div>`:''}</div>`;
    }).join('');
    previous = {chapters:book.chapters, chapter, index, variant, groups, done:completed};
  };
}

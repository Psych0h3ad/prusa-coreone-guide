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

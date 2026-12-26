// SPDX-License-Identifier: MIT
import {guideLanguage} from './guide-language.js?v=guide-1a7cb82942ff28';
const translations = {
  en: {
    skip: 'Skip to guides', language: 'Language', title: 'Prusa Assembly Guide',
    choose: 'Choose the printer model shown on the kit box.',
    combinedTitle: 'CORE One kit with a CORE One+ upgrade pack',
    combinedKit: 'Choose CORE One+ under Kit assembly. Follow both Prusa guides.',
    combinedManual: 'CORE One+ assembly manual', combinedSupplement: 'Combined-kit supplement',
    resume: 'Continue where you left off', assembly: 'Kit assembly', upgrade: 'Upgrades',
    indxKit: 'The CORE One+ (Gen 2) INDX kit isn’t simulated here.',
    indxManual: 'Prusa’s INDX kit assembly manual',
    sequence: 'To upgrade an original CORE One to Gen 2, first upgrade it to CORE One+.',
    source: 'Prusa’s upgrade paths', service: 'CORE One+ setup and maintenance',
    setup: 'Initial setup', tasks: 'Find a symptom or service task',
    nozzle: 'Replace the Prusa Nozzle', clog: 'Check for a filament blockage',
    feedback: 'Work in progress. Send us your feedback on X.', credits: 'Sources and licenses'
  },
  cs: {
    skip: 'Přejít na příručky', language: 'Jazyk', title: 'Návod k sestavení tiskáren Prusa',
    choose: 'Při sestavování stavebnice vyberte model uvedený na krabici.',
    combinedTitle: 'Stavebnice CORE One se sadou pro upgrade na CORE One+',
    combinedKit: 'V části „Sestavení stavebnice“ vyberte CORE One+. Postupujte podle obou návodů Prusa.',
    combinedManual: 'Návod k sestavení CORE One+', combinedSupplement: 'Doplněk pro kombinovanou sadu',
    resume: 'Pokračovat v práci', assembly: 'Sestavení stavebnice', upgrade: 'Upgrady',
    indxKit: 'Pro stavebnici CORE One+ (Gen 2) INDX zde není k dispozici 3D simulace.',
    indxManual: 'Oficiální návod Prusa pro stavebnici INDX',
    sequence: 'Pokud chcete původní CORE One upgradovat na Gen 2, nejprve proveďte upgrade na CORE One+.',
    source: 'Možnosti upgradu podle Prusa Research', service: 'Nastavení a údržba CORE One+',
    setup: 'První nastavení', tasks: 'Vyhledat problém nebo servisní úkon',
    nozzle: 'Výměna Prusa Nozzle', clog: 'Kontrola ucpání filamentu',
    feedback: 'Na příručkách pracujeme. Připomínky nám napište na X.', credits: 'Zdroje a licence'
  },
  de: {
    skip: 'Zu den Anleitungen', language: 'Sprache', title: 'Montageanleitung für Prusa-Drucker',
    choose: 'Wählen Sie das Modell, das auf dem Karton steht.',
    combinedTitle: 'CORE One-Bausatz mit Upgrade-Paket auf CORE One+',
    combinedKit: 'Wählen Sie unter „Bausatz zusammenbauen“ den CORE One+. Folgen Sie beiden Prusa-Anleitungen.',
    combinedManual: 'CORE One+ Montageanleitung', combinedSupplement: 'Ergänzung für das kombinierte Kit',
    resume: 'Hier weitermachen', assembly: 'Bausatz zusammenbauen', upgrade: 'Upgrades',
    indxKit: 'Für den Bausatz CORE One+ (Gen 2) INDX gibt es hier keine 3D-Simulation.',
    indxManual: 'Prusa-Montageanleitung für den INDX-Bausatz',
    sequence: 'Für den Umbau eines ursprünglichen CORE One auf Gen 2 ist zuerst das Upgrade auf CORE One+ erforderlich.',
    source: 'Upgrade-Möglichkeiten bei Prusa', service: 'CORE One+ einrichten und warten',
    setup: 'Ersteinrichtung', tasks: 'Problem oder Wartungsaufgabe suchen',
    nozzle: 'Prusa Nozzle austauschen', clog: 'Auf Filamentverstopfung prüfen',
    feedback: 'Die Anleitungen sind in Arbeit. Schreiben Sie uns auf X.', credits: 'Quellen und Lizenzen'
  }
};

const elements = [...document.querySelectorAll('[data-copy]')];
translations.ja = Object.fromEntries(elements.map(el => [el.dataset.copy, el.textContent]));
const combinedManual = document.querySelector('[data-copy="combinedManual"]');
const combinedSupplement = document.querySelector('[data-copy="combinedSupplement"]');
const manualPaths = {
  ja: new URL(combinedManual.href).pathname,
  en: '/manual/prusa-core-one-kit-assembly_2321',
  cs: '/cs/manual/sestaveni-stavebnice-prusa-core-one_2321',
  de: '/de/manual/prusa-core-one-kit-montage_2321'
};
const supplementPaths = {
  ja: new URL(combinedSupplement.href).pathname,
  en: '/article/assembling-core-one-from-a-combined-kit-c1-upgrade-pack_1044704',
  cs: '/cs/article/sestaveni-core-one-z-kombinovane-sady-c1-upgrade-balicek_1044704',
  de: '/de/article/zusammenbau-des-core-one-aus-einem-kombinierten-kit-c1-upgrade-pack_1044704'
};
const languageSelect = document.querySelector('#language');
const routeLinks = [...document.querySelectorAll('[data-route]')];
const resume = document.querySelector('#resume');
const languageKey = 'prusa-assembly-lab-language';
const lastGuideKey = 'prusa-assembly-lab-last-guide-v1';
const progressKeys = {
  original: 'prusa-assembly-lab-original2251-v1',
  plus: 'prusa-assembly-lab-manual-v2',
  gen2: 'prusa-assembly-lab-gen2-2454-2435-v1',
  service: 'prusa-assembly-lab-maintenance-v1'
};

function stored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function progress(key) {
  try { return JSON.parse(stored(key)); } catch { return null; }
}

function savedGuides() {
  const found = new Map();
  for (const [edition, key] of Object.entries(progressKeys)) {
    const saved = progress(key);
    if (!saved || typeof saved !== 'object') continue;
    if (edition === 'service') {
      const record = typeof saved.task === 'string' && Object.hasOwn(saved.records ?? {}, saved.task)
        ? saved.records[saved.task] : null;
      if (Number.isInteger(record?.index) && record.index >= 0) {
        found.set('service', {
          current: true, setup: saved.task === 'initial-setup',
          used: record.index > 0 || record.checked?.length > 0 || saved.task !== 'debris'
        });
      }
      continue;
    }
    for (const flow of edition === 'original' ? ['build'] : ['build', 'upgrade']) {
      const state = saved[flow];
      // Original and Gen 2 readers restore by the source manual's IDs.
      const source = saved.sourceProgress;
      if (edition === 'original' && source && (source.edition !== 'original2251' || source.manualID !== 2251)) continue;
      if (edition === 'gen2' && (source?.edition !== 'core-one-plus-gen2' || source.schema !== 1 ||
        source.flows?.[flow]?.manualID !== (flow === 'build' ? 2454 : 2435))) continue;
      const bound = edition === 'original' ? source : edition === 'gen2' ? source.flows[flow] : null;
      const cursor = edition === 'original' ? Number(bound?.cursor) : bound?.cursor;
      if (bound ? !Number.isSafeInteger(cursor) || cursor < 1 : !Number.isInteger(state?.index) || state.index < 0) continue;
      const first = edition === 'original' ? 860180 : flow === 'build' ? 1117497 : 1116634;
      const record = bound ?? state;
      found.set(edition + '-' + flow, {
        current: edition === 'original' || (saved.flow ?? 'build') === flow,
        used: (bound ? cursor !== first : state.index > 0) || record.done?.length > 0 ||
          Object.values(record.checks ?? {}).some(ids => Array.isArray(ids) && ids.length > 0)
      });
    }
  }
  return found;
}

let resumeRoute;
function updateResume(language, words) {
  const guides = savedGuides();
  let id = stored(lastGuideKey);
  if (!guides.has(id)) {
    const active = [...guides].filter(([, state]) => state.current && state.used);
    id = active.length === 1 ? active[0][0] : null;
  }
  if (!id) {
    // A peer can clear progress while the shortcut has keyboard focus.
    const restore = document.activeElement === resume ? resumeRoute : null;
    resume.hidden = true;
    resume.removeAttribute('href');
    resumeRoute = null;
    restore?.focus();
    return;
  }
  resume.hidden = false;
  const target = routeLinks.find(a => a.dataset.route === id);
  resumeRoute = target ?? routeLinks.find(a => a.dataset.route === (guides.get(id).setup ? 'setup' : 'tasks'));
  const url = new URL(target?.href ?? './maintenance.html', document.baseURI);
  url.searchParams.set('lang', language);
  resume.href = url.href;
  const name = id === 'service'
    ? (guides.get(id).setup ? words.setup + ' · CORE One+' : words.service)
    : (id.endsWith('-build') ? words.assembly : words.upgrade) + ' · ' + target.textContent.trim();
  document.querySelector('#resume-name').textContent = name;
}

function render() {
  const query = new URL(location.href).searchParams.get('lang');
  const language = guideLanguage(query, stored(languageKey));
  const words = translations[language];
  document.documentElement.lang = language;
  document.title = language === 'ja' ? words.title + '｜CORE Oneシリーズ' : words.title;
  languageSelect.value = language;
  languageSelect.closest('label').hidden = false;
  for (const element of elements) element.textContent = words[element.dataset.copy];
  for (const link of document.querySelectorAll('[data-route], [data-local-link]')) {
    const url = new URL(link.href);
    url.searchParams.set('lang', language);
    link.href = url.href;
  }
  combinedManual.pathname = manualPaths[language];
  combinedSupplement.pathname = supplementPaths[language];
  updateResume(language, words);
}

languageSelect.addEventListener('change', () => {
  const language = languageSelect.value;
  const url = new URL(location.href);
  url.searchParams.set('lang', language);
  history.replaceState(history.state, '', url);
  try { localStorage.setItem(languageKey, language); } catch { /* The URL retains the selection. */ }
  render();
});
window.addEventListener('pageshow', render);
window.addEventListener('storage', event => {
  if (event.key === null || event.key === lastGuideKey || event.key === languageKey ||
      Object.values(progressKeys).includes(event.key)) render();
});
render();


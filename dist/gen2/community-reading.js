import {integrity} from './public-integrity.js';
const languages = new Set(['ja', 'en', 'cs', 'de']);
const books = new Map();
const loading = new Map();

export async function prepare(lang) {
  if (!languages.has(lang) || books.has(lang)) return books.get(lang);
  if (!loading.has(lang)) {
    const url = new URL('../locales/gen2-community-' + lang + '.json', import.meta.url);
    url.searchParams.set('v', integrity[lang]);
    const request = fetch(url, {integrity:integrity[lang]})
      .then(response => {
        if (!response.ok) throw Error('Community guide ' + response.status);
        return response.json();
      })
      .then(book => books.set(lang, book))
      .catch(() => {})
      .finally(() => loading.delete(lang));
    loading.set(lang, request);
  }
  await loading.get(lang);
  return books.get(lang);
}

export function project(step, lang) {
  if (!step?.gen2Source) return step;
  const row = books.get(lang)?.[step.officialId];
  if (!row || (row.manualID ?? 2454) !== step.gen2Source.manualID || row.ordinal !== step.officialStep || row.chapter !== step.chapter + 1) return step;
  const supplies = row.supplies.map(part => {
    const count = part.quantity == null ? '' : ' × ' + part.quantity;
    const bag = part.package ? ' · ' + part.package : '';
    return part.name + count + bag;
  });
  return {...step, title: row.title, communityReading: row, supplies};
}

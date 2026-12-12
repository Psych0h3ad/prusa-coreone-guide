import {headers} from './public-headers.js';
import {integrity} from './public-integrity.js';

const url=new URL('../locales/gen2-community-ja.json',import.meta.url);
url.searchParams.set('v',integrity.ja);
const response=await fetch(url,{integrity:integrity.ja});
if(!response.ok) throw Error('Cannot load the public Japanese assembly guide');
const japanese=await response.json();

export const checkLabel = {
  ja:'部品、向き、作業内容を確認した', en:'I have checked the parts, their orientation and the work for this step.',
  cs:'Zkontroloval jsem díly, jejich orientaci a provedení tohoto kroku.',
  de:'Ich habe die Teile, ihre Ausrichtung und diesen Arbeitsschritt geprüft.'
};

export function supplyText(item) {
  return item.name + (item.quantity == null ? '' : ' × ' + item.quantity) + (item.package ? ' · ' + item.package : '');
}

export function makePrimary(flow, metadata) {
  const book = headers.ja[flow];
  const steps = metadata.map(({identity, verificationRevision, chapterSteps, figureLinks, actorPhrases, materialFacts}) => {
    const row = japanese[identity.stepID];
    if (!row || (row.manualID??2454)!==book.manualID) throw Error('Missing public step '+identity.stepID);
    return {
      officialId: identity.stepID, chapter: row.chapter - 1, officialStep: row.ordinal, chapterSteps,
      source: identity.url, gen2Source: identity, figureLinks, materialFacts, verificationRevision,
      title: row.title, description: '', photo: null, checks: [checkLabel.ja], supplies: row.supplies.map(supplyText),
      communityReading: row,
      primaryInstructions: identity.lineIDs.map(lineID => actorPhrases[lineID]
        ? {lineID, kind: 'community-action-context', text: actorPhrases[lineID]}
        : {lineID, kind: 'reference-id'})
    };
  });
  return {manualID: book.manualID, manual: book.manual, flow, edition: 'core-one-plus-gen2',
    chapters: book.chapters, stages: steps.length, steps,
    primaryLineCount: steps.reduce((n,s) => n+s.gen2Source.lineIDs.length,0), physicalSupportFromText:false};
}

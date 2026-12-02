import {integrity} from './public-integrity.js';
import {displayLabel} from './public-display.js';
import {supplyText,checkLabel} from './public-primary.js';
import {headers} from './public-headers.js';

function validate(pack, flows, lang) {
  if (!pack || Object.keys(pack).length !== 526) throw Error('Unexpected public language pack');
  const result={};
  for (const [key,flow] of Object.entries(flows)) {
    const book = headers[lang][key];
    if (book.manualID!==flow.manualID || book.chapters.length!==flow.chapters.length) throw Error('Unexpected public flow');
    const steps={};
    for (const step of flow.steps) {
      const row=pack[step.officialId];
      if (!row || (row.manualID??2454)!==book.manualID || row.ordinal!==step.officialStep || row.chapter!==step.chapter+1 ||
          !row.title || !row.instruction || !Array.isArray(row.supplies) || !Array.isArray(row.resources)) throw Error('Invalid public step '+step.officialId);
      steps[step.officialId]={...row,source:step.gen2Source.url};
    }
    result[key]={...book,steps};
  }
  return result;
}
const adapters=new Map(['ja','en','cs','de'].map(lang=>[lang,{
  cacheKey:'gen2-public-'+lang, url:'./locales/gen2-community-'+lang+'.json', integrity:integrity[lang],
  validate:(pack,flows)=>validate(pack,flows,lang), translateDisplay:key=>displayLabel(key,lang),
  projectStep(step, original, translated) {
    const row=lang==='ja'?original.communityReading:translated;
    step.title=row.title; step.source=original.gen2Source.url; step.communityReading=row;
    step.supplies=row.supplies.map(supplyText);
    step.checks=[checkLabel[lang]];
  }
}]));
export const gen2Localization={forLanguage:code=>adapters.get(code)};

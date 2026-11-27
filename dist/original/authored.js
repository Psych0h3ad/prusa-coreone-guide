import {authoredIntegrity} from './authored-languages.js';

const text = value => typeof value === 'string' && value.trim().length > 0;
export async function loadOriginalPack(language, flow, loadShared) {
 const integrity = authoredIntegrity[language];
 if (!integrity) throw Error('Original language unavailable');
 const [response, shared] = await Promise.all([
  fetch('./locales/original2251-authored-'+language+'.json?v='+encodeURIComponent(integrity), {integrity}),
  loadShared('./locales/manual-'+language+'.json?v=20261111-94')
 ]);
 if (!response.ok) throw Error('Original language unavailable');
 const build = await response.json();
 if (build.format !== 'original2251.authored.v1' || build.manualID !== 2251 ||
     build.language !== language || !text(build.title) || !build.words || !Object.values(build.words).every(text) ||
     !Array.isArray(build.chapters) || build.chapters.length !== flow.chapters.length || !build.chapters.every(text) ||
     Object.keys(build.steps || {}).length !== flow.steps.length) throw Error('Invalid Original pack');
 for (const step of flow.steps) {
  const id = step.officialId, row = build.steps[id], source = step.originalSource;
  if (row?.ui) {
   for (const [field,labels] of Object.entries(row.ui)) {
    if (!['tools','checks'].includes(field) || !Object.entries(labels).every(([i,label]) =>
        /^(0|[1-9][0-9]*)$/.test(i) && Number(i)<step[field].length && text(label))) throw Error('Invalid Original UI at '+id);
   }
  }
  if (!row || row.guideID !== source.guideID || row.chapter !== step.chapter+1 || row.step !== step.officialStep ||
      row.authoredURL !== './original.html?flow=build&step='+id+'&lang='+language ||
      row.primary?.language !== 'en' || !new RegExp('^https://help\\.prusa3d\\.com/guide/[a-z0-9-]+_'+source.guideID+'#'+id+'$').test(row.primary?.url) ||
      !text(row.title) || row.instruction?.id !== 'original2251/'+id+'/instruction' || !text(row.instruction.text) ||
      !Array.isArray(row.references) || !row.references.every(u => typeof u === 'string' && /^(https?:\/\/|mailto:)/.test(u)) ||
      !Array.isArray(row.supplies) || new Set(row.supplies.map(s=>s.lineID)).size !== row.supplies.length ||
      row.supplies.some(s=>!source.lineIDs.includes(s.lineID) || !text(s.name) || !Number.isInteger(s.quantity) || s.quantity<=0)) {
   throw Error('Original source mismatch at '+id);
  }
 }
 return {build, upgrade:shared.upgrade};
}

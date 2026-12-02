// Progress is stored against each manual's primary source step IDs.
import {editionContext} from './edition-context.js';
import {encodeOriginalProgress,decodeOriginalProgress} from './original-progress.js';
function sourceIndex(flow){
 const map=new Map();flow.steps.forEach((step,i)=>{if(!Number.isSafeInteger(step.officialId)||step.officialId<=0||map.has(step.officialId))throw Error('Distinct primary source IDs required');map.set(step.officialId,i);});return map;
}
export function encodeEditionProgress(state,flows){
 const edition=editionContext(flows);if(edition.id==='original2251')return encodeOriginalProgress(state,flows);if(edition.id==='plus')return state;
 const saved={edition:edition.id,schema:1,flows:{}};
 for(const flow of ['build','upgrade']){
  const f=flows[flow],s=state[flow];sourceIndex(f);const id=i=>f.steps[i]?.officialId;
  saved.flows[flow]={manualID:f.manualID,cursor:id(s.index),done:s.done.map(id).filter(Number.isSafeInteger),checks:Object.fromEntries(Object.entries(s.checks).map(([i,v])=>[id(Number(i)),v]).filter(([i])=>Number.isSafeInteger(i))),checkRevisions:{...s.checkRevisions}};
 }
 return {...state,sourceProgress:saved};
}
export function decodeEditionProgress(saved,flows){
 const edition=editionContext(flows);if(edition.id==='original2251')return decodeOriginalProgress(saved,flows);if(edition.id==='plus')return saved;
 const p=saved?.sourceProgress;if(p?.edition!==edition.id||p.schema!==1||!p.flows)return undefined;
 const result={...saved};
 for(const flow of ['build','upgrade']){
  const f=flows[flow],index=sourceIndex(f),s=p.flows[flow];
  if(s?.manualID!==f.manualID){result[flow]=undefined;continue;}
  const cursor=index.get(s.cursor),checks=s.checks&&typeof s.checks==='object'&&!Array.isArray(s.checks)?s.checks:{};
  result[flow]={...saved[flow],index:cursor??0,done:(Array.isArray(s.done)?s.done:[]).map(id=>index.get(id)).filter(Number.isInteger),checks:Object.fromEntries(Object.entries(checks).map(([id,v])=>[index.get(Number(id)),v]).filter(([i])=>Number.isInteger(i))),checkRevisions:s.checkRevisions&&typeof s.checkRevisions==='object'?{...s.checkRevisions}:{}};
 }
 return result;
}

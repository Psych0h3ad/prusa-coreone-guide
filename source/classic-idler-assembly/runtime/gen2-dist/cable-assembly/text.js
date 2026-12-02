import {CLASSIC_IDLER_LABELS,applyClassicIdlerLabels} from '../../classic-idler-words.js';
import{initializeLocalization as initializeBase,setLanguage as setBase,currentLanguage}from'../electronics-ties/text.js?v=20261112-113';
import{STEP349_LABELS}from'./sequence/labels.js';
import{LINEAR_RAIL_LABELS}from'../linear-rail-labels.js';
const labels={...CLASSIC_IDLER_LABELS,...STEP349_LABELS,...LINEAR_RAIL_LABELS};
export*from'../electronics-ties/text.js?v=20261112-113';
let actors=[],notes=[];
function project(){const lang=currentLanguage(),i={en:0,cs:1,de:2}[lang];for(const[actor,key]of actors)actor.label=lang==='ja'?key:labels[key][i];for(const[plan,key]of notes)plan.note=lang==='ja'?key:labels[key][i];}
export async function initializeLocalization(refs,options){applyClassicIdlerLabels(refs);const plans=Object.values(refs.plan?.build||{});actors=plans.flatMap(p=>p.actors||[]).filter(a=>labels[a.label]).map(a=>[a,a.label]);notes=plans.filter(p=>labels[p.note]).map(p=>[p,p.note]);try{return await initializeBase(refs,refs.manualLocalization?options:undefined);}finally{project();}}
export async function setLanguage(lang,options){const result=await setBase(lang,options);if(result)project();return result;}

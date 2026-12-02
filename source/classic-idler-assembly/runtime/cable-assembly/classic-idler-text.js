import {CLASSIC_IDLER_LABELS,applyClassicIdlerLabels} from '../classic-idler-words.js?v=idler01';
import {KIT642_LABELS,applyKit642Labels} from '../kit-642-labels.js?v=plus-642-02';
import{initializeLocalization as initializeBase,setLanguage as setBase,currentLanguage}from'../electronics-ties/text.js?v=20261127-225';
import{STEP349_LABELS}from'./sequence/labels.js';
import{LINEAR_RAIL_LABELS}from'../linear-rail-labels.js';
import{FE_SOURCE_GUIDE_LABELS}from'../fe-guide-sourcecarry-words.js';
const labels={...CLASSIC_IDLER_LABELS,...KIT642_LABELS,...STEP349_LABELS,...LINEAR_RAIL_LABELS,...FE_SOURCE_GUIDE_LABELS};
export*from'../electronics-ties/text.js?v=20261127-225';
let actors=[],notes=[];
function project(){const lang=currentLanguage(),i={en:0,cs:1,de:2}[lang];for(const[actor,key]of actors)actor.label=lang==='ja'?key:labels[key][i];for(const[plan,key]of notes)plan.note=lang==='ja'?key:labels[key][i];}
export async function initializeLocalization(refs,options){applyKit642Labels(refs);applyClassicIdlerLabels(refs);const plans=Object.values(refs.plan?.build||{});actors=plans.flatMap(p=>p.actors||[]).filter(a=>labels[a.label]).map(a=>[a,a.label]);notes=plans.filter(p=>labels[p.note]).map(p=>[p,p.note]);try{return await initializeBase(refs,options);}finally{project();}}
export async function setLanguage(lang,options){const result=await setBase(lang,options);if(result)project();return result;}

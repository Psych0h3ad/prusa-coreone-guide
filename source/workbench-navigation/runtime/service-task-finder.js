// SPDX-License-Identifier: MIT
import {DIAGNOSTIC_NODES} from './maintenance-diagnostics.js?v=20261113-115';
import {Z_MOTOR_CHOICES} from './z-motor-choice.js';

const locales=['ja','en','cs','de'];
const copy={
 open:['作業を探す','Find a task','Najít úkon','Aufgabe finden'],
 search:['症状・作業・部品で検索','Search by symptom, task or part','Hledat podle potíží, úkonu nebo dílu','Nach Symptom, Aufgabe oder Teil suchen'],
 hint:['例：糸詰まり、ノズル','e.g. filament jam, nozzle','např. zaseknutý filament, tryska','z. B. Filamentstau, Düse'],
 all:['すべての分類','All categories','Všechny kategorie','Alle Kategorien'],
 choose:['分類から探す','Browse by category','Hledat podle kategorie','Nach Kategorie suchen'],
 clear:['検索条件を消去','Clear filters','Zrušit filtry','Filter zurücksetzen'],
 none:['該当する作業はありません。','No matching tasks.','Žádné odpovídající úkony.','Keine passenden Aufgaben.'],
 close:['閉じる','Close','Zavřít','Schließen'],
 count:['検索結果：','Results: ','Výsledky: ','Ergebnisse: ']
};
// Everyday descriptions supplement terms in the existing diagnostic graph.
const aliases=[
 [['clog','coldpull','needle-clear'],['糸詰まり 目詰まり ノズル詰まり 押し出せない フィラメントが出ない','clogged nozzle jam filament jam not extruding under extrusion','ucpaná tryska ucpání zaseknutý filament nevytlačuje','verstopfte düse verstopfung filamentstau extrudiert nicht']],
 [['feed-clear','fragment'],['フィラメントが入らない 折れた 装填','will not load broken filament stuck feeding','nelze zavést zlomený filament podávání','filament lädt nicht gebrochenes filament zufuhr']],
 [['fans'],['異音 ファンがうるさい カラカラ','noisy fan rattling grinding fan noise','hlučný ventilátor chrastění hluk','lüfter laut lüftergeräusch klappern']],
 [['belts','motor-check'],['積層ずれ 層ずれ ベルトのたるみ','layer shift shifted layers loose belt','posun vrstev volný řemen','schichtversatz lockerer riemen']],
 [['sheet'],['定着しない 一層目が剥がれる','first layer not sticking adhesion','první vrstva nedrží přilnavost','erste schicht haftet nicht haftung']],
 [['hotend-thermistor','chamber-thermistor','heatsink-ntc'],['温度センサー サーミスタ','temperature sensor thermistor ntc','teplotní čidlo termistor','temperaturfühler temperatursensor thermistor']]
];
function normalize(value){
 return String(value??'').normalize('NFKC').toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/[-_/.,:]+/g,' ').replace(/\s+/g,' ').trim();
}
export function taskIndex(tasks,categories,symptoms,lang){
 const l=Math.max(0,locales.indexOf(lang)),words=new Map(tasks.map(t=>[t.id,[]]));
 const add=(id,value)=>{if(value)words.get(id)?.push(value);};
 for(const node of Object.values(DIAGNOSTIC_NODES)){
  const ids=new Set([...(node.tasks??[]),node.inspection?.task]);
  for(const id of ids)add(id,node.title?.[l]);
  for(const choice of node.choices??[]){
   const child=DIAGNOSTIC_NODES[choice.next];
   for(const id of child?.tasks??[])add(id,choice.title?.[l]);
  }
 }
 for(const [ids,terms]of aliases)for(const id of ids)add(id,terms[l]);
 for(const s of symptoms)add('clog',s.title[l]);
 return tasks.map(task=>{
  const variant=Z_MOTOR_CHOICES.find(v=>v.id===task.id);
  const title=task.title[l],part=variant?.label[l];
  return {id:task.id,title,part,category:task.category,fields:[
   normalize([title,part,task.id].filter(Boolean).join(' ')),normalize(words.get(task.id).join(' ')),
   normalize(categories[task.category]?.[l]),normalize(task.steps.map(s=>s.title[l]).join(' '))
  ]};
 });
}
export function matches(index,query,category=''){
 const tokens=normalize(query).split(' ').filter(Boolean);
 return index.filter(row=>category===''||String(row.category)===category).map(row=>{
  const ranks=tokens.map(token=>row.fields.findIndex(field=>field.includes(token)));
  return {row,score:ranks.includes(-1)?-1:ranks.reduce((n,r)=>n+[10,6,3,1][r],0)};
 }).filter(v=>v.score>=0).sort((a,b)=>b.score-a.score).map(v=>v.row);
}

export function createTaskFinder({dialog,triggers,tasks,categories,symptoms,language,current}){
 const el=sel=>dialog.querySelector(sel),input=el('input'),group=el('select'),results=el('[data-find-results]'),status=el('[role=status]'),reset=el('[data-find-clear]');
 let index=[],locale,opener;
 const word=k=>copy[k][Math.max(0,locales.indexOf(locale))];
 function show(){
  const browsing=input.value.trim()!==''||group.value!=='';
  const rows=browsing?matches(index,input.value,group.value):[];
  status.textContent=browsing?(rows.length?word('count')+rows.length:word('none')):'';
  reset.hidden=!browsing;results.replaceChildren();
  if(!browsing)return;
  for(const row of rows){
   const button=document.createElement('button');button.type='button';button.dataset.serviceTask=row.id;
   button.textContent=row.title;
   if(row.part&&!row.title.includes(row.part)){const detail=document.createElement('small');detail.textContent=row.part;button.append(detail);}
   if(row.id===current())button.setAttribute('aria-current','page');
   results.append(button);
  }
 }
 function refresh(){
  locale=language();const l=Math.max(0,locales.indexOf(locale));
  for(const button of triggers){button.textContent=word('open');button.hidden=false;button.closest('.task-picker')?.classList.add('finder-ready');}
  for(const label of dialog.querySelectorAll('[data-find-label]'))label.textContent=word(label.dataset.findLabel);
  input.placeholder=word('hint');group.replaceChildren(new Option(word('all'),''));
  categories.forEach((category,i)=>group.add(new Option(category[l],String(i))));
  index=taskIndex(tasks,categories,symptoms,locale);show();
 }
 for(const trigger of triggers)trigger.addEventListener('click',()=>{
  opener=trigger;input.value='';group.value='';show();dialog.showModal();input.focus();
 });
 input.addEventListener('input',show);group.addEventListener('change',show);
 reset.addEventListener('click',()=>{input.value='';group.value='';show();input.focus();});
 el('[data-find-close]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
 results.addEventListener('click',e=>{if(e.target.closest('[data-service-task]'))dialog.close();});
 input.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229)return;
  const first=results.querySelector('button');if(!first)return;
  if(e.key==='ArrowDown'){e.preventDefault();first.focus();}
  if(e.key==='Enter'){e.preventDefault();first.click();}
 });
 results.addEventListener('keydown',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(e.key==='ArrowDown'){e.preventDefault();b.nextElementSibling?.focus();}
  if(e.key==='ArrowUp'){e.preventDefault();(b.previousElementSibling??input).focus();}
 });
 return {refresh(){if(locale!==language())refresh();}};
}

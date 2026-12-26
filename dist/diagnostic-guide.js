import {diagnosticNodes,DIAGNOSTIC_SOURCES,diagnosticTransition}from './maintenance-diagnostics.js?v=20261113-115';
import {JAPANESE_SOURCE_TITLES}from './diagnostic-ja.js?v=20261113-115';
import {ALERT_COPY} from './maintenance-alert-data.js?v=20261113-127';
const l=s=>s.split('|'),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const UI={title:l('症状から確認する|Find checks by symptom|Kontrola podle příznaku|Problem eingrenzen'),back:l('回答を戻す|Previous answer|Předchozí odpověď|Vorherige Antwort'),reset:l('症状を選び直す|Choose another symptom|Vybrat jiný příznak|Anderes Symptom wählen'),inspect:l('確認箇所を3Dで見る|Inspect this area in 3D|Prohlédnout místo ve 3D|Prüfstelle in 3D ansehen'),tasks:l('対応する作業|Related procedures|Související postupy|Passende Verfahren'),source:l('公式の確認手順|Official inspection instructions|Oficiální postup kontroly|Offizielle Prüfanleitung'),path:l('これまでの確認|Your inspection path|Dosavadní kontrola|Bisheriger Prüfweg'),resume:l('確認の続きを開く|Continue inspection|Pokračovat v kontrole|Prüfung fortsetzen')};
UI.observations=l('利用者の報告（公式手順ではありません）|User reports (not official instructions)|Hlášení uživatelů (nejde o oficiální postupy)|Nutzerberichte (keine offiziellen Anleitungen)');
const sourceLabels={
 selftest:l('セルフテストの失敗|Failed selftest|Neúspěšný selftest|Fehlgeschlagener Selbsttest'),
 shifting:l('レイヤーずれ|Layer shifting|Posun vrstev|Schichtversatz'),
 uneven:l('ベッドの不均一 #31111|Uneven bed #31111|Nerovná podložka #31111|Unebenes Heizbett #31111'),
 cleaning:l('ノズル清掃失敗 #31834|Nozzle cleaning failed #31834|Neúspěšné čištění trysky #31834|Düsenreinigung fehlgeschlagen #31834'),
 printFan:l('プリントファン #31816|Print fan error #31816|Chyba tiskového ventilátoru #31816|Drucklüfterfehler #31816'),
 hotendMin:l('ホットエンド最低温度 #31208|Hotend minimum temperature #31208|Minimální teplota hotendu #31208|Hotend-Mindesttemperatur #31208'),
 runaway:l('熱暴走 #31204|Hotend thermal runaway #31204|Nekontrolovaný ohřev hotendu #31204|Thermisches Durchgehen des Hotends #31204'),
 bedTemp:l('ベッド温度不一致 #31209|Heatbed temperature mismatch #31209|Nesoulad teploty podložky #31209|Heizbetttemperatur weicht ab #31209'),
 overcurrent:l('ベッド過電流 #31309|Heatbed port overcurrent #31309|Nadproud na výstupu podložky #31309|Überstrom am Heizbettanschluss #31309'),
 chamberLow:l('チャンバー昇温失敗 #31259|Chamber temperature not reached #31259|Komora nedosáhla požadované teploty #31259|Kammertemperatur nicht erreicht #31259'),
 chamberHigh:l('チャンバー危険温度 #31261|Critical chamber temperature #31261|Kritická teplota komory #31261|Kritische Kammertemperatur #31261'),
 errors:l('CORE One エラー一覧|CORE One error codes|Chybové kódy CORE One|Fehlercodes des CORE One'),
 seating:l('ホットエンドの挿入位置|Hotend seating position|Poloha usazení hotendu|Einbaulage des Hotends'),
 hotendAssembly:l('ホットエンド一式の交換|Replace the hotend assembly|Výměna sestavy hotendu|Hotend-Baugruppe austauschen'),
 sheet:l('スチールシートの手入れ|Steel sheet care|Péče o tiskové pláty|Pflege der Druckbleche'),
 nozzleTypes:l('ノズルの種類と適合|Nextruder nozzle compatibility|Kompatibilita trysek Nextruderu|Düsenkompatibilität beim Nextruder'),
 heatsinkNtc:l('ヒートシンクNTCの交換|Replace the heatsink NTC|Výměna NTC termistoru chladiče|NTC am Kühlkörper austauschen'),
 firmwareUpdate:l('ファームウェア更新|Update firmware|Aktualizace firmwaru|Firmware aktualisieren'),
 firmwareReflash:l('ファームウェアの書き直し|Reflash or downgrade firmware|Přehrání firmwaru nebo návrat ke starší verzi|Firmware erneut oder in einer älteren Version installieren'),
 clog:l('ノズル・通路の詰まり|Clogged nozzle and filament path|Ucpaná tryska a dráha filamentu|Verstopfte Düse und Filamentweg'),
 obstruction:l('ロード障害 #31119|Loading obstruction #31119|Překážka při zavádění #31119|Hindernis beim Laden #31119'),
 stuck:l('フィラメント詰まり #31101|Stuck filament #31101|Zaseknutý filament #31101|Feststeckendes Filament #31101'),
 sensor:l('内部センサー|Nextruder filament sensor|Senzor filamentu Nextruderu|Filamentsensor des Nextruders'),
 care:l('定期メンテナンス|Regular printer maintenance|Pravidelná údržba tiskárny|Regelmäßige Druckerwartung'),
 cold:l('自動コールドプル|Automatic cold pull|Automatický cold pull|Automatischer Cold Pull'),
 belts:l('ベルト調整|Adjust belt tension|Nastavení napnutí řemenů|Riemenspannung einstellen'),
 support:l('Prusaサポート|Contact Prusa Support|Kontaktovat podporu Prusa|Prusa-Support kontaktieren'),
 nozzleMethods:l('ノズル交換方法|Nozzle replacement methods|Způsoby výměny trysky|Verfahren zum Düsenwechsel'),
 chamberFanReplacement:l('チャンバーファン交換|Replace the chamber fan|Výměna ventilátoru komory|Kammerlüfter austauschen'),
 clogNeedle:l('清掃針の手順|Cleaning needle procedure|Postup s čisticí jehlou|Verfahren mit Reinigungsnadel'),
 motorCheck:l('モーターと詰まりの確認|Check the motor and filament blockage|Kontrola motoru a ucpání dráhy filamentu|Motor und Filamentstau prüfen'),
 manualColdPull:l('手動コールドプル|Manual cold pull|Ruční cold pull|Manueller Cold Pull')
};
export function createDiagnosticGuide({dialog,body,title,language,tasks,onInspect,onTask,onAlert=()=>{}}){
 let history=['start'];
 const text=a=>typeof a==='string'?a:a[({ja:0,en:1,cs:2,de:3})[language()]??0];
 function render(focus=false){
  if(dialog.dataset.mode!=='diagnostics')return;
  const nodes=diagnosticNodes(language());if(history.some(id=>!nodes[id]))history=['start'];
  const id=history.at(-1),node=nodes[id];title.textContent=text(UI.title);
  // Replacing an answer must not anchor the new question to a removed button.
  // Otherwise a later layout pass can scroll the outer dialog past its header.
  dialog.style.overflowAnchor='none';body.style.overflowAnchor='none';
  body.innerHTML=`<div class="diagnostic-guide" data-diagnostic-node="${id}"><nav class="diagnostic-trail" aria-label="${esc(text(UI.path))}">${history.length>1?`<button data-diagnostic-back>← ${esc(text(UI.back))}</button><button data-diagnostic-reset>${esc(text(UI.reset))}</button>`:''}</nav><p class="diagnostic-context">CORE One / CORE One+</p><h2 tabindex="-1">${esc(text(node.title))}</h2><p class="diagnostic-body">${esc(text(node.body))}</p>${id==='start'?`<button type="button" data-diagnostic-alerts>${esc(text(ALERT_COPY.symptom))} →</button>`:''}${node.inspection?`<button class="diagnostic-inspect" data-diagnostic-inspect>${esc(text(UI.inspect))} ↗</button>`:''}${node.tasks?.length?`<section class="diagnostic-procedures"><h3>${esc(text(UI.tasks))}</h3>${node.tasks.map(id=>`<button data-diagnostic-task="${id}">${esc(text(tasks.find(t=>t.id===id).title))} →</button>`).join('')}</section>`:''}${node.choices?.length?`<div class="diagnostic-answers">${node.choices.map((c,i)=>`<button data-diagnostic-answer="${i}"><span>${esc(text(c.title))}</span><span aria-hidden="true">→</span></button>`).join('')}</div>`:''}${node.sources?.length?`<nav class="diagnostic-sources" aria-label="${esc(text(UI.source))}">${node.sources.map(id=>`<a href="${DIAGNOSTIC_SOURCES[id]}" target="_blank" rel="noopener">${esc((language()==='ja'&&JAPANESE_SOURCE_TITLES[id])||(sourceLabels[id]?text(sourceLabels[id]):text(UI.source)))} ↗</a>`).join('')}</nav>`:''}</div>`;
  if(node.observations?.length){
   const details=document.createElement('details');details.className='diagnostic-sources';details.dataset.diagnosticObservations='';
   const summary=document.createElement('summary');summary.textContent=text(UI.observations);summary.style.cssText='min-height:44px;align-content:center;cursor:pointer';details.append(summary);
   for(const observation of node.observations){
    const paragraph=document.createElement('p');paragraph.className='diagnostic-body';paragraph.textContent=text(observation.body);
    const link=document.createElement('a');link.href=observation.url;link.target='_blank';link.rel='noopener';link.textContent=text(observation.title)+' ↗';
    details.append(paragraph,link);
   }
   body.querySelector('.diagnostic-guide').append(details);
  }
  if(focus){dialog.scrollTop=0;body.scrollTop=0;body.querySelector('h2').focus({preventScroll:true});}
 }
 body.addEventListener('click',e=>{
  if(dialog.dataset.mode!=='diagnostics')return;
  const button=e.target.closest('button');if(!button)return;
  if(button.hasAttribute('data-diagnostic-alerts')){onAlert('picker');return;}
  const nodes=diagnosticNodes(language()),node=nodes[history.at(-1)];if(!node){history=['start'];render(true);return;}
  if(button.hasAttribute('data-diagnostic-answer')){const c=node.choices?.[Number(button.dataset.diagnosticAnswer)];if(c)history=diagnosticTransition(history,c.next,nodes);render(true);}
  else if(button.hasAttribute('data-diagnostic-back')){if(history.length>1)history=history.slice(0,-1);render(true);}
  else if(button.hasAttribute('data-diagnostic-reset')){history=['start'];render(true);}
  else if(button.hasAttribute('data-diagnostic-inspect')&&node.inspection){dialog.close();onInspect(node.inspection);}
  else if(button.dataset.diagnosticTask&&node.tasks?.includes(button.dataset.diagnosticTask)){dialog.close();onTask(button.dataset.diagnosticTask,node.taskSteps?.[button.dataset.diagnosticTask]??0);}
 });
 return {open(){dialog.dataset.mode='diagnostics';render();if(!dialog.open)dialog.showModal();dialog.scrollTop=0;body.scrollTop=0;body.querySelector('h2').focus({preventScroll:true});},render:()=>render(),get current(){return history.at(-1);},get depth(){return history.length;},label:()=>text(history.length>1?UI.resume:UI.title)};
}

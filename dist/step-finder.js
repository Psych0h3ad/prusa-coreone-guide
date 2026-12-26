// SPDX-License-Identifier: MIT
const words = {
  ja: {find:'工程を検索', hint:'部品名・手順番号', motion:'3D動作あり', clear:'検索を消去', empty:'該当する工程はありません。', more:'さらに表示', count:n=>n+'件', complete:'確認済み'},
  en: {find:'Find a step', hint:'Part or step number', motion:'With 3D motion', clear:'Clear search', empty:'No matching steps.', more:'Show more', count:n=>n+(n===1?' result':' results'), complete:'Completed'},
  cs: {find:'Vyhledat krok', hint:'Díl nebo číslo kroku', motion:'S 3D animací', clear:'Vymazat hledání', empty:'Žádné odpovídající kroky.', more:'Zobrazit další', count:n=>'Výsledky: '+n, complete:'Hotovo'},
  de: {find:'Schritt suchen', hint:'Bauteil oder Schrittnummer', motion:'Mit 3D-Animation', clear:'Suche löschen', empty:'Keine passenden Schritte.', more:'Mehr anzeigen', count:n=>n+' Treffer', complete:'Erledigt'}
};
const fragmentMessages={
  ja:['公式ガイドのリンクを照合するための一覧を読み込めませんでした。','再読み込み'],
  en:['Could not load the index for official guide links.','Retry'],
  cs:['Nepodařilo se načíst seznam odkazů na oficiální příručku.','Zkusit znovu'],
  de:['Der Index für Links zur offiziellen Anleitung konnte nicht geladen werden.','Erneut versuchen']
};
const pageSize = 16;
function normalize(value) {
  return String(value??'').normalize('NFKC').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').normalize('NFC')
    .replace(/[ァ-ヶ]/g, ch=>String.fromCharCode(ch.charCodeAt(0)-96))
    // A bag may say M2.5 × 10 while the translated guide uses M2,5x10.
    .replace(/(m\d+(?:[.,]\d+)?)\s*[×x✕]\s*(\d+(?:[.,]\d+)?)(?:\s*mm\b)?/g,
      (_,diameter,length)=>diameter.replace(',','.')+'x'+length.replace(',','.'))
    .replace(/\s+/g,' ').trim();
}
const metricSize = /m\d+(?:\.\d+)?x\d+(?:\.\d+)?$/;
function termIndex(field, query) {
  let at=field.indexOf(query);
  if(at<0||!metricSize.test(query))return at;
  // A complete dimension must not match a longer or decimal size.
  // A head/finish suffix such as M3x8rT is still the same dimension.
  while(at>=0&&/^[.,]?\d/.test(field.slice(at+query.length)))at=field.indexOf(query,at+1);
  return at;
}
// Keep the same spelling and dimension rules without parsing part codes as steps.
export function partFilter(text) {
  const query=normalize(text);
  if(!query)return ()=>true;
  // A parts bag may list the size before or after the name printed in the guide.
  const terms=query.split(' ');
  // Treat a whole cable-tie name on the bag as one part, not each word as a synonym.
  // Other terms (including screw sizes) must still match this same label.
  const padded=' '+query+' ',tie=cableTieTerms.find(name=>padded.includes(' '+name+' '));
  const rest=tie?padded.replace(' '+tie+' ',' ').trim().split(' ').filter(Boolean):null;
  return field=>{
    const label=normalize(field),found=term=>termIndex(label,term)>=0;
    return terms.every(found)||(rest!==null&&rest.every(found)&&cableTieTerms.some(name=>label.includes(name)));
  };
}
const aliases = [
  ['結束バンド','タイラップ','インシュロック','ケーブルタイ','zip tie','zip ties','zip-tie','zip-ties','cable tie','cable ties','cable-tie','cable-ties'],
  ['プーリ','プーリー','pulley'],
  ['ロックナット','ナイロンナット','M3nN','nyloc'],
  ['ベアリング','リニアベアリング','bearing'],
  ['アイドラ','アイドラー','idler'],
  ['ホットエンド','hotend','hot end'],
  ['フィラメントセンサ','フィラメントセンサー','filament sensor'],
  ['ヒートベッド','ヒートベット','heatbed','heat bed']
].map(group=>group.map(normalize));
const termOptions=term=>aliases.find(group=>group.includes(term))??[term];
const cableTieTerms=termOptions('zip tie');
// Preserve ordinary all-word matching, but also recognize known phrases next
// to other criteria, e.g. an English bag label plus a screw size in Japanese.
const aliasPhrases=aliases.flatMap(group=>group.filter(alias=>alias.includes(' '))
  .map(alias=>({tokens:alias.split(' '),group}))).sort((a,b)=>b.tokens.length-a.tokens.length);
function searchTerms(query) {
  if(aliases.some(group=>group.includes(query)))return [termOptions(query)];
  const tokens=query.split(' ').filter(Boolean),terms=tokens.map(termOptions);
  for(let i=0;i<tokens.length;i++){
    const phrase=aliasPhrases.find(p=>p.tokens.every((word,j)=>word===tokens[i+j]));
    if(!phrase)continue;
    // (a OR phrase) AND (b OR phrase) preserves a AND b in distinct fields.
    for(let j=0;j<phrase.tokens.length;j++)terms[i+j]=[...terms[i+j],...phrase.group];
    i+=phrase.tokens.length-1;
  }
  return terms;
}
const guidePath = /^\/(?:[a-z]{2}\/)?guide\/[^/]+_(\d+)\/?$/i;
function sourceGuide(url) {
  try {
    const link=new URL(url);
    if(link.host==='help.prusa3d.com'&&!link.username&&!link.password)
      return link.pathname.match(guidePath)?.[1];
  }catch{}
}
// Only a complete reference has numeric-navigation semantics; ordinary part names stay searchable.
const chapterReferences = [
  /^(\d+)[.\-:/](\d+)$/,
  /^第?\s*(\d+)\s*章(?:\s*[,、:]?\s*第?\s*(?:手順|すてっぷ|step)?\s*(\d+)(?:番|手順)?)?$/,
  /^chapter\s+(\d+)(?:(?:\s+|\s*[:,]\s*)step\s+(\d+))?$/,
  /^kapitel\s+(\d+)(?:(?:\s+|\s*[:,]\s*)schritt\s+(\d+))?$/,
  /^kapitola\s+(\d+)(?:(?:\s+|\s*[:,]\s*)krok\s+(\d+))?$/
];
function simulatorPage(link) {
  if(!/\/(?:index|original|gen2)\.html$/.test(link.pathname))return false;
  const directory=new URL('./',link).href;
  return directory==='https://psych0h3ad.github.io/prusa-coreone-guide/'||
    directory==='https://prusa-assembly-lab.psych0h3ad.chatgpt.site/'||
    (!!globalThis.location&&directory===new URL('./',location.href).href);
}
function termsOf(query,raw) {
  if(/^https?:\/\//i.test(raw)){
    try {
      const link=new URL(raw),guide=sourceGuide(link);
      const params=link.searchParams.getAll('step'),step=params.length===1&&/^\d+$/.test(params[0])?params[0]:null;
      const fragment=link.hash.match(/^#(\d+)\/?$/)?.[1];
      if(guide){
        if(!link.hash&&!params.length)return {chapterGuide:guide};
        if(fragment&&(!params.length||step===fragment))return {id:fragment,guide};
        if(!link.hash&&step)return {id:step,guide};
      }else if(!link.username&&!link.password&&simulatorPage(link)&&step&&!link.hash)return {id:step};
    }catch{}
    // A foreign page or a malformed reference is not a bare step number.
    return {invalidLink:true};
  }
  for(const pattern of chapterReferences){
    const ref=pattern.exec(query);
    if(!ref)continue;
    const [,chapter,step]=ref;
    return {chapter:Number(chapter),step:step===undefined?null:Number(step)};
  }
  const fragment=query.match(/^#?(\d{6,})$/)??query.match(/^#(\d+)$/);
  if(fragment)return {id:fragment[1]};
  return {terms:searchTerms(query)};
}
export function matchSteps(rows, text, animated=false) {
  const query=normalize(text);
  return ranked(rows,query,termsOf(query,String(text??'').trim()),animated);
}
function ranked(rows,query,criteria,animated,localized) {
  if(criteria.invalidLink)return [];
  const found=[];
  for(const row of rows) {
    if(animated&&!row.motion)continue;
    if(criteria.chapterGuide!==undefined){
      if(row.guides?.includes(criteria.chapterGuide))found.push({row,score:0});
      continue;
    }
    if(criteria.chapter!==undefined){
      if(row.chapter!==criteria.chapter||criteria.step!==null&&row.ordinal!==criteria.step)continue;
      found.push({row,score:0});continue;
    }
    if(criteria.id!==undefined||query&&query===String(row.id)){
      const id=criteria.id??query;
      if(criteria.guide&&!row.guides?.includes(criteria.guide))continue;
      if(String(row.id)===id||row.sourceIds?.includes(id)||localized?.[row.id]?.some(alias=>String(alias)===id))
        found.push({row,score:0});
      continue;
    }
    let score=0,hit='';
    for(const options of criteria.terms){
      const field=row.fields.findIndex(f=>options.some(q=>termIndex(f,q)>=0));
      if(field===-1){score=-1;break;}
      score+=field;
      if(field>0&&!hit){
        const detail=row.details.find(([value])=>options.some(q=>termIndex(value,q)>=0));
        hit=detail?.[1]??'';
        if(hit.length>110){
          const index=options.map(q=>termIndex(detail[0],q)).find(at=>at>=0)??0;
          const start=Math.max(0,index-22);
          hit=(start?'…':'')+hit.slice(start,start+100)+(start+100<hit.length?'…':'');
        }
      }
    }
    if(score>=0)found.push({row,score,hit});
  }
  return found.sort((a,b)=>a.score-b.score||a.row.index-b.row.index);
}
function node(tag,cls,text){
  const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;
}
function button(cls,text){
  const el=node('button',cls,text);el.type='button';return el;
}
function completionMark(label){
  const check=node('span','step-find-check','✓');
  check.setAttribute('role','img');check.setAttribute('aria-label',label);
  return check;
}
const copyFor=lang=>words[lang]??words.en;
// First canonical step identifies the two classic books that own this table.
const classicFirstStep={build:982324,upgrade:1014808};
let fragmentTable,fragmentRequest;
function loadFragments(retry=false) {
  if(!fragmentRequest){
    const url=new URL('./classic-step-fragments-97de20633496.json',import.meta.url);
    fragmentRequest=fetch(url,{mode:'same-origin',cache:retry?'reload':'force-cache'}).then(async response=>{
      if(!response.ok)throw Error(String(response.status));
      const table=await response.json();
      if(!table?.build||!table.upgrade)throw Error('Missing step fragment index');
      fragmentTable=table;
    }).finally(()=>{fragmentRequest=undefined;});
  }
  return fragmentRequest;
}
export function createStepFinder({getContext,readDone,progressKey,select,openChapters,isCompact}) {
  let lastKey,index,sidebar,picker,refreshBrowse;
  function syncMark(item,checked,label){
    const mark=item.querySelector('.step-find-check');
    if(checked&&!mark)item.append(completionMark(label));
    if(!checked)mark?.remove();
  }
  function pickStep(event, dialog, index) {
    const readingByKey = event.detail === 0 && !event.pointerType && isCompact() &&
      document.getElementById('workspace')?.dataset.mobileView === 'guide';
    dialog.close();
    select(index);
    // A keyboard choice in the chapter picker is a navigation, not a dismissal.
    // Read from the destination instead of leaving focus on the toolbar opener.
    if (readingByKey && !document.querySelector('dialog[open]')) {
      const heading = document.querySelector('#instructions h2');
      if (heading?.getClientRects().length && !heading.closest('[inert]')) {
        heading.tabIndex = -1;
        heading.classList.add('step-focus-fallback');
        heading.focus({preventScroll:true});
      }
    }
  }
  function indexed(context) {
    const key=[context.book,context.variant,context.lang,context.flow];
    if(lastKey&&key.every((k,i)=>k===lastKey[i]))return index;
    index=[];
    for(let i=0;i<context.book.steps.length;i++){
      if(!context.applicable(i))continue;
      const s=context.project(context.book.steps[i]),title=s.title,chapter=context.book.chapters[s.chapter];
      const supplies=(s.supplies??[]).map(a=>typeof a==='string'?a:a.name).filter(Boolean);
      const actors=context.actors(s);
      const partNames=[...new Set([...actors.map(a=>a.label),...context.partNames(s)].filter(x=>typeof x==='string'&&x.trim()))];
      const instructions=(s.primaryInstructions??[]).map(line=>typeof line==='string'?line:line.text);
      const details=[...supplies,...partNames,...(s.tools??[]),...instructions,s.authored?.instruction?.text,s.communityReading?.instruction,s.description].filter(x=>typeof x==='string'&&x.trim())
        .map(text=>[normalize(text),text]);
      const sources=[s.source,s.authored?.primary?.url].filter(Boolean);
      const sourceIds=sources.map(url=>url.match(/#(\d+)\/?$/)?.[1]).filter(Boolean);
      const guides=sources.map(sourceGuide).filter(Boolean);
      index.push({index:i,id:s.officialId,sourceIds,guides,chapter:s.chapter+1,ordinal:s.officialStep,title,chapterTitle:chapter,
        motion:actors.length>0,details,fields:[normalize(title),normalize(supplies.join(' ')),normalize(partNames.join(' ')),normalize(chapter),details.map(x=>x[0]).join(' ')]});
    }
    lastKey=key;return index;
  }
  function control(host,view) {
    const isPicker=view==='picker';
    const root=node('section','step-find step-find--'+view);root.dataset.noTranslate='';root.setAttribute('role','search');
    const bar=node('div','step-find-bar'),search=node('input');
    search.type='search';search.autocomplete='off';search.enterKeyHint='search';search.spellcheck=false;
    const lens=node('span','step-find-lens');lens.setAttribute('aria-hidden','true');
    const clear=button('step-find-clear','×');
    bar.append(lens,search,clear);
    const options=node('div','step-find-options'),motion=button('step-find-motion'),count=node('span','step-find-count');
    motion.setAttribute('aria-pressed','false');count.setAttribute('role','status');options.append(motion,count);
    const results=node('div','step-find-results');
    results.id='step-find-results-'+view;
    search.setAttribute('aria-controls',results.id);search.setAttribute('aria-keyshortcuts','/');
    motion.setAttribute('aria-controls',results.id);
    const retry=button('step-find-more');retry.dataset.findRetry='';retry.hidden=true;
    root.append(bar,options,results,retry);host.before(root);
    let language,flow,limit=pageSize,motionOnly=false,revision=0;
    function update(loadState='auto') {
      const ticket=++revision;
      const ctx=getContext(),w=copyFor(ctx.lang),q=search.value.trim(),filtering=!!q||motionOnly;
      language=ctx.lang;flow=ctx.flow;root.setAttribute('aria-label',w.find);search.setAttribute('aria-label',w.find);search.placeholder=w.hint;
      clear.setAttribute('aria-label',w.clear);clear.hidden=!search.value;
      motion.textContent=w.motion;motion.setAttribute('aria-pressed',String(motionOnly));
      root.classList.toggle('step-find-active',filtering);
      const normal=isPicker?root.parentElement.querySelectorAll(':scope > .chapter-menu-actions, .chapter-settings, #chapter-menu'):[host];
      for(const el of normal)el.hidden=filtering;
      results.hidden=!filtering;options.hidden=!isPicker&&!filtering&&!root.contains(document.activeElement);
      if(!filtering){count.textContent='';retry.hidden=true;results.replaceChildren();return;}
      const rows=indexed(ctx),query=normalize(q),criteria=termsOf(query,q);
      const classic=criteria.guide&&ctx.book.steps[0]?.officialId===classicFirstStep[ctx.flow];
      const matches=ranked(rows,query,criteria,motionOnly,classic?fragmentTable?.[ctx.flow]:undefined);
      if(classic&&!fragmentTable&&!matches.length&&rows.some(row=>row.guides.includes(criteria.guide))
        &&!rows.some(row=>String(row.id)===criteria.id||row.sourceIds.includes(criteria.id))){
        const [failed,label]=fragmentMessages[ctx.lang]??fragmentMessages.en;
        retry.textContent=label;
        if(loadState==='failed'){
          const message=node('p','step-find-empty',failed);message.setAttribute('role','status');
          count.textContent='';results.replaceChildren(message);
          retry.hidden=false;retry.removeAttribute('aria-disabled');return;
        }
        const reloading=loadState==='retry';
        if(!reloading)retry.hidden=true;
        retry.setAttribute('aria-disabled','true');
        count.textContent='…';results.replaceChildren();
        const refresh=state=>{
          if(ticket===revision&&root.isConnected&&(!isPicker||root.closest('dialog')?.open))update(state);
        };
        loadFragments(reloading).then(()=>refresh('loaded'),()=>refresh('failed'));
        return;
      }
      const restore=loadState==='loaded'&&document.activeElement===retry;
      retry.hidden=true;
      count.textContent=w.count(matches.length);
      const fragment=document.createDocumentFragment();
      const done=new Set(readDone());
      for(const {row,hit} of matches.slice(0,limit)){
        const item=button('step-find-result');item.dataset.findIndex=row.index;
        const number=node('span','step-find-number',row.chapter+'.'+row.ordinal);
        const body=node('span','step-find-body');body.append(node('span','step-find-title',row.title));
        if(hit)body.append(node('small','step-find-hit',hit));
        if(ctx.currentIndex===row.index)item.setAttribute('aria-current','step');
        item.append(number,body);
        if(done.has(row.index))item.append(completionMark(w.complete));
        fragment.append(item);
      }
      if(!matches.length)fragment.append(node('p','step-find-empty',w.empty));
      if(matches.length>limit){const more=button('step-find-more',w.more);more.dataset.findMore='';fragment.append(more);}
      results.replaceChildren(fragment);
      if(restore)(results.querySelector('[data-find-index]')??search).focus();
    }
    retry.addEventListener('click',()=>{
      if(!retry.hidden&&retry.getAttribute('aria-disabled')!=='true')update('retry');
    });
    // A changed query starts at its best match, unlike paging or a progress refresh.
    const filter=()=>{limit=pageSize;results.scrollTop=0;update();};
    const reset=()=>{search.value='';motionOnly=false;filter();};
    search.addEventListener('input',filter);
    search.addEventListener('focus',()=>{options.hidden=false;});
    // Compact layout hides the sidebar. Keep the active search in the picker
    // so the next arrow edits the query instead of moving the guide.
    if(!isPicker)root.addEventListener('focusout',e=>{
      if(root.contains(e.relatedTarget))return;
      if(!search.value.trim()&&!motionOnly)options.hidden=true;
      if(e.relatedTarget||!isCompact()||!root.isConnected||root.closest('[inert]')||document.querySelector('dialog[open]'))return;
      const target=e.target;
      const selector=target===motion?'.step-find-motion':target===clear?'.step-find-clear':
        target.hasAttribute('data-find-more')?'[data-find-more]':
        target.hasAttribute('data-find-index')?'[data-find-index="'+target.dataset.findIndex+'"]':'input';
      openChapters();
      picker.resume({search,motionOnly,limit,selector});
      reset();
    });
    function resume(from){
      search.value=from.search.value;motionOnly=from.motionOnly;limit=from.limit;
      update();
      search.setSelectionRange(from.search.selectionStart,from.search.selectionEnd,from.search.selectionDirection);
      (root.querySelector(from.selector)??search).focus();
    }
    clear.addEventListener('click',()=>{search.value='';search.focus();filter();});
    motion.addEventListener('click',()=>{motionOnly=!motionOnly;filter();});
    results.addEventListener('click',e=>{
      const more=e.target.closest('[data-find-more]');
      if(more){const first=limit;limit+=pageSize;update();results.querySelectorAll('[data-find-index]')[first]?.focus();return;}
      const item=e.target.closest('[data-find-index]');if(!item)return;
      const i=Number(item.dataset.findIndex);if(!getContext().applicable(i))return;
      if(isPicker){pickStep(e,root.closest('dialog'),i);return;}
      reset();select(i);
      host.querySelector('[aria-current="step"]')?.focus({preventScroll:true});
    });
    root.addEventListener('keydown',e=>{
      if(e.defaultPrevented)return;
      // The guide's document-level arrows must not advance a step during search.
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.stopPropagation();return;}
      if(e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
      if(e.key==='Escape'&&(search.value||motionOnly)){e.preventDefault();e.stopPropagation();reset();search.focus();return;}
      if(e.key==='Enter'&&e.target===search){
        const first=results.querySelector('[data-find-index]');
        if(first){e.preventDefault();first.click();}
        return;
      }
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||!results.childElementCount)return;
      const item=e.target.closest('[data-find-index],[data-find-more]');
      let target;
      if(e.key==='ArrowDown')target=item?(item.nextElementSibling??item):results.firstElementChild;
      if(e.key==='ArrowUp'&&item)target=item.previousElementSibling??search;
      if(e.key==='Home'&&item)target=results.firstElementChild;
      if(e.key==='End'&&item)target=results.lastElementChild;
      if(target===search||target?.matches('button')){
        e.preventDefault();e.stopPropagation();target.focus();
      }
    });
    update();
    function refresh(){
      const ctx=getContext();
      if(ctx.lang===language){update();return;}
      if(ctx.flow!==flow){reset();return;}
      // A translation can finish after the reader has already started a search.
      // Keep its filters/page, and only replace focus when its own row is rebuilt.
      const active=document.activeElement,wasRetry=active===retry;
      const selected=results.contains(active)?active.closest('[data-find-index],[data-find-more]'):null;
      update();
      if(selected){
        const selector=selected.hasAttribute('data-find-more')?'[data-find-more]':
          '[data-find-index="'+selected.dataset.findIndex+'"]';
        (results.querySelector(selector)??search).focus();
      }else if(wasRetry&&retry.hidden)search.focus();
    }
    return {root,search,reset,resume,refresh};
  }
  function browse(menu) {
    const ctx=getContext(),w=copyFor(ctx.lang),groups=ctx.book.chapters.map(()=>[]);
    ctx.book.steps.forEach((s,i)=>{if(ctx.applicable(i))groups[s.chapter].push([s,i]);});
    const chapterOf=ctx.book.steps[ctx.currentIndex].chapter;
    let done=new Set(readDone());
    const updates=[];
    groups.forEach((group,ch)=>{
      if(!group.length)return;
      const details=node('details'),summary=node('summary');details.open=ch===chapterOf;
      const count=()=>w.complete+' '+group.filter(([,i])=>done.has(i)).length+' / '+group.length;
      const tally=node('small','',count());
      summary.append(node('span','',String(ch+1)+'. '),node('span','',ctx.book.chapters[ch]),tally);
      updates.push(()=>{
        tally.textContent=count();
        for(const item of details.querySelectorAll('[data-step]')){
          const checked=done.has(Number(item.dataset.step));
          item.querySelector('.step-status').classList.toggle('done',checked);
          syncMark(item,checked,w.complete);
        }
      });
      details.append(summary);let populated=false;
      function fill(){
        if(!details.open||populated)return;populated=true;
        const fragment=document.createDocumentFragment();
        for(const [s,i] of group){
          const item=button('');item.dataset.step=i;
          if(i===ctx.currentIndex)item.setAttribute('aria-current','step');
          const checked=done.has(i);
          item.append(node('span','step-status'+(checked?' done':''),s.officialStep),node('span','',ctx.project(s).title));
          if(checked)item.append(completionMark(w.complete));
          fragment.append(item);
        }
        details.append(fragment);
      }
      details.addEventListener('toggle',fill);fill();menu.append(details);
    });
    return incoming=>{done=incoming;for(const update of updates)update();};
  }
  // Peer edits update only the checkmarks: keep the focused result, scroll,
  // open chapter and guide cursor exactly where the reader left them.
  window.addEventListener('storage',event=>{
    if(event.storageArea!==window.localStorage||(event.key!==progressKey&&event.key!==null))return;
    const activePicker=picker?.root.closest('dialog[open]');
    if(!activePicker&&!sidebar?.root.querySelector('[data-find-index]'))return;
    const done=new Set(readDone()),w=copyFor(getContext().lang);
    for(const control of [sidebar,activePicker&&picker]){
      if(!control)continue;
      for(const item of control.root.querySelectorAll('[data-find-index]'))syncMark(item,done.has(Number(item.dataset.findIndex)),w.complete);
    }
    if(activePicker)refreshBrowse?.(done);
  });
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.key!=='/'||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.keyCode===229||e.target.isContentEditable||e.target.closest?.('input,textarea,select'))return;
    if(document.querySelector('dialog[open]')){
      if(picker?.root.closest('dialog[open]')?.contains(e.target)){e.preventDefault();picker.search.focus();}
      return;
    }
    e.preventDefault();
    // The expanded 3D stage makes the desktop sidebar inert. Use the
    // same modal picker as on mobile without leaving the model.
    if(isCompact()||sidebar?.root.closest('[inert]')){openChapters();picker?.search.focus();}
    else sidebar?.search.focus();
  });
  return {
    settingsLabel(){return ({ja:'ガイドと言語',en:'Guide and language',cs:'Průvodce a jazyk',de:'Anleitung und Sprache'})[getContext().lang];},
    sync(){
      const host=document.getElementById('chapters');
      if(!sidebar)sidebar=control(host,'sidebar');else sidebar.refresh();
      if(!isCompact())requestAnimationFrame(()=>{
        if(!host.isConnected||!host.clientHeight)return;
        const current=host.querySelector('.chapter-step[aria-current="step"]');
        if(!current)return;
        const row=current.getBoundingClientRect(),pane=host.getBoundingClientRect();
        if(row.top<pane.top||row.bottom>pane.bottom){
          host.scrollTop+=row.top-pane.top-(pane.height-row.height)/2;
        }
      });
    },
    mountPicker(menu){
      refreshBrowse=browse(menu);
      menu.addEventListener('click',event=>{
        const row=event.target.closest('button[data-step]');
        if(!row)return;
        const i=Number(row.dataset.step);
        if(!getContext().applicable(i))return;
        event.stopPropagation(); // The document handles sidebar rows, not this picker choice.
        pickStep(event,menu.closest('dialog'),i);
      });
      picker=control(menu.parentElement.querySelector('[data-finder-anchor]'),'picker');
      // The dialogue is already open. Keep the current row in reach when
      // returning from the model, also when the last chapter was expanded.
      requestAnimationFrame(()=>{
        if(!menu.isConnected||!menu.closest('dialog[open]'))return;
        const current=menu.querySelector('[aria-current="step"]');
        if(!current)return;
        const row=current.getBoundingClientRect();
        menu.scrollTop+=row.top-menu.getBoundingClientRect().top+(row.height-menu.clientHeight)/2;
      });
    }
  };
}


// SPDX-License-Identifier: MIT
const words = {
  ja: {find:'工程を検索', hint:'部品名・手順番号', motion:'3D動作あり', clear:'検索を消去', empty:'該当する工程はありません。', more:'さらに表示', count:n=>n+'件', complete:'確認済み'},
  en: {find:'Find a step', hint:'Part or step number', motion:'With 3D motion', clear:'Clear search', empty:'No matching steps.', more:'Show more', count:n=>n+(n===1?' result':' results'), complete:'Completed'},
  cs: {find:'Vyhledat krok', hint:'Díl nebo číslo kroku', motion:'S 3D animací', clear:'Vymazat hledání', empty:'Žádné odpovídající kroky.', more:'Zobrazit další', count:n=>'Výsledky: '+n, complete:'Hotovo'},
  de: {find:'Schritt suchen', hint:'Bauteil oder Schrittnummer', motion:'Mit 3D-Animation', clear:'Suche löschen', empty:'Keine passenden Schritte.', more:'Mehr anzeigen', count:n=>n+' Treffer', complete:'Erledigt'}
};
const pageSize = 16;
function normalize(value) {
  return String(value??'').normalize('NFKC').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').normalize('NFC')
    .replace(/[ァ-ヶ]/g, ch=>String.fromCharCode(ch.charCodeAt(0)-96))
    .replace(/(m\d+)\s*[×x✕]\s*(?=\d)/g,'$1x')
    .replace(/\s+/g,' ').trim();
}
const aliases = [
  ['結束バンド','タイラップ','インシュロック','ケーブルタイ','zip tie','zip-tie','cable tie'],
  ['プーリ','プーリー','pulley'],
  ['ロックナット','ナイロンナット','M3nN','nyloc'],
  ['ベアリング','リニアベアリング','bearing'],
  ['アイドラ','アイドラー','idler'],
  ['ホットエンド','hotend','hot end'],
  ['フィラメントセンサ','フィラメントセンサー','filament sensor'],
  ['ヒートベッド','ヒートベット','heatbed','heat bed']
].map(group=>group.map(normalize));
const termOptions=term=>aliases.find(group=>group.includes(term))??[term];
const guidePath = /^\/(?:[a-z]{2}\/)?guide\/[^/]+_(\d+)\/?$/i;
function sourceGuide(url) {
  try {
    const link=new URL(url);
    if(link.host==='help.prusa3d.com'&&!link.username&&!link.password)
      return link.pathname.match(guidePath)?.[1];
  }catch{}
}
function termsOf(query,raw) {
  if(/^https?:\/\//i.test(raw)){
    try {
      const link=new URL(raw),guide=sourceGuide(link),fragment=link.hash.match(/^#(\d+)\/?$/);
      if(guide&&fragment)return {id:fragment[1],guide};
      const step=link.searchParams.get('step')??link.hash.slice(1);
      if(/^\d+$/.test(step))return {id:step};
    }catch{}
  }
  const exactChapter = query.match(/^第?\s*(\d+)\s*章\s*(?:第?\s*(?:手順|すてっぷ|step)?\s*(\d+)(?:番|手順)?)?$/);
  const number = query.match(/^(\d+)[.\-:/](\d+)$/);
  if(number||exactChapter) {
    const [,chapter,step]=number??exactChapter;
    return {chapter:Number(chapter),step:step===undefined?null:Number(step)};
  }
  const fragment=query.match(/^(?:https?:\/\/[^\s]+#|#)?(\d{6,})$/)??query.match(/^#(\d+)$/);
  if(fragment)return {id:fragment[1]};
  // Match a complete multiword alias as a single term, e.g. "zip tie".
  return {terms:aliases.some(group=>group.includes(query))?[termOptions(query)]:query.split(' ').filter(Boolean).map(termOptions)};
}
export function matchSteps(rows, text, animated=false) {
  const query=normalize(text);
  return ranked(rows,query,termsOf(query,String(text??'').trim()),animated);
}
function ranked(rows,query,criteria,animated,localized) {
  const found=[];
  for(const row of rows) {
    if(animated&&!row.motion)continue;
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
      const field=row.fields.findIndex(f=>options.some(q=>f.includes(q)));
      if(field===-1){score=-1;break;}
      score+=field;
      if(field>0&&!hit){
        hit=row.details.find(([value])=>options.some(q=>value.includes(q)))?.[1]??'';
        if(hit.length>110){
          const index=Math.max(0,normalize(hit).indexOf(options.find(q=>normalize(hit).includes(q))??''));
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
function loadFragments() {
  if(!fragmentRequest){
    const url=new URL('./classic-step-fragments-97de20633496.json',import.meta.url);
    fragmentRequest=fetch(url,{mode:'same-origin',cache:'force-cache'}).then(async response=>{
      if(!response.ok)throw Error(String(response.status));
      fragmentTable=await response.json();
    }).finally(()=>{fragmentRequest=undefined;});
  }
  return fragmentRequest;
}
export function createStepFinder({getContext,select,openChapters,isCompact}) {
  let lastKey,index,sidebar,picker;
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
    root.append(bar,options,results);host.before(root);
    let language,limit=pageSize,motionOnly=false,revision=0;
    function update(allowLoad=true) {
      const ticket=++revision;
      const ctx=getContext(),w=copyFor(ctx.lang),q=search.value.trim(),filtering=!!q||motionOnly;
      language=ctx.lang;root.setAttribute('aria-label',w.find);search.setAttribute('aria-label',w.find);search.placeholder=w.hint;
      clear.setAttribute('aria-label',w.clear);clear.hidden=!search.value;
      motion.textContent=w.motion;motion.setAttribute('aria-pressed',String(motionOnly));
      root.classList.toggle('step-find-active',filtering);
      const normal=isPicker?root.parentElement.querySelectorAll(':scope > .chapter-menu-actions, .chapter-settings, #chapter-menu'):[host];
      for(const el of normal)el.hidden=filtering;
      results.hidden=!filtering;options.hidden=!isPicker&&!filtering&&!root.contains(document.activeElement);
      if(!filtering){count.textContent='';results.replaceChildren();return;}
      const rows=indexed(ctx),query=normalize(q),criteria=termsOf(query,q);
      const classic=criteria.guide&&ctx.book.steps[0]?.officialId===classicFirstStep[ctx.flow];
      const matches=ranked(rows,query,criteria,motionOnly,classic?fragmentTable?.[ctx.flow]:undefined);
      if(classic&&allowLoad&&!fragmentTable&&!matches.length&&rows.some(row=>row.guides.includes(criteria.guide))
        &&!rows.some(row=>String(row.id)===criteria.id||row.sourceIds.includes(criteria.id))){
        count.textContent='…';results.replaceChildren();
        const refresh=()=>{
          if(ticket===revision&&root.isConnected&&(!isPicker||root.closest('dialog')?.open))update(false);
        };
        loadFragments().then(refresh,refresh);
        return;
      }
      count.textContent=w.count(matches.length);
      const fragment=document.createDocumentFragment();
      for(const {row,hit} of matches.slice(0,limit)){
        const item=button('step-find-result');item.dataset.findIndex=row.index;
        const number=node('span','step-find-number',row.chapter+'.'+row.ordinal);
        const body=node('span','step-find-body');body.append(node('span','step-find-title',row.title));
        if(hit)body.append(node('small','step-find-hit',hit));
        if(ctx.currentIndex===row.index)item.setAttribute('aria-current','step');
        item.append(number,body);
        if(ctx.done.includes(row.index))item.append(completionMark(w.complete));
        fragment.append(item);
      }
      if(!matches.length)fragment.append(node('p','step-find-empty',w.empty));
      if(matches.length>limit){const more=button('step-find-more',w.more);more.dataset.findMore='';fragment.append(more);}
      results.replaceChildren(fragment);
    }
    // A changed query starts at its best match, unlike paging or a progress refresh.
    const filter=()=>{limit=pageSize;results.scrollTop=0;update();};
    const reset=()=>{search.value='';motionOnly=false;filter();};
    search.addEventListener('input',filter);
    search.addEventListener('focus',()=>{options.hidden=false;});
    root.addEventListener('focusout',e=>{if(!isPicker&&!root.contains(e.relatedTarget)&&!search.value.trim()&&!motionOnly)options.hidden=true;});
    clear.addEventListener('click',()=>{search.value='';search.focus();filter();});
    motion.addEventListener('click',()=>{motionOnly=!motionOnly;filter();});
    results.addEventListener('click',e=>{
      const more=e.target.closest('[data-find-more]');
      if(more){const first=limit;limit+=pageSize;update();results.querySelectorAll('[data-find-index]')[first]?.focus();return;}
      const item=e.target.closest('[data-find-index]');if(!item)return;
      const i=Number(item.dataset.findIndex);if(!getContext().applicable(i))return;
      if(isPicker)root.closest('dialog')?.close();else reset();
      select(i);
      if(!isPicker)host.querySelector('[aria-current="step"]')?.focus({preventScroll:true});
    });
    root.addEventListener('keydown',e=>{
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
    return {root,search,reset,refresh(){if(getContext().lang!==language)reset();else update();}};
  }
  function browse(menu) {
    const ctx=getContext(),w=copyFor(ctx.lang),groups=ctx.book.chapters.map(()=>[]);
    ctx.book.steps.forEach((s,i)=>{if(ctx.applicable(i))groups[s.chapter].push([s,i]);});
    const chapterOf=ctx.book.steps[ctx.currentIndex].chapter;
    groups.forEach((group,ch)=>{
      if(!group.length)return;
      const details=node('details'),summary=node('summary');details.open=ch===chapterOf;
      const done=group.filter(([,i])=>ctx.done.includes(i)).length;
      summary.append(node('span','',String(ch+1)+'. '),node('span','',ctx.book.chapters[ch]),node('small','',w.complete+' '+done+' / '+group.length));
      details.append(summary);let populated=false;
      function fill(){
        if(!details.open||populated)return;populated=true;
        const fragment=document.createDocumentFragment();
        for(const [s,i] of group){
          const item=button('');item.dataset.step=i;
          if(i===ctx.currentIndex)item.setAttribute('aria-current','step');
          const checked=ctx.done.includes(i);
          item.append(node('span','step-status'+(checked?' done':''),s.officialStep),node('span','',ctx.project(s).title));
          if(checked)item.append(completionMark(w.complete));
          fragment.append(item);
        }
        details.append(fragment);
      }
      details.addEventListener('toggle',fill);fill();menu.append(details);
    });
  }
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
      browse(menu);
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


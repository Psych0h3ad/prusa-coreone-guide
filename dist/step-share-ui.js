const copy={
 ja:{share:'この手順を共有',step:'手順のリンク',operation:'3Dの小ステップまで',link:'共有リンク',copy:'リンクをコピー',copied:'リンクをコピーしました',manual:'リンクを選択してコピーしてください。',close:'閉じる',native:'ほかのアプリで共有',privacy:'相手の進捗や確認済みチェックは変更しません。'},
 en:{share:'Share this step',step:'Step link',operation:'Include the 3D action',link:'Share link',copy:'Copy link',copied:'Link copied',manual:'Select the link and copy it.',close:'Close',native:'Share with another app',privacy:'The recipient’s progress and completed checks stay unchanged.'},
 cs:{share:'Sdílet tento krok',step:'Odkaz na krok',operation:'Včetně dílčí 3D operace',link:'Odkaz ke sdílení',copy:'Kopírovat odkaz',copied:'Odkaz zkopírován',manual:'Vyberte a zkopírujte odkaz.',close:'Zavřít',native:'Sdílet v jiné aplikaci',privacy:'Postup a potvrzené kroky příjemce se nezmění.'},
 de:{share:'Diesen Schritt teilen',step:'Link zum Schritt',operation:'Mit 3D-Einzelschritt',link:'Link zum Teilen',copy:'Link kopieren',copied:'Link kopiert',manual:'Link auswählen und kopieren.',close:'Schließen',native:'Mit anderer App teilen',privacy:'Fortschritt und bestätigte Prüfpunkte des Empfängers bleiben unverändert.'}
};
const svg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V3m-4 4 4-4 4 4M5 11H3v10h18V11h-2"/></svg>';
const css=`.step-share-button{flex-shrink:0}.stage-title{min-width:0}.stage-title #model-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.step-share-dialog{width:min(520px,calc(100% - 24px));max-height:calc(100dvh - 24px);padding:28px;border:1px solid #e1e3de;border-radius:9px;color:#252821;overflow:auto;background:#fff;box-shadow:0 12px 42px #0002}.step-share-dialog::backdrop{background:#0007}.step-share-header{display:flex;gap:16px;align-items:start;justify-content:space-between}.step-share-header h2{font-size:23px;line-height:1.3;margin:0}.step-share-close{width:44px;height:44px;flex-shrink:0;font-size:25px;border:1px solid #dedfd9;border-radius:5px;background:#fff;color:#34372f}.step-share-summary{font-size:14px;line-height:1.7;margin:10px 0 18px;color:#596050;overflow-wrap:anywhere}.step-share-options{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}.step-share-option{border:1px solid #d7dbd1;border-radius:5px;background:#fff;padding:10px 12px;font:inherit;font-size:14px;min-height:44px}.step-share-option[aria-pressed=true]{border-color:#fd5000;background:#fff3eb;color:#b73b00}.step-share-link-label{display:block;font-size:14px;margin:12px 0 6px}.step-share-input{box-sizing:border-box;display:block;width:100%;font-size:16px;line-height:1.6;padding:11px;border:1px solid #bfc5b7;border-radius:4px;color:#34372f;background:#fafbf8}.step-share-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:16px}.step-share-actions button{font:inherit;font-size:14px;min-height:46px;padding:11px 18px;border-radius:5px;border:1px solid #cbd0c2;background:#fff}.step-share-actions .step-share-copy{background:#fd5000;border-color:#fd5000;color:#fff;font-weight:600}.step-share-note,.step-share-status{font-size:13px;line-height:1.7;margin:14px 0 0;color:#596050}.step-share-status{min-height:22px}.step-share-button:focus-visible,.step-share-dialog button:focus-visible,.step-share-input:focus-visible{outline:2px solid #fd5000;outline-offset:2px}.step-share-dialog button,.step-share-button{touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none}@media(hover:hover) and (pointer:fine){.step-share-button:hover{background:#fff2e8;color:#d44600}}@media(max-width:760px),(pointer:coarse){.stage-actions .step-share-button,.step-meta .step-share-button,.service-toolbar .step-share-button{min-width:44px;width:44px;height:44px}.step-share-dialog{padding:20px;max-height:calc(100dvh - 24px - env(safe-area-inset-bottom));}.step-share-header h2{font-size:21px}.step-share-actions{flex-direction:column}.step-share-actions button{width:100%}}body.step-share-open{overflow:hidden}`;
let nextID=0;
export function createStepSharing({language=()=> 'ja',beforeOpen=()=>{},getLinks,summary=()=>''}){
 if(!document.querySelector('[data-step-share-style]')){const style=document.createElement('style');style.dataset.stepShareStyle='true';style.textContent=css;document.head.append(style);}
 const buttons=new Set(),dialog=document.createElement('dialog');dialog.className='step-share-dialog';document.body.append(dialog);const titleID='step-share-title-'+(++nextID);dialog.setAttribute('aria-labelledby',titleID);let returnFocus;
 const strings=()=>copy[language()]||copy.ja;
 function button(){const b=document.createElement('button');b.type='button';b.className='icon-button step-share-button';b.innerHTML=svg;b.setAttribute('aria-label',strings().share);b.title=strings().share;b.addEventListener('click',()=>open(b));buttons.add(b);return b;}
 function refresh(){for(const b of buttons){if(!b.isConnected){buttons.delete(b);continue;}b.setAttribute('aria-label',strings().share);b.title=strings().share;}}
 function open(trigger){beforeOpen();const links=(getLinks()||[]).filter(l=>l?.url);if(!links.length)return;const s=strings();returnFocus=trigger||document.activeElement;dialog.returnValue='';dialog.replaceChildren();
  const head=document.createElement('div');head.className='step-share-header';const heading=document.createElement('h2');heading.id=titleID;heading.textContent=s.share;const close=document.createElement('button');close.type='button';close.className='step-share-close';close.setAttribute('aria-label',s.close);close.textContent='×';close.onclick=()=>dialog.close();head.append(heading,close);dialog.append(head);
  const desc=document.createElement('p');desc.className='step-share-summary';desc.textContent=summary();dialog.append(desc);const options=document.createElement('div');options.className='step-share-options';options.setAttribute('role','group');options.setAttribute('aria-label',s.link);dialog.append(options);
  const selected=links.findIndex(l=>l.kind==='operation');let active=selected>=0?selected:0;const detail=document.createElement('p');detail.className='step-share-summary';const label=document.createElement('label');label.className='step-share-link-label';label.htmlFor=titleID+'-url';label.textContent=s.link;const input=document.createElement('input');input.id=label.htmlFor;input.className='step-share-input';input.type='url';input.readOnly=true;dialog.append(detail,label,input);
  const status=document.createElement('p');status.className='step-share-status';status.setAttribute('role','status');
  // Feedback belongs to one request for one link, never the next selection or dialog.
  let revision=0;
  const current=token=>token===revision&&dialog.open&&dialog.contains(input);
  function manualCopy(token,focusAtStart){
   if(!current(token))return;
   status.textContent=s.manual;
   // A permission prompt may settle after the reader has moved on or selected part of the URL.
   if(document.activeElement===focusAtStart&&dialog.contains(focusAtStart)&&focusAtStart!==input){
    input.focus();input.select();
   }
  }
  const choose=i=>{if(i!==active){revision++;status.textContent='';}active=i;input.value=links[i].url;detail.textContent=links[i].title||'';detail.hidden=!detail.textContent;[...options.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));};
  links.forEach((l,i)=>{const b=document.createElement('button');b.type='button';b.className='step-share-option';b.textContent=l.kind==='operation'?s.operation:s.step;b.onclick=()=>choose(i);options.append(b);});options.hidden=links.length<2;choose(active);
  const actions=document.createElement('div');actions.className='step-share-actions';const copyButton=document.createElement('button');copyButton.type='button';copyButton.className='step-share-copy';copyButton.textContent=s.copy;copyButton.onclick=async()=>{const token=++revision,focusAtStart=document.activeElement;try{if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(input.value);if(current(token))status.textContent=s.copied;}catch{manualCopy(token,focusAtStart);}};actions.append(copyButton);
  if(typeof navigator.share==='function'){const share=document.createElement('button');share.type='button';share.textContent=s.native;share.onclick=async()=>{const token=++revision,focusAtStart=document.activeElement;try{await navigator.share({title:summary(),url:input.value});}catch(error){if(error?.name!=='AbortError')manualCopy(token,focusAtStart);}};actions.append(share);}
  const note=document.createElement('p');note.className='step-share-note';note.textContent=s.privacy;dialog.append(actions,status,note);dialog.showModal();document.body.classList.add('step-share-open');copyButton.focus();
 }
 dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  document.body.classList.remove('step-share-open');
  // History navigation handles focus after the new step replaces the trigger.
  if(dialog.returnValue==='navigate'||document.querySelector('dialog[open]'))return;
  const active=document.activeElement;
  if(active&&active!==document.body&&active!==document.documentElement&&active!==returnFocus&&!dialog.contains(active))return;
  // A layout change can hide the model toolbar while its share dialog is open.
  const usable=el=>el?.isConnected&&!el.closest('[inert]')&&!el.matches(':disabled')&&el.getClientRects().length>0;
  (usable(returnFocus)?returnFocus:[...buttons].find(usable))?.focus({preventScroll:true});
 });
 dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
 return{button,refresh,open,destroy(){dialog.close();dialog.remove();for(const b of buttons)b.remove();buttons.clear();}};
}

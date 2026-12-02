const words={
 ja:{open:'手順',close:'閉じる',tip:'注意事項',supplies:'用意する部品',details:'手順の詳細と写真'},
 en:{open:'Read step',close:'Close',tip:'Caution',supplies:'Parts for this step',details:'Full step and photos'},
 cs:{open:'Postup',close:'Zavřít',tip:'Upozornění',supplies:'Díly pro tento krok',details:'Celý postup a fotografie'},
 de:{open:'Anleitung',close:'Schließen',tip:'Hinweis',supplies:'Benötigte Teile',details:'Ganzer Schritt und Fotos'}
};
function element(tag,text){
 const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;
}
export function createModelReading({button,instructions,translate,showDetails}){
 const row=button.closest('.mobile-context-row'),panel=element('section'),body=element('div'),full=element('button');
 const title=element('span'),action=element('small');
 panel.id='model-step-reading';panel.hidden=true;panel.tabIndex=0;panel.setAttribute('aria-labelledby',button.id);
 button.removeAttribute('aria-haspopup');button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded','false');
 full.type='button';full.className='model-reading-details';full.setAttribute('aria-haspopup','dialog');
 for(const node of [action,full])node.setAttribute('data-no-translate','');
 button.replaceChildren(title,action);panel.append(body,full);row.after(panel);
 full.addEventListener('click',showDetails);
 let current,renderedKey;
 function fill(){
  const {step,lang,key}=current,labels=words[lang]??words.en;
  if(key===renderedKey)return;
  // Both hosts own their instructional markup, including source-specific notes.
  // Materialize it only on request, with the same escaping and translation as the guide.
  body.innerHTML=instructions(step);
  if(step.tip){
   const box=element('div'),heading=element('strong',labels.tip);
   box.className='model-reading-warning';heading.setAttribute('data-no-translate','');
   box.append(heading,element('p',step.tip));body.append(box);
  }
  if(step.supplies?.length){
   const details=element('details'),summary=element('summary',labels.supplies+' ('+step.supplies.length+')'),list=element('ul');
   summary.setAttribute('data-no-translate','');if(step.authored)list.setAttribute('data-no-translate','');
   details.append(summary,list);
   for(const item of step.supplies)list.append(element('li',item));
   body.append(details);
  }
  translate(body);full.textContent=labels.details;renderedKey=key;panel.scrollTop=0;
 }
 function setOpen(open){
  button.setAttribute('aria-expanded',String(open));panel.hidden=!open;
  const labels=words[current.lang]??words.en;action.textContent=open?labels.close:labels.open;
  if(open)fill();
 }
 function escape(event){
  if(event.key!=='Escape'||panel.hidden||event.defaultPrevented)return;
  event.preventDefault();setOpen(false);button.focus({preventScroll:true});
 }
 button.addEventListener('keydown',escape);panel.addEventListener('keydown',escape);
 return {
  update(step,lang,flow,variant,inModel){
   current={step,lang,key:[flow,step.officialId,lang,variant].join('/')};
   title.textContent=step.chapter+1+'.'+step.officialStep+'　'+step.title.replace(/\s+/g,' ').trim();
   setOpen(inModel&&!panel.hidden);
  },
  toggle(){if(current){setOpen(panel.hidden);button.focus({preventScroll:true});}}
 };
}

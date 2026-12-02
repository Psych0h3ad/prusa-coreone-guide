const words={
 ja:['動作を選択','再生し直す','この動作をもう一度再生'],
 en:['Choose an action','Replay','Replay this action'],
 cs:['Vybrat úkon','Znovu','Přehrát tento úkon znovu'],
 de:['Aktion auswählen','Wiederholen','Diese Aktion wiederholen']
};

export function installOperationNav({panel,getViewer,language,translate,position,onNavigate,syncLink}){
 const heading=panel.querySelector('.operation-heading');
 const counter=panel.querySelector('#operation-position'),title=panel.querySelector('#operation-title');
 let picker,replay,choice,lastActors,lastLanguage,stopBound;
 function mount(){
  const style=document.createElement('link');style.rel='stylesheet';
  style.href=new URL('./operation-nav.css?v=action-7adc05f688ad73',import.meta.url).href;document.head.append(style);
  choice=document.createElement('div');choice.className='op-choice';
  picker=document.createElement('select');picker.dataset.noTranslate='';
  replay=document.createElement('button');replay.type='button';replay.className='op-replay';replay.dataset.noTranslate='';
  heading.insertBefore(choice,counter);choice.append(counter,title,picker);heading.append(replay);
  picker.addEventListener('change',()=>start(Number(picker.value)));
  replay.addEventListener('click',()=>{
   const v=getViewer(),i=v?.activeOperation??0,a=v?.sceneActors?.[i];
   if(a)start(a.sourceIndex??i);
  });
 }
 function refresh(){
  const v=getViewer(),actors=v?.loaded&&!v.disposed&&!v.operationScene?.full?v.sceneActors:null;
  if(!actors?.length){
   stopBound?.();lastActors=null;
   if(picker){picker.hidden=replay.hidden=true;heading.classList.remove('op-enabled');choice.classList.remove('op-choose');}
   return;
  }
  if(!picker)mount();
  const lang=language(),labels=words[lang]??words.en;
  if(actors!==lastActors||lang!==lastLanguage){
   if(actors!==lastActors)stopBound?.();
   lastActors=actors;lastLanguage=lang;
   const options=actors.map((a,i)=>{
    const index=a.sourceIndex??i;
    const caption=v.operationScene.plan.actors[index]?.label??a.label;
    return new Option((index+1)+'. '+translate(caption),String(index));
   });
   picker.replaceChildren(...options);picker.setAttribute('aria-label',labels[0]);picker.title=labels[0];
   replay.textContent=labels[1];replay.setAttribute('aria-label',labels[2]);replay.title=labels[2];
   picker.hidden=actors.length===1;replay.hidden=false;choice.classList.toggle('op-choose',actors.length>1);heading.classList.add('op-enabled');
  }
  const i=v.activeOperation??0;const value=String(actors[i]?.sourceIndex??i);
  if(picker.value!==value)picker.value=value;
 }
 function start(sourceIndex){
  const v=getViewer(),actors=v?.sceneActors;
  if(!v?.loaded||!actors?.length||actors!==lastActors||v.operationScene.full)return;
  const index=actors.findIndex((a,i)=>(a.sourceIndex??i)===sourceIndex);
  if(index<0)return;
  stopBound?.();onNavigate();
  v.seek(position(index,0,actors.length));v.focusOperation(index);v.playStep(false);
  const playback=v.playing;if(!playback)return;
  const end=position(index,1,actors.length),previous=v.setProgress;
  const own=Object.hasOwn(v,'setProgress');
  // Use the normal viewer clock (including suspension). Limit only this explicit
  // play request. A seek, a new scene, or the normal play button owns its own clock.
  function release(){
   if(v.setProgress===bounded){if(own)v.setProgress=previous;else delete v.setProgress;}
   if(stopBound===release)stopBound=undefined;
  }
  function bounded(progress){
   if(v.playing!==playback||v.sceneActors!==actors){release();return previous.call(v,progress);}
   if(progress<end)return previous.call(v,progress);
   release();previous.call(v,end);v.playing=false;v.autoplayPending=false;
   v.updateOperationUI(true);syncLink();
  }
  v.setProgress=bounded;stopBound=release;refresh();syncLink();
 }
 // The native counter changes once per action. No timer or viewer load is needed.
 new MutationObserver(refresh).observe(counter,{childList:true,characterData:true,subtree:true});
 return refresh;
}


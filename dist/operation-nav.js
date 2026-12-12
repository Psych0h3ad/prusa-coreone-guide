const words={
 ja:['動作を選択','再生し直す','この動作をもう一度再生','再生速度'],
 en:['Choose an action','Replay','Replay this action','Playback speed'],
 cs:['Vybrat úkon','Znovu','Přehrát tento úkon znovu','Rychlost přehrávání'],
 de:['Aktion auswählen','Wiederholen','Diese Aktion wiederholen','Wiedergabegeschwindigkeit']
};
const speedOptions=['0.5','1','2','5','10','11'];
const speedKey='speed-prusa-assembly';

function speedPreference(){
 try{return speedValue(localStorage.getItem(speedKey));}catch{return null;}
}
function speedValue(value){return speedOptions.includes(value)?Number(value):1;}

function scalePlayback(viewer,factor,anchor){
 const clock=viewer?.playing;
 if(!clock||factor===1)return;
 const time=anchor??clock.suspendedAt??performance.now();
 clock.duration*=factor;
 clock.start=time-viewer.operationProgress*clock.duration;
}

export function installOperationNav({panel,getViewer,language,translate,position,onNavigate,syncLink}){
 const heading=panel.querySelector('.operation-heading');
 const counter=panel.querySelector('#operation-position'),title=panel.querySelector('#operation-title');
 const speedViewers=new WeakSet();
 let picker,replay,choice,speedPicker,lastActors,lastLanguage,stopBound;
 let speed=speedPreference()??1;
 function setSpeed(next){
  if(next===speed)return;
  const viewer=getViewer();
  if(speedViewers.has(viewer))scalePlayback(viewer,speed/next);
  speed=next;
  if(speedPicker)speedPicker.value=String(speed);
 }
 function bindSpeed(viewer){
  if(speedViewers.has(viewer))return;
  speedViewers.add(viewer);
  const playStep=viewer.playStep;
  viewer.playStep=function(...args){
   const before=this.playing,result=playStep.apply(this,args),clock=this.playing;
   // Both viewers create the clock synchronously. Preserve its identity so a
   // bounded replay still stops at the selected action, even after a speed change.
   if(clock&&clock!==before&&speed!==1)
    scalePlayback(this,1/speed,clock.start+this.operationProgress*clock.duration);
   return result;
  };
  scalePlayback(viewer,1/speed);
 }
 window.addEventListener('storage',event=>{
  if(event.key===speedKey)setSpeed(speedValue(event.newValue));
 });
 window.addEventListener('pageshow',event=>{
  if(event.persisted)setSpeed(speedPreference()??speed);
 });
 function mount(){
  const style=document.createElement('link');style.rel='stylesheet';
  style.href=new URL('./operation-nav.css?v=guide-4bb3afe98d7320',import.meta.url).href;document.head.append(style);
  speedPicker=document.createElement('select');speedPicker.className='speed-select';speedPicker.dataset.noTranslate='';
  speedPicker.replaceChildren(...speedOptions.map(value=>new Option(value+'×',value)));
  speedPicker.value=String(speed);
  panel.querySelector('#operation-play').after(speedPicker);
  speedPicker.addEventListener('change',()=>{
   setSpeed(speedValue(speedPicker.value));
   try{localStorage.setItem(speedKey,String(speed));}catch{}
  });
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
   if(picker){picker.hidden=replay.hidden=speedPicker.hidden=true;heading.classList.remove('op-enabled');choice.classList.remove('op-choose');}
   return;
  }
  bindSpeed(v);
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
   speedPicker.setAttribute('aria-label',labels[3]);speedPicker.title=labels[3];
   picker.hidden=actors.length===1;replay.hidden=speedPicker.hidden=false;choice.classList.toggle('op-choose',actors.length>1);heading.classList.add('op-enabled');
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


import {createChapterNavigation} from '../nav-chapters.js';
import {workingAssemblyEntry,bindMaintenanceDeparture} from '../maintenance-assembly-return.js?v=return-a42ab06e4458fc';
import {guideLink, localizeGuideLinks, rememberGuide, updateGuideControls, updateGuideResume, guideFinishContent, revealGuideStart, installGuideShortcuts, syncModelBackground, syncSceneControls, createPartsLibraryReturn,createHistoryStepFocus,restoreStepNavigationFocus,bindStepDirection,bindGuideLanguageControls} from '../guide-access.js?v=guide-4db7b3bcf523a7';
import {createStepFinder,partFilter} from '../step-finder.js';
import {installOperationNav} from '../operation-nav.js';
import {createModelReading} from '../model-reading.js';
import {attachResourceMonitor} from './resource-monitor.js';
import {mountEditionSelector} from './edition-selector.js?v=20261116-172';
import {readAssemblyStepLink,applyAssemblyStepLink,buildAssemblyStepURL,operationAnchor,resolveShareOperation,shareOperationPosition} from './step-share.js';
import {createStepSharing} from './step-share-ui.js';
import {createModelLoading,setModelWait} from './model-loading.js';
import {observeGen2Registration} from './gen2/registration-state.js';
import {encodeEditionProgress} from './edition-progress.js';
import {editionContext,editionChoices,pageTitleFor,modelLabelFor} from './edition-context.js';
import {FLOWS,PARTS} from './data.js?v=20261112-113';
import {icon,renderIcons} from './icons.js?v=20261111-94';
import {createViewerLoader} from './viewer-loader.js?v=20261113-118';
import {ASSEMBLY_PLAN} from './assembly-plan-runtime.js?v=20261113-116';
import {COMPACT_QUERY,navigationState} from './mobile.js?v=20261111-94';
import {initializeLocalization,setLanguage,currentLanguage,translateDOM,languageControl,languageLoadError,isLanguageAvailable,t} from './cable-assembly/text.js?v=20261112-113';
import {PROGRESS_KEY,restoreProgress} from './progress.js?v=20261111-94';
import {createProgressSession,isWorkingStep,syncStepHistory,progressPercent} from '../progress-session.js?v=guide-b8f4fec89bfaa4';
import {createProgressTransfer} from '../progress-transfer.js?v=guide-1452c1ff01c4ea';
import {JAPANESE_SOURCES} from './manual-ja-sources.js?v=20261111-94';
import {createManualReference,stepInstructions} from './manual-reference.js?v=20261112-113';
const currentEdition=editionContext(FLOWS);
const gen2Preview=currentEdition.id==='core-one-plus-gen2';
const manualLocalization=gen2Preview?(await import('./gen2/localization.js')).gen2Localization:undefined;
if(!gen2Preview)for(const flow of Object.values(FLOWS))for(const step of flow.steps)step.source=JAPANESE_SOURCES[step.officialId]||step.source;
const communityReading=gen2Preview?await import('./gen2/community-reading.js'):null;
const displayStep=step=>communityReading?.project(step,currentLanguage())??step;
async function prepareReading(lang){
 if(communityReading)await communityReading.prepare(lang);
}
async function selectReadingLanguage(lang,options){
 // Commit the core and supplemental text as one language change.
 return setLanguage(lang,{...options,readingReady:prepareReading(lang)});
}
let initialLanguageError;
await initializeLocalization({flows:FLOWS,parts:PARTS,plan:ASSEMBLY_PLAN,manualLocalization},{persist:!new URL(location.href).searchParams.has('step')}).catch(error=>{initialLanguageError=languageLoadError(error.requestedLanguage);});
await prepareReading(currentLanguage());
mountEditionSelector({mount:document.querySelector('.header-right'),current:currentEdition.id,editions:editionChoices({includeGen2:currentEdition.id==='core-one-plus-gen2'&&document.documentElement.dataset.gen2Preview==='true'})});
const $=s=>document.querySelector(s);
// On a short phone held sideways, keep presets available without covering
// the working area. Other layouts retain the existing inline controls.
const cameraPresets=$('#camera-presets'),cameraPresetToggle=$('#compact-view-toggle');
const closeCameraPresets=()=>{if(cameraPresets.hasAttribute('popover'))cameraPresets.hidePopover();};
if(typeof cameraPresets.showPopover==='function'){
 const compactCamera=matchMedia('(max-width:479px) and (max-height:640px) and (pointer:coarse), (min-width:480px) and (max-width:619px) and (max-height:400px) and (pointer:coarse)');
 const updateCameraPresets=()=>{closeCameraPresets();cameraPresets.toggleAttribute('popover',compactCamera.matches);document.body.classList.toggle('compact-camera-views',compactCamera.matches);};
 cameraPresets.addEventListener('toggle',event=>cameraPresetToggle.setAttribute('aria-expanded',String(event.newState==='open')));
 compactCamera.addEventListener('change',updateCameraPresets);updateCameraPresets();
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const completeViewLabel=(button,expanded)=>{const preview=currentEdition.id==='core-one-plus-gen2',label=expanded?'工程に戻る':preview?'参考モデル':'完成形';button.innerHTML=icon(expanded?'list':'printer')+`<span>${label}</span>`;button.setAttribute('aria-label',expanded?'工程に戻る':preview?'参考モデルを表示':'完成形を表示');};
const stepReferences=s=>s.references?.length?`<div class="step-references">${s.references.map(r=>`<a class="step-reference" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)} ${icon('arrow-up-right')}</a>`).join('')}</div>`:'';
const officialReferenceActions=s=>`<div class="official-reference-actions"><button type="button" data-official-reference aria-haspopup="dialog">手順と写真を拡大 ${icon('camera')}</button></div>`;
const progress=createProgressSession(PROGRESS_KEY,FLOWS,restoreProgress,encodeEditionProgress);
const storedProgress=progress.initial;
let state=restoreProgress(storedProgress,FLOWS);
const requestedFlow=new URL(location.href).searchParams.get('flow');if(['build','upgrade'].includes(requestedFlow)&&!new URL(location.href).searchParams.has('step'))state.flow=requestedFlow;
function guideTarget(href){
 const target=readAssemblyStepLink(href,FLOWS,{defaultFlow:state.flow});
 // Upgrade URLs also carry the old build handle. It is not an upgrade choice.
 if(target.flow==='upgrade')target.variant=undefined;
 return target;
}
const initialSharedStep=guideTarget(location.href);
let heldPosition=progress.isOlderWorkingReload(location.href,initialSharedStep,state);
state=applyAssemblyStepLink(progress.recoverRetry(location.href,initialSharedStep)||state,initialSharedStep);
let sharedPreview=initialSharedStep.requested&&!workingAssemblyEntry(location.href)&&!isWorkingStep(location.href),pendingSharedStep=initialSharedStep.valid?initialSharedStep:null,nextHistoryMode='replace';
const recheckCount=Object.entries(FLOWS).reduce((count,[flow,f])=>{
 const prior=storedProgress?.[flow];
 return count+f.steps.filter((s,i)=>(Array.isArray(prior?.done)&&prior.done.includes(i)&&!state[flow].done.includes(i))||(
  s.verificationRevision&&prior?.checkRevisions?.[s.officialId]!==s.verificationRevision&&Array.isArray(prior?.checks?.[i])&&prior.checks[i].length
 )).length;
},0);
let manualReference;
const libraryReturn=createPartsLibraryReturn($('#modal'),$('#library-nav'),$('#mobile-chapters'));
let viewer,comparison='after',explore=false,selectedMesh,toastTimer;
const resourceMonitor=attachResourceMonitor({container:$('#canvas-container'),getViewer:()=>viewer});
if(initialSharedStep.valid){comparison=initialSharedStep.comparison;explore=initialSharedStep.explore;}
const compact=matchMedia(COMPACT_QUERY),coarse=matchMedia('(pointer: coarse)');
let mobileView='guide',viewerStarted=false,pendingFocus,pendingOperation,refreshLibrary;
mobileView=initialSharedStep.view||mobileView;
let viewerStatus='idle',viewerAttempt=0,retryFocusAnchor;
const loadViewer=createViewerLoader();let moduleLoading,viewerModuleReload=false;
const reading=createModelReading({button:$('#mobile-model-context'),instructions:stepInstructions,translate:translateDOM,showDetails:showStepReview});
function navState(){const l=state[state.flow];return navigationState({steps:FLOWS[state.flow].steps,index:l.index,variant:state.build.variant,done:l.done,checked:l.checks[l.index]||[],view:mobileView});}
function focusNextCheck(){
 const check=reviewIsCurrent()
  ? $('#step-review [data-review-check]:not(:checked)')
  : $('#instructions [data-check]:not(:checked)')||$('#instructions [data-check]');
 if(!check)return;
 check.closest('label').scrollIntoView({block:'center',behavior:'instant'});
 check.focus({preventScroll:true});
}
function guideHidesModel(){return referenceOnly()||compact.matches&&mobileView==='guide';}
function updateMobile(){
 const n=navState(),s=current();
 $('#workspace').dataset.mobileView=mobileView;
 // Never leave the guide inert behind a hidden fullscreen stage.
 if(guideHidesModel()&&(document.fullscreenElement===$('#stage')||$('#stage').classList.contains('is-expanded')))closeModelFullscreen();
 document.body.classList.toggle('cad-view',compact.matches&&mobileView==='model');
 document.querySelectorAll('[data-mobile-view]').forEach(b=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.mobileView===mobileView));});
 const checklistHint=updateGuideControls(FLOWS[state.flow].steps,n,currentLanguage(),t,translateDOM,displayStep);
 $('#operation-panel').dataset.step=s.officialId;
 $('#mobile-position').textContent=`第${s.chapter+1}章 · 手順${s.officialStep} / ${s.chapterSteps}　（全体 ${n.position} / ${n.total}）`;
 $('#mobile-action-hint').textContent=checklistHint||(n.previewNext?'3D表示のまま次の手順へ進みます。':n.readFirst?'作業内容と注意事項を確認してください。':n.verified?'この手順は確認済みです。':!n.valid?'説明を読み、手順末尾のチェックを入れてください。':'確認済みにして次の手順へ進みます。');
 reading.update(s,currentLanguage(),state.flow,state.build.variant,compact.matches&&mobileView==='model');
 $('#page-title').textContent=pageTitleFor(FLOWS,state.flow);
 if(currentLanguage()!=='ja'){translateDOM($('#mobile-workbar'));translateDOM($('.mobile-bottom'));translateDOM($('#page-title'));translateDOM($('#mobile-model-context'));}
}
function disableOperationUI(){
 for(const id of ['operation-play','operation-start','operation-end','operation-progress'])$('#'+id).disabled=true;
 $('#board-compare').hidden=true;$('#operation-play').textContent=t('再生');$('#operation-play').setAttribute('aria-pressed','false');$('#operation-position').textContent=t('写真で確認');$('#operation-title').textContent=t('この画面の説明と写真で確認できます。');
}
function refreshOpenLibrary(){if($('#modal').open&&$('#library-search'))refreshLibrary?.();}
function modelFailed(graphics=false){
 const frame=viewer?.retryOperationFrame;
 // A failed GPU restore disposes the scene. Keep its paused operation for the in-place retry.
 if(frame&&!pendingSharedStep&&frame.state?.flow===state.flow&&frame.state.index===state[state.flow].index&&
    frame.state.variant===state.build.variant&&frame.state.comparison===comparison&&frame.state.explore===explore){
  const anchor=operationAnchor(ASSEMBLY_PLAN[state.flow][current().officialId].actors,frame.sourceIndex,frame.fraction);
  if(anchor)pendingSharedStep=guideTarget(buildAssemblyStepURL(location.href,{...sharedContext(false),...anchor}));
 }
 moduleLoading?.remove();moduleLoading=undefined;
 viewerStatus='failed';setModelWait(viewerStatus);viewer?.dispose();viewer=undefined;syncSceneControls(viewer);selectedMesh=undefined;$('#selected-card').hidden=true;disableOperationUI();
 const error=$('#webgl-error');error.querySelector('h3').textContent=graphics?'3D表示を開始できませんでした':'3Dモデルを読み込めませんでした';
 $('#viewer-error-message').textContent=graphics?'3Dに対応した別のブラウザーで開くか、もう一度お試しください。手順と進捗はそのまま使えます。':'接続を確認して、もう一度お試しください。手順と進捗はそのまま使えます。';
 $('#retry-model').disabled=false;translateDOM(error);error.hidden=false;refreshOpenLibrary();
 if(retryFocusAnchor && document.activeElement===retryFocusAnchor)$('#retry-model').focus({preventScroll:true});
 retryFocusAnchor=undefined;
}
async function ensureViewer(retry=false){
 if(referenceOnly())return;
 if(viewerStarted&&!retry||retry&&viewerStatus!=='failed')return;viewerStarted=true;viewerStatus='loading';setModelWait(viewerStatus);describeWaitingAction(sharedContext());const attempt=++viewerAttempt;
 // The error button disappears during loading. Keep its keyboard position in the model,
 // and offer Retry again on another failure only if the user has not moved away.
 retryFocusAnchor=retry && document.activeElement===$('#retry-model') ? $('#canvas-container') : undefined;
 if(retryFocusAnchor){retryFocusAnchor.tabIndex=-1;retryFocusAnchor.focus({preventScroll:true});}
 $('#webgl-error').hidden=true;$('#retry-model').disabled=true;disableOperationUI();
 viewerModuleReload=false;$('#retry-model').textContent=t('3Dを再読み込み');refreshOpenLibrary();
 moduleLoading=createModelLoading($('#canvas-container'),{stage:'code',withCableInputs:true});
 let imported=false;
 const preflight=new AbortController(),initial=moduleLoading;
 import('./core-cad-transfer.js').then(m=>m.prepareCoreCAD(preflight.signal,initial)).catch(()=>{});
 // Start both independent route tables during the viewer import. Only a
 // model request reaches this point. The viewer awaits the same modules.
 const device=globalThis.navigator;
 if(!device?.connection?.saveData&&!(device?.deviceMemory<=2)){
  void Promise.all([import('./j-family-bank.js'),import('./global-local-bank.js')]).catch(()=>{});
 }
 try{const {PrinterViewer}=await loadViewer();if(attempt!==viewerAttempt)return;imported=true;moduleLoading?.remove();moduleLoading=undefined;viewer=new PrinterViewer($('#canvas-container'),(key,mesh)=>{if(attempt===viewerAttempt)selectPart(key,mesh);},ok=>{
  if(attempt!==viewerAttempt)return;
  if(!ok){modelFailed();return;}
  retryFocusAnchor=undefined;viewerStatus='ready';setModelWait(viewerStatus);$('#retry-model').disabled=false;sync();refreshOpenLibrary();
  if(manualReference?.isOpen()||reviewIsCurrent()||(compact.matches&&mobileView==='guide')){pauseForReference();return;}
  if(pendingFocus){const focus=pendingFocus;pendingFocus=undefined;if(focus.context===operationContext())focusPart(focus.key);}
  if(pendingOperation!==undefined){const operation=pendingOperation;pendingOperation=undefined;if(operation.context===operationContext())playOperation(operation.index);}
 });sync();}
 catch(e){if(attempt!==viewerAttempt)return;console.error(e);viewerModuleReload=!!e.needsReload;modelFailed(imported);if(viewerModuleReload)$('#retry-model').textContent=t('ページを再読み込み');}
 finally{preflight.abort();}
}
function operationContext(){return [state.flow,current().officialId,state.build.variant,comparison,explore,mobileView].join(':');}
function playOperation(i){pendingSharedStep=undefined;if(compact.matches)setMobileView('model');else ensureViewer();if(!viewer?.loaded){pendingFocus=undefined;pendingOperation={index:i,context:operationContext()};syncSharedLocation();return;}if(!viewer.playOperation(i)){toast('この操作を3Dで再生できません。手順と写真を表示します。');manualReference.open();}syncSharedLocation();}
function focusPart(k,specific){if(compact.matches)setMobileView('model');else ensureViewer();if(!viewer?.loaded){pendingOperation=undefined;pendingFocus={key:k,context:operationContext()};return;}if(!viewer.focus(k,specific))toast('この部品は現在の3D表示に含まれていません。');}
const cadPhotoChecks={
 doorHandle:{photos:['https://help.prusa3d.com/wp-content/uploads/2026/05/275582676b65dfb24477f5ea222c87d1.jpg','https://help.prusa3d.com/wp-content/uploads/2026/05/70de4945e488adec7cd9c459dad3b266.jpg'],label:'ハンドルの固定プレートを写真で確認',name:'ドアハンドル・固定プレート・M3x8rT',chapter:7,step:39},
 xlcd:{label:'xLCD基板の細部は写真で確認',name:'xLCDの基板・接地端子・背面マウント',chapter:7,step:15,photosByStep:{22:['https://help.prusa3d.com/wp-content/uploads/2025/11/86d0b0f9d3531a158e34b23b1dd1cf30.jpg','https://help.prusa3d.com/wp-content/uploads/2025/11/106dc4dcc7e255efbd053d79bc0df0b1.jpg']}},
 idler:{label:'ベアリングとピンは公式写真で確認',name:'アイドラーのベアリングとピン',step:3},
 gears:{label:'ギアは再現モデル・公式写真と照合',name:'PGアセンブリ・PGリング（再現モデル）',step:9},
 loveboard:{label:'LoveBoardは再現モデル・公式写真と照合',name:'LoveBoard基板（再現モデル）',step:31},
 hotend:{label:'ホットエンドの向き・配線を写真と照合',name:'ホットエンド（ノズル・ヒーターブロック）',step:48}
};
function cadChecks(){const s=current(),p=ASSEMBLY_PLAN[state.flow][s.officialId];return explore||s.overview||s.final?['hotend','gears','loveboard']:p.photoCheck?[p.photoCheck]:[];}
function showCadPhotos(){
 if(current().figureLinks){manualReference.openPhotos();return;}
 const keys=cadChecks(),s=current();if(!keys.length)return;
 const lcd=keys.includes('xlcd'),door=keys.includes('doorHandle'),intro=door?'3Dのハンドルは公開CADの旧型です。現行のネジ固定式ハンドル、固定プレート、ネジ位置は公式写真で確認してください。ドアを立てて支えてから作業します。':lcd?'3Dは旧型のプリント製背面マウントです。接地端子は公式CADを使用しています。液晶は外形のみで、基板とエンコーダーの細部は含みません。新しい射出成形マウントの形状も公式写真で確認してください。接地線は取り回しの模式表示です。端子の差し込みと、メインケーブルの赤い突起・基板の三角印は、接写写真で確認してください。':'ギアとLoveBoardは公式資料から作成した再現モデルです。歯形・基板外形・端子の高さは概略です。ホットエンドはJulian0815のコミュニティCAD（OCL v1）を使用しています。向きと接続先は公式写真と照合してください。';
 modal(`<span class="eyebrow">${door?'DOOR':lcd?'xLCD':'NEXTRUDER'}</span><h2 class="modal-title">公式写真で部品を確認する</h2><p class="modal-intro">${esc(intro)}</p><div class="cad-photo-grid">${keys.map(key=>{const c=cadPhotoChecks[key],chapter=c.chapter??5,step=state.flow==='build'&&s.chapter===chapter&&ASSEMBLY_PLAN.build[s.officialId].photoCheck===key?s:FLOWS.build.steps.find(s=>s.chapter===chapter&&s.officialStep===c.step);const photos=[step.photo,...(c.photos&&step.officialStep===39?c.photos:[]),...(c.photosByStep?.[step.officialStep]||[])];return `<section><h3>${esc(c.name)}</h3>${photos.map(photo=>`<button type="button" class="reference-photo" data-cad-reference-step="${step.officialId}" data-cad-reference-photo="${esc(photo)}"><img src="${esc(photo)}" alt="公式マニュアル 第${chapter+1}章 手順${step.officialStep} ${esc(step.title)}" referrerpolicy="no-referrer"><span>写真を拡大 ${icon('focus')}</span></button>`).join('')}<a class="manual-link" href="${esc(step.source)}" target="_blank" rel="noopener">公式手順 ${chapter+1}.${step.officialStep} ${icon('arrow-up-right')}</a></section>`;}).join('')}</div><button class="primary-button" data-close-modal>3Dに戻る ${icon('arrow-right')}</button>`);
}
function reviewIsCurrent(){const panel=$('#step-review');return $('#modal').open&&panel?.dataset.reviewFlow===state.flow&&panel.dataset.reviewStep===String(current().officialId);}
function updateStepReview(){
 if(!reviewIsCurrent())return;
 const l=state[state.flow],checked=l.checks[l.index]||[],done=l.done.includes(l.index),valid=checks(current()).every((_,i)=>checked.includes(i));
 document.querySelectorAll('#step-review [data-review-check]').forEach(input=>{input.checked=checked.includes(Number(input.dataset.reviewCheck));});
 const button=$('#review-complete');button.disabled=!valid||done;button.classList.toggle('completed',done);button.textContent=done?'このステップは確認済み':'この手順を確認';translateDOM(button);
}
function showStepReview(){
 const s=current(),f=FLOWS[state.flow],l=state[state.flow],checked=l.checks[l.index]||[];
 pauseForReference();
 modal(`<section id="step-review" data-review-flow="${state.flow}" data-review-step="${s.officialId}"><span class="eyebrow">第${s.chapter+1}章 · 手順 ${s.officialStep} / ${s.chapterSteps}</span><h2 class="modal-title">${esc(s.title)}</h2>${stepInstructions(s)}${stepReferences(s)}${s.tip?`<div class="tip"><div class="tip-title">注意事項</div><p>${esc(s.tip)}</p></div>`:''}${s.chooseVariant?`<label class="variant-choice">ドアハンドルの固定方式<select id="review-variant"><option value="screw" ${state.build.variant==='screw'?'selected':''}>ネジ固定式</option><option value="glued" ${state.build.variant==='glued'?'selected':''}>接着式</option></select></label>`:''}<section class="inline-manual-photos" aria-label="この手順の写真"><div data-step-photos></div></section>${s.supplies?.length?`<details class="supplies" open><summary>この手順で用意する部品 <span>${s.supplies.length}種類</span></summary><ul>${s.supplies.map(text=>`<li>${esc(text)}</li>`).join('')}</ul></details>`:''}<div class="checklist">${checks(s).map((text,i)=>`<label><input type="checkbox" data-review-check="${i}" ${checked.includes(i)?'checked':''}><span>${esc(text)}</span></label>`).join('')}</div><button class="primary-button" id="review-complete" disabled>この手順を確認</button><button class="animation-button" data-close-modal>3Dに戻る ${icon('arrow-right')}</button><a class="manual-link" href="${esc(s.source||f.manual)}" target="_blank" rel="noopener">出典：Prusa Research · 公式ページ ${icon('arrow-up-right')}</a></section>`);
 updateStepReview();manualReference.mountInline($('#step-review'));
}
function setStepCheck(i,checked){
 if(!Number.isInteger(i)||i<0||i>=checks(current()).length)return false;
 const refreshed=progress.refresh(state),l=state[state.flow];
 sharedPreview=false;heldPosition=false;
 let list=l.checks[l.index]||[];list=checked?[...new Set([...list,i])]:list.filter(n=>n!==i);l.checks[l.index]=list;
 const valid=checks(current()).every((_,i)=>list.includes(i)),revoked=!valid&&l.done.includes(l.index);
 if(revoked)l.done=l.done.filter(n=>n!==l.index);
 if(revoked||refreshed)render();
 else{const input=$(`#instructions [data-check="${i}"]`);if(input)input.checked=checked;save();syncSharedLocation();$('#complete-step').disabled=!valid&&!l.done.includes(l.index);updateMobile();}
 updateStepReview();return revoked||refreshed;
}
function setMobileView(view,scroll=true){
 // Pause at the exact frame the user left, including a play request still loading.
 if(view==='guide'&&mobileView==='model'&&compact.matches){
  if(pendingOperation?.context===operationContext())pendingSharedStep=sharedContext();
  pauseForReference();
 }
 mobileView=referenceOnly()?'guide':view;updateMobile();
 syncSharedLocation();
 finishMobileView(view,scroll);
}
function finishMobileView(view,scroll=true){
 if(view==='model'||!compact.matches)ensureViewer();
 // The viewer enables gestures initially; returning must retain an explicit pause.
 requestAnimationFrame(()=>{viewer?.resize();if(scroll&&compact.matches&&view==='guide'&&mobileView==='guide')revealGuideStart();});
}
const latestLocal=()=>progress.transfer(state,sharedPreview||heldPosition).state[state.flow];
const latestDone=()=>latestLocal().done;
function syncResume(active=eligible(),peer=false){
 const record=state[state.flow],latest=latestLocal(),done=latest.done,count=done.filter(i=>active.includes(i)).length,pct=progressPercent(count,active.length);
 updateChapters(FLOWS[state.flow],active,current().chapter,record.index,done,state.build.variant);
 $('#progress-percent').textContent=pct+'%';$('#progress-fill').style.transform='scaleX('+pct/100+')';
 $('#progress-label').textContent=t(count+' / '+active.length+' 手順確認済み');
 updateGuideResume(FLOWS[state.flow],{index:record.index,done},active,currentLanguage(),displayStep,peer,t);
 if(peer)transfer.refreshSummary(state.flow,latest);
}
// Progress changed in another tab; this is not a navigation or a local edit.
window.addEventListener('storage',event=>{
 if(event.storageArea===localStorage&&(event.key===PROGRESS_KEY||event.key===null))syncResume(eligible(),true);
});
function chapterPicker(){
 const f=FLOWS[state.flow];
 pauseForReference();
 modal(`<h2 class="modal-title">工程一覧</h2><p class="modal-intro">${esc(f.title)}</p>
   <div data-finder-anchor hidden></div>
   <div class="chapter-menu-actions"><button data-first-unfinished>未確認の手順へ</button><button data-open-library>パーツライブラリ</button>${guideLink(currentLanguage())}<a class="guide-access-link" data-maintenance-departure data-language-link data-no-translate href="${esc($('.maintenance-entry').href)}">${esc(t('メンテナンス'))}</a></div>
   <details class="chapter-settings"><summary data-no-translate>${stepFinder.settingsLabel()}</summary>${languageControl()}<div class="chapter-menu-actions"><button data-flow="build">${FLOWS.build.manualID===2454?esc(FLOWS.build.title):FLOWS.build.manualID===2251?FLOWS.build.title:'CORE One+ 組み立て'}</button><button data-flow="upgrade">${FLOWS.upgrade.manualID===2435?esc(FLOWS.upgrade.title):'CORE One → CORE One+'}</button></div></details>
   <div class="chapter-menu" id="chapter-menu"></div>`);
 syncResume();
 stepFinder.mountPicker($('#chapter-menu'));
 transfer.mountPicker($('#modal .chapter-settings .chapter-menu-actions'));
}
const stepFinder=createStepFinder({
 progressKey:PROGRESS_KEY,readDone:latestDone,
 getContext:()=>({book:FLOWS[state.flow],flow:state.flow,lang:currentLanguage(),variant:state.build.variant,
   currentIndex:state[state.flow].index,applicable,project:displayStep,
   partNames:s=>(s.parts??[]).flatMap(k=>[PARTS[k]?.name,PARTS[k]?.en]),
   actors:s=>ASSEMBLY_PLAN[state.flow][s.officialId]?.actors??[]}),
 select:i=>go(i),openChapters:chapterPicker,isCompact:()=>compact.matches
});
const transfer=createProgressTransfer({
 flows:FLOWS,language:currentLanguage,icon,modal,toast,
 read(){
  pauseForReference();
  return progress.transfer(state,sharedPreview||heldPosition);
 },
 commit(view,local){
  // Replace the live guide only after a successful write.
  try{state=view.replace(state,local);}catch(error){
   return ['QuotaExceededError','SecurityError'].includes(error?.name)?'storage':false;
  }
  sharedPreview=false;$('#modal').close();go(local.index);return true;
 }
});
let saveSucceeded,retry;
function paintSaveStatus(){
 $('#save-status').innerHTML=`<i></i> ${t(sharedPreview?'共有リンクで表示中':saveSucceeded?'進捗を保存済み':'このセッションで進捗を保持')}`;
}
function save(remember=true){
 if(!sharedPreview&&!heldPosition){
  try{
   progress.save(state);
   if(remember)rememberGuide(state.flow === 'upgrade' ? 'gen2-upgrade' : 'gen2-build');
   saveSucceeded=true;retry=undefined;
  }catch{saveSucceeded=false;retry=progress.retryRecord(state);}
 }
 paintSaveStatus();
}
function toast(s){$('#toast').textContent=t(s);$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3000);}
const current=()=>displayStep(FLOWS[state.flow].steps[state[state.flow].index]);
const checks=s=>s.checks||['公式の同じ手順を確認した'];
const applicable=i=>!FLOWS[state.flow].steps[i]?.variant||FLOWS[state.flow].steps[i].variant===state.build.variant;
const eligible=()=>FLOWS[state.flow].steps.map((_,i)=>i).filter(applicable);
function sync(){if(referenceOnly())return;viewer?.setState({flow:state.flow,index:state[state.flow].index,completed:state[state.flow].done,comparison,explore,variant:state.build.variant});applyPendingSharedStep();syncSceneControls(viewer);if(viewerStatus==='ready'&&currentEdition.id==='core-one-plus-gen2')globalThis.gen2ObservedRegistration=observeGen2Registration(viewer);}
function sharedTargetMatches(target){return target&&target.flow===state.flow&&target.stepID===current().officialId&&(!target.variant||target.variant===state.build.variant)&&target.comparison===comparison&&target.explore===explore;}
function applyPendingSharedStep(){
 if(!pendingSharedStep||!viewer?.loaded)return;const target=pendingSharedStep;pendingSharedStep=null;if(!sharedTargetMatches(target))return;
 viewer.playing=false;viewer.autoplayPending=false;viewer.updateOperationUI?.(true);
 if(!target.action&&!target.op)return;
 const plan=ASSEMBLY_PLAN[state.flow][current().officialId],operation=resolveShareOperation(target,plan.actors),i=operation?viewer.sceneActors.findIndex(a=>a.sourceIndex===operation.index):-1;
 if(i<0){viewer.seek(0);toast('指定の小ステップは変更されています。手順の最初を表示します。');return;}
 viewer.seek(shareOperationPosition(i,operation.fraction,viewer.sceneActors.length));viewer.focusOperation(i);
}
function sharedContext(withOperation=true){
 const s=current(),f=FLOWS[state.flow],context={flow:state.flow,stepID:s.officialId,original:FLOWS.build.manualID===2251,gen2:[2454,2435].includes(f.manualID),gen2Public:true,variant:state.build.variant,view:mobileView,lang:currentLanguage(),comparison,explore};
 if(withOperation&&!explore&&!referenceOnly()){
  const plan=ASSEMBLY_PLAN[state.flow][s.officialId];
  if(sharedTargetMatches(pendingSharedStep)&&(pendingSharedStep.action||pendingSharedStep.op)){Object.assign(context,{action:pendingSharedStep.action,op:pendingSharedStep.op,at:pendingSharedStep.at});}
  else if(viewer?.loaded&&viewer.state?.flow===state.flow&&viewer.state.index===state[state.flow].index&&viewer.sceneActors?.length){const i=viewer.activeOperation||0,a=viewer.sceneActors[i],fraction=Math.max(0,Math.min(1,viewer.operationProgress*viewer.sceneActors.length-i));Object.assign(context,operationAnchor(plan.actors,a.sourceIndex,fraction));}
  else if(pendingOperation?.context===operationContext())Object.assign(context,operationAnchor(plan.actors,pendingOperation.index,0));
 }
 return context;
}
function describeWaitingAction(context){
 const actors=ASSEMBLY_PLAN[state.flow][current().officialId]?.actors||[];
 const action=(context.op||context.action)&&resolveShareOperation(context,actors);
 const title=action&&actors[action.index]?.label;
 const canvas=$('#canvas-container');
 const caption=title?`${action.index+1} / ${actors.length}　${title}`:'';
 if((canvas.dataset.waitAction||'')!==caption)canvas.dataset.waitAction=caption;
}
// Translating the controls can trigger the playback observer while the
// previous step is still mounted. Keep the incoming history entry intact.
let restoringAddress=false;
function syncSharedLocation(){
 if(restoringAddress)return;
 refreshOperationNav();
 // Keep a viewed operation in browser history while the instructions are open.
 // A fresh guide and the explicit "share step" link stay independent of playback.
 const retain=sharedTargetMatches(pendingSharedStep)&&(pendingSharedStep.action||pendingSharedStep.op)||viewer?.operationProgress>0;
 const context=sharedContext(mobileView==='model'||!compact.matches||!!retain),canonical=new URL(buildAssemblyStepURL(location.href,context)),route=canonical.pathname.split('/').at(-1),local=new URL(route||'index.html',location.href);local.search=canonical.search;local.hash='';
 if(viewerStatus==='loading')describeWaitingAction(context);
 syncStepHistory(local,nextHistoryMode,sharedPreview,retry?.from,retry?.draft);nextHistoryMode='replace';
}
function shareSummary(){const s=current();return `${FLOWS[state.flow].title} · ${s.chapter+1}.${s.officialStep} ${s.title}`;}
function assemblyShareLinks(){
 const base=sharedContext(false),links=[{kind:'step',url:buildAssemblyStepURL(location.href,base)}],currentContext=sharedContext(true);
 if(currentContext.action){const p=ASSEMBLY_PLAN[state.flow][current().officialId],operation=resolveShareOperation(currentContext,p.actors);links.push({kind:'operation',url:buildAssemblyStepURL(location.href,{...currentContext,view:'model'}),title:operation?`${operation.index+1} / ${p.actors.length}　${p.actors[operation.index].label}`:''});}return links;
}
const stepSharing=createStepSharing({language:currentLanguage,beforeOpen:pauseForSharing,getLinks:assemblyShareLinks,summary:shareSummary});
$('.stage-actions').append(stepSharing.button());
bindMaintenanceDeparture(()=>!sharedPreview,syncSharedLocation);
const refreshOperationNav=installOperationNav({
 panel:$('#operation-panel'),language:currentLanguage,translate:t,position:shareOperationPosition,
 getViewer:()=>!referenceOnly()&&!explore&&comparison!=='before'&&viewer?.state?.flow===state.flow&&viewer.state.index===state[state.flow].index?viewer:null,
 onNavigate:()=>{pendingSharedStep=null;pendingOperation=undefined;pendingFocus=undefined;},syncLink:syncSharedLocation
});
function referenceOnly(){return ASSEMBLY_PLAN[state.flow][current().officialId]?.readingOnly===true;}
const updateChapters=createChapterNavigation($('#chapters'),{icon,esc,titleOf:s=>displayStep(s).title});
function render({viewOnly=false,remember=true,inlinePhotos=null}={}){
 transfer.refresh();
 // Translation and model inspection are not navigation. Keep the visible
 // cursor and its edit baseline intact until the next real progress edit.
 if(!viewOnly)progress.refresh(state);
 localizeGuideLinks(currentLanguage());
 if(!applicable(state[state.flow].index)){const next=eligible().find(i=>i>=state[state.flow].index);state[state.flow].index=next??eligible().at(-1);}
 const f=FLOWS[state.flow],l=state[state.flow],s=current(),done=l.done.includes(l.index),active=eligible();
 $('.intro-link').href=f.manual;
 const only=referenceOnly();
 document.body.classList.toggle('gen2-reading-only',only);
 document.querySelector('button[data-mobile-view="model"]').disabled=only;
 if(only){mobileView='guide';comparison='after';explore=false;pendingOperation=undefined;pendingFocus=undefined;if(viewer){viewer.playing=false;viewer.autoplayPending=false;}}
 else if(!compact.matches&&!viewerStarted)queueMicrotask(()=>ensureViewer());
 $('#guide-heading').textContent=f.guide;$('#chapter-count').textContent=`${f.chapters.length}章`;
 document.querySelectorAll('[data-flow]').forEach(b=>{const active=b.dataset.flow===state.flow;b.classList.toggle('active',active);b.setAttribute('aria-selected',String(active));});
 syncResume(active);
 stepFinder.sync();
 const list=checks(s),checked=Array.isArray(l.checks[l.index])?l.checks[l.index]:[],valid=list.every((_,i)=>checked.includes(i));
 const compare=state.flow==='upgrade'?`<div class="comparison" aria-label="アップグレード比較"><button data-compare="before" class="${comparison==='before'?'active':''}" aria-pressed="${comparison==='before'}">${f.manualID===2435?'CORE One+':'CORE One'}</button><button data-compare="after" class="${comparison==='after'?'active':''}" aria-pressed="${comparison==='after'}">${s.final?(f.editionLabel||'CORE One+'):'このステップ'}</button></div>`:'';
 $('#instructions').innerHTML=`<div class="instruction-content"><div class="step-meta"><span class="eyebrow">第${s.chapter+1}章 · 手順 ${s.officialStep} / ${s.chapterSteps}</span><span class="step-time">マニュアル ${f.revision}</span></div>${compare}<h2>${esc(s.title).replace('\n','<br>')}</h2>${stepInstructions(s)}${s.tip?`<div class="tip"><div class="tip-title">${icon('tip')} 注意事項</div><p>${esc(s.tip)}</p></div>`:''}${stepReferences(s)}${s.chooseVariant?`<label class="variant-choice">ドアハンドルの固定方式<select id="handle-variant"><option value="screw" ${state.build.variant==='screw'?'selected':''}>ネジ固定式</option><option value="glued" ${state.build.variant==='glued'?'selected':''}>接着式</option></select></label>`:''}<section class="inline-manual-photos" aria-label="この手順の写真"><div data-step-photos></div></section>${officialReferenceActions(s)}${s.supplies?.length?`<details class="supplies" open><summary>この手順で用意する部品 <span>${s.supplies.length}種類</span></summary><ul>${s.supplies.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>`:''}${ASSEMBLY_PLAN[state.flow][s.officialId].actors.length?`<div class="parts-section"><div class="section-label">この手順の動き<span>${ASSEMBLY_PLAN[state.flow][s.officialId].actors.length}操作</span></div>${ASSEMBLY_PLAN[state.flow][s.officialId].actors.map((a,i)=>`<button class="part-line" data-operation="${i}"><span class="part-mini operation-number">${i+1}</span><span class="part-line-name">${esc(a.label)}</span><span>${icon('play')}</span></button>`).join('')}</div>`:''}${s.tools.length?`<div class="tools-section"><div class="section-label">主な工具<span></span></div><div class="tools-row">${s.tools.map(t=>`<span class="tool-chip">${icon('wrench')}${esc(t)}</span>`).join('')}</div>`:''}${list.length?`<div class="checklist">${list.map((c,i)=>`<label><input type="checkbox" data-check="${i}" ${checked.includes(i)?'checked':''}><span>${esc(c)}</span></label>`).join('')}</div>`:''}</div><div class="instruction-bottom"><button class="primary-button ${done?'completed':''}" id="complete-step" ${!valid&&!done?'disabled':''}>${icon(done?'check':s.overview&&!s.final?'arrow-right':s.remove?.length?'minus':'check')}<span>${done?'このステップは確認済み':s.action||(s.final?'ガイドの確認を完了':'この手順を確認')}</span></button>${(s.parts.length||ASSEMBLY_PLAN[state.flow][s.officialId].actors.length)&&!s.overview?`<button class="animation-button" id="${ASSEMBLY_PLAN[state.flow][s.officialId].actors.length?'play-animation':'focus-reference'}">${icon(ASSEMBLY_PLAN[state.flow][s.officialId].actors.length?'play':'focus')}${ASSEMBLY_PLAN[state.flow][s.officialId].actors.length?'この手順の動きを再生':'この手順を3Dで確認'}</button>`:`<button class="animation-button" id="learn-controls">${icon('mouse')}3Dの操作方法を見る</button>`}<a class="manual-link" href="${s.source||f.manual}" target="_blank" rel="noopener">出典：Prusa Research · 公式ページ ${icon('arrow-up-right')}</a></div>`;
 $('#step-position').textContent=`${active.indexOf(l.index)+1} / ${active.length}`;$('#previous').disabled=l.index===active[0];$('#next').disabled=l.index===active.at(-1);
 const windowStart=Math.max(0,Math.min(active.length-7,active.indexOf(l.index)-3));$('#step-dots').innerHTML=active.slice(windowStart,windowStart+7).map(i=>`<button class="step-dot ${l.done.includes(i)?'done':''} ${i===l.index?'active':''}" data-step="${i}" aria-label="第${f.steps[i].chapter+1}章 手順${f.steps[i].officialStep}" ${i===l.index?'aria-current="step"':''}></button>`).join('');
 $('#stage-mode-label').textContent=explore||s.overview?'完成形':`第${s.chapter+1}章 · 手順${s.officialStep}`;
 $('#stage-hint').textContent=explore?'完成形を表示中':s.overview?'部品を選択すると名前を表示します':ASSEMBLY_PLAN[state.flow][s.officialId].handheld?'LoveBoard一式を手に持って配線する':ASSEMBLY_PLAN[state.flow][s.officialId].workspace==='printer'?(state.flow==='upgrade'?'本体での作業':'本体への取り付け'):'作業台でサブアセンブリを組み立て';
 const photoKeys=cadChecks(),photoCheck=$('#cad-photo-check');photoCheck.hidden=!photoKeys.length;photoCheck.textContent=s.figureLinks?({"ja":"この工程の公式写真","en":"Official photos for this step","cs":"Oficiální fotografie k tomuto kroku","de":"Offizielle Fotos zu diesem Schritt"})[document.documentElement.lang]:photoKeys.length===1?cadPhotoChecks[photoKeys[0]].label:'部品の向き・配線を公式写真と照合';
 $('#head-inspect').hidden=!(explore||s.overview||s.final||state.flow==='upgrade'||s.chapter>5||s.chapter===5&&s.officialStep>=23);
 $('#model-name').textContent=currentEdition.id==='core-one-plus-gen2'?(state.flow==='upgrade'?(comparison==='before'?'CORE One+（変更前）':'CORE One+ → Gen2（作業途中）'):compact.matches&&currentLanguage()==='ja'?'Gen 2 参考モデル':'Gen2 参考表示（部品・動作は一部）'):modelLabelFor(FLOWS,{flow:state.flow,comparison,index:l.index,explore,final:s.final});$('#selected-card').hidden=true;$('#complete-view')?.classList.toggle('active',explore);$('#complete-view')?.setAttribute('aria-pressed',String(explore));if($('#complete-view'))completeViewLabel($('#complete-view'),explore);sync();
 if(viewOnly)paintSaveStatus();else save(remember);
 updateMobile();if(currentLanguage()!=='ja')translateDOM();
 if(inlinePhotos)$('#instructions [data-step-photos]').replaceWith(inlinePhotos);
 else manualReference?.mountInline();
 $('#instructions .step-meta')?.append(stepSharing.button());stepSharing.refresh();syncSharedLocation();
}
// Back, Forward and guide switches replace the content but reuse the desktop
// scroll pane. Reset only on navigation, not while editing a checklist.
function renderNavigation(){
 render();
 $('#instructions').scrollTop=0;
}
function go(i,direction=1){const total=FLOWS[state.flow].steps.length;while(i>=0&&i<total&&!applicable(i))i+=direction;if(i<0||i>=total)return;heldPosition=false;if(i!==state[state.flow].index)nextHistoryMode='push';pendingSharedStep=null;state[state.flow].index=i;explore=false;comparison='after';renderNavigation();if(compact.matches)finishMobileView(mobileView);else requestAnimationFrame(()=>{const r=$('#workspace').getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)$('#workspace').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});}
function switchFlow(flow,target){if(flow===state.flow)return;progress.changeFlow(state,flow,sharedPreview||heldPosition);heldPosition=false;nextHistoryMode='push';pendingSharedStep=null;comparison='after';explore=false;viewer?.setView('perspective');if(target===undefined)renderNavigation();else go(target);toast(`${FLOWS[flow].title}に切り替えました`);}
function selectPart(k,mesh){if(!PARTS[k])return;selectedMesh=mesh;const p=PARTS[k],title=(mesh?.userData.cadName||p.en).replace(/\s+v\d+(?:\.\d+)?/g,'').replace(/:\d+$/,'');let dims='';if(mesh){const d=viewer.meshDimensions(mesh);dims=`<small class="part-dimensions">外形 ${d.x.toFixed(1)} × ${d.z.toFixed(1)} × ${d.y.toFixed(1)} mm</small>`;}$('#selected-card').innerHTML=`<div class="selected-top"><h3>${esc(p.name)}</h3><button class="icon-button" data-close-selection aria-label="部品情報を閉じる">${icon('x')}</button></div><p class="cad-part-name">${esc(title)}</p><p>${esc(p.desc)}</p>${dims}<div class="selected-actions"><button data-focus="${k}">${icon('focus')}この部品を拡大</button><button data-find-step="${k}">${icon('list')}関連する手順</button></div>`;$('#selected-card').hidden=false;translateDOM($('#selected-card'));}
function modal(html){$('#modal').classList.remove('manual-dialog');$('#modal-content').innerHTML=html;const dialog=$('#modal'),heading=$('#modal-content h2');if(heading){heading.id=heading.id||'modal-heading';dialog.setAttribute('aria-labelledby',heading.id);}else dialog.removeAttribute('aria-labelledby');translateDOM(dialog);dialog.showModal();document.body.classList.add('dialog-open');}
function help(){modal(`<span class="eyebrow" style="color:var(--orange)">操作方法</span><h2 class="modal-title" style="margin-top:12px">ガイドの使い方</h2><p class="modal-intro">手順を読み、部品と向きを写真で確認してください。取り付け位置は3Dモデルで確認できます。</p><div class="help-grid"><div>${icon('mouse')}<span><strong>モデルを回転する</strong><small>スマホは3Dモデルを1本指で回転できます。マウスはドラッグで回転します。</small></span></div><div>${icon('plus')}<span><strong>移動・拡大する</strong><small>スマホは2本指で移動・ピンチで拡大。マウスは右ドラッグで移動、ホイールで拡大します。</small></span></div><div>${icon('explode')}<span><strong>取り付け動作を確認する</strong><small>3Dの下の「再生」を押してください。スライダーで動作を途中まで戻せます。破線は移動方向、薄い形は取り付け位置です。</small></span></div><div>${icon('tag')}<span><strong>部品名を確認する</strong><small>部品を選択すると名前と関連する手順を表示します。</small></span></div></div><p class="modal-note">公式の手順番号を確認 → 写真と3Dで位置を確認 → チェックして次へ。進捗はこのブラウザーに自動保存されます。キーボードの←／→でも前後のステップへ進めます。</p><button class="primary-button" data-close-modal>閉じる ${icon('arrow-right')}</button>`);}
function about(){modal(`<span class="eyebrow">ASSEMBLY LAB</span><h2 class="modal-title">このガイドについて</h2><p class="modal-intro">CORE One+ (Gen 2) のキット組み立てと、CORE One+からGen 2へのアップグレードを練習するガイドです。</p><p class="modal-note">組み立ては公式マニュアル2454、アップグレードは2435に対応しています。初代CORE Oneは、先にCORE One+へアップグレードしてください。</p><p class="modal-note">3DはPrusa Research公式フルCADを基にしています。ホットエンドはコミュニティCAD、基板・ギア・配線など一部の部品は説明用の再現モデルです。出典と形状の制限は「出典・ライセンス」に記載しています。</p><p class="modal-note">3Dで位置と向きを確認し、ネジの種類、締め付け、配線、検査・校正は同じ番号の公式手順で確認してください。実機のセルフテストは、プリンターで実行します。キットの箱に記載された機種とガイドが一致することを確認してください。</p><div class="modal-links"><a href="https://help.prusa3d.com/manual/prusa-core-one-gen-2-kit-assembly_2454" target="_blank" rel="noopener">Gen 2 組み立て手順 ↗</a><a href="https://help.prusa3d.com/manual/prusa-core-one-to-gen-2-upgrade_2435" target="_blank" rel="noopener">Gen 2 アップグレード手順 ↗</a><a href="https://www.prusa3d.com/page/media-assets_987/" target="_blank" rel="noopener">ブランド資料 ↗</a><a href="./credits.html?v=20261112-113" target="_blank" rel="noopener">出典・ライセンス ↗</a></div>`);}

function library(event){libraryReturn.opened(event);modal(`<span class="eyebrow" style="color:var(--orange)">PARTS LIBRARY</span><h2 class="modal-title" style="margin-top:12px">パーツライブラリ</h2><p class="modal-intro">部品名またはユニット名で検索してください。</p><div class="library-mode"><button class="active" data-library-mode="units">ユニットから探す</button><button data-library-mode="cad">CAD内の全パーツ</button></div><input type="search" class="library-search" id="library-search" placeholder="部品名を検索…" aria-label="部品名を検索"><div id="library-cad-status" hidden><p class="modal-intro" role="status"></p><button type="button" class="subtle-button" id="library-retry-model" hidden></button></div><div class="library-list" id="library-list"></div>`);let mode='units';
 const search=$('#library-search'),list=$('#library-list'),status=$('#library-cad-status'),message=status.querySelector('[role=status]'),retry=$('#library-retry-model');
 const modes=[...$('#modal-content').querySelectorAll('[data-library-mode]')];
 const populate=()=>{
  const waiting=mode==='cad'&&!viewer?.loaded,failed=waiting&&viewerStatus==='failed';
  // Keep the retry target reachable without opening the 3D panel. If
  // it is about to disappear, return keyboard focus to the CAD mode.
  const focused=document.activeElement;
  if((!failed&&focused===retry)||(waiting&&list.contains(focused)))modes.find(b=>b.dataset.libraryMode==='cad').focus({preventScroll:true});
  status.hidden=!waiting;retry.hidden=!failed;
  if(waiting){
   const label=failed?$('#webgl-error h3').textContent:t('CADパーツを読み込み中です。');
   if(message.textContent!==label)message.textContent=label;
   if(failed)retry.textContent=t(viewerModuleReload?'ページを再読み込み':'3Dを再読み込み');
   list.replaceChildren();return;
  }
  const matches=partFilter(search.value);let entries;if(mode==='cad')entries=(viewer?.records||[]).filter(r=>r.key!=='alternate'&&(FLOWS.build.manualID!==2251||!PARTS[r.key]?.plus||PARTS[r.key]?.reused)).filter(r=>matches(t(r.name)+' '+r.name+' '+(r.sourceName||'')+' '+(PARTS[r.key]?.name||''))).map(r=>({key:r.key,name:r.name,sub:PARTS[r.key]?.name||r.key,id:r.id}));else entries=Object.entries(PARTS).filter(([,p])=>FLOWS.build.manualID!==2251||!p.plus||p.reused).filter(([,p])=>matches(p.name+' '+p.en)).map(([key,p])=>({key,name:p.name,sub:p.en}));
  list.innerHTML=entries.length?entries.map(e=>`<button class="library-item" data-library-part="${e.key}" ${e.id?`data-mesh="${e.id}"`:''}><span class="part-mini">${icon(PARTS[e.key]?.icon||'box')}</span><div><strong>${esc(e.name)}</strong><small>${esc(e.sub)}</small></div><span>${icon('arrow-up-right')}</span></button>`).join(''):'<p class="modal-intro">一致する部品がありません。別の名前で検索してください。</p>';translateDOM(list);
 };
 refreshLibrary=()=>{if(mode==='cad')populate();};search.oninput=populate;
 modes.forEach(b=>b.onclick=()=>{mode=b.dataset.libraryMode;if(mode==='cad')ensureViewer();modes.forEach(x=>x.classList.toggle('active',x===b));populate();});populate();
 // Replacing the open chapter dialog removes its focused button. Hand
 // focus to search, but don't pop up the keyboard from a touch activation.
 const touch=event.pointerType==='touch'||(!event.pointerType&&coarse.matches&&event.detail>0);
 const target=touch?$('#modal-heading'):$('#library-search');
 if(touch)target.tabIndex=-1;
 target.focus({preventScroll:true});
}
function refreshChecklist(){
 if(progress.refresh(state)){
  // Retain the persisted cursor for backups and route changes, but never
  // discard a genuine session-only edit after a failed save.
  if(saveSucceeded)heldPosition=true;
  // This is the same step. Remounting the photos would push the focused
  // checkbox behind the toolbar as soon as their placeholder expands.
  render({viewOnly:true,inlinePhotos:$('#instructions [data-step-photos]')});
 }
}
function complete(){
 refreshChecklist();
 const l=state[state.flow],s=current();
 // A confirmation that went stale is not a navigation. Keep the review
 // open and show the missing check instead of saving this tab's cursor.
 if(!checks(s).every((_,i)=>(l.checks[l.index]||[]).includes(i))){
  if(reviewIsCurrent())updateStepReview();
  focusNextCheck();
  return false;
 }
 if(reviewIsCurrent())$('#modal').close();
 sharedPreview=false;heldPosition=false;if(!l.done.includes(l.index))l.done.push(l.index);if(s.overview&&!s.final){go(l.index+1);return;}render();toast(s.final?'最後の手順を確認しました':'この手順を確認済みにしました');if(s.final){
  const active=eligible(), done=new Set(latestDone()), finished=active.filter(i=>done.has(i)).length;
  modal(guideFinishContent(icon,finished,active.length));
  syncResume(active);
 }}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-official-reference')){if(b.classList.contains('mobile-model-reference')){const actor=viewer?.sceneActors?.[viewer?.activeOperation??0];manualReference.openPhotos(actor?.officialInspectionPhotoID);}else manualReference.open();return;}
 if(b.id==='retry-model'||b.id==='library-retry-model'){if(viewerModuleReload)location.reload();else ensureViewer(true);return;}
 if(b.dataset.mobileView){setMobileView(b.dataset.mobileView);return;}
 if(b.id==='mobile-chapters'){chapterPicker();return;}
 if(b.id==='mobile-model-context'){reading.toggle();return;}
 if(b.id==='review-complete'){if(reviewIsCurrent())complete();return;}
 if(b.hasAttribute('data-first-unfinished')||b.hasAttribute('data-resume-chapter')){
  const refreshed=progress.refresh(state),chapter=b.dataset.resumeChapter;
  const active=eligible().filter(i=>chapter===undefined||FLOWS[state.flow].steps[i].chapter===Number(chapter));
  const i=active.find(i=>!state[state.flow].done.includes(i))??(chapter===undefined?undefined:active[0]);
  if(b.closest('#modal'))$('#modal').close();
  if(i!==undefined){
   if(compact.matches)mobileView='guide';
   go(i);
   const heading=$('#instructions h2');heading.tabIndex=-1;heading.focus({preventScroll:true});
  }else if(refreshed)render();
  return;
 }
 if(b.hasAttribute('data-open-library')){library(e);return;}
 if(b.dataset.flow){if(b.closest('#modal'))$('#modal').close();switchFlow(b.dataset.flow);if(compact.matches)setMobileView(mobileView);return;}
 if(b.dataset.chapter!==undefined){
  const chapter=Number(b.dataset.chapter);
  const restore=e.detail===0&&!e.pointerType&&document.activeElement===b&&b.matches('#chapters .chapter-button');
  go(FLOWS[state.flow].steps.findIndex(s=>s.chapter===chapter));
  // Changing chapters rebuilds the sidebar. Let Tab continue into its newly opened steps.
  if(restore&&!b.isConnected&&document.activeElement===document.body)$('#chapters .chapter-button[data-chapter="'+chapter+'"][aria-expanded="true"]')?.focus({preventScroll:true});
  return;
 }
 if(b.dataset.step!==undefined){
  const step=Number(b.dataset.step);
  // Only keyboard activation of a focused dot should restore focus after render.
  const restoreDot=e.detail===0&&!e.pointerType&&document.activeElement===b&&b.matches('#step-dots .step-dot');
  if(b.closest('#chapter-menu'))$('#modal').close();
  go(step);
  if(restoreDot)restoreStepNavigationFocus(b);
  return;
 }
 if(b.dataset.operation!==undefined){playOperation(Number(b.dataset.operation));return;}
 if(b.hasAttribute('data-cad-reference-step')){const step=FLOWS.build.steps.find(s=>s.officialId===Number(b.dataset.cadReferenceStep));if(step)manualReference.openReference({step,flow:FLOWS.build,flowId:'build',returnLabel:'3Dに戻る',returnFocus:$('#cad-photo-check')},b.dataset.cadReferencePhoto);return;}
 if(b.id==='cad-photo-check'){showCadPhotos();return;}
 if(b.id==='head-inspect'){focusPart('head');return;}
 if(b.dataset.part){focusPart(b.dataset.part);return;}
 if(b.dataset.view){closeCameraPresets();viewer?.setView(b.dataset.view);syncSceneControls(viewer);return;}
 if(b.dataset.compare){comparison=b.dataset.compare;render({viewOnly:true});return;}
 if(b.hasAttribute('data-close-selection')){$('#selected-card').hidden=true;return;}
 if(b.dataset.focus){if(viewer?.loaded&&!viewer.focus(b.dataset.focus,selectedMesh))toast('この部品は現在の3D表示に含まれていません。');return;}
 if(b.dataset.findStep){
  const key=b.dataset.findStep,match=(flow,variant)=>FLOWS[flow].steps.findIndex((step,i)=>
   i>0&&(!step.variant||step.variant===variant)&&step.parts.includes(key));
  const local=match(state.flow,state.build.variant);
  if(local>=0){go(local);return;}
  const fallback=PARTS[key].old?'upgrade':'build';
  // Resolve a destination before touching progress or closing the part card.
  // A valid cross-guide jump should write just the actual destination.
  if(fallback!==state.flow){
   const variant=progress.transfer(state,sharedPreview||heldPosition).state.build.variant;
   const target=match(fallback,variant);
   if(target>=0){switchFlow(fallback,target);return;}
  }
  toast('この部品はユニットの一部として取り付けます');return;
 }
 if(b.hasAttribute('data-close-modal')){$('#modal').close();return;}
 if(b.dataset.libraryPart){const k=b.dataset.libraryPart;libraryReturn.forget();$('#modal').close();explore=true;comparison=PARTS[k]?.old?'before':'after';render({viewOnly:true});const mesh=b.dataset.mesh?viewer?.records.find(x=>x.id===b.dataset.mesh)?.mesh:undefined;focusPart(k,mesh);return;}
 if(b.id==='complete-step'){
  if(b.classList.contains('jump-to-check')){focusNextCheck();return;}
  // A checked overview replaces this button when it opens the next step.
  const restore=e.isTrusted&&e.detail===0&&!e.pointerType&&document.activeElement===b;
  const flow=state.flow,index=state[flow].index;
  if(complete()!==false&&restore&&saveSucceeded&&state.flow===flow&&state[flow].index>index&&
   !b.isConnected&&document.activeElement===document.body){
   const heading=$('#instructions h2');heading.tabIndex=-1;heading.focus({preventScroll:true});
  }
  return;
 }
 if(b.id==='play-animation')playOperation(0);if(b.id==='learn-controls')help();if(b.id==='focus-reference'){if(compact.matches)setMobileView('model');else ensureViewer();viewer?.setView(current().view||'perspective');syncSceneControls(viewer);}
});
$('#instructions').addEventListener('change',e=>{if(e.target.id==='handle-variant'){state.build.variant=e.target.value;go(state[state.flow].index);return;}if(e.target.dataset.check===undefined)return;const i=Number(e.target.dataset.check);if(setStepCheck(i,e.target.checked))$(`#instructions [data-check="${i}"]`)?.focus?.({preventScroll:true});});
$('#modal').addEventListener('change',e=>{if(!reviewIsCurrent())return;if(e.target.id==='review-variant'&&current().chooseVariant){state.build.variant=e.target.value;$('#modal').close();go(state[state.flow].index);return;}if(e.target.dataset.reviewCheck!==undefined)setStepCheck(Number(e.target.dataset.reviewCheck),e.target.checked);});
bindStepDirection($('#previous'),()=>go(state[state.flow].index-1,-1));
bindStepDirection($('#next'),()=>go(state[state.flow].index+1));
$('#help').onclick=help;$('#about').onclick=about;$('#library-nav').onclick=library;$('#workspace-nav').onclick=()=>$('#workspace').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
$('#modal-close').onclick=()=>$('#modal').close();$('#modal').addEventListener('click',e=>{if(e.target!==$('#modal'))return;const r=$('#modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('#modal').close();});
$('#board-compare').onclick=()=>{
 if(!viewer?.operationScene?.plan.boardInspection||!viewer.sceneActors?.length)return;
 const actors=viewer.sceneActors,fromPort=actors[viewer.activeOperation]?.checkSocket;
 const index=actors.findIndex(a=>fromPort?!a.checkSocket:a.checkSocket===viewer.lastSocket);
 viewer.manualCamera=false;
 viewer.seek((Math.max(index,0)+.5)/actors.length);
 viewer.resetCamera();
 syncSceneControls(viewer);
 syncSharedLocation();
};
$('#operation-play').onclick=()=>{viewer?.togglePlayback();syncSharedLocation();};
$('#operation-start').onclick=()=>{viewer?.seek(0);syncSharedLocation();};
$('#operation-end').onclick=()=>{viewer?.seek(1);syncSharedLocation();};
$('#operation-progress').oninput=e=>{viewer?.seek(Number(e.target.value)/1000);syncSharedLocation();};
$('#camera-reset').onclick=()=>{closeCameraPresets();viewer?.resetCamera();syncSceneControls(viewer);};$('#zoom-in').onclick=()=>viewer?.zoom(.83);$('#zoom-out').onclick=()=>viewer?.zoom(1.2);
function toggle(id,fn){const b=$(id);b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));b.classList.toggle('active',on);fn(on);};}toggle('#labels-toggle',v=>viewer?.setLabels(v));toggle('#ghost-toggle',v=>viewer?.setGhost(v));
$('#door-toggle').onclick=()=>{
 if(!viewer?.loaded||!viewer.operationScene?.full)return;
 viewer.setDoor(!viewer.doorOpen);
 syncSceneControls(viewer);
};
function placeOperationPanel(){const expanded=document.fullscreenElement||$('#stage').classList.contains('is-expanded');$('#fullscreen').setAttribute('aria-expanded',String(!!expanded));if(expanded){$('#stage').append($('#operation-panel'));$('#stage').append($('.mobile-bottom'));}else{$('#model-panel').insertBefore($('#operation-panel'),$('.step-navigation'));document.body.append($('.mobile-bottom'));}syncModelBackground($('#stage'),expanded);requestAnimationFrame(()=>viewer?.resize());}
document.addEventListener('fullscreenchange',()=>{const wasExpanded=$('#fullscreen').getAttribute('aria-expanded')==='true';placeOperationPanel();if(wasExpanded&&!document.fullscreenElement&&!$('#stage').classList.contains('is-expanded'))$('#fullscreen').focus({preventScroll:true});});
$('#screenshot').onclick=()=>{if(viewer?.loaded){viewer.saveImage();toast('3D画像を保存しました');}else toast('3Dモデルを準備中です');};
let closingModel=false;
async function closeModelFullscreen(){
 if(closingModel)return;
 closingModel=true;
 try{
  if(document.fullscreenElement){
   try{await document.exitFullscreen();}
   catch{
    if(document.fullscreenElement){
     if(guideHidesModel()&&!referenceOnly())setMobileView('model',false);
     $('#model-fullscreen-close').focus({preventScroll:true});
     return;
    }
   }
  }
  $('#stage').classList.remove('is-expanded');
  document.body.classList.remove('model-expanded');
  placeOperationPanel();
  requestAnimationFrame(()=>{
   viewer?.resize();
   if(document.querySelector('dialog[open]')||document.fullscreenElement||$('#stage').classList.contains('is-expanded'))return;
   if(guideHidesModel()){
    const heading=$('#instructions h2');heading.tabIndex=-1;heading.focus({preventScroll:true});
   }else $('#fullscreen').focus({preventScroll:true});
  });
 }finally{closingModel=false;}
}
$('#fullscreen').onclick=async()=>{if(document.fullscreenElement||$('#stage').classList.contains('is-expanded')){await closeModelFullscreen();return;}try{if($('#stage').requestFullscreen){await $('#stage').requestFullscreen();placeOperationPanel();$('#model-fullscreen-close').focus({preventScroll:true});return;}}catch{}$('#stage').classList.add('is-expanded');document.body.classList.add('model-expanded');placeOperationPanel();$('#model-fullscreen-close').focus({preventScroll:true});requestAnimationFrame(()=>viewer?.resize());};
$('#model-fullscreen-close').onclick=()=>closeModelFullscreen();

$('#reset-progress').onclick=()=>{modal(`<h2 class="modal-title">このガイドを最初から</h2><p class="modal-intro">「${esc(FLOWS[state.flow].title)}」の進捗とチェックをリセットします。もう一方のガイドの進捗は残ります。</p><div class="reset-dialog-actions"><button class="subtle-button" data-close-modal>キャンセル</button><button class="primary-button" id="confirm-reset">最初からはじめる</button></div>`);
 transfer.bindReset($('#confirm-reset'),()=>{viewer?.setView('perspective');toast('このガイドの進捗をリセットしました');});
};
installGuideShortcuts(direction=>go(state[state.flow].index+direction,direction),closeModelFullscreen);
const cv=document.createElement('button');cv.id='complete-view';cv.className='complete-view';completeViewLabel(cv,false);cv.setAttribute('aria-pressed','false');$('.stage-actions').prepend(cv);cv.onclick=()=>{explore=!explore;if(!explore)comparison='after';render({viewOnly:true});};
document.addEventListener('error',e=>{if(e.target.matches?.('.reference-photo img'))e.target.hidden=true;},true);
bindStepDirection($('#mobile-previous'),()=>{const n=navState();if(n.previous!==undefined)go(n.previous,-1);});
bindStepDirection($('#mobile-next'),()=>{const n=navState();if(n.next!==undefined)go(n.next);});
$('#mobile-complete').onclick=()=>{
 // Refresh the boxes, not the user's intent: a checklist jump or preview
 // cannot become a confirmation if another tab checked the last box.
 const action=navState();
 refreshChecklist();
 const n=navState();
 if(action.previewNext||n.previewNext){if(n.next!==undefined)go(n.next);return;}
 if(action.readFirst||n.readFirst){showStepReview();return;}
 if(action.disabled||n.disabled){
  focusNextCheck();
  return;
 }
 const before=state[state.flow].index,final=current().final;if(n.verified&&!final){if(n.next!==undefined)go(n.next);return;}if(complete()===false)return;if(!final&&state[state.flow].index===before&&n.next!==undefined)go(n.next);};
$('#touch-model-toggle').onclick=()=>{if(!viewer?.loaded){toast('3Dモデルを読み込み中です。');return;}viewer.setInteraction(!viewer.interactionEnabled);};
$('#modal').addEventListener('close',()=>{if($('#modal').open)return;document.body.classList.remove('dialog-open');refreshLibrary=undefined;libraryReturn.closed();});
compact.addEventListener('change',()=>{updateMobile();if(!compact.matches)ensureViewer();requestAnimationFrame(()=>viewer?.resize());});
$('.tab-end').innerHTML=languageControl();$('.header-right').insertAdjacentHTML('afterbegin',languageControl());
bindGuideLanguageControls({
 load:next=>selectReadingLanguage(next,{persist:!sharedPreview}),current:currentLanguage,
 render(){const referenceOpen=manualReference.isOpen();if(!referenceOpen)$('#modal').close();render({viewOnly:true});viewer?.localize?.();translateDOM();if(referenceOpen)manualReference.reopen();},
 failed:next=>toast(languageLoadError(gen2Preview?next:currentLanguage()))
});
// Restoring a working tab can retry its own save, but must not redirect
// the directory's Continue link away from a more recently chosen guide.
const restoringGuide=isWorkingStep(location.href)&&performance.getEntriesByType('navigation')[0]?.type==='reload';
renderIcons();render({remember:!restoringGuide});translateDOM();if(initialLanguageError)toast(initialLanguageError);else if(recheckCount)toast(`${recheckCount}手順をもう一度確認してください。確認項目に未チェックがあります。`);if(!compact.matches||mobileView==='model')ensureViewer();

function pauseForReference(){pendingFocus=undefined;pendingOperation=undefined;if(viewer?.playing)viewer.togglePlayback();if(viewer)viewer.autoplayPending=false;}
function pauseForSharing(){
 // Share can open before 3D finishes loading. Pin the selected operation at
 // its start so delayed playback neither changes the link nor starts later.
 const queued=pendingOperation;
 const anchor=queued?.context===operationContext()&&!explore&&comparison!=='before'&&!referenceOnly()
  ?operationAnchor(ASSEMBLY_PLAN[state.flow][current().officialId].actors,queued.index):null;
 pauseForReference();
 if(anchor){
  pendingSharedStep=guideTarget(buildAssemblyStepURL(location.href,{...sharedContext(false),...anchor}));
  syncSharedLocation();
 }
}
manualReference=createManualReference({dialog:$('#modal'),content:$('#modal-content'),modal,context:()=>({step:current(),flow:FLOWS[state.flow],flowId:state.flow,returnLabel:compact.matches&&mobileView!=='model'?'ガイドに戻る':'3Dに戻る'}),pause:pauseForReference,inlineContainer:()=>$('#instructions')});
manualReference.mountInline();

// Keep browser/OS sharing on the current operation without writing history on
// every animation frame. Only changes to the active action replace the URL.
let lastSharedOperation;
const shareOperationObserver=new MutationObserver(()=>{
 const marker=[state.flow,current().officialId,state.build.variant,mobileView,comparison,explore,viewer?.activeOperation,viewer?.sceneActors?.length].join(':');
 if(marker!==lastSharedOperation){lastSharedOperation=marker;syncSharedLocation();}
});
shareOperationObserver.observe($('#operation-position'),{childList:true,subtree:true,characterData:true});
const captureHistoryFocus=createHistoryStepFocus(()=>[
 $('#model-fullscreen-close'),compact.matches&&!guideHidesModel()?$('#mobile-model-context'):$('#instructions h2'),$('#fullscreen'),$('#mobile-chapters')
]);
let sharedNavigation=Promise.resolve(),sharedNavigationAttempt=0;
addEventListener('popstate',()=>{
 const href=location.href,attempt=++sharedNavigationAttempt,restoreFocus=captureHistoryFocus();
 const localEntry=workingAssemblyEntry(href)||isWorkingStep(href);
 restoringAddress=true;
 sharedNavigation=sharedNavigation.then(async()=>{
  if(attempt!==sharedNavigationAttempt)return;
  const requested=new URL(href).searchParams.get('lang');
  if((gen2Preview?isLanguageAvailable(requested):['ja','en','cs','de'].includes(requested))&&requested!==currentLanguage())try{
   if(await selectReadingLanguage(requested,gen2Preview?{persist:!new URL(href).searchParams.has('step')}:undefined)&&gen2Preview)viewer?.localize?.();
  }catch{toast(gen2Preview?languageLoadError(requested):'言語を読み込めませんでした。もう一度お試しください。');}
  if(attempt!==sharedNavigationAttempt)return;
  restoringAddress=false;
  const target=guideTarget(href);
  if(!target.valid){restoreFocus(false);if(target.invalid)toast('指定された手順が見つかりませんでした。工程一覧から選択してください。');return;}
  libraryReturn.forget();$('#modal').close();document.querySelector('.step-share-dialog[open]')?.close('navigate');
  progress.changeFlow(state,target.flow,sharedPreview||heldPosition);heldPosition=false;
  state=applyAssemblyStepLink(state,target);sharedPreview=target.requested&&!localEntry;pendingSharedStep=target;comparison=target.comparison;explore=target.explore;mobileView=target.view||mobileView;nextHistoryMode='replace';pendingFocus=undefined;pendingOperation=undefined;renderNavigation();restoreFocus();if(mobileView==='model'||!compact.matches)ensureViewer();
 }).catch(error=>{if(attempt===sharedNavigationAttempt)restoringAddress=false;restoreFocus(false);console.error(error);});
});
if(initialSharedStep.invalid)toast('指定された手順が見つかりませんでした。工程一覧から選択してください。');

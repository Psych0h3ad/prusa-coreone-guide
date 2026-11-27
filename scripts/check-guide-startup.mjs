import assert from'node:assert/strict';import fs from'node:fs';import vm from'node:vm';
const code=fs.readFileSync('dist/guide-startup.js','utf8'),namespace=await import('data:text/javascript,export const ready=true;');
const flush=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);};let checks=0;const ok=(value,message)=>{assert(value,message);checks++;};
function fixture({lang='ja',forced,hidden=false,sessionState=new Map(),sessionBlocked=false}={}){
 let now=0,next=0,resolve,reject,calls=0,reloads=0;const timers=new Map(),events=new Map(),docEvents=new Map(),errors=[],entry='./app.js?v=20261117-193',gate=new Promise((yes,no)=>{resolve=yes;reject=no;});
 const node=()=>({textContent:'',hidden:false,attrs:{},remove(){this.removed=true;},setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},hasAttribute(k){return k in this.attrs;}}),title=node(),detail=node(),elapsed=node(),progress=node(),button=node(),style=node(),panel=node(),main=node(),header=node();header.setAttribute('inert','');
 panel.querySelector=s=>s==='progress'?progress:button;const all={'guide-startup':panel,'guide-startup-title':title,'guide-startup-detail':detail,'guide-startup-elapsed':elapsed,'guide-startup-style':style};
 const doc={hidden,documentElement:{lang:'ja',dataset:{}},currentScript:{src:'https://guide.test/guide-startup.js?v=198',dataset:{guideEntry:entry,...(forced?{guideLanguage:forced}:{})}},getElementById:id=>all[id],querySelectorAll:()=>[header,main],addEventListener:(k,v)=>docEvents.set(k,v),removeEventListener:(k,v)=>{if(docEvents.get(k)===v)docEvents.delete(k);}};
 const location={href:'https://guide.test/index.html?step=983329&op=4&lang='+lang+'#position',reload(){reloads++;}},beforeURL=location.href,storage=new Map([['progress','preserved']]);
 const context=vm.createContext({document:doc,location,localStorage:{getItem:k=>storage.get(k)||null},sessionStorage:{getItem:k=>{if(sessionBlocked)throw Error('Storage blocked');return sessionState.get(k)||null;},setItem:(k,v)=>{if(sessionBlocked)throw Error('Storage blocked');sessionState.set(k,v);},removeItem:k=>{if(sessionBlocked)throw Error('Storage blocked');sessionState.delete(k);}},performance:{now:()=>now},URL,Promise,console:{error:(...v)=>errors.push(v)},setTimeout:(cb,delay)=>{const id=++next;timers.set(id,{cb,at:now+delay});return id;},clearTimeout:id=>timers.delete(id),addEventListener:(k,v)=>events.set(k,v),removeEventListener:(k,v)=>{if(events.get(k)===v)events.delete(k);}});
 const script=new vm.Script(code,{importModuleDynamically:specifier=>{calls++;assert.equal(specifier,'https://guide.test/app.js?v=20261117-193');return gate.then(()=>namespace);}});script.runInContext(context);
 return{doc,panel,title,detail,elapsed,progress,button,main,header,timers,errors,events,docEvents,storage,location,beforeURL,calls:()=>calls,reloads:()=>reloads,sessionState,resolve,reject,runAgain:()=>script.runInContext(context),advance(ms){now+=ms;for(const[id,timer]of[...timers])if(timer.at<=now){timers.delete(id);timer.cb();}}};
}
for(const lang of['ja','en','cs','de']){
 const f=fixture({lang});await flush();ok(f.calls()===1,'one initial import');ok(f.doc.documentElement.dataset.guideStartup==='loading','visible loading state');ok(f.main.hasAttribute('inert')&&f.header.hasAttribute('inert'),'uninitialized controls are inert');ok(f.panel.lang===lang,'guard uses requested language');ok(f.title.textContent&&f.button.textContent,'loading and recovery labels exist');
 f.runAgain();await flush();ok(f.calls()===1,'repeated guard cannot create a second module graph');f.advance(31000);ok(f.doc.documentElement.dataset.guideStartup==='slow','long import has bounded feedback');ok(f.calls()===1,'timeout keeps original request instead of starting another');ok(!f.panel.removed,'pending import retains feedback');ok(f.elapsed.textContent.includes('31'),'elapsed reflects actual clock');
 f.resolve();await flush();ok(f.doc.documentElement.dataset.guideStartup==='ready'&&f.panel.removed,'late success clears feedback');ok(!f.main.hasAttribute('inert')&&f.header.hasAttribute('inert'),'restore prior inert values rather than enabling everything');ok(f.timers.size===0&&f.events.size===0&&f.docEvents.size===0,'success releases all timers and listeners');ok(f.location.href===f.beforeURL&&f.storage.get('progress')==='preserved','startup does not mutate step URL or saved progress');
}
{
 const f=fixture();await flush();f.reject(Error('Unavailable dependency'));await flush();ok(f.doc.documentElement.dataset.guideStartup==='failed','dependency failure produces an error state');ok(f.panel.attrs.role==='alert'&&f.panel.attrs['aria-busy']==='false'&&f.progress.hidden,'error stops the progress indicator');ok(f.title.textContent==='ガイドを読み込めませんでした'&&f.errors.length===1,'failure is visible and retained in console');ok(f.timers.size===0&&f.events.size===0&&f.docEvents.size===0,'error releases timers and listeners');ok(f.calls()===1&&f.reloads()===0&&f.location.href===f.beforeURL,'application failure neither retries the module nor navigates automatically');
}
{
 const f=fixture({hidden:true,lang:'de',forced:'ja'});await flush();ok(f.panel.lang==='ja','Original registration can force its supported Japanese');ok(f.timers.size===0,'hidden document has no periodic timer');f.doc.hidden=false;f.docEvents.get('visibilitychange')();ok(f.timers.size===1,'visibility resumes one timer');f.events.get('pagehide')({persisted:true});ok(f.timers.size===0,'bfcache suspends the timer');f.events.get('pageshow')();ok(f.timers.size===1,'bfcache restore resumes the same request');f.resolve();await flush();ok(f.calls()===1,'bfcache does not duplicate the import');
}
{
 const f=fixture();await flush();f.events.get('pagehide')({persisted:false});f.resolve();await flush();ok(f.timers.size===0&&f.events.size===0&&f.docEvents.size===0,'document close cleans up');ok(!f.panel.removed,'a retired document ignores late import completion');
}
for(const lang of['ja','en','cs','de']){
 const sessionState=new Map(),f=fixture({lang,sessionState});await flush();f.reject(new TypeError('Failed to fetch dynamically imported module: https://guide.test/app.js'));await flush();
 ok(f.reloads()===1&&f.calls()===1,'network module failure requests one new document, not a second in-document graph');ok(f.doc.documentElement.dataset.guideStartup==='retrying'&&f.title.textContent,'automatic recovery has a localized state');ok(sessionState.size===1,'retry guard is saved before navigation');ok(f.location.href===f.beforeURL&&f.storage.get('progress')==='preserved','reload retains step/action URL and saved progress');ok(f.timers.size===0&&f.events.size===0&&f.docEvents.size===0,'retry retires old document listeners and timers');ok(f.errors.length===1,'original failure is retained');
 const again=fixture({lang,sessionState});await flush();again.reject(new TypeError('Failed to fetch dynamically imported module: https://guide.test/app.js'));await flush();ok(again.reloads()===0&&again.doc.documentElement.dataset.guideStartup==='failed','a repeated network failure stops at the manual retry');ok(again.panel.attrs.role==='alert'&&again.progress.hidden,'exhausted recovery is visible');
 const success=fixture({lang,sessionState});await flush();success.resolve();await flush();ok(sessionState.size===0,'successful startup retires the previous retry guard');
 const future=fixture({lang,sessionState});await flush();future.reject(new TypeError('Importing a module script failed.'));await flush();ok(future.reloads()===1,'a later independent failed load can recover after success');
}
for(const message of['error loading dynamically imported module: example','Importing a module script failed.','Failed to load module script']){const f=fixture();await flush();f.reject(new TypeError(message));await flush();ok(f.reloads()===1,'supported browser module-network messages recover once');}
for(const error of[new TypeError('Application control missing'),new SyntaxError('Unexpected token'),new Error('Failed to fetch dynamically imported module')]){const f=fixture();await flush();f.reject(error);await flush();ok(f.reloads()===0&&f.doc.documentElement.dataset.guideStartup==='failed','application, syntax and non-TypeError failures are not hidden by reload');}
{const f=fixture({sessionBlocked:true});await flush();f.reject(new TypeError('Failed to fetch dynamically imported module'));await flush();ok(f.reloads()===0&&f.doc.documentElement.dataset.guideStartup==='failed','blocked storage retains manual recovery without risking a reload loop');}
for(const[page,module]of[['index','./app.js'],['original','./original/bootstrap.js'],['maintenance','./maintenance.js']]){
 const html=fs.readFileSync('dist/'+page+'.html','utf8');
 const imports=JSON.parse(html.split('<script type="importmap">')[1].split('</script>')[0]).imports;
 const entry=imports[module],startup=imports['./guide-startup.js'];
 ok(typeof entry==='string'&&entry.startsWith(module+'?v='),'canonical entry belongs to the correct application or edition');
 ok((html.match(/id="guide-startup"/g)||[]).length===1,'one static fallback per document');
 ok(startup.startsWith('./guide-startup.js?v=')&&html.includes('<script defer src="'+startup+'"'),'fallback uses the same startup helper as this edition');
 ok(html.includes('onclick="location.reload()"'),'recovery works even if the classic helper itself cannot download');
 ok(html.includes('data-guide-entry="'+entry+'"'),'entry follows the canonical application module');
 ok(!html.includes('type="module" src="'+entry+'"'),'no eager duplicate application entry');
 ok(html.includes('data-no-translate><div><h2 id="guide-startup-title"'),'application translation does not alter guard labels');
 const shared=new URL('https://guide.test/simulator/'+page+'.html?step=841662&lang=cs');
 const base=new URL(html.match(/<base\s+href="([^"]+)"/i)?.[1]??shared.href,shared);
 const skip=new URL(html.match(/class="skip" href="([^"]+)"/)[1],base);
 ok(skip.pathname===shared.pathname&&skip.search===shared.search&&!!skip.hash,'skip link preserves the shared edition, language and step');
 ok(html.includes('id="'+skip.hash.slice(1)+'" tabindex="-1"'),'keyboard focus can move to the skip destination');
}
console.log('PASS_GUIDE_STARTUP: '+checks+' checks; four languages, single import, slow/late success, failure, page lifecycle and exact entry ownership. Node VM; browser verification remains separate.');

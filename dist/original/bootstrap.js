import {originalExitLanguage} from './authored-languages.js';
import {installOriginal} from './register.js';
const registration=installOriginal();
const url=new URL(location.href);url.searchParams.set('flow','build');history.replaceState(history.state,'',url);
// Other editions start a fresh document with their own canonical module graph.
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-flow="upgrade"]');if(!button)return;
 event.preventDefault();event.stopImmediatePropagation();
 const target=new URL('./index.html?flow=upgrade',document.baseURI);
 target.searchParams.set('lang',originalExitLanguage(document.documentElement.lang));
 location.assign(target);
},true);
document.documentElement.dataset.edition=registration.edition;
await import('../app.js?v=20261113-118');

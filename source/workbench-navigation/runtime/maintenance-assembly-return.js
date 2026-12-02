// SPDX-License-Identifier: MIT
const labels={ja:'元の手順に戻る',en:'Back to my step',cs:'Zpět na původní krok',de:'Zurück zu meinem Schritt'};
const pages=['index.html','original.html','gen2.html'];
const fields=['flow','step','variant','view','lang','compare','explore','action','op','at'];
const stateKey='assemblyServiceOrigin';
const storageKey='assembly-service-hop:'+new URL('.',location.href).pathname;
const prefix='#assembly-hop=';

function stepURL(raw){
 if(typeof raw!=='string')return null;
 const url=new URL(raw,location.href);
 const name=pages.find(page=>new URL(page,location.href).pathname===url.pathname);
 if(url.origin!==location.origin||!name||!['build','upgrade'].includes(url.searchParams.get('flow'))||
    !/^[1-9]\d{0,12}$/.test(url.searchParams.get('step')??''))return null;
 const result=new URL(name,location.href);
 for(const key of fields){
  const values=url.searchParams.getAll(key);
  if(values.length>1)return null;
  if(values.length)result.searchParams.set(key,values[0]);
 }
 return result.href;
}

function receive(){
 if(!location.hash.startsWith(prefix))return history.state?.[stateKey];
 const ticket=location.hash.slice(prefix.length),destination=new URL(location.href);
 destination.hash='';
 let accepted=null;
 try{
  const hop=JSON.parse(sessionStorage.getItem(storageKey));
  const sameOrigin=!document.referrer||new URL(document.referrer).origin===location.origin;
  if(sameOrigin&&hop?.ticket===ticket&&hop.to===destination.href&&typeof hop.origin?.working==='boolean'&&
     typeof hop.origin.href==='string'&&stepURL(hop.origin.href)===hop.origin.href){
   accepted=hop.origin;
   sessionStorage.removeItem(storageKey);
  }
 }catch{/* A plain or copied URL cannot grant a working session. */}
 history.replaceState({...history.state,[stateKey]:accepted},'',destination);
 return accepted;
}

function ordinary(e,a){
 return a&&!e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&(!a.target||a.target==='_self');
}
function markLink(link,origin){
 const plain=link.href,url=new URL(plain);
 if(url.origin!==location.origin)return;
 try{
  const ticket=crypto.randomUUID();
  sessionStorage.setItem(storageKey,JSON.stringify({ticket,to:url.href,origin}));
  url.hash=prefix.slice(1)+ticket;
 }
 catch{return;} // Keep the native link available when tab storage is disabled.
 // Let the ordinary anchor activation honor its referrer policy and browser history.
 link.href=url.href;
 setTimeout(()=>{if(link.href===url.href)link.href=plain;},0);
}

export function workingAssemblyEntry(href){
 const origin=receive();
 if(origin?.working!==true)return false;
 const url=new URL(href),from=new URL(origin.href);
 return url.pathname===from.pathname&&['flow','step'].every(k=>url.searchParams.get(k)===from.searchParams.get(k));
}
export function bindMaintenanceDeparture(working,sync){
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a.maintenance-entry,a[data-maintenance-departure]');
  if(!ordinary(e,link))return;
  sync(); // Sample live playback even when the address still shows the preceding frame.
  const href=stepURL(location.href);
  if(!href)return;
  const origin={href,working:working()};
  history.replaceState({...history.state,[stateKey]:origin},'');
  markLink(link,origin);
  link.closest('dialog[open]')?.close();
 });
}
export function assemblyReturnLink(){
 const origin=receive();
 if(!origin?.href||!stepURL(origin.href))return null;
 const link=document.createElement('a');
 link.href=origin.href;link.className='assembly-return';
 link.addEventListener('click',e=>{if(ordinary(e,link))markLink(link,origin);});
 // An initial-setup header link opens another maintenance document.
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('.service-header a[href]');
  if(!ordinary(e,a))return;
  const to=new URL(a.href);
  if(to.origin===location.origin&&to.pathname===location.pathname&&!to.searchParams.has('step'))markLink(a,origin);
 });
 return (lang,view)=>{
  const anchor=document.querySelector(view==='screen'?'#service-screen > .guide-access-link':'#official-open');
  if(link.nextElementSibling!==anchor)anchor.before(link);
  link.textContent=labels[lang]??labels.en;
 };
}

// SPDX-License-Identifier: MIT
// A shared link or a saved choice outranks the browser's preferred languages.
// Do not write browser-derived defaults to storage just for opening the directory.
export function guideLanguage(query, saved, browser=globalThis.window?.navigator) {
 const supported=['ja','en','cs','de'];
 for(const value of [query,saved]){
  if(supported.includes(value))return value;
 }
 const tags=browser?.languages?.length?browser.languages:[browser?.language];
 for(const tag of tags){
  const code=String(tag||'').split('-')[0].toLowerCase();
  if(supported.includes(code))return code;
 }
 return 'ja';
}

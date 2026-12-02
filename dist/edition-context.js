// Code MIT. Edition metadata follows the corresponding Prusa manuals.
const plus={id:'plus',label:'CORE One+',model:'Prusa CORE One+',beforeModel:'Prusa CORE One',buildTitle:'CORE One+ 組み立てガイド',upgradeTitle:'CORE One → CORE One+ アップグレード',upgradeModel:'CORE One → CORE One+',progressKey:'prusa-assembly-lab-manual-v2',photoPrefixes:{build:'build',upgrade:'upgrade'}};
const original={id:'original2251',label:'CORE One（初代）',model:'Prusa CORE One',beforeModel:'Prusa CORE One',buildTitle:'CORE One 組み立てガイド',upgradeTitle:plus.upgradeTitle,upgradeModel:plus.upgradeModel,progressKey:'prusa-assembly-lab-original2251-v1',photoPrefixes:{build:'original2251-build',upgrade:'upgrade'}};
const gen2={id:'core-one-plus-gen2',label:'CORE One+ Gen2',model:'Prusa CORE One+ Gen2',beforeModel:'Prusa CORE One+',buildTitle:'CORE One+ Gen2 組み立てガイド',upgradeTitle:'CORE One+ → Gen2 アップグレード',upgradeModel:'CORE One+ → CORE One+ Gen2',progressKey:'prusa-assembly-lab-gen2-2454-2435-v1',photoPrefixes:{build:'gen2-build',upgrade:'gen2-upgrade'}};
export function editionContext(flows){
 if(flows?.build?.manualID===2454){if(flows.upgrade?.manualID!==2435)throw Error('Gen2 requires its own assembly2454 and upgrade2435 source graphs');return gen2;}
 if(flows?.build?.manualID===2251)return original;
 if(flows?.build&&flows?.upgrade&&(flows.build.manualID===undefined||flows.build.manualID===2321)&&(flows.upgrade.manualID===undefined||flows.upgrade.manualID===2338))return plus;
 throw Error('Unsupported assembly source edition');
}
export const progressKeyFor=flows=>editionContext(flows).progressKey;
export function referenceKeyFor(flows,flow,chapter){
 if(!['build','upgrade'].includes(flow)||!flows?.[flow]||!Number.isInteger(chapter)||chapter<0)throw Error('Invalid edition reference');
 return `${editionContext(flows).photoPrefixes[flow]}-${chapter}`;
}
export function editionChoices({includeGen2=false}={}){
 const choices=[{id:'original2251',label:original.label,href:'./original.html?flow=build',languages:['ja','en','cs','de']},{id:'plus',label:plus.label,href:'./index.html?flow=build',languages:['ja','en','cs','de']}];
 if(includeGen2)choices.push({id:gen2.id,label:gen2.label,href:'./gen2.html?flow=build',languages:['ja','en','cs','de']});
 return choices;
}
export function modelLabelFor(flows,{flow,comparison='after',index=0,explore=false,final=false}={}){
 const e=editionContext(flows);if(e.id==='original2251')return flows.build.editionLabel||e.model;
 if((e.id==='plus'||flow==='upgrade')&&comparison==='before')return e.beforeModel;
 if(flow==='build'||explore||final)return e.model;
 return index===0?e.beforeModel:e.upgradeModel;
}
export function pageTitleFor(flows,flow){const e=editionContext(flows);return flow==='build'?(e.id==='original2251'?flows.build.title:e.buildTitle):e.upgradeTitle;}

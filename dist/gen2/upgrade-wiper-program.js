import {labels} from './upgrade-wiper-labels.js';
import {ref,stages,samplePart} from './upgrade-wiper-motion.js';

const plans=[
 [['holder',[1117017,1117018],'holder'],['pad',[1117019],'pad','film'],['nutPrep',[1117020],'nut'],['short',[1117021],'short'],['long',[1117022],'long'],['recovered',[1117023],'joint']],
 [['load',[1117087],'short'],['key',[1117088],'key'],['engage',[1117089],'joint','short','key'],['snug',[1117089,1234374],'short','key'],['withdraw',[1117089],'key']],
 [['insertNut',[1143455],'nut'],['approach',[1143456],'holder','short','joint','nut'],['slide',[1143457],'holder','short','joint','nut'],['hook',[1143458],'holder','short','joint','nut'],['offer',[1143459],'long','lowerKey'],['bolt',[1143459],'long','lowerKey'],['unkey',[1143459],'lowerKey']],
 [['peel',[1117161,1117162],'film'],['seat',[1117163,1117164],'pad'],['press',[1117165],'pad']]
];
export function upgradeWiperProgram(primary){
 const stage=stages.indexOf(primary.officialId);
 if(stage<0)return null;
 const src=primary.gen2Source;
 if(src?.manualID!==2435||src.guideID!==1110680||src.stepID!==stages[stage])throw Error('Unexpected wiper primary');
 const bench=stage<2,workspace=bench?'upgrade-wiper-bench':'printer';
 const actors=plans[stage].map(([name,lines,...keys],index)=>{
  if(!lines.every(n=>src.lineIDs.includes(n)))throw Error('Wiper source changed: '+src.stepID);
  const remove=['withdraw','unkey','peel'].includes(name);
  const sample=t=>samplePart(stage,keys[0],index,t)??samplePart(stage,keys[0],index,.999999);
  return {refs:keys.map(ref),label:labels[name][0],axis:[0,0,1],distance:0,guideGhost:false,focusMotion:true,focusPadding:9,focusMinDistance:78,
   cameraDirectionCAD:stage===2&&index>=4?[.25,-.8,-1]:[.35,-1,.65],reuse:true,showBefore:true,remove,
   destination:remove?(name==='peel'?'removed':'tools'):workspace,
   rigidPose:sample,officialLine:lines[0],gen2Source:{...src,lineIDs:lines,binding:'authored-source-program'}};
 });
 return {upgradeWiper:true,workspace,chapter:4,step:21+stage,gen2PhysicalDispatch:'none',
  viewBounds:bench?[17,-259,121,178,-154,173]:[19,-255,65,174,-112,168],focus:['gen2WiperHolder'],actors,
  seed:[],pendingMechanicalActions:[],sourceStepID:src.stepID};
}

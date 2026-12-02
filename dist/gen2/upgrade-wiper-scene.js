import * as T from 'three';
import {FLOWS} from '../data.js';
import {GEN2_CARRIED_BED_NATIVE} from './core-bed-programs.js';
import {GEN2_INSTALLED} from '../gen2-installed-frames.js';
import {HEATBED_ASSEMBLY} from '../heatbed-assembly-data.js';
import {correction,carrierRise,ref,ids,stages,fitted,samplePart} from './upgrade-wiper-motion.js';

const legacy=[642,644,646,648,650,652,654,656,658,707,709,711,713,715,717,719,721,723];
const replacement=['gen2CentreSpacer','gen2CentreScrew',...GEN2_INSTALLED.core.joints.flatMap(j=>['','WasherUpper','WasherLower','Shoulder'].map(s=>'gen2Joint'+j.name+s))];
const keys=[...fitted,'film','key','lowerKey'];
const one=(v,id)=>v.director.resolve([id])[0];
export function upgradeWiperScene(v,state,scene){
 const flow=FLOWS[state.flow];
 if(flow?.manualID!==2435||!v.kitWiper?.records||state.comparison==='before')return scene;
 const ordinal=id=>flow.steps.findIndex(s=>s.officialId===id),id=flow.steps[state.index].officialId;
 if(state.index<ordinal(1111043))return scene;
 const stage=stages.indexOf(id),bench=!scene.full&&stage>=0&&stage<2;
 const carrier=one(v,638),inPrinter=scene.visible.includes(carrier),current=stage>=0&&!scene.full;
 const mounted=state.index>=ordinal(stages[2]),showMount=mounted&&(current||inPrinter);
 const pieces=Object.fromEntries(keys.map(k=>[k,v.director.resolve([ref(k)])]));
 const all=new Set(Object.values(pieces).flat()),obsolete=new Set(v.director.resolve([...legacy,ids.joint,ids.foam]));
 const supports=v.director.resolve(replacement),supportSet=new Set(supports);
 const visible=new Set(bench?[]:scene.visible.filter(m=>!obsolete.has(m)&&!all.has(m)&&!supportSet.has(m)));
 if(inPrinter&&!bench)for(const m of supports)visible.add(m);
 for(const k of keys){
  if(!current&&(!showMount||!fitted.includes(k)||k==='pad'&&state.index<ordinal(stages[3])))continue;
  for(const m of pieces[k])visible.add(m);
 }
 return {...scene,plan:{...scene.plan},visible:[...visible],upgradeWiperState:{pieces,stage,current,showMount,inPrinter:inPrinter&&!bench,carrier,supports}};
}
const benchZ=.0669360925;
export function placeUpgradeWiper(v,scene){
 const w=scene.upgradeWiperState;if(!w)return;
 const whole=v.kitWiper.records;
 // The director stores the prior, source-defined work-height as a workpiece offset.
 const dz=w.carrier.position.z-benchZ;
 if(w.inPrinter){
  // The LED strip and its three ties stay on the steel carriage when the PCB rises.
  scene.plan.gen2RgbSourceZMM=HEATBED_ASSEMBLY.bedReferenceZMM+dz*1000;
  for(const m of w.supports)m.position.z=m.userData.restPosition.z+dz;
  for(const m of v.director.resolve(GEN2_CARRIED_BED_NATIVE))m.position.z+=.002;
 }
 if(!w.current&&!w.showMount)return;
 const height=w.current?carrierRise*.001:dz;
 for(const k of keys)for(const m of w.pieces[k]){
  const template=k==='joint'?whole.get('joint')[0]:m;
  if(k==='joint'&&template.geometry!==m.geometry)throw Error('Recovered native642 geometry mismatch');
  m.position.copy(template.userData.restPosition).applyMatrix4(correction(k));m.position.z+=height;
  const q=new T.Quaternion().setFromRotationMatrix(correction(k));
  m.quaternion.copy(q).multiply(template.userData.restQuaternion);
 }
}
export function followUpgradeWiper(v,index,t){
 const w=v.operationScene?.upgradeWiperState;
 if(!w?.current)return;
 for(const k of keys){
  const p=samplePart(w.stage,k,index,t);
  for(const m of w.pieces[k]){
   m.visible=!!p;
   if(!p)continue;
   m.position.copy(m.userData.sceneRestPosition).sub(p.pivot).applyQuaternion(p.rotation).add(p.pivot).add(p.offset);
   m.quaternion.copy(p.rotation).multiply(m.userData.sceneRestQuaternion);
  }
 }
 const stock=v.kitWiper;
 stock.peel(w.stage===3?(index===0?t:1):0);
 const pad=w.pieces.pad[0],gap=pad?(pad.position.z-pad.userData.sceneRestPosition.z)*1000:1;
 stock.press(w.stage===3&&index===2?t:0,w.stage===3&&index>0?Math.min(1,Math.max(0,1-gap/.24)):0);
}

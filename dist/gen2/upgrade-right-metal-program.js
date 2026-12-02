import {createGen2UpgradePanelProgram} from './upgrade-panel-handover.js';

export const GEN2_RIGHT_METAL=Object.freeze({
 manualID:2435,guideID:1110664,stepID:1110843,
 sourceLineIDs:[1111488,1111489,1111490],clearLineID:1111490,parkLineID:1111490,sourceWarnings:[1111489],
 photoIDs:[1110842,1110841],annotatedPhotoIDs:[1111486,1111487],
 refs:[52,'puck','spoolNew'],rivetPrefixActions:22,axis:[1,0,0],
 clear:[90,0,0],park:[650,-650,0],fixedFocus:[31,34,47,10],
 labels:['右の金属パネルを支えて真横へ外す','外した金属パネルを安全な場所へ移す']
});

// Use the same carrier state/restore owner as the preceding four panels.
// The retained handle/screws/short PTFE are already separate source1110833
// stock; the supported sensor and its connected wiring are not part of52.
export function withGen2UpgradeRightMetalProgram(id,base){
 if(id!==GEN2_RIGHT_METAL.stepID)return base;
 const program=createGen2UpgradePanelProgram(id,GEN2_RIGHT_METAL,base);
 return{...program,camera:'right-perspective',gen2UpgradeRightMetal:true,
  note:'最後のリベットを抜く間はパネルを手で支えます。外した金属パネルと装着部品はまとめて保管します。',
  rightMetalSourcePrerequisite:1110833,
  rightMetalStock:{panelNative:52,carrierRefs:GEN2_RIGHT_METAL.refs.slice(),retainedSeparateRefs:[75,162,164,'sideSensorInputCollet','sideSensorInputPtfe'],sensorRemainsConnected:true},
  panelStockQualification:'Whole native52 and complete existing puck/spool stocks after the source1110833 handle removal and every source1110843 rivet BODY/PIN. Authored rigid handling/storage offsets; no geometry scaling/cropping, new owner or substitute panel.'};
}

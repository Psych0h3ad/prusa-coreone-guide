import {FLOWS} from '../data.js?v=20261112-113';
const legacyCore=new Set([310,364,365,389,390,391,393,394,395,642,644,646,648,650,652,654,656,658,707,709,711,713,715,717,719,721,723]);
export const isGen2Flow=flow=>[2454,2435].includes(FLOWS[flow]?.manualID);
export const isGen2Kit=flow=>FLOWS[flow]?.manualID===2454;
export function gen2CompileAvailable(mesh,flow){
 if(mesh.userData.gen2IntroStock)return isGen2Flow(flow)&&!isGen2Kit(flow);
 if(mesh.userData.gen2UpgradeRivet)return isGen2Flow(flow)&&!isGen2Kit(flow);
 if(!isGen2Flow(flow))return true;
 // Kit physically supplies the new core. Upgrade needs both retained and new
 // cohorts for its eventual source-specific disassembly/installation programs.
 if(isGen2Kit(flow)&&legacyCore.has(mesh.userData.cadIndex))return false;
 return true;
}
export function gen2FullAvailable(mesh,state){
 if(mesh.userData.kitWiper)return isGen2Kit(state.flow)&&state.comparison!=='before'&&!mesh.userData.toolOnly;
 if(mesh.userData.gen2IntroStock)return false;
 if(mesh.userData.gen2UpgradeRivet)return isGen2Flow(state.flow)&&!isGen2Kit(state.flow)&&state.comparison==='before';
 if(!isGen2Flow(state.flow))return true;
 const kit=isGen2Kit(state.flow);
 if(!kit)return !mesh.userData.gen2Stock; // This intermediate upgrade is retained-Plus, not a fictional completed upgrade.
 return !legacyCore.has(mesh.userData.cadIndex);
}

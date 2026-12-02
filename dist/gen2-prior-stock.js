import{FLOWS}from'./data.js?v=20261112-113';
export const isGen2UpgradeFlow=flow=>FLOWS[flow]?.manualID===2435;
export function retainedPlusHardware(state){
 if(FLOWS[state?.flow]?.manualID===2454)return 'kit';
 if(!isGen2UpgradeFlow(state?.flow))return null;
 const mode=state.retainedHardwareMode??FLOWS[state.flow].retainedHardwareMode??'kit';
 if(!['kit','upgrade'].includes(mode))throw Error('Select the retained Plus Gen1 hardware origin');
 return mode;
}

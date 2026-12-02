import {ORIGINAL_TENSIONER_DATUMS as D} from '../original-tensioner-source.js';
// Recompute from the actual Gen2 source position, including direct jumps and
// backwards navigation. Explicit later screw adjustments keep their ownership.
export function withGen2TensionerState(scene,state,flow,plans){
 if(state.flow!=='build'||scene.full||flow.manualID!==2454)return scene;
 if(scene.plan!==plans[flow.steps[state.index]?.officialId])return scene;
 const index=id=>flow.steps.findIndex(s=>s.officialId===id);
 const prep=index(1125416),gates=[1125450,1125512,1125564].map(index);
 if(prep<0||gates.some(i=>i<0))throw Error('Incomplete Gen2 tensioner source sequence');
 const native=[[436,[0,D.left.adjustFinalY,0],gates[0]],[399,[0,D.doorFinalY,0],gates[1]],
  [438,[0,D.right.adjustFinalY,0],gates[2]],[551,D.left.nutAlign,prep],[553,D.right.nutAlign,prep]],added=[];
 for(const [id,offset,gate] of native){
  if(state.index<=gate||scene.plan.workpiecePoses?.some(p=>p.refs?.includes(id)))continue;
  const explicit=flow.steps.slice(gate+1,state.index+1).some(s=>plans[s.officialId]?.actors?.some(a=>a.refs?.includes(id)&&!a.gen2TensionerSource));
  if(!explicit)added.push({cadIndex:id,offset,source:'Gen2 tensioner source-stage hole alignment and partial engagement'});
 }
 return added.length?{...scene,instanceOffsets:[...(scene.instanceOffsets||[]),...added]}:scene;
}

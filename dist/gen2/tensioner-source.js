// Explicit Gen2 primary stages. These are source identities, not a certificate
// that matching instruction text establishes physical clearance.
export const GEN2_TENSIONER_STAGES=Object.freeze({
 1125416:990050,1125450:990084,1125512:990146,
 1125564:990198,1125786:990420,1125838:990472
});
export function gen2TensionerActorSource(source,actor){
 const prior=GEN2_TENSIONER_STAGES[source.officialId];
 if(prior===undefined)return null;
 if(source.manualID!==2454||source.guideID!==1117455||source.programOfficialId!==prior||source.alignment!=='EXACT_PRIMARY_LINES')throw Error('Gen2 tensioner primary/primitive mismatch');
 const primitive=actor.originalTensionerSource?.plus;
 if(primitive?.stepID!==prior||!primitive.lineIDs?.length)throw Error('Gen2 tensioner actor needs explicit primitive line provenance');
 const mapped=primitive.lineIDs.flatMap(id=>{
  const ids=source.primitiveLineMap[String(id)];
  if(!ids?.length||ids.some(id=>!source.lineIDs.includes(id)))throw Error('Unmapped actual Gen2 tensioner line');
  return ids;
 });
 return {manualID:2454,guideID:1117455,stepID:source.officialId,
  lineIDs:[...new Set(mapped)],photoIDs:source.photoIDs.slice(),
  primitiveStepID:prior,primitiveLineIDs:primitive.lineIDs.slice(),
  binding:'exact-tensioner-line'};
}

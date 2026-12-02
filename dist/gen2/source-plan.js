import {gen2TensionerActorSource} from './tensioner-source.js';
const copy=x=>Array.isArray(x)?x.map(copy):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,copy(v)])):x;

// One actual primary stage -> one explicitly selected primitive program. Display
// counters never replace the physical program's chapter/step dispatch. This is
// only the source-binding layer; it cannot establish geometry/BOM equivalence.
export function bindGen2SourcePlan(source,program,{audit=null}={}){
 if(!source||![2454,2435].includes(source.manualID)||!Number.isInteger(source.officialId)||!source.lineIDs?.length)throw Error('Actual Gen2 primary stage required');
 if(!program||!Array.isArray(program.actors))throw Error('Explicit per-stage physical program required');
 if(source.alignment!=='EXACT_PRIMARY_LINES'&&program.actors.length&&!audit)throw Error('Mechanical source delta needs an explicit per-stage audit');
 const p=copy(program),key={manualID:source.manualID,guideID:source.guideID,stepID:source.officialId,lineIDs:source.lineIDs.slice(),photoIDs:source.photoIDs.slice()};
 p.programChapter=p.chapter;p.programStep=p.step;p.programOfficialId=source.programOfficialId??program.programOfficialId??null;
 p.displayChapter=source.chapter+1;p.displayStep=source.officialStep;p.sourceStepID=source.officialId;p.gen2Source=key;
 delete p.originalSource;
 for(const a of p.actors){
  const tensionerSource=gen2TensionerActorSource(source,a);
  if(tensionerSource){a.gen2TensionerSource=tensionerSource;a.gen2Source=tensionerSource;delete a.originalSource;continue;}
  if(a.gen2Source?.manualID===source.manualID&&a.gen2Source.stepID===source.officialId)continue;
  if(a.officialLine!==undefined){a.primitiveOfficialLine=a.officialLine;const mapped=source.primitiveLineMap[String(a.officialLine)]||[];a.gen2Source={...key,lineIDs:mapped.slice(),binding:mapped.length?'exact-line':'stage-delta-audit'};if(mapped.length===1)a.officialLine=mapped[0];else delete a.officialLine;}
  else if(a.gen2Source?.stepID!==source.officialId)a.gen2Source={...key,lineIDs:[],binding:'stage-program-audit'};
 }
 const detached=source.manualID===2454&&source.officialId===1123678;
 if(p.detachedBedPacket&&!detached)throw Error('Detached packet requires its actual Gen2 source phase');
 if(detached){if(source.programOfficialId!==988314||source.alignment!=='EXACT_PRIMARY_LINES')throw Error('Gen2 detached-bed source/primitive mismatch');p.detachedBedPacket=true;}
 p.gen2ProgramAudit=audit;p.gen2GeometryApprovalFromSourceMatch=false;
 return p;
}

import {GEN2_RAIL_BOUNDARY as D} from './rail-source-boundary-data.js';
const copy=x=>Array.isArray(x)?x.map(copy):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[k,copy(v)])):x;
const byPrimitive=new Map(D.entries.map(e=>[e.programOfficialId,e])),byStep=new Map(D.entries.map(e=>[e.stepID,e]));
// This is the private Gen2 source bank boundary. Shared Plus/Original plans are
// never mutated. New Root200 rail actors/loose poses require their own Gen2 audit.
export function gen2RetainedRailPrimitive(id,plan){
 if(!plan.linearRailAssembly)return plan;
 const p=copy(plan),row=byPrimitive.get(id);
 p.workpiecePoses=(p.workpiecePoses||[]).filter(q=>!q.linearRailPose);
 if(!p.workpiecePoses.length)delete p.workpiecePoses;
 delete p.linearRailAssembly;
 if(row){for(const k of row.deleteFields)delete p[k];for(const[k,v]of Object.entries(row.restoreFields))p[k]=copy(v);}
 if(p.actors.some(a=>a.linearRailSource)||p.workpiecePoses?.some(q=>q.linearRailPose))throw Error('Unqualified Plus rail programme crossed the Gen2 source boundary');
 return p;
}
export function qualifyGen2RetainedRail(source,primary,plan){
 const row=byStep.get(primary.officialId);if(!row)return plan;
 if(source.manualID!==D.sourceManualID||source.guideID!==row.guideID||source.programOfficialId!==row.programOfficialId||source.alignment!=='EXACT_PRIMARY_LINES'||JSON.stringify(source.lineIDs)!==JSON.stringify(row.lineIDs))throw Error('Independent actual2454rail primary binding required');
 const p=copy(plan);if(p.actors.length!==row.actorLineIDs.length)throw Error('Only the actually retained source rail placement actors are qualified');
 p.actors=p.actors.map((a,i)=>{const lineID=row.actorLineIDs[i],line=primary.primaryInstructions.find(l=>l.lineID===lineID);if(!line?.text)throw Error('Canonical JA actual rail line required');return{...a,label:line.text,officialLine:lineID,gen2Source:{manualID:D.sourceManualID,guideID:row.guideID,stepID:row.stepID,lineIDs:[lineID],photoIDs:source.photoIDs.slice(),binding:'independent-exact-rail-placement-line'}};});
 p.pendingMechanicalActions=[...(p.pendingMechanicalActions||[]),...row.pending.map(r=>({sourceStepID:row.stepID,...copy(r)}))];
 p.gen2RailSourceBoundary={manualID:D.sourceManualID,guideID:row.guideID,stepID:row.stepID,retainedActorLineIDs:row.actorLineIDs.slice(),new200RailActorsAdopted:false,newLooseNativeScrewPosesAdopted:false,completeRailMotion:false};
 return p;
}


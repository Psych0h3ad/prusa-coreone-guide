// Root UI indices are presentation. Original persistence is bound to primary
// source IDs, including cursor/checks/completion, under its separate key.
export function encodeOriginalProgress(state,flows){
 if(flows.build.manualID!==2251)return state;
 const steps=flows.build.steps,b=state.build,id=i=>steps[i]?.officialId;
 return {...state,sourceProgress:{edition:'original2251',manualID:2251,cursor:id(b.index),done:b.done.map(id),checks:Object.fromEntries(Object.entries(b.checks).map(([i,v])=>[id(Number(i)),v]))}};
}
export function decodeOriginalProgress(saved,flows){
 if(flows.build.manualID!==2251||!saved?.sourceProgress)return saved;
 const p=saved.sourceProgress;if(p.edition!=='original2251'||p.manualID!==2251)return undefined;
 const indices=new Map(flows.build.steps.map((s,i)=>[String(s.officialId),i]));
 const index=id=>(typeof id==='string'||Number.isSafeInteger(id))?indices.get(String(id)):undefined;
 const done=Array.isArray(p.done)?p.done.map(index).filter(Number.isInteger):[];
 const checks=p.checks&&typeof p.checks==='object'&&!Array.isArray(p.checks)?p.checks:{};
 const byIndex=Object.entries(checks).map(([id,v])=>[index(id),v]).filter(([i])=>Number.isInteger(i));
 return {...saved,flow:'build',build:{...saved.build,index:index(p.cursor)??0,done,checks:Object.fromEntries(byIndex)}};
}

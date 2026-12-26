// A camera gesture may end where it started. Once it moves, it is not a tap.
export function installPartPicking(canvas,pick){
 let candidate;
 const clear=()=>{candidate=undefined;};
 const down=e=>{
  candidate=e.isPrimary&&e.button===0&&e.buttons===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:undefined;
 };
 const moved=e=>Math.hypot(e.clientX-candidate.x,e.clientY-candidate.y)>5;
 const move=e=>{
  if(candidate?.id===e.pointerId&&(e.buttons!==1||moved(e)))clear();
 };
 const up=e=>{
  const tap=candidate?.id===e.pointerId&&e.isPrimary&&e.button===0&&!moved(e);
  clear();
  if(tap)pick(e);
 };
 const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',clear],['lostpointercapture',clear]];
 for(const [type,fn] of listeners)canvas.addEventListener(type,fn);
 return ()=>{clear();for(const [type,fn] of listeners)canvas.removeEventListener(type,fn);};
}

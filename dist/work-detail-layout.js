export function detailRectangle(viewer){
 const container=viewer.container,width=container.clientWidth,height=container.clientHeight,stage=container.getBoundingClientRect?.(),parent=container.closest?.('.stage-column')||container.parentElement,obstacles=[];
 for(const element of parent?.querySelectorAll?.('.stage-tools,.view-controls,.touch-model-toggle,#compact-view-toggle,#operation-panel')||[]){
  const r=element.getBoundingClientRect();if(!stage||!r.width||!r.height||r.right<=stage.left||r.left>=stage.right||r.bottom<=stage.top||r.top>=stage.bottom)continue;
  obstacles.push({left:r.left-stage.left-6,right:r.right-stage.left+6,top:r.top-stage.top-6,bottom:r.bottom-stage.top+6});
 }
 const preferred=Math.floor(Math.max(96,Math.min(160,width*.36,height*.36)));
 for(let size=preferred;size>=80;size-=8){
  const target={left:10,top:height-76-size},xs=[10,width-size-10,...obstacles.flatMap(o=>[o.left-size,o.right])],ys=[target.top,10,height-size-10,...obstacles.flatMap(o=>[o.top-size,o.bottom])];
  let best=null,score=Infinity;
  for(const left of xs)for(const top of ys){
   if(left<10||top<10||left+size>width-10||top+size>height-10||obstacles.some(o=>left<o.right&&left+size>o.left&&top<o.bottom&&top+size>o.top))continue;
   const distance=(left-target.left)**2+(top-target.top)**2;if(distance<score){score=distance;best={left,top,width:size,height:size};}
  }
  if(best)return best;
 }
 return null;
}


import * as T from 'three';
import {wiperPlacement,orientWiperVector} from './wiper-registration.js';
import {wiperCarrierPose} from './wiper-carrier-access.js';
import {wiperText} from './wiper-labels.js';

export const ids={holder:'gen2WiperHolder',joint:'gen2WiperOldJoint',short:'gen2WiperM3x6r',nut:'gen2WiperKitNut',
 long:'gen2WiperM3x10',pad:'gen2WiperPad',film:'gen2WiperFilm',key:'gen2WiperHex2',lowerKey:'gen2WiperHex25',foam:'gen2WiperFoam'};
export const assembled=[ids.holder,ids.joint,ids.short,ids.nut], complete=[...assembled,ids.long,ids.pad];
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const s=x=>Math.max(0,Math.min(1,x))**2*(3-2*Math.max(0,Math.min(1,x)));
const mm=p=>v(...p).multiplyScalar(.001);
const frame=id=>new T.Matrix4().fromArray(wiperPlacement(id).matrixColumnMajorMetres);
const pivot=id=>new T.Vector3().setFromMatrixPosition(frame(id));
const axis=new T.Vector3().setFromMatrixColumn(frame(ids.short),2).normalize();
const side=new T.Vector3().setFromMatrixColumn(frame(ids.holder),2).normalize();
const bench=[0,-45,45],b=mm(bench);
const slideStart=v(0,-45,45), raised=wiperCarrierPose(1);
const pose=(offset=v(),rotation=new T.Quaternion(),pivot=v())=>({offset,rotation,pivot});
const tr=p=>pose(mm(p));
const lerp=(a,b,t)=>a.clone().lerp(b,s(t));
function onRaised(p){
 const offset=p.offset.clone().add(p.pivot).sub(raised.pivot).applyQuaternion(raised.rotation).add(raised.pivot).sub(p.pivot);
 return pose(offset,raised.rotation.clone().multiply(p.rotation),p.pivot);
}
// The short end stays in the underside socket. Between half-turns the long
// handle withdraws, reindexes by three hex flats and stays left of the foam.
export function lowerWiperDrive(t,key=false,withdraw=0){
 const axis=v(0,0,-1),origin=pivot(ids.long),turns=6.8;
 const clock=Math.max(0,(t-.20)/.80)*14,k=Math.min(13,Math.floor(clock)),u=Math.min(1,clock-k);
 const last=k===13,drive=last?s(u):s(Math.min(1,u/.58)),span=last?.3:.5;
 const done=k*.5+drive*span,depth=t<.20?11+(3.4-11)*s(t/.20):3.4-.5*done;
 const out=last||u<.58?0:u<.69?s((u-.58)/.11):u<.87?1:1-s((u-.87)/.13);
 const reset=last||u<.69?0:s(Math.min(1,(u-.69)/.18));
 const rotation=2*Math.PI*(turns-(key?(drive-reset)*span:done));
 return onRaised(pose(axis.clone().multiplyScalar(.001*(depth+(key?out*2.8+withdraw:0))),new T.Quaternion().setFromAxisAngle(axis,rotation),origin));
}
const datum=id=>pivot(id).multiplyScalar(1000).toArray();
const keyStart=orientWiperVector(v(14,-32,2));
const headPlay=axis.clone().multiplyScalar(1.25);
const startScrew=side.clone().multiplyScalar(14).add(keyStart).add(headPlay);
export function benchJoint(t){
 const high=orientWiperVector(v(3,0,9)),seat=orientWiperVector(v(3,0,0)),approach=orientWiperVector(v(8,-16,10));
 if(t<.30)return lerp(keyStart,approach,t/.30);
 if(t<.62)return lerp(approach,high,(t-.30)/.32);
 return lerp(high,seat,(t-.62)/.38);
}
const loosePad=[0,-30,31],padPivot=datum(ids.pad);
const prepOffsets={holder:bench,joint:v(...bench).add(keyStart).toArray(),short:v(...bench).add(startScrew).toArray(),
 nut:[12,-45,49],long:[25,-57,48],pad:[-8,-66,54]};
const workPose=(refs,offset)=>({refs,offset,pivot:[0,0,0],rotation:[0,0,0]});
export function kitWiperProgram(primary){
 const id=primary.officialId;
 if(![1142321,1142391,1142440,1142493].includes(id))return null;
 const src=primary.gen2Source;
 if(src.manualID!==2454||src.guideID!==1117439||src.stepID!==id)throw Error('Unexpected wiper source');
 const bind=(label,lines,refs,extra={})=>{
  if(!lines.every(n=>src.lineIDs.includes(n)))throw Error('Wiper lines changed '+id);
  return {label:wiperText[label][0],refs,axis:[0,0,1],distance:0,reuse:true,guideGhost:false,focusMotion:true,
   focusPadding:7,focusMinDistance:86,cameraDirectionCAD:[.35,-1,.65],
   officialLine:lines[0],gen2Source:{...src,lineIDs:lines,binding:'authored-source-program'},...extra};
 };
 const benchPlan={workspace:'wiper',seed:[],chapter:4,step:27,focus:assembled,gen2PhysicalDispatch:'none',
  viewBounds:[12,-245,75,163,-162,156],pendingMechanicalActions:[],gen2WiperProgram:true};
 if(id===1142321){
  const rows=[['holder',1142323],['pad',1142324],['nut',1142325],['short',1142326],['long',1142327],['joint',1142328]];
  return {...benchPlan,workspace:'wiper-stock',actors:rows.map(([name,line])=>bind(name,[line],name==='pad'?[ids.pad,ids.film]:[ids[name]],
   {rigidPose:t=>tr(v(...prepOffsets[name]).addScaledVector(v(0,-6,9),1-s(t)).toArray())}))};
 }
 if(id===1142391){
  const ax=axis.clone(),origin=pivot(ids.short).add(b),engage=4.25;
  const shift=x=>ax.clone().multiplyScalar(x*.001);
  const loose=keyStart.clone().add(headPlay).multiplyScalar(.001);
  return {...benchPlan,seed:[ids.holder,ids.joint],workpiecePoses:[workPose([...assembled,ids.key],bench)],actors:[
   bind('load',[1142392],[ids.short],{rigidPose:t=>pose(lerp(startScrew.clone().multiplyScalar(.001),loose,t))}),
   bind('key',[1142393],[ids.key],{rigidPose:t=>pose(loose.clone().add(shift(20*(1-s(t)))))}),
   bind('engage',[1142394],[ids.joint,ids.short,ids.key],{showBeforeRefs:[ids.joint],rigidPose:t=>pose(benchJoint(t).add(headPlay).multiplyScalar(.001))}),
   bind('tighten',[1142394],[ids.joint,ids.short,ids.key],{rigidPose:t=>{const depth=engage*(1-s(t));
    return pose(shift(depth),new T.Quaternion().setFromAxisAngle(ax,-2*Math.PI*Math.max(0,4-depth)/.5),origin);}}),
   bind('withdraw',[1142394],[ids.key],{remove:true,destination:'tools',rigidPose:u=>pose(shift(23*(1-s(u))))}),
   bind('insertNut',[1142427],[ids.nut],{rigidPose:t=>tr(lerp(v(12,0,4),v(0,0,7),Math.min(1,t*2)).lerp(v(),s(Math.max(0,t*2-1))).toArray())})
  ]};
 }
 const carrier={...benchPlan,workspace:'carrier',viewBounds:[17,-205,46,176,-101,115],focus:[638,...assembled],seed:[]};
 if(id===1142440){
  // The foam stays on the bench while the complete packet is lifted.
  const support=t=>tr([42*(1-s(t)),0,0]);
  return {...carrier,gen2WiperCarrierAccess:true,pendingMechanicalActions:[{sourceStepID:id,lineIDs:[1142444,1142445],action:'キャリッジとホルダーの現物のはめ合いは公式写真で確認してください。'}],actors:[
   bind('lift',[1142441],[],{scope:'carrier',handling:true,rigidPose:wiperCarrierPose}),
   bind('support',[1142442,1142443],[ids.foam],{rigidPose:support,destination:'support'}),
   bind('slide',[1142444],assembled,{showBefore:true,destination:'carrier',rigidPose:t=>{
    const above=v(15,-23,10),entry=v(15,-23,0),near=v(3,-3,0);
    const offset=t<.40?lerp(slideStart,above,t/.40):t<.60?lerp(above,entry,(t-.40)/.20):
     t<.84?lerp(entry,near,(t-.60)/.24):lerp(near,v(),(t-.84)/.16);
    // Transition from the flat bench pose to the raised carrier before entering its envelope.
    const elevated=onRaised(tr(offset.toArray()));
    if(t<.40){const blend=s(t/.40);elevated.rotation.slerpQuaternions(new T.Quaternion(),raised.rotation,blend);elevated.offset.lerpVectors(mm(offset.toArray()),elevated.offset.clone(),blend);}
    return elevated;
   }}),
   bind('bolt',[1142445],[ids.long,ids.lowerKey],{destination:'carrier',wiperDrive:true,cameraDirectionCAD:[.23,-.6,-1],rigidPose:t=>lowerWiperDrive(t)}),
   bind('unkey',[1142445],[ids.lowerKey],{remove:true,destination:'tools',rigidPose:u=>lowerWiperDrive(1,true,14*(1-s(u)))}),
   bind('unprop',[1142442,1142443],[ids.foam],{remove:true,destination:'tools',rigidPose:support}),
   bind('lower',[1142441],[],{scope:'carrier',handling:true,rigidPose:t=>wiperCarrierPose(1-t)})
  ]};
 }
 // Turn the exposed adhesive downward in clear air, then lower it squarely between the recess walls.
 const loose=t=>{const a=s(t/.55),q=new T.Quaternion().setFromAxisAngle(orientWiperVector(v(1,0,0)),Math.PI*(1-a));
  const off=t<.65?lerp(v(...loosePad),v(0,0,9),t/.65):lerp(v(0,0,9),v(),(t-.65)/.35);
  return pose(orientWiperVector(mm(off.toArray())),q,mm(padPivot));};
 return {...carrier,seed:[...assembled,ids.long],actors:[
  bind('peel',[1142494,1142495],[ids.film],{showBefore:true,remove:true,destination:'removed',rigidPose:()=>loose(0)}),
  bind('seat',[1142496,1142497],[ids.pad],{showBefore:true,destination:'carrier',rigidPose:loose}),
  bind('press',[1142498],[ids.pad],{destination:'carrier',rigidPose:()=>pose()})
 ]};
}

// SPDX-License-Identifier: MIT
import * as T from 'three';
import{microFitMotion}from'../micro-fit-plug.js';
const V=a=>new T.Vector3(...a),S=t=>(t=T.MathUtils.clamp(t,0,1))*t*(3-2*t);
const seatedDressing = [[[0.081405, -0.056535, 0.117044], [0.151144, 0.019101, -0.164989], [0.002308, -0.220755, 0.04833]], [[0.072712, -0.111899, 0.135989], [0.358455, -0.068827, -0.398308], [0.077264, -0.297288, 0.459475]]].map(rows=>rows.map(V));
// Local free-span correction for the upgrade heater1 jacket, in CAD millimetres.
const tailCentre=V([-.2429,-.0157,-.0367]),tailSlope=V([-1.4502,-.207,.0014]);
class Bank extends T.Curve{
 constructor(source,start,end,M,direction,handleCap=18,entryMM=0,blendWindow=.18,dressing=null,weight=0){
  super();Object.assign(this,{source,start,end,M,blend:0,bow:0,dressing,weight});this.blendWindow=blendWindow;this.arcLengthDivisions=512;this.gridSamples=new Array(513);this.A=source.getPointAt(start);this.B=source.getPointAt(end).applyMatrix4(M);this.U=source.getTangentAt(start);this.W=source.getTangentAt(end).transformDirection(M);this.bank=V(direction).normalize();this.entry=V([entryMM,0,entryMM]);this.setHandle(Math.min(handleCap,(end-start)*source.getLength()*.25));
 }
 setHandle(h){this.handle=h;this.short=new T.CubicBezierCurve3(this.A,this.A.clone().addScaledVector(this.U,h),this.B.clone().addScaledVector(this.W,-h),this.B);}
 getPoint(t,out=new T.Vector3()){const i=t*512,grid=Number.isInteger(i)&&i>=0&&i<=512;let sample=grid?this.gridSamples[i]:null;if(!sample){const p=this.source.getPointAt(this.start+(this.end-this.start)*t);sample={p,q:p.clone().applyMatrix4(this.M)};if(grid)this.gridSamples[i]=sample;}if(sample.handle!==this.handle){sample.short=this.short.getPoint(t);sample.handle=this.handle;}const u=1-t;if(this.dressing){
  out.copy(sample.p).lerp(sample.q,S(t)).lerp(sample.short,this.blend*(this.blendWindow===0?1:S(t/this.blendWindow)));
  const s=64*t*t*t*u*u*u;
  if (this.weight) {
   const [centre,linear,quadratic]=this.dressing,z=2*t-1,amount=this.bow*s*this.weight;
   out.addScaledVector(centre,amount).addScaledVector(linear,amount*z).addScaledVector(quadratic,amount*z*z);
  }
  if (this.dressing===seatedDressing[1] && this.weight && t>.65) {
   if (!sample.tailShift) {
    const v=(t-.65)/.35, peak=64*(v*(1-v))**3;
    sample.tailShift=tailCentre.clone().addScaledVector(tailSlope,2*v-1)
     .multiplyScalar(peak).addScaledVector(this.W,8.0658*v**3*u);
   }
   out.addScaledVector(sample.tailShift,this.weight);
  }
  return out.addScaledVector(this.bank,this.bow*s*(1-this.weight)).addScaledVector(this.entry,64*t*t*u*u*u*u);
  }return out.copy(sample.p).lerp(sample.q,S(t)).lerp(sample.short,this.blend*(this.blendWindow===0?1:S(t/this.blendWindow))).addScaledVector(this.bank,this.bow*64*t*t*t*u*u*u).addScaledVector(this.entry,64*t*t*u*u*u*u);}
 solve(stock,minBlend=0){
  this.blend=minBlend;const length=()=>{this.needsUpdate=true;this.updateArcLengths();return super.getLength();};let initial=length(),lo=minBlend,hi=1;
  if(initial>stock){this.blend=1;if(length()>stock){lo=.05;hi=this.handle;this.setHandle(lo);if(length()>stock)throw Error('Heater stock cannot reach complete terminal '+JSON.stringify({stock,minimum:length()}));for(let i=0;i<36;i++){this.setHandle((lo+hi)/2);if(length()>stock)hi=this.handle;else lo=this.handle;}this.setHandle((lo+hi)/2);}else{for(let i=0;i<36;i++){this.blend=(lo+hi)/2;if(length()>stock)lo=this.blend;else hi=this.blend;}this.blend=(lo+hi)/2;}}
  else{lo=0;hi=1;while((this.bow=hi,length())<stock&&hi<256)hi*=2;if(length()<stock)throw Error('Unbracketed complete heater material');for(let i=0;i<32;i++){this.bow=(lo+hi)/2;if(length()<stock)lo=this.bow;else hi=this.bow;}this.bow=(lo+hi)/2;}
  this.measuredMM=length();if(Math.abs(this.measuredMM-stock)>1e-5)throw Error('Heater material residual exceeds declared budget');return this;
 }
}
class MaterialLead extends T.Curve{
 constructor(source,stock,prefix,tail,M,direction,relax=0,handleCap=18,entryMM=0,blendWindow=.18,dressing=null,weight=0){super();Object.assign(this,{source,stock,prefix,tail,M});this.bank=new Bank(source,prefix/stock,1-tail/stock,M,direction,handleCap,entryMM,blendWindow,dressing,weight).solve(stock-prefix-tail,relax);this.measuredMM=prefix+this.bank.measuredMM+tail;}
 getLength(){return this.stock;}
 getPointAt(u,out=new T.Vector3()){const s=T.MathUtils.clamp(u,0,1)*this.stock;if(s<=this.prefix)return this.source.getPointAt(s/this.stock,out);if(s>=this.stock-this.tail)return this.source.getPointAt(s/this.stock,out).applyMatrix4(this.M);return this.bank.getPointAt((s-this.prefix)/(this.stock-this.prefix-this.tail),out);}
 getPoint(u,out){return this.getPointAt(u,out);}
 getTangentAt(u,out=new T.Vector3()){const s=T.MathUtils.clamp(u,0,1)*this.stock;if(s<=this.prefix)return this.source.getTangentAt(u,out);if(s>=this.stock-this.tail)return this.source.getTangentAt(u,out).transformDirection(this.M);return this.bank.getTangentAt((s-this.prefix)/(this.stock-this.prefix-this.tail),out);}
 getTangent(u,out){return this.getTangentAt(u,out);}
}

export function createKitMaterialLead(...args){return new MaterialLead(...args);}
const parkingMM=amount=>V([-25,-18,0]).multiplyScalar(S((.8-amount)/.8)).addScaledVector(V([8,0,0]),S((.25-amount)/.25));
export function createHeaterMotionGuide(first,second,from,to){
 const end=(e,amount)=>{const stages=e.routeStages,j=stages.findIndex(s=>s.at>=amount),a=stages[Math.max(0,j-1)],b=stages[Math.max(0,j)],u=b.at===a.at?1:(amount-a.at)/(b.at-a.at);return a.points.at(-1).clone().lerp(b.points.at(-1),u);};
 return Array.from({length:65},(_,i)=>{const amount=microFitMotion(from,to,i/64).amount;return end(first,amount).add(end(second,amount)).multiplyScalar(500).add(parkingMM(amount));});
}
export function createHeaterPairWriters(viewer){
 const first=viewer.fasteners.entities.get('hotendHeater0');first.lastKey='';first.update(1,1,1);const seated=first.plug.frameMM.clone(),inverse=seated.clone().invert();
 return ['hotendHeater0','hotendHeater1'].map((id,wire)=>{
  const e=viewer.fasteners.entities.get(id);e.lastKey='';e.update(1,1,1);const mesh=e.mesh,sourceGeometry=e.geometry,sourceCurve=e.curve.clone(),stockMM=sourceCurve.getLength()*1000,samples=256,sides=8,firstShell=(samples+1)*(sides+1)*3,sourcePosition=sourceGeometry.attributes.position.array.slice(),sourceNormal=sourceGeometry.attributes.normal.array.slice(),geometry=sourceGeometry.clone(),index=geometry.index,indices=index.array,position=geometry.attributes.position,normal=geometry.attributes.normal;
  // The actual857clip ends at CAD Z365. Retain its complete seated run and
  // the source knee that clears the motor's X=-11.94 outer side. This is
  // a geometric support/clearance interval, not a clamp at80or95mm.
  // The last5mm are already straight enough for the complete4mm rear grip;
  // the old sharp fold about6.4mm before the terminal is reconstructed.
  const fixedRing=Math.round(80/stockMM*samples),tailRing=Math.floor((stockMM-5)/stockMM*samples),prefixMM=fixedRing/samples*stockMM,tailMM=(samples-tailRing)/samples*stockMM,source={getLength:()=>stockMM,getPointAt:(u,out=new T.Vector3())=>sourceCurve.getPointAt(u,out).multiplyScalar(1000),getTangentAt:(u,out=new T.Vector3())=>sourceCurve.getTangentAt(u,out)};let active=true,borrowed=false,report,bankCache=null;
  function owns(){return active&&!viewer.disposed&&viewer.fasteners.entities.get(id)===e&&mesh===e.mesh&&e.geometry===(borrowed?geometry:sourceGeometry)&&mesh.geometry===e.geometry&&geometry.index===index&&index.array===indices&&geometry.attributes.position===position&&geometry.attributes.normal===normal;}
  function clear(){if(e.gen2RetainedMaterial===report)delete e.gen2RetainedMaterial;report=null;}
  return{e,mesh,geometry,sourceGeometry,sourceCurve,stockMM,prefixMM,sourceEnd:source.getPointAt(1),sourceFrame:seated,get active(){return active;},owns,
   enable(on){if(!owns())throw Error('Heater source ownership changed:'+id);if(on===borrowed)return;borrowed=on;e.geometry=mesh.geometry=on?geometry:sourceGeometry;e.lastKey='';if(!on)clear();},
   write({zero=false}={}){
    if(!owns()||!borrowed)return false;const amount=T.MathUtils.clamp(first.mesh.userData.flexState?.amount??1,0,1),park=parkingMM(amount),M=new T.Matrix4().makeTranslation(...park.toArray()).multiply(first.plug.frameMM).multiply(inverse),p=new T.Vector3(),n=new T.Vector3();let curve=null;
    const weight=S((amount-.3)/.55);
    // Ease the released heater0 jacket past the third heatsink-fan conductor.
    const fanClearance = wire===0 ? S((.30-amount)/.065)*S((amount-.10)/.045) : 0;
    if(bankCache&&bankCache.radius===e.radius&&bankCache.weight===weight&&bankCache.fanClearance===fanClearance&&bankCache.matrix.every((x,i)=>Object.is(x,M.elements[i]))){
     position.array.set(bankCache.position);normal.array.set(bankCache.normal);curve=bankCache.curve;
    }else{
     curve=new MaterialLead(source,stockMM,prefixMM,tailMM,M,[.085*fanClearance,-1,0],1,wire?8:18,wire?1:-1,.18,seatedDressing[wire],weight);const frames=curve.computeFrenetFrames(samples,false),angle=(i,wanted)=>{const tangent=curve.getTangentAt(i/samples),g=frames.normals[i].clone().negate(),d=wanted.clone().projectOnPlane(tangent).normalize();return Math.atan2(tangent.dot(g.clone().cross(d)),g.dot(d));},a0=angle(fixedRing,V(Array.from(sourceNormal.subarray(fixedRing*9*3,fixedRing*9*3+3))));let a1=angle(tailRing,V(Array.from(sourceNormal.subarray(tailRing*9*3,tailRing*9*3+3))).transformDirection(M));while(a1-a0>Math.PI)a1-=2*Math.PI;while(a1-a0< -Math.PI)a1+=2*Math.PI;
     for(let i=0;i<=samples;i++){
      const start=i*9*3,end=start+9*3;
      if(i<=fixedRing){position.array.set(sourcePosition.subarray(start,end),start);normal.array.set(sourceNormal.subarray(start,end),start);continue;}
      if(i>=tailRing){for(let j=0;j<=sides;j++){const k=i*9+j;p.fromArray(sourcePosition,k*3).multiplyScalar(1000).applyMatrix4(M).multiplyScalar(.001);n.fromArray(sourceNormal,k*3).transformDirection(M);position.setXYZ(k,p.x,p.y,p.z);normal.setXYZ(k,n.x,n.y,n.z);}continue;}
      const centre=curve.getPointAt(i/samples).multiplyScalar(.001),turn=new T.Quaternion().setFromAxisAngle(curve.getTangentAt(i/samples),a0+(a1-a0)*S((i-fixedRing)/(tailRing-fixedRing)));for(let j=0;j<=sides;j++){const k=i*9+j,a=j/sides*Math.PI*2;n.copy(frames.normals[i]).multiplyScalar(-Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a)).applyQuaternion(turn);position.setXYZ(k,centre.x+n.x*e.radius*.001,centre.y+n.y*e.radius*.001,centre.z+n.z*e.radius*.001);normal.setXYZ(k,n.x,n.y,n.z);}
     }
     if(!bankCache)bankCache={matrix:new Float64Array(16),position:new position.array.constructor(firstShell),normal:new normal.array.constructor(firstShell)};
     bankCache.matrix.set(M.elements);bankCache.position.set(position.array.subarray(0,firstShell));bankCache.normal.set(normal.array.subarray(0,firstShell));bankCache.curve=curve;bankCache.radius=e.radius;bankCache.weight=weight;bankCache.fanClearance=fanClearance;
    }
    // Same complete live shell from the ordinary source writer; thumb motion
    // remains independent of tube motion while the connector is seated.
    for(let k=firstShell;k<position.array.length;k+=3){p.fromArray(sourceGeometry.attributes.position.array,k).addScaledVector(park,.001).toArray(position.array,k);normal.array.set(sourceGeometry.attributes.normal.array.subarray(k,k+3),k);}
    position.needsUpdate=normal.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();e.gen2RetainedMaterial=report={id,stockMM,measuredMM:curve.measuredMM,prefixMM,fixedSourceRings:fixedRing+1,rigidTerminalMM:tailMM,fixedTerminalRings:samples-tailRing+1,sourceLiteral:false,seatedReference:zero,fullSourceFaces:index.count/3,parkMM:park.toArray(),curve,sourceStockAuthority:'Same full stock, retained actual857clip run and complete terminal rings; free bank reconstructed including seated view. Not an OEM cut length.'};return report;
   },clearReceipt:clear,
   retire(){if(!active)return;const clean=owns();if(clean&&borrowed){e.geometry=mesh.geometry=sourceGeometry;e.lastKey='';}clear();active=false;bankCache=null;if(clean)geometry.dispose();}
  };
 });
}

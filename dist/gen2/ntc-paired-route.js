// SPDX-License-Identifier: MIT
// Independent full-stock paired NTC reference, millimetres. No OEM fit claim.
import * as T from 'three';
export const NTC_DATUMS=Object.freeze({lanesMM:Object.freeze([-13.7,-14.8]),hookYMM:-45.2,hookEntryZMM:361,hookExitZMM:365.4,unhookLeftMM:6});
export function ntcHookCenter(release,out=new T.Vector3()){const d=NTC_DATUMS;return out.set((d.lanesMM[0]+d.lanesMM[1])/2-S(release)*d.unhookLeftMM,d.hookYMM,d.hookExitZMM);}
const V=a=>new T.Vector3(...a),Z=()=>V([0,0,1]),zero=()=>V([0,0,0]);
const S=x=>(x=T.MathUtils.clamp(x,0,1))*x*x*(10+x*(-15+6*x));
function bezier(c,t,out=new T.Vector3()){
 const n=c.length-1,u=1-t;let bin=1;out.set(0,0,0);
 for(let k=0;k<=n;k++){if(k)bin*= (n-k+1)/k;out.addScaledVector(c[k],bin*t**k*u**(n-k));}return out;
}
class Centre extends T.Curve{
 constructor(A,U,B,W,h){super();this.bow=0;this.lateY=0;this.c=[A,A.clone().addScaledVector(U,h/7),A.clone().addScaledVector(U,2*h/7),A.clone().addScaledVector(U,3*h/7),B.clone().addScaledVector(W,-3*h/7),B.clone().addScaledVector(W,-2*h/7),B.clone().addScaledVector(W,-h/7),B];this.d=this.c.slice(1).map((p,i)=>p.clone().sub(this.c[i]).multiplyScalar(7));this.samples=[null,null];this.sampled=[null,null];this.memo=true;}
 // Exact existing 512-grid only, bounded to this construction. Off-grid and
 // returned public curves use the original formula, never a rounded lookup.
 base(t,derivative,out){const i=t*512,k=derivative?1:0;if(!this.memo||!Number.isInteger(i)||i<0||i>512)return bezier(k?this.d:this.c,t,out);if(!this.samples[k]){this.samples[k]=new Float64Array(513*3);this.sampled[k]=new Uint8Array(513);}if(!this.sampled[k][i]){bezier(k?this.d:this.c,t,out).toArray(this.samples[k],i*3);this.sampled[k][i]=1;return out;}return out.fromArray(this.samples[k],i*3);}
 releaseSamples(){this.memo=false;this.samples=this.sampled=null;}
 getPoint(t,out=new T.Vector3()){const u=1-t,z=T.MathUtils.clamp((t-.4)/.6,0,1);return this.base(t,false,out).addScaledVector(V([1,0,0]),(this.xBow||0)*256*t**4*u**4).addScaledVector(V([0,1,0]),this.bow*256*t**4*u**4+this.lateY*256*z**4*(1-z)**4);}
 getTangent(t,out=new T.Vector3()){const u=1-t,z=T.MathUtils.clamp((t-.4)/.6,0,1);return this.base(t,true,out).addScaledVector(V([1,0,0]),(this.xBow||0)*1024*t**3*u**3*(1-2*t)).addScaledVector(V([0,1,0]),this.bow*1024*t**3*u**3*(1-2*t)+this.lateY*1024*z**3*(1-z)**3*(1-2*z)/.6).normalize();}
}
class Fibre extends T.Curve{
 constructor(centre,difference,wire,ends){super();Object.assign(this,{centre,difference,wire,ends});this.arcLengthDivisions=512;}
 getPoint(t,out=new T.Vector3()){
  if(t===0)return out.copy(this.ends[0]);if(t===1)return out.copy(this.ends[1]);
  return this.centre.getPoint(t,out).addScaledVector(this.difference(t),this.wire?.5:-.5);
 }
 changed(){this.needsUpdate=true;}
}
function pair(centre,difference,starts,ends){return[0,1].map(w=>new Fibre(centre,difference,w,[starts[w],ends[w]]));}
// The degree and grid are constant across all trials, including handle trials.
function bezierWeights(degree,t,u){
 const weights=[];let bin=1;
 for(let k=0;k<=degree;k++){if(k)bin*=(degree-k+1)/k;weights.push(bin*t**k*u**(degree-k));}
 return weights;
}

// Scalar integration keeps the Three.js operation order used by the public
// curves. Only trial lengths use this path.
function sampleBezier(controls,weights,samples,index,xOffset){
 let x=0,y=0,z=0;
 for(let k=0;k<controls.length;k++){
  const p=controls[k],w=weights[k];
  x+=p.x*w;y+=p.y*w;z+=p.z*w;
 }
 samples[index]=x+1*xOffset;
 samples[index+1]=y+0*xOffset;
 samples[index+2]=z+0*xOffset;
}

// Three.js Vector3.applyQuaternion, specialised to the transported -X axis.
// Preserve the zero terms and the order of operations, including signed zero.
function transportUpper(tx,ty,tz,out){
 let x=-ty,y=tx,z=0,w=1+tz;
 const square=x*x+y*y+z*z+w*w;
 if(square===0)throw Error('Antipodal NTC upper tangent');
 const inverse=1/Math.sqrt(square);
 x*=inverse;y*=inverse;z*=inverse;w*=inverse;
 const crossX=2*(y*0-z*0),crossY=2*(z*(-1)-x*0),crossZ=2*(x*0-y*(-1));
 out[0]=-1+w*crossX+y*crossZ-z*crossY;
 out[1]=0+w*crossY+z*crossX-x*crossZ;
 out[2]=0+w*crossZ+x*crossY-y*crossX;
}

function chord(x,y,z,previousX,previousY,previousZ){
 const dx=x-previousX,dy=y-previousY,dz=z-previousZ;
 return Math.sqrt(dx*dx+dy*dy+dz*dz);
}

function createUpperLengthIntegrator(fibres,release,endRoll,endSpacing){
 const divisions=fibres[0].arcLengthDivisions,releaseWeight=S(release);
 const grid=Array.from({length:divisions-1},(_,i)=>{
  const t=(i+1)/divisions,u=1-t,z=T.MathUtils.clamp((t-.4)/.6,0,1);
  const rollZ=T.MathUtils.clamp((t-.2)/.8,0,1),f=S(t);
  return{
   point:bezierWeights(7,t,u),tangent:bezierWeights(6,t,u),
   t4:t**4,u4:u**4,t3:t**3,u3:u**3,tDirection:1-2*t,
   z4:z**4,zTail4:(1-z)**4,z3:z**3,zTail3:(1-z)**3,zDirection:1-2*z,
   rollStart:endRoll*f,
   rollWeight:(1-releaseWeight)*256*t**4*u**4+releaseWeight*256*rollZ**4*(1-rollZ)**4,
   spacing:1.1+(endSpacing-1.1)*f
  };
 });
 const points=new Float64Array(grid.length*3),tangents=new Float64Array(grid.length*3);
 const normal=new Float64Array(3),sums0=[0],sums1=[0];
 const rollSine=new Float64Array(grid.length),rollCosine=new Float64Array(grid.length);
 const [start0,end0]=fibres[0].ends,[start1,end1]=fibres[1].ends;
 let preparedCentre,preparedRoll;
 return function integrateUpper(centre,roll){
  if(fibres[0].cacheArcLengths&&!fibres[0].needsUpdate&&!fibres[1].needsUpdate)return;
  const xBow=centre.xBow||0,bow=centre.bow,lateY=centre.lateY;
  if(centre!==preparedCentre){
   for(let i=0,j=0;i<grid.length;i++,j+=3){
    const s=grid[i];
    sampleBezier(centre.c,s.point,points,j,xBow*256*s.t4*s.u4);
    sampleBezier(centre.d,s.tangent,tangents,j,xBow*1024*s.t3*s.u3*s.tDirection);
   }
   preparedCentre=centre;
  }
  // Inner handle and bow trials keep the same roll. Tabulate the original
  // axis-angle half-angle sine and cosine once for that exact roll value.
  if(!Object.is(roll,preparedRoll)){
   for(let i=0;i<grid.length;i++){
    const s=grid[i],half=(s.rollStart+roll*s.rollWeight)/2;
    rollSine[i]=Math.sin(half);rollCosine[i]=Math.cos(half);
   }
   preparedRoll=roll;
  }
  let lastX0=start0.x,lastY0=start0.y,lastZ0=start0.z;
  let lastX1=start1.x,lastY1=start1.y,lastZ1=start1.z;
  const pointBow=bow*256,latePointBow=lateY*256,tangentBow=bow*1024,lateTangentBow=lateY*1024;
  let sum0=0,sum1=0;
  for(let i=0,j=0;i<grid.length;i++,j+=3){
   const s=grid[i];
   const pointY=pointBow*s.t4*s.u4+latePointBow*s.z4*s.zTail4;
   const px=points[j]+0*pointY,py=points[j+1]+1*pointY,pz=points[j+2]+0*pointY;
   const tangentY=tangentBow*s.t3*s.u3*s.tDirection+lateTangentBow*s.z3*s.zTail3*s.zDirection/.6;
   let tx=tangents[j]+0*tangentY,ty=tangents[j+1]+1*tangentY,tz=tangents[j+2]+0*tangentY;
   const inverse=1/(Math.sqrt(tx*tx+ty*ty+tz*tz)||1);
   tx*=inverse;ty*=inverse;tz*=inverse;
   transportUpper(tx,ty,tz,normal);

   // Apply the roll to the transported normal with Three.js' quaternion formula.
   const nx=normal[0],ny=normal[1],nz=normal[2];
   const sine=rollSine[i],qx=tx*sine,qy=ty*sine,qz=tz*sine,qw=rollCosine[i];
   const cx=2*(qy*nz-qz*ny),cy=2*(qz*nx-qx*nz),cz=2*(qx*ny-qy*nx);
   const dx=(nx+qw*cx+qy*cz-qz*cy)*s.spacing;
   const dy=(ny+qw*cy+qz*cx-qx*cz)*s.spacing;
   const dz=(nz+qw*cz+qx*cy-qy*cx)*s.spacing;
   const x0=px+dx*(-.5),y0=py+dy*(-.5),z0=pz+dz*(-.5);
   const x1=px+dx*.5,y1=py+dy*.5,z1=pz+dz*.5;
   sum0+=chord(x0,y0,z0,lastX0,lastY0,lastZ0);sum1+=chord(x1,y1,z1,lastX1,lastY1,lastZ1);
   sums0[i+1]=sum0;sums1[i+1]=sum1;
   lastX0=x0;lastY0=y0;lastZ0=z0;
   lastX1=x1;lastY1=y1;lastZ1=z1;
  }
  sums0[divisions]=sum0+chord(end0.x,end0.y,end0.z,lastX0,lastY0,lastZ0);
  sums1[divisions]=sum1+chord(end1.x,end1.y,end1.z,lastX1,lastY1,lastZ1);
  fibres[0].cacheArcLengths=sums0;fibres[1].cacheArcLengths=sums1;
  fibres[0].needsUpdate=fibres[1].needsUpdate=false;
 };
}

const mean=a=>a[0].clone().add(a[1]).multiplyScalar(.5),difference=a=>a[1].clone().sub(a[0]);
export function createPairedNtcRoutes({sources,stocks,terminalPoseMM=new T.Matrix4(),release=0,freeFraction=0}){
 const unhookLeft=S(release)*NTC_DATUMS.unhookLeftMM,front=0,lift=0,lanes=NTC_DATUMS.lanesMM,entryMM=3.75;
 const A=sources.map(s=>s.getPointAt(0)),U=sources.map(()=>V([0,1,0])),B=sources.map((s,w)=>s.getPointAt(1-entryMM/stocks[w]).applyMatrix4(terminalPoseMM));
 const W=sources.map((s,w)=>s.getTangentAt(1-entryMM/stocks[w]).transformDirection(terminalPoseMM));
 const H0=[V([-6,-44.9,335.2]),V([-6,-44.9,334.05])],H1=lanes.map(x=>V([x,-45.2,350])),G0=lanes.map(x=>V([x-unhookLeft,NTC_DATUMS.hookYMM,NTC_DATUMS.hookEntryZMM+lift])),G1=lanes.map(x=>V([x-unhookLeft,NTC_DATUMS.hookYMM,NTC_DATUMS.hookExitZMM+lift])),H2=lanes.map(x=>V([x-unhookLeft,-45.6,Math.max(365.4+lift+2.6,Math.min(373+lift,mean(B).z-6))]));
 const lowerHeading=V([-1,0,0]);
 const D0=difference(A),D1=difference(H0),R=1.2,E=mean(A).add(V([-R,R,0]));
 class ExitArc extends T.Curve{
  constructor(w){super();this.w=w;this.arcLengthDivisions=512;}
  getPoint(t,out=new T.Vector3()){
   if(t===0)return out.copy(A[this.w]);const angle=Math.PI/2*t;
   return out.copy(mean(A)).add(V([R*(Math.cos(angle)-1),R*Math.sin(angle),0])).addScaledVector(D0.clone().applyAxisAngle(Z(),angle),this.w?.5:-.5);
  }
  getTangent(t,out=new T.Vector3()){
   const angle=Math.PI/2*t,dr=D0.clone().applyAxisAngle(Z(),angle);return out.set(-R*Math.sin(angle),R*Math.cos(angle),0).addScaledVector(V([-dr.y,dr.x,0]),this.w?.5:-.5).normalize();
  }
 }
 const arcs=[new ExitArc(0),new ExitArc(1)],arcEnds=arcs.map(c=>c.getPoint(1)),DE=difference(arcEnds);
 const c0=new Centre(E,lowerHeading,mean(H0),lowerHeading,6);c0.bow=.02278837191988714;
 function firstNormal(tangent){const q=new T.Quaternion(0,tangent.z,-tangent.y,1-tangent.x);if(q.lengthSq()===0)throw Error('Antipodal NTC turn tangent');return DE.clone().normalize().applyQuaternion(q.normalize());}
 const firstEndT=lowerHeading.clone(),firstTransported=firstNormal(firstEndT),firstEndNormal=D1.clone().normalize(),firstRoll=Math.atan2(firstEndT.dot(firstTransported.clone().cross(firstEndNormal)),firstTransported.dot(firstEndNormal));
 const turns=pair(c0,t=>{const f=S(t),tangent=c0.getTangent(t);return firstNormal(tangent).applyAxisAngle(tangent,firstRoll*f).multiplyScalar(DE.length()+(D1.length()-DE.length())*f);},arcEnds,H0);
 const first=[0,1].map(w=>{const p=new T.CurvePath();p.add(arcs[w]);p.add(turns[w]);return p;}),c1=new Centre(mean(H0),lowerHeading,mean(H1),Z(),14),bend={roll:0,spread:0,upperRoll:0};
 const second=pair(c1,t=>{const tangent=c1.getTangent(t),u=1-t;return V([-tangent.z,0,tangent.x]).normalize().applyAxisAngle(tangent,bend.roll*256*t**4*u**4).multiplyScalar(D1.length()+(difference(H1).length()-D1.length())*S(t)+bend.spread*256*t**4*u**4);},H0,H1);
 const c2=new Centre(mean(G1),Z(),mean(H2),Z(),6),transition=pair(c2,t=>upperNormal(c2.getTangent(t)).multiplyScalar(difference(G1).length()),G1,H2);
 const endDifference=difference(B),endSpacing=endDifference.length(),endNormal=endDifference.clone().normalize();
 function upperNormal(tangent,out=new T.Vector3(),q=new T.Quaternion()){q.set(-tangent.y,tangent.x,0,1+tangent.z);if(q.lengthSq()===0)throw Error('Antipodal NTC upper tangent');return out.set(-1,0,0).applyQuaternion(q.normalize());}
 const endT=mean(W).normalize(),transportedEnd=upperNormal(endT),endRoll=Math.atan2(endT.dot(transportedEnd.clone().cross(endNormal)),transportedEnd.dot(endNormal));
 let c3=new Centre(mean(H2),Z(),mean(B),mean(W),18),upper=pair(c3,t=>{const f=S(t),tangent=c3.getTangent(t);return upperNormal(tangent).applyAxisAngle(tangent,endRoll*f+bend.upperRoll*((1-S(release))*256*t**4*(1-t)**4+S(release)*256*T.MathUtils.clamp((t-.2)/.8,0,1)**4*(1-T.MathUtils.clamp((t-.2)/.8,0,1))**4)).multiplyScalar(1.1+(endSpacing-1.1)*f);},H2,B);
 c3.xBow=2;c3.lateY=-(2+(c3.extraBow||0));
 const bridgeCentre=new Centre(mean(H1),Z(),mean(G0),Z(),10),bridge=pair(bridgeCentre,t=>{const tangent=bridgeCentre.getTangent(t);return V([-tangent.z,0,tangent.x]).normalize().multiplyScalar(difference(H1).length());},H1,G0);
 const fixed=[0,1].map(w=>({line:bridge[w],hook:new T.LineCurve3(G0[w],G1[w]),transition:transition[w],upper:upper[w]}));
 let integrateUpper=createUpperLengthIntegrator(upper,release,endRoll,endSpacing);
 const fixedLengths=fixed.map(f=>f.line.getLength()+f.hook.getLength()+f.transition.getLength());
 const constants=[0,0],targetMean=(stocks[0]+stocks[1])/2;
 function updateConstants(){
  integrateUpper(c3,bend.upperRoll);
  for(let w=0;w<2;w++)constants[w]=fixedLengths[w]+upper[w].getLength()+entryMM;
 }
 updateConstants();
 function handle(h){c3=new Centre(mean(H2),Z(),mean(B),mean(W),h);c3.xBow=2;c3.lateY=-(2+(c3.extraBow||0));upper.forEach(c=>{c.centre=c3;c.changed();});updateConstants();}
 function bendParameter(q){bend.roll=q>=0?3*q**3:0;bend.spread=q<0?4*(-q)**3:0;bend.upperRoll=q>=0?-(2+2*T.MathUtils.clamp(freeFraction,0,1))*(q**3):0;second.forEach(c=>c.changed());upper.forEach(c=>c.changed());updateConstants();}
 const maximumHandleMM=Math.max(3,Math.min(18,7/3*(mean(B).z-mean(H2).z)));let upperHandleMM=maximumHandleMM;
 const firstLengths=first.map(c=>c.getLength());
 function lengths(a){const next=-(2+a),changed=!Object.is(c3.lateY,next);c3.extraBow=a;c3.lateY=next;if(changed)upper.forEach(c=>c.changed());updateConstants();return[0,1].map(w=>firstLengths[w]+second[w].getLength()+constants[w]);}
 function fitMean(b){bendParameter(b);handle(maximumHandleMM);upperHandleMM=maximumHandleMM;let lo=0,hi=1,L=lengths(0);
  if((L[0]+L[1])/2>targetMean){let hLo=3,hHi=maximumHandleMM;handle(hLo);L=lengths(0);if((L[0]+L[1])/2>targetMean)throw Error('NTC pose and paired stock cannot reach');for(let j=0;j<34;j++){const h=(hLo+hHi)/2;handle(h);L=lengths(0);if((L[0]+L[1])/2>targetMean)hHi=h;else hLo=h;}upperHandleMM=(hLo+hHi)/2;handle(upperHandleMM);L=lengths(0);return{L,a:0,b,error:(L[1]-L[0])-(stocks[1]-stocks[0])};}
  while(((L=lengths(hi))[0]+L[1])/2<targetMean&&hi<32)hi*=2;if((L[0]+L[1])/2<targetMean)throw Error('NTC upper stock bow not bracketed');for(let j=0;j<34;j++){const a=(lo+hi)/2;L=lengths(a);if((L[0]+L[1])/2<targetMean)lo=a;else hi=a;}L=lengths((lo+hi)/2);return{L,a:c3.extraBow,b,error:(L[1]-L[0])-(stocks[1]-stocks[0])};
 }
 let lo=-1,hi=1,left=fitMean(lo),right=fitMean(hi);
 if(left.error*right.error>0)throw Error('Paired NTC differential stock not bracketed '+JSON.stringify({left,right}));
 for(let i=0;i<32;i++){const mid=fitMean((lo+hi)/2);if(mid.error*left.error>0){lo=mid.b;left=mid;}else{hi=mid.b;right=mid;}}
 const solution=fitMean((lo+hi)/2);solution.upperHandleMM=upperHandleMM;solution.lowerRollRadians=bend.roll;solution.lowerAdditionalSeparationMM=bend.spread;
 // Only the final arc-length arrays belong to the returned fibres.
 integrateUpper=null;
 const curves=[0,1].map(w=>new MaterialRoute(sources[w],stocks[w],entryMM,terminalPoseMM,[first[w],second[w],fixed[w].line,fixed[w].hook,transition[w],upper[w]]));
 for(const c of[c0,c1,c2,c3,bridgeCentre])c.releaseSamples();
 return{curves,solution,guidePoints:[G0.map(p=>p.toArray()),G1.map(p=>p.toArray())],scope:'Observed left clip void; independent paired free-wire allocation, same whole stock/radius/ports. No OEM measurement or clamp-length assertion.'};
}
class MaterialRoute extends T.Curve{
 constructor(source,stock,tail,M,parts){super();Object.assign(this,{source,stock,tail,M,parts});this.lengths=parts.map(c=>c.getLength());this.measuredMM=this.lengths.reduce((a,b)=>a+b,tail);}
 getLength(){return this.stock;}
 getPointAt(u,out=new T.Vector3()){let s=T.MathUtils.clamp(u,0,1)*this.stock;if(s===0)return this.source.getPointAt(0,out);for(let i=0;i<this.parts.length;i++){if(s<this.lengths[i])return this.parts[i].getPointAt(s/this.lengths[i],out);s-=this.lengths[i];}return this.source.getPointAt(u,out).applyMatrix4(this.M);}
 getPoint(u,out){return this.getPointAt(u,out);}
 getTangentAt(u,out=new T.Vector3()){if(u===0)return out.set(0,1,0);if(u===1)return this.source.getTangentAt(1,out).transformDirection(this.M);const d=1e-6;return out.copy(this.getPointAt(Math.min(1,u+d))).sub(this.getPointAt(Math.max(0,u-d))).normalize();}
 getTangent(u,out){return this.getTangentAt(u,out);}
}

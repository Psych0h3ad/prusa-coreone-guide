// SPDX-License-Identifier: MIT
// Illustrative free leads for manual 2454. Dimensions are in the source CAD frame (mm).
import * as T from 'three';
import {createClikMatePlug} from '../clik-mate-plug.js';
import {FLOWS} from '../data.js';

const specs=[
 {cad:72,stock:300,tail:-1,root:[-13.2,200.7,356.745],neck:[[-13.2,200.7,354.8],[-11.8,200.5,351.6],[-6.5,199.8,346.8]]},
 {cad:70,stock:300,tail:1,root:[1.5,199,367.6],neck:[[.4,199,367.6],[-.55,198.9,365.8],[-.55,198.6,361],[-.5,198,354.6],[.3,196.8,347]]}
];
const samples=160,sides=6,colors=[0x242526,0xd84934,0xefbf29,0x327ac3],up=new T.Vector3(0,1,0);
const point=(x,y,z)=>new T.Vector3(x,y,z);
function cableSpine(d,lift){
 const s=d.tail,knots=[d.root,...d.neck].map(([x,y,z])=>point(x,y-lift,z));
 // The loose end rests on the electronics cover. Raising the fan lifts only the
 // first span. Its free plug slides along the surface as that span changes length.
 knots.push(point(s*8,187-lift*.83,340),point(s*10,167-lift*.61,332),
   point(s*13,154.4-lift*.38,325),point(s*21,152-lift*.18,310),
   point(s*30,155.45-lift*.04,280),point(s*40,155.65,235),
   point(s*54,155.65,203),point(s*59,155.65,173),point(s*51,155.65,140),
   point(s*35,155.65,108),point(s*28,155.65,72),point(s*31,155.65,36),point(s*35,155.65,1));
 return new T.CatmullRomCurve3(knots);
}
const ring=Array.from({length:sides},(_,k)=>[Math.cos(2*Math.PI*k/sides),Math.sin(2*Math.PI*k/sides)]);
function lead(d,fan,plugGeometry,materials){
 const vertices=(samples+1)*4*sides,geo=new T.BufferGeometry(),ix=[];
 const pp=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
 const nn=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pp);geo.setAttribute('normal',nn);
 for(let j=0;j<4;j++){
   const begin=ix.length;
   for(let i=0;i<samples;i++)for(let k=0;k<sides;k++){
     const lo=(i*4+j)*sides,hi=lo+4*sides,k1=(k+1)%sides;
     ix.push(lo+k,lo+k1,hi+k,hi+k,lo+k1,hi+k1);
   }
   geo.addGroup(begin,ix.length-begin,j);
 }
 geo.setIndex(ix);
 const wires=new T.Mesh(geo,materials.slice(0,4)),plug=new T.Mesh(plugGeometry,materials[4]),owner=new T.Group();
 owner.name='Loose chamber fan lead '+d.cad;owner.userData.illustration=true;
 owner.add(wires,plug);wires.frustumCulled=false;plug.frustumCulled=false;
 // This group follows the same CAD instance as the fan. Its geometry uses the flat
 // panel's native rest coordinates; cancel the fan basis once, not on every vertex.
 fan.updateMatrix();const rest=new T.Matrix4().compose(fan.userData.restPosition,fan.userData.restQuaternion,fan.scale);
 owner.matrixAutoUpdate=false;owner.matrix.copy(rest).invert();fan.add(owner);
 let last=NaN;
 const basis=new T.Matrix4(),C=point(0,0,0),A=C.clone(),B=C.clone(),D=C.clone(),P=C.clone(),N=C.clone();
 const traces=Array.from({length:samples+1},()=>point(0,0,0));
 function write(lift){
   if(Math.abs(lift-last)<.005)return;last=lift;
   const curve=cableSpine(d,lift);curve.arcLengthDivisions=520;
   const total=curve.getLength();
   for(let i=0;i<=samples;i++)curve.getPointAt((d.stock/total)*i/samples,traces[i]);
   for(let i=0;i<=samples;i++){
     C.copy(traces[i]);D.subVectors(traces[Math.min(i+1,samples)],traces[Math.max(0,i-1)]).normalize();
     if(i===0)D.set(d.cad===70?-1:0,0,d.cad===72?-1:0);
     A.crossVectors(D,up).normalize();B.crossVectors(D,A);
     const dist=d.stock*i/samples,blend=T.MathUtils.smoothstep(dist,d.stock-13,d.stock-2);
     // Convert the moving prefix from panel space back into the resting fan space.
     C.y+=lift;
     for(let j=0;j<4;j++){
       const a=.3+dist*2*Math.PI/21+j*Math.PI/2;
       const x=T.MathUtils.lerp(.53*Math.cos(a), (j-1.5)*1.5,blend);
       const y=.53*Math.sin(a)*(1-blend);
       P.copy(C).addScaledVector(A,x).addScaledVector(B,y);
       for(let k=0;k<sides;k++){
         const v=(i*4+j)*sides+k;
         N.copy(A).multiplyScalar(ring[k][0]).addScaledVector(B,ring[k][1]);
         pp.setXYZ(v,(P.x+.32*N.x)*.001,(P.y+.32*N.y)*.001,(P.z+.32*N.z)*.001);
         nn.setXYZ(v,N.x,N.y,N.z);
       }
     }
   }
   plug.position.copy(C).multiplyScalar(.001);plug.quaternion.setFromRotationMatrix(basis.makeBasis(A,B,D));
   pp.needsUpdate=nn.needsUpdate=true;
 }
 return {fan,owner,wires,plug,write,dispose(){owner.removeFromParent();geo.dispose();}};
}
// Build lazily on the first bench step. Other printers and maintenance viewers keep their own leads.
export function createGen2ChamberFanLeads(viewer){
 let parts=null,plugGeometry,materials;
 function ensure(){
   if(parts)return;
   const skin=createClikMatePlug(4);
   plugGeometry=new T.BufferGeometry();plugGeometry.setAttribute('position',new T.BufferAttribute(skin.positions.slice(),3));plugGeometry.setAttribute('normal',new T.BufferAttribute(skin.normals.slice(),3));plugGeometry.scale(.001,.001,.001);
   materials=[...colors,0xe6dfcc].map(color=>new T.MeshStandardMaterial({color,roughness:.77}));
   parts=specs.map(s=>lead(s,viewer.director.resolve([s.cad])[0],plugGeometry,materials));
 }
 return {follow(){
   const state=viewer.state,step=FLOWS.build.steps[state.index],bench=state.flow==='build'&&!state.explore&&
     step.chapter===2&&step.officialStep>=30&&step.officialStep<=32;
   if(bench)ensure();
   if(!parts)return;
   for(const part of parts){
     part.owner.visible=bench&&part.fan.visible;
     if(part.owner.visible){
       const lift=(part.fan.userData.sceneRestPosition.y-part.fan.position.y)*1000;
       part.write(Math.max(0,lift));
     }
   }
 },get parts(){return parts;},retire(){for(const part of parts??[])part.dispose();plugGeometry?.dispose();for(const m of materials??[])m.dispose();parts=null;}};
}


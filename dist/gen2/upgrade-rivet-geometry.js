import * as T from 'three';
import {ChamberRivet} from '../chamber-service-rivets.js';

// Use the existing reference allocator only. No service owner is installed,
// enabled, borrowed or retired; its guarded update/guide methods are never used.
export function chamberRivetHalves(){
 const reference=new ChamberRivet({id:'unowned-profile-reference',native:null,p:[0,0,0],axis:[0,1,0]},null);
 const allocated=[];
 try{
  const P=reference.geometry.attributes.position.array,N=reference.geometry.attributes.normal.array,k=reference.pinStart;
  if(k!==720||P.length!==3168||N.length!==P.length)throw Error('Pinned chamber rivet constituents changed');
  const make=(a,b)=>{const g=new T.BufferGeometry();allocated.push(g);g.setAttribute('position',new T.BufferAttribute(P.slice(a*3,b*3),3));g.setAttribute('normal',new T.BufferAttribute(N.slice(a*3,b*3),3));return g;};
  return {body:[make(0,k)],pin:[make(k,P.length/3)],axis:new T.Vector3(0,1,0),pinReleaseMM:3};
 }catch(error){for(const g of allocated)g.dispose();throw error;}
 finally{reference.geometry.dispose();for(const m of[reference.mesh.material].flat())m.dispose();}
}

// Same complete annulus/cylinder producers and parameters as committed181
// side-ir-service-geometry.js. Only independent instances and new datums differ.
function annulus(r,R,length){const s=new T.Shape();s.absarc(0,0,R,0,Math.PI*2,false);const h=new T.Path();h.absarc(0,0,r,0,Math.PI*2,true);s.holes.push(h);return new T.ExtrudeGeometry(s,{depth:length,bevelEnabled:false,curveSegments:24}).rotateY(Math.PI/2).scale(.001,.001,.001);}
export function rightRivetHalves(){
 return{body:[annulus(.65,1.5,4.5).rotateZ(Math.PI),annulus(.65,2.1,1)],pin:[new T.CylinderGeometry(.00055,.00055,.0045,24).rotateZ(Math.PI/2).translate((1-2.25)*.001,0,0),new T.CylinderGeometry(.0014,.0014,.0008,24).rotateZ(Math.PI/2).translate((1+.4)*.001,0,0)],axis:new T.Vector3(1,0,0),pinReleaseMM:2};
}

import * as T from 'three';

// Independently authored assembly reference, millimetres. +X is insertion,
// +Y faces the thumb latch and Z spans the two contacts. No manufacturer mesh.
// This registration follows the existing illustrated P1, not an OEM fit model.
export function createMicroFitPlug(){
 const fixed=[],moving=[],hinge=[];
 const box=(list,x0,x1,y0,y1,z0,z1)=>{const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0).toNonIndexed();g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);list.push(g);};
 const section=(list,x0,x1,outline,holes=[])=>{
  const s=new T.Shape(outline.map(([y,z])=>new T.Vector2(y,z)));
  for(const points of holes)s.holes.push(new T.Path(points.map(([y,z])=>new T.Vector2(y,z))));
  const g=new T.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false,curveSegments:1});
  g.applyMatrix4(new T.Matrix4().set(0,0,1,x0,1,0,0,0,0,1,0,0,0,0,0,1));list.push(g);
 };
 const rect=(y,z)=>[[-y,-z],[y,-z],[y,z],[-y,z]],holes=[-1.5,1.5].map(z=>[[-.98,z-.98],[.65,z-.98],[.98,z-.65],[.98,z+.98],[-.98,z+.98]].reverse());
 // Complete through channels, rear grip flange and individually keyed noses.
 section(fixed,-3.4,3.3,rect(2.1,3.35),holes);
 section(fixed,-4,-3.4,rect(2.4,4.14),holes);
 for(const z of[-1.5,1.5])section(fixed,3.3,10,rect(1.55,1.35).map(([y,q])=>[y,q+z]),[holes[z<0?0:1]]);
 // Solid U spring: its lower root remains on the housing. Pressing the rear
 // thumb pad tips the front catch upwards; it is not a CLIK-Mate tongue.
 box(fixed,1.8,2.5,2.1,3.4,-1.1,1.1);
 for(let i=0;i<12;i++){const a=-2.6+i*4.4/12,b=-2.6+(i+1)*4.4/12;box(hinge,a,b,3.1,3.4,-1.1,1.1);}
 box(moving,-3.1,-2.6,3.1,4.9,-1.1,1.1);
 box(moving,-2.6,7.7,4.4,4.9,-1.1,1.1);
 box(moving,-3.1,-1.8,4.9,5.15,-1.1,1.1);
 box(moving,7.2,7.7,3.7,4.4,-1.1,1.1);
 const parts=[...fixed,...hinge,...moving],size=parts.reduce((n,g)=>n+g.attributes.position.array.length,0),positions=new Float32Array(size),normals=new Float32Array(size),pressedPositions=new Float32Array(size),pressedNormals=new Float32Array(size),pivot=new T.Vector3(2,3.4,0),rotation=new T.Matrix4().makeRotationZ(T.MathUtils.degToRad(8)),p=new T.Vector3(),q=new T.Vector3();
 let cursor=0;const roles=[];
 for(const g of parts){const start=cursor/3,role=fixed.includes(g)?'body':hinge.includes(g)?'spring':'lever';positions.set(g.attributes.position.array,cursor);normals.set(g.attributes.normal.array,cursor);
  for(let i=0;i<g.attributes.position.count;i++){
   p.fromBufferAttribute(g.attributes.position,i);const weight=role==='body'?0:role==='lever'?1:T.MathUtils.clamp((1.8-p.x)/4.4,0,1);q.copy(p).sub(pivot).applyMatrix4(rotation).add(pivot);p.lerp(q,weight).toArray(pressedPositions,cursor+i*3);
  }
  roles.push({role,start,count:g.attributes.position.count});cursor+=g.attributes.position.array.length;g.dispose();
 }
 // Flat face normals are recomputed after the spring deformation.
 const ab=new T.Vector3(),ac=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 for(let i=0;i<size;i+=9){a.fromArray(pressedPositions,i);b.fromArray(pressedPositions,i+3);c.fromArray(pressedPositions,i+6);ab.subVectors(b,a);ac.subVectors(c,a);ab.cross(ac).normalize();for(let j=0;j<3;j++)ab.toArray(pressedNormals,i+j*3);}
 return{positions,normals,pressedPositions,pressedNormals,roles,pins:2,pitch:3,geometryOrigin:'independently-authored-functional-reference',manufacturerCAD:false,releaseAngleDegrees:8,referenceOnly:true,thumbPoint:[-2.45,5.15,0],catchPoint:[7.45,3.7,0],pivot:pivot.toArray()};
}

const ease=x=>{const u=T.MathUtils.clamp(x,0,1);return u*u*(3-2*u);};
export function microFitMotion(from,to,t){
 const u=T.MathUtils.clamp(t,0,1),connection=from!==to&&((from===1&&to<1)||(to===1&&from<1));
 if(!connection)return{amount:T.MathUtils.lerp(from,to,ease(u)),press:0,phase:'idle'};
 const q=from===1?u:1-u,other=from===1?to:from;
 return{amount:T.MathUtils.lerp(1,other,ease((q-.18)/.82)),press:ease(q/.18),phase:q<=.18?(from===1?'unlock':'lock'):(from===1?'withdraw':'insert')};
}
export function microFitPress(motion,clearanceMM){return motion.press*(1-T.MathUtils.smoothstep(clearanceMM,2.8,4));}

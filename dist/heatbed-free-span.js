import * as T from 'three';

// All positions in this file are millimetres in the moving carrier frame.
// The braid leaves the bed, turns behind the rear motor and folds over the
// rear rim. Sliding stock on the plate supplies the hanging loop. Free leads
// beyond the braid hang over the front, with the bench as a unilateral stop.
const V=(x,y,z)=>new T.Vector3(x,y,z);
const smooth=T.MathUtils.smoothstep;
const rows=512;
const lanes={
 bedWire:        {side:0,level:0,fan:0},
 rgbWire:        {side:2.48,level:0,fan:-1.5},
 xbBedPlus:      {side:0,level:-1.72,fan:-.5},
 xbBedMinus:     {side:0,level:1.72,fan:.5},
 bedNtcAssembly: {side:-2.3,level:0,fan:1.5}
};
export const isBedLead=m=>Object.hasOwn(lanes,m.userData.flexId);
const down=V(0,0,-1);
const right=V(1,0,0);

export function captureLead(mesh){
 const id=mesh.userData.flexId,geometry=mesh.geometry;
 const {position,normal}=geometry.attributes,stride=id==='bedWire'?33:17;
 const source={position:position.array,normal:normal.array,box:geometry.boundingBox,sphere:geometry.boundingSphere};
 const folded={position:position.array.slice(),normal:normal.array.slice()};
 // Match on the common tangent, not on the index. Each lead has its own
 // adaptive tessellation, in particular at the signal-wire breakouts.
 const centres=[],distances=[0];
 let start=0,best=Infinity;
 for(let k=0;k<=rows;k++){
  const i=k*stride;
  const p=new T.Vector3().fromBufferAttribute(position,i).lerp(new T.Vector3().fromBufferAttribute(position,i+(stride-1)/2),.5).multiplyScalar(1000);
  centres.push(p);
  if(k)distances.push(distances[k-1]+p.distanceTo(centres[k-1]));
  const d=p.distanceToSquared(V(-108,148,25));
  if(d<best){best=d;start=k;}
 }
 return {id,mesh,geometry,stride,source,folded,position,normal,version:position.version,normalVersion:normal.version,centres,distances,start,ready:best<25&&start>2&&start<200};
}

// The source profile and its material frames stay fixed throughout the lift.
function prepareSections(row){
 const {start,centres,stride,source}=row;
 const tangent=new T.Vector3(),normal=new T.Vector3(),side=new T.Vector3();
 row.sections=[];row.points=[];
 for(let k=start;k<=rows;k++){
  tangent.subVectors(centres[Math.min(k+1,rows)],centres[Math.max(start,k-1)]).normalize();
  normal.fromArray(source.position,k*stride*3).multiplyScalar(1000).sub(centres[k]).normalize();
  if(k===start)row.firstNormal=normal.clone();
  normal.addScaledVector(tangent,-normal.dot(tangent)).normalize();
  row.sections[k]=new T.Matrix4().makeBasis(normal,side.crossVectors(tangent,normal),tangent).transpose();
  row.points[k]=new T.Vector3();
 }
 row.endTangent=tangent;
}

// Three's sphere uses the exact AABB centre. Find that box once, then
// measure radii from the same rounded Float32 positions the GPU receives.
function measureFoldedBounds(row){
 const {folded,position,geometry}=row;
 if(!(folded.position instanceof Float32Array)||position.itemSize!==3||position.normalized||position.isInterleavedBufferAttribute||geometry.morphAttributes.position){
  folded.box=null;folded.sphere=null;
  return;
 }
 const data=folded.position;
 let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
 for(let i=0;i<data.length;i+=3){
  const x=data[i],y=data[i+1],z=data[i+2];
  minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);
  maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);
 }
 const box=folded.box??=new T.Box3(),sphere=folded.sphere??=new T.Sphere();
 box.min.set(minX,minY,minZ);box.max.set(maxX,maxY,maxZ);
 const centre=box.getCenter(sphere.center);
 let radiusSquared=0;
 for(let i=0;i<data.length;i+=3){
  const x=centre.x-data[i],y=centre.y-data[i+1],z=centre.z-data[i+2];
  radiusSquared=Math.max(radiusSquared,x*x+y*y+z*z);
 }
 sphere.radius=Math.sqrt(radiusSquared);
 // Let the standard geometry checks diagnose invalid positions.
 if(!Number.isFinite(sphere.radius)){folded.box=null;folded.sphere=null;}
}

// Tangent-continuous spans sampled into an arc-length table. Only the
// shape varies with height. The material coordinate at each terminal is fixed.
function spine(h,gen2){
 const path=[];
 function point(p){
  const prev=path.at(-1);
  if(!prev||p.distanceToSquared(prev)>1e-10)path.push(p);
 }
 function curve(b,c,d){
  const a=path.at(-1);
  for(let i=1;i<=24;i++){
   const t=i/24,u=1-t;
   point(a.clone().multiplyScalar(u*u*u).addScaledVector(b,3*t*u*u).addScaledVector(c,3*t*t*u).addScaledVector(d,t*t*t));
  }
 }
 // The hanging span loses depth as it is supported by the base.
 const fall=76*Math.tanh(h/134),low=12-fall,mid=23-fall*.82;
 point(V(-108,148,25));
 curve(V(-108,148,low+3),V(-104,148,low),V(-88,148,low));
 curve(V(-55,148,low),V(-41,152.5,mid),V(-12,152.5,mid));
 curve(V(19,152.5,mid),V(45,148,low-4),V(45,148,42));
 curve(V(45,148,73),V(50,138,85),V(50,106,85));
 curve(V(50,82,85),V(52,69,82.5),V(56,48,82.5));
 curve(V(62,16.5,82.5),V(95,-61,82.5),V(95,-155,82.5));
 // Gen 2 adds 2 mm at the print surface. Keep the rear bend inside
 // the chamber thermistor lead and clear the wiper at the front lip.
 if(gen2)for(const p of path){
  p.y-=(8.2-2.6*smooth(p.z,44,62))*smooth(p.x,7,38)*smooth(p.y,121,147);
  p.z+=2*smooth(p.z,42,79);
 }
 return path;
}
function carrierFrames(axis){
 let along=down;
 const across=right.clone(),up=V(0,1,0),turn=new T.Quaternion();
 return axis.map((p,i)=>{
  const t=axis[Math.min(axis.length-1,i+1)].clone().sub(axis[Math.max(0,i-1)]).normalize();
  turn.setFromUnitVectors(along,t);across.applyQuaternion(turn);up.applyQuaternion(turn);along=t;
  return {p,across:across.clone(),up:up.clone()};
 });
}
function route(row,axis,h,exitY,gen2,foot){
 const {side,level,fan}=lanes[row.id];
 const path=[],stations=[];
 const p0=row.centres[row.start];
 function add(p){
  const prev=path.at(-1);
  if(prev&&p.distanceToSquared(prev)<1e-10)return;
  stations.push(prev?stations.at(-1)+p.distanceTo(prev):0);
  path.push(p);
 }
 // Transport the four cross-section offsets with the sleeve, then spread
 // the unloaded conductors apart as they settle on the plate.
 for(let i=0;i<axis.length;i++){
  const {p,across,up}=axis[i];
  const q=p.clone().addScaledVector(across,side).addScaledVector(up,level);
  if(i<5)q.lerp(p0.clone().add(p).sub(axis[0].p),1-smooth(i,0,5));
  if(i>96&&fan){
   const spread=1-smooth(p.y,-155,exitY-6);
   q.x+=fan*15*spread;
   q.z=T.MathUtils.lerp(q.z,80.5+.35*fan+(gen2?4.5:0),spread);
  }
  add(q);
 }
 if(fan){
  // A supported tangent turns smoothly towards gravity. The two bends
  // touch tangentially when there is no vertical span left. The remaining
  // stock unrolls on the bench rather than stretching or passing through it.
  const origin=path.at(-1),r=98+fan*10,ground=-64-h;
  for(let k=1;k<=32;k++){
   const a=k*Math.PI/64;
   add(V(origin.x,origin.y-r*Math.sin(a),origin.z-r*(1-Math.cos(a))));
  }
  const toe=V(origin.x,origin.y-r,ground+foot);
  const top=path.at(-1);
  for(let k=1;k<=16;k++){
   const u=k/16;
   const p=top.clone().lerp(toe,u);
   p.x+=Math.min(1,(top.z-toe.z)/160)*(fan*3-4)*Math.sin(Math.PI*u)**2;
   add(p);
  }
  for(let k=1;k<=20;k++){
   const a=k*Math.PI/40;
   add(V(toe.x-foot*(1-Math.cos(a)),toe.y,toe.z-foot*Math.sin(a)));
  }
  const end=path.at(-1);
  for(let k=1;k<=60;k++){
   const a=k*.055;
   add(V(end.x-120*Math.sin(a),end.y-120*(1-Math.cos(a)),ground));
  }
 }
 return {path,stations};
}

function writePose(row,axis,h,exitY,gen2,foot=26){
 const {source,folded,start,centres,distances,stride,geometry}=row;
 const {path,stations}=route(row,axis,h,exitY,gen2,foot);
 if(!row.sections)prepareSections(row);
 const points=row.points;
 let budget=distances[rows]-distances[start];
 // Restore the small amount lost to polygonal chords at tight bends.
 for(let pass=0;pass<2;pass++){
  let i=1,actual=0;
  for(let k=start;k<=rows;k++){
   const s=budget*(k-start)/(rows-start);
   while(i<stations.length-1&&stations[i]<s)i++;
   points[k].lerpVectors(path[i-1],path[i],(s-stations[i-1])/(stations[i]-stations[i-1]));
   if(pass===0&&k>start)actual+=points[k].distanceTo(points[k-1]);
  }
  if(pass===0)budget+=distances[rows]-distances[start]-actual;
 }
 const q=new T.Quaternion(),p=new T.Vector3(),basis=new T.Matrix4();
 const rotate=(a,b,origin,target)=>{
  const b3=b*3,r=basis.makeRotationFromQuaternion(q).elements;
  const from=source.position,to=folded.position,before=source.normal,after=folded.normal;
  p.copy(origin).applyQuaternion(q).negate().add(target).multiplyScalar(.001);
  const xx=r[0],xy=r[4],xz=r[8],yx=r[1],yy=r[5],yz=r[9],zx=r[2],zy=r[6],zz=r[10];
  const tx=p.x,ty=p.y,tz=p.z;
  for(let i=a*3;i<b3;i+=3){
   const x=from[i],y=from[i+1],z=from[i+2],nx=before[i],ny=before[i+1],nz=before[i+2];
   to[i]=xx*x+xy*y+xz*z+tx;
   to[i+1]=yx*x+yy*y+yz*z+ty;
   to[i+2]=zx*x+zy*y+zz*z+tz;
   after[i]=xx*nx+xy*ny+xz*nz;
   after[i+1]=yx*nx+yy*ny+yz*nz;
   after[i+2]=zx*nx+zy*ny+zz*nz;
  }
 };
 // Transport the profile, independently of the old routing bends.
 const newN=row.firstNormal.clone(),newT=new T.Vector3();
 const dest=new T.Matrix4(),side=new T.Vector3();
 const prev=down.clone();
 for(let k=start;k<=rows;k++){
  const next=Math.min(k+1,rows),last=Math.max(start,k-1);
  newT.subVectors(points[next],points[last]).normalize();
  newN.applyQuaternion(q.setFromUnitVectors(prev,newT));
  newN.addScaledVector(newT,-newN.dot(newT)).normalize();
  prev.copy(newT);
  dest.makeBasis(newN,side.crossVectors(newT,newN),newT);
  q.setFromRotationMatrix(dest.multiply(row.sections[k])).normalize();
  rotate(k*stride,(k+1)*stride,centres[k],points[k]);
 }
 // The cap at the bed end stays put. The other cap, crimps, pin housing
 // and markings share a single rigid transform with the last section.
 const cap=(rows+1)*stride;
 if(row.id!=='bedWire'){
  q.setFromUnitVectors(row.endTangent,newT);
  rotate(cap+1,geometry.attributes.position.count,centres[rows],points[rows]);
  row.terminal=new T.Matrix4().makeRotationFromQuaternion(q).setPosition(p.copy(centres[rows]).applyQuaternion(q).negate().add(points[rows]).multiplyScalar(.001));
 }
 row.exitY=points[rows].y;
 measureFoldedBounds(row);
}

export function settleBedLeads(packet,h,gen2,plusInsertion){
 h=Math.max(0,h);
 // The RGB plug projects beyond the final cable ring. Start turning the
 // hanging lead earlier, easing back to the seated 26 mm bend at touchdown.
 const rgbFoot=26+(plusInsertion?24*smooth(h,0,65):0);
 if(packet.height===h&&packet.gen2===gen2&&packet.rgbFoot===rgbFoot)return;
 const axis=carrierFrames(spine(h,gen2));
 const sleeve=packet.find(row=>row.id==='bedWire');
 if(!sleeve)return;
 writePose(sleeve,axis,h,0,gen2);
 for(const row of packet)if(row!==sleeve)writePose(row,axis,h,sleeve.exitY,gen2,row.id==='rgbWire'?rgbFoot:26);
 packet.height=h;packet.gen2=gen2;packet.rgbFoot=rgbFoot;
}

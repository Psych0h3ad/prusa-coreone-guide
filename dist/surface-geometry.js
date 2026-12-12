import * as T from 'three';

// Partition surfaces, rather than laying a decal over another depth-writing face.
export function splitTop(geometry){
 const source=geometry.index?geometry.toNonIndexed():geometry;
 const top=[],body=[],normal=source.attributes.normal;
 for(let i=0;i<normal.count;i+=3)(normal.getZ(i)>.999?top:body).push(i,i+1,i+2);
 const copy=indices=>{
  const g=new T.BufferGeometry();
  for(const [name,a]of Object.entries(source.attributes)){
   const data=new a.array.constructor(indices.length*a.itemSize);
   indices.forEach((v,i)=>{for(let k=0;k<a.itemSize;k++)data[i*a.itemSize+k]=a.array[v*a.itemSize+k];});
   g.setAttribute(name,new T.BufferAttribute(data,a.itemSize,a.normalized));
  }
  return g;
 };
 const result={top:copy(top),body:copy(body)};
 if(source!==geometry)source.dispose();geometry.dispose();return result;
}

// STL stores independent triangles. Smooth their shared curved edges without
// moving vertices, welding separate surfaces, or rounding mechanical corners.
export function smoothCreases(geometry,angle=Math.PI/5,tolerance=1e-7){
 const g=geometry.index?geometry.toNonIndexed():geometry,p=g.attributes.position;
 const normals=new Float32Array(p.count*3),cornerCount=Math.ceil(p.count/3)*3;
 const faces=new Float64Array(cornerCount),weights=new Float64Array(cornerCount);
 const next=new Int32Array(cornerCount),buckets=new Map();
 const points=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 const [a,b,c]=points,edge1=new T.Vector3(),edge2=new T.Vector3(),normal=new T.Vector3();
 const key=(x,y,z)=>`${Math.round(x/tolerance)},${Math.round(y/tolerance)},${Math.round(z/tolerance)}`;
 // Prepend corners in reverse so each bucket preserves the original sum order.
 for(let i=cornerCount-3;i>=0;i-=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
  let tailKeys;
  if(i+2>=p.count){
   // Preserve the raw keys and Vector3 clone defaults for an incomplete triangle.
   tailKeys=points.map(point=>key(point.x,point.y,point.z));
   for(const point of points)point.set(point.x??0,point.y??0,point.z??0);
  }
  normal.crossVectors(edge1.subVectors(b,a),edge2.subVectors(c,a)).normalize().toArray(faces,i);
  for(let k=2;k>=0;k--){
   const point=points[k],corner=i+k;
   edge1.subVectors(points[(k+1)%3],point);
   edge2.subVectors(points[(k+2)%3],point);
   weights[corner]=edge1.lengthSq()&&edge2.lengthSq()?edge1.angleTo(edge2):0;
   const id=tailKeys?tailKeys[k]:key(point.x,point.y,point.z);
   next[corner]=buckets.get(id)??-1;
   buckets.set(id,corner);
  }
 }
 const limit=Math.cos(angle),sum=new T.Vector3();
 for(const first of buckets.values()){
  for(let corner=first;corner!==-1;corner=next[corner]){
   if(corner>=p.count)continue;
   const i=corner-corner%3,nx=faces[i],ny=faces[i+1],nz=faces[i+2];
   let x=0,y=0,z=0;
   for(let other=first;other!==-1;other=next[other]){
    const face=other-other%3;
    const ox=faces[face],oy=faces[face+1],oz=faces[face+2];
    if(nx*ox+ny*oy+nz*oz>=limit){
     const weight=weights[other];
     x+=ox*weight;y+=oy*weight;z+=oz*weight;
    }
   }
   sum.set(x,y,z);
   if(sum.lengthSq()<1e-16)sum.set(nx,ny,nz);
   sum.normalize().toArray(normals,corner*3);
  }
 }
 g.setAttribute('normal',new T.BufferAttribute(normals,3));return g;
}

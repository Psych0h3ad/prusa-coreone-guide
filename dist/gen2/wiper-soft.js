import * as T from 'three';

// Native millimetres. The photographed removable blue liner bends around a travelling peel front.
export function createWiperLiner(){
 const length=38.6,width=9.3,thickness=.12,n=80,pos=[],index=[];
 for(let i=0;i<=n;i++)for(const [y,z] of [[-1,0],[1,0],[1,1],[-1,1]])pos.push(length*(i/n-.5),y*width/2,z*thickness);
 for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=4*i+j,b=4*i+(j+1)%4;index.push(a,b,a+4,b,b+4,a+4);}
 index.push(0,3,2,0,2,1,4*n,4*n+1,4*n+2,4*n,4*n+2,4*n+3);
 const geometry=new T.BufferGeometry(),attribute=new T.Float32BufferAttribute(pos,3);
 geometry.setAttribute('position',attribute);geometry.setIndex(index);
 let last=-1;
 function peel(t){if(t===last)return;last=t;
  const radius=2.35,front=-length/2+t*(length+Math.PI*radius+5);
  for(let i=0;i<pos.length/3;i++){const [x,y,z]=[pos[3*i],pos[3*i+1],pos[3*i+2]],arc=Math.max(0,front-x);
   const a=Math.min(Math.PI,arc/radius),back=Math.max(0,arc-Math.PI*radius);
   // The exposed adhesive is on the pad's local -Z side.
   attribute.setXYZ(i,arc?front-(radius+z)*Math.sin(a)+back:x,y,arc?-radius+(radius+z)*Math.cos(a):z);}
  attribute.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 }
 peel(0);return {geometry,peel};
}

export function foamGeometry(){
 // Photo 1142435 places the foam under the front-right Z-bearing housing.
 // The tilted underside of native 636 bears on the foam ahead of carrier 638.
 const positions=[],indices=[],xs=[148,174],ys=[-183,-122];
 const angle=5*Math.PI/180,z0=59.936095;
 for(let k=0;k<2;k++)for(const y of ys)for(const x of xs){
  const top=81.08576+(x-148)*Math.tan(angle);
  positions.push(x*.001,y*.001,(k?top:z0)*.001);
 }
 for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[1,3,7,5],[3,2,6,7],[2,0,4,6]])indices.push(a,b,c,a,c,d);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}

export function pressPad(geometry){
 const attr=geometry.attributes.position,original=attr.array.slice();
 let last=-1,lastSeat=-1;
 return (t,seat)=>{if(last===t&&lastSeat===seat)return;last=t;lastSeat=seat;
  const x=-17.2*Math.cos(t*4*Math.PI),depth=.36*Math.min(1,t*14,(1-t)*14);
  for(let i=0;i<attr.count;i++){
   const px=original[i*3],py=original[i*3+1]-.05,z=original[i*3+2],weight=Math.min(1,Math.max(0,(z-.5)/3));
   // The crosswise screw is visible in the adhesive recess in 1142436. The
   // rubber backing conforms to its envelope, up to 0.24 mm at this visual scale.
   const edge=Math.max(0,Math.min(1,(px-16.30)/.55)),across=Math.max(0,Math.min(1,(1.48-Math.abs(py))/.65));
   const bump=.24*edge*across*Math.max(0,1-z/.80)*seat;
   attr.setZ(i,z+bump-weight*depth*Math.exp(-((px-x)**2)/12));
  }attr.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();};
}

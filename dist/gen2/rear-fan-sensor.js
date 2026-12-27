// Authored visual stock. Path coordinates, cable diameter, connector and probe details are estimates.
import * as T from 'three';
const length=260,samples=320,sides=8;
const path=[
 [-.737,172.8,396.02],[-.737,177,396.02],[-.737,180.7,396.02],[-.68,181.65,395.0],
 [-.59,181.65,389],[-.38,181.45,387.4],[-.334,180.1,386.6],[-.334,178,386.6],
 [-.34,177.02,385.5],[-.28,177.0,378.2],[-.16,177.3,377.3],[-.141,178.6,376.947],
 [-.141,180.65,376.947],[-.4,181.7,375.5],[-.46,181.7,361.2],[-.42,181.7,356.8],
 [1.15,181.65,354.6],[3.45,181.6,353.15],[3.6,181.45,350.3],[5.8,177.5,345],
 [11,169.5,342],[27,158,337],[44,149,328],[64,146,307],
 // Keep the descending pair on the chamber side of the heatbed sleeve bend.
 [83,142,286],[86.3182,135,261],
 [87,146,233],[76,146,211],[74,145,182],[81,144,138],[96,144,107]
];
const v=(x,y,z)=>new T.Vector3(x,y,z);
export function makeSensor(native){
 const curve=new T.CatmullRomCurve3(path.map(p=>v(...p)),false,'centripetal');curve.arcLengthDivisions=4096;curve.updateArcLengths();
 // Open the two threading loops on the bench so the rigid probe can turn
 // completely clear of each lip. Let them settle after the probe has emerged.
 const benchKnots=path.map(([x,y,z])=>v(x,y+(z>=375.5&&y>180.3?5.2:z<395&&z>=376.94&&y<178?-4.8:0),z));
 const bench=new T.CatmullRomCurve3(benchKnots,false,'centripetal');
 const count=2048,loose=bench.getPoints(count),seated=curve.getPoints(count),points=seated.map(p=>p.clone());
 const lengths=new Float64Array(count+1);
 let blend=-1,entry=0;
 const updatePath=b=>{
  if(b===blend)return;
  blend=b;entry=0;
  for(let i=0;i<=count;i++){
   points[i].lerpVectors(loose[i],seated[i],b);
   if(i)lengths[i]=lengths[i-1]+points[i].distanceTo(points[i-1]);
   if(!entry&&points[i].z<374)entry=lengths[i];
  }
 };
 const point=(s,out)=>{
  let left=0,right=count;
  while(right-left>1){const mid=(left+right)>>1;if(lengths[mid]<s)left=mid;else right=mid;}
  return out.lerpVectors(points[left],points[right],Math.max(0,Math.min(1,(s-lengths[left])/(lengths[right]-lengths[left]))));
 };
 const pos=[],color=[],index=[];
 const row=()=>{pos.push(0,0,0);color.push(0,0,0);return pos.length/3-1;};
 for(let j=0;j<2;j++)for(let i=0;i<=samples;i++)for(let k=0;k<sides;k++){
  const ix=row();if(i===samples)continue;const n=ix-k+(k+1)%sides;
  index.push(ix,n,ix+sides,ix+sides,n,n+sides);
 }
 // Closed cylindrical probe projects from the first eye. The free end has a two-position housing.
 const probeStart=pos.length/3;
 for(let i=0;i<2;i++)for(let k=0;k<12;k++)row();
 for(let k=0;k<12;k++){const a=probeStart+k,b=probeStart+(k+1)%12;index.push(a,a+12,b,b,a+12,b+12);}
 for(let k=1;k<11;k++)index.push(probeStart,probeStart+k,probeStart+k+1,probeStart+12,probeStart+13+k,probeStart+12+k);
 const plugStart=pos.length/3;
 for(let k=0;k<8;k++)row();

 for(const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])index.push(plugStart+a,plugStart+b,plugStart+c,plugStart+a,plugStart+c,plugStart+d);
 const geometry=new T.BufferGeometry(),pp=new T.Float32BufferAttribute(pos,3),cc=new T.Float32BufferAttribute(color,3);
 geometry.setAttribute('position',pp);geometry.setAttribute('color',cc);geometry.setIndex(index);
 const material=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide,roughness:.68});
 material.userData.originalColor=material.color.clone();material.userData.originalOpacity=1;
 const c=new T.Color(),center=v(),dir=v(),across=v(),normal=v(),tmp=v(),p=v();
 function frame(s){point(s,center);dir.subVectors(point(s+.06,tmp),point(Math.max(0,s-.06),p)).normalize();
  across.set(1,0,0).addScaledVector(dir,-dir.x).normalize();normal.crossVectors(dir,across);}
 function put(i,x,y,z){p.copy(center).addScaledVector(across,x).addScaledVector(normal,y).addScaledVector(dir,z);pp.setXYZ(i,p.x*.001,p.y*.001,p.z*.001);}
 function paint(i,h){c.setHex(h);cc.setXYZ(i,c.r,c.g,c.b);}
 for(let j=0;j<2;j++)for(let i=0;i<=samples;i++)for(let k=0;k<sides;k++){
  const s=4.5+(length-4.5)*i/samples;paint((j*(samples+1)+i)*sides+k,s<39?0x214f98:s<64?0xad4833:0x242424);
 }
 for(let i=probeStart;i<plugStart;i++)paint(i,0xbfc4be);
 for(let i=plugStart;i<pp.count;i++)paint(i,0xe7e5da);
 let last=-1;
 return {geometry,material,mesh:native.mesh,curve,stock:length,
  guide(){return path.slice(0,19).map(p=>v(...p).multiplyScalar(.001)).reverse();},
  update(from,to,t){
   const u=from>0?1:t;
   if(last===u)return;last=u;
   const b=Math.min(1,Math.max(0,(u-.85)/.15)),feed=Math.min(1,u/.85);
   updatePath(b*b*(3-2*b));
   const delta=(1-feed*feed*(3-2*feed))*entry;
   for(let i=0;i<=samples;i++){const s=4.5+(length-4.5)*i/samples;frame(delta+s);
    const rad=s<38?.31:s<64?.56:.54;
    for(let j=0;j<2;j++)for(let k=0;k<sides;k++){const a=k*2*Math.PI/sides;put((j*(samples+1)+i)*sides+k,(j?1:-1)*(rad+.02)+rad*Math.cos(a),rad*Math.sin(a),0);}
   }
   frame(delta+4.5);
   dir.subVectors(center,point(delta,tmp)).normalize();
   across.set(1,0,0).addScaledVector(dir,-dir.x).normalize();normal.crossVectors(dir,across);
   for(let i=0;i<2;i++)for(let k=0;k<12;k++)put(probeStart+i*12+k,.92*Math.cos(k*Math.PI/6),.92*Math.sin(k*Math.PI/6),i?0:-4.6);
   frame(delta+length);for(let k=0;k<8;k++)put(plugStart+k,k&1?2.15:-2.15,k&2?1.5:-1.5,k&4?5.2:0);
   pp.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
   native.mesh.userData.flexState={from,to,t,stockMM:length,feedMM:entry-delta};
  }
 };
}

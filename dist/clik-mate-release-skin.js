// Original functional release skin for the independently authored cavity model.
// Code MIT. Source frame mm: X row, +Y insertion, +Z latch. No OEM geometry input.
const cache=new WeakMap(),norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
const knots=Array.from({length:9},(_,i)=>Math.fround(6.2+2.3*i/8));
const heights=Array.from({length:9},(_,i)=>{const t=i/8;return 1-t*t*(3-2*t);});
export function releaseField(x,y,z,pins,role='moving'){
 if(role!=='moving')return{delta:0,dx:0,dy:0,dz:0};
 if(y<=knots[0])return{delta:.65,dx:0,dy:0,dz:0};if(y>=knots.at(-1))return{delta:0,dx:0,dy:0,dz:0};
 let i=knots.findIndex(v=>v>y)-1,dy=(heights[i+1]-heights[i])/(knots[i+1]-knots[i]);return{delta:.65*(heights[i]+(y-knots[i])*dy),dx:0,dy:.65*dy,dz:0};
}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function split(poly,y){const d=poly.map(v=>{const q=v.p[1]-y;return Math.abs(q)<.0002?0:q;});if(d.every(x=>x>=0)||d.every(x=>x<=0))return[poly];const out=[[],[]];for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length,a=poly[i],b=poly[j];if(d[i]>=0)out[0].push(a);if(d[i]<=0)out[1].push(a);if(d[i]*d[j]<0){const t=d[i]/(d[i]-d[j]),v={p:mix(a.p,b.p,t),n:norm(mix(a.n,b.n,t))};out[0].push(v);out[1].push(v);}}return out.filter(p=>p.length>=3);}
function area(ax,ay,az,bx,by,bz,cx,cy,cz){
 bx-=ax;by-=ay;bz-=az;cx-=ax;cy-=ay;cz-=az;
 return Math.hypot(by*cz-bz*cy,bz*cx-bx*cz,bx*cy-by*cx)/2;
}
function prepare(cad,pins){
 if(!cad.releaseSkinGroups)throw Error('Functional release skin requires its matching authored cavity assets');
 const {positions:p,normals:n}=cad,sourceTriangles=p.length/9;
 // Only the latch needs clipping. Keep its fragments in source order so we
 // can allocate exact output buffers and copy the rigid housing directly.
 const fragments=new Array(sourceTriangles);
 let triangles=0,areaLoss=0;
 for(let face=0;face<sourceTriangles;face++){
  const k=face*9,g=cad.releaseSkinGroups.find(g=>face*3>=g.start&&face*3<g.start+g.count);
  if(!g)throw Error('Untagged functional source face');
  const originalArea=area(p[k],p[k+1],p[k+2],p[k+3],p[k+4],p[k+5],p[k+6],p[k+7],p[k+8]);
  if(g.role!=='moving'){
   if(originalArea<1e-14){fragments[face]=[];areaLoss+=originalArea;}
   else triangles++;
   continue;
  }
  const original=Array.from({length:3},(_,j)=>({p:Array.from(p.subarray(k+j*3,k+j*3+3)),n:Array.from(n.subarray(k+j*3,k+j*3+3))}));
  let polys=[original],retained=0;
  for(const y of knots)polys=polys.flatMap(poly=>split(poly,y));
  const parts=[];fragments[face]=parts;
  for(const poly of polys)for(let j=1;j<poly.length-1;j++){
   const tri=[poly[0],poly[j],poly[j+1]],ar=area(...tri[0].p,...tri[1].p,...tri[2].p);
   if(ar<1e-14)continue;
   retained+=ar;parts.push(tri);
  }
  triangles+=parts.length;
  const loss=originalArea-retained;if(Math.abs(loss)>1e-7)throw Error('Functional source face area not retained');areaLoss+=loss;
 }
 const pp=new Float32Array(triangles*9),nn=new Float32Array(pp.length),qp=new Float32Array(pp.length),qn=new Float32Array(pp.length);
 const parents=new Uint32Array(triangles),roles=new Uint8Array(triangles);
 let at=0;
 function write(x,y,z,nx,ny,nz,delta=0,dy=0){
  const pressedY=ny+dy*nz,length=Math.hypot(nx,pressedY,nz);
  pp[at]=qp[at]=-x;nn[at]=-nx;qn[at]=-(nx/length);
  pp[at+1]=z-1.25;qp[at+1]=z-1.25-delta;nn[at+1]=nz;qn[at+1]=nz/length;
  pp[at+2]=qp[at+2]=y;nn[at+2]=ny;qn[at+2]=pressedY/length;
  at+=3;
 }
 for(let face=0;face<sourceTriangles;face++){
  const parts=fragments[face];
  // No entry means one rigid triangle. An empty array means none survived.
  if(!parts){
   parents[at/9]=face;
   for(let i=face*9;i<face*9+9;i+=3)write(p[i],p[i+1],p[i+2],n[i],n[i+1],n[i+2]);
   continue;
  }
  for(const tri of parts){
   parents[at/9]=face;roles[at/9]=1;
   for(const v of tri){
    const [x,y,z]=v.p,{delta,dy}=releaseField(x,y,z,pins);
    write(x,y,z,...v.n,delta,dy);
   }
  }
 }
 return{positions:pp,normals:nn,pressedPositions:qp,pressedNormals:qn,parentFaces:parents,roles,sourceTriangles,triangles,iterations:0,maxChordErrorMM:null,piecewiseAffine:true,minimumJacobian:1,sourceAreaLossMM2:areaLoss};
}
export function createReleaseSkin(cad,pins){let byPins=cache.get(cad);if(!byPins){byPins=new Map();cache.set(cad,byPins);}if(!byPins.has(pins))byPins.set(pins,prepare(cad,pins));const p=byPins.get(pins);return{...p,positions:p.positions.slice(),normals:p.normals.slice(),pressedPositions:p.pressedPositions.slice(),pressedNormals:p.pressedNormals.slice(),parentFaces:p.parentFaces.slice(),roles:p.roles.slice()};}

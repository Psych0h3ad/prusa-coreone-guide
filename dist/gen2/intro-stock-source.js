import * as T from 'three';

// Independently authored consumable examples, not manufacturer CAD or metrology.
// Native printer parts and every existing cable stock/gauge are untouched.
export const INTRO_STOCK_SPEC=Object.freeze({
 spool:{diameterMM:200,widthMM:68,boreMM:51,flangeMM:2.2,hubOuterMM:60,windingOuterMM:186,hexPitchMM:9,hexRadiusMM:3.3},
 filament:{diameterMM:1.75,stockMM:1400,segments:1536,radialSegments:8},
 powerCord:{diameterMM:6.4,stockMM:1800,segments:1536,radialSegments:12},
 plug:{widthMM:24,heightMM:16,lengthMM:34,contactSlots:3,qualification:'Nominal IEC C13 appliance-end instructional reference; native210 fit must be checked, no supplier dimensions/force certificate.'},
 sourcePhotos:[1116806,1116868],
 qualification:'Spool silhouette/honeycomb follows the official instructional photo. Dimensions, flange thickness, winding envelope and consumable example lengths are disclosed nominal authoring values. Orange annulus is a wound-material envelope, not a reconstruction of an entire commercial spool length.'
});

const circle=(r,clockwise=false)=>{const p=new T.Path();p.absarc(0,0,r,0,Math.PI*2,clockwise);return p;};
function ring(ro,ri,depth){const s=new T.Shape();s.absarc(0,0,ro,0,Math.PI*2,false);s.holes.push(circle(ri,true));return new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:64}).rotateY(Math.PI/2);}
function flange(){const q=INTRO_STOCK_SPEC.spool,s=new T.Shape();s.absarc(0,0,q.diameterMM/2,0,Math.PI*2,false);s.holes.push(circle(q.boreMM/2,true));let holes=0;
 for(let j=-14;j<=14;j++)for(let i=-14;i<=14;i++){const x=q.hexPitchMM*(i+j/2),y=q.hexPitchMM*Math.sqrt(3)/2*j,r=Math.hypot(x,y);if(r<q.boreMM/2+7||r>q.diameterMM/2-q.hexRadiusMM-3)continue;const p=new T.Path();for(let k=0;k<6;k++){const a=-k*Math.PI/3,u=x+q.hexRadiusMM*Math.cos(a),v=y+q.hexRadiusMM*Math.sin(a);k?p.lineTo(u,v):p.moveTo(u,v);}p.closePath();s.holes.push(p);holes++;}
 const g=new T.ExtrudeGeometry(s,{depth:q.flangeMM,bevelEnabled:false,curveSegments:64}).rotateY(Math.PI/2);g.userData={sourceKind:'independently-authored-photo-reference',hexHoles:holes,nominalThicknessMM:q.flangeMM};return g;
}
export function createIntroSpoolGeometry(){const q=INTRO_STOCK_SPEC.spool,w=q.widthMM/2,t=q.flangeMM;return [
 {id:'gen2IntroSpoolNear',geometry:flange().translate(-w,0,0),color:'#202324',role:'complete perforated inner flange'},
 {id:'gen2IntroSpoolFar',geometry:flange().translate(w-t,0,0),color:'#202324',role:'complete perforated outer flange'},
 {id:'gen2IntroSpoolHub',geometry:ring(q.hubOuterMM/2,q.boreMM/2,q.widthMM-2*t).translate(-w+t,0,0),color:'#202324',role:'complete annular core, open51mm bore'},
 {id:'gen2IntroWoundMaterial',geometry:ring(q.windingOuterMM/2,q.hubOuterMM/2,q.widthMM-2*t).translate(-w+t,0,0),color:'#f36b15',role:'disclosed nominal wound-material envelope'}
 ].map(r=>({...r,geometry:r.geometry.scale(.001,.001,.001)}));}

function rectPath(x,y,w,h){const p=new T.Path();p.moveTo(x-w/2,y-h/2);p.lineTo(x-w/2,y+h/2);p.lineTo(x+w/2,y+h/2);p.lineTo(x+w/2,y-h/2);p.closePath();return p;}
function plugShape(holes){const s=new T.Shape();s.moveTo(-12,-8);s.lineTo(12,-8);s.lineTo(12,3.5);s.lineTo(8,8);s.lineTo(-8,8);s.lineTo(-12,3.5);s.closePath();if(holes)for(const[x,y]of[[-7,-1.745],[7,-1.745],[0,2.255]])s.holes.push(rectPath(x,y,2.3,6.6));return s;}
const alongY=g=>g.rotateX(-Math.PI/2);
export function createIntroPowerPlugGeometry(){const parts=[
 {id:'gen2IntroC13Housing',geometry:alongY(new T.ExtrudeGeometry(plugShape(true),{depth:27,bevelEnabled:false})),role:'full nominal female socket shell with three real voids',color:'#252728'},
 {id:'gen2IntroC13Back',geometry:alongY(new T.ExtrudeGeometry(plugShape(false),{depth:7,bevelEnabled:false})).translate(0,27,0),role:'complete rear cable housing',color:'#252728'}
 ];
 for(let i=0;i<3;i++){const[x,z]=[[-7,1.745],[7,1.745],[0,-2.255]][i];for(const side of[-1,1])parts.push({id:'gen2IntroC13Contact'+i+(side<0?'A':'B'),geometry:new T.BoxGeometry(.3,16,5.6).translate(x+side*.8,10,z),role:'nominal full female contact spring plate',color:'#b7a26a'});}
 for(let i=0;i<6;i++)parts.push({id:'gen2IntroCordRelief'+i,geometry:ring(5.4-i*.22,INTRO_STOCK_SPEC.powerCord.diameterMM/2,2.5).rotateZ(Math.PI/2).translate(0,35+i*3.5,0),role:'complete flexible strain-relief rib',color:'#252728'});
 return parts.map(r=>({...r,geometry:r.geometry.scale(.001,.001,.001)}));
}

// One persistent complete tube, including both end caps. No vertex lerp,
// hidden truncation or change in the declared radius/material stock.
export function createIntroFibreGeometry(segments,radial){const vertices=(segments+1)*(radial+1)+2*(radial+2),g=new T.BufferGeometry(),ids=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(vertices*3),3));
 for(let i=0;i<segments;i++)for(let j=0;j<radial;j++){const a=i*(radial+1)+j,b=a+radial+1;ids.push(a,b,a+1,a+1,b,b+1);}const at=(segments+1)*(radial+1);for(let e=0;e<2;e++)for(let j=0;j<radial;j++){const a=at+e*(radial+2);e?ids.push(a,a+1+j,a+2+j):ids.push(a,a+2+j,a+1+j);}g.setIndex(ids);return g;}
export function writeIntroFibre(g,curve,segments,radial,radiusMM){const p=g.attributes.position,n=g.attributes.normal,points=Array.from({length:segments+1},(_,i)=>curve.getPointAt(i/segments)),ts=points.map((q,i)=>points[Math.min(segments,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()),a=new T.Vector3(1,0,0);if(Math.abs(a.dot(ts[0]))>.9)a.set(0,1,0);a.addScaledVector(ts[0],-a.dot(ts[0])).normalize();const d=new T.Vector3(),b=new T.Vector3(),q=new T.Vector3();
 for(let i=0;i<=segments;i++){if(i)a.applyQuaternion(new T.Quaternion().setFromUnitVectors(ts[i-1],ts[i]));a.addScaledVector(ts[i],-a.dot(ts[i])).normalize();b.crossVectors(ts[i],a).normalize();for(let j=0;j<=radial;j++){const t=j/radial*Math.PI*2;d.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t));q.copy(points[i]).addScaledVector(d,radiusMM);const k=i*(radial+1)+j;p.setXYZ(k,q.x*.001,q.y*.001,q.z*.001);n.setXYZ(k,d.x,d.y,d.z);}}
 const at=(segments+1)*(radial+1);for(let e=0;e<2;e++){const ring=e?segments:0,k=at+e*(radial+2),nn=ts[ring].clone().multiplyScalar(e?1:-1);p.setXYZ(k,points[ring].x*.001,points[ring].y*.001,points[ring].z*.001);n.setXYZ(k,nn.x,nn.y,nn.z);for(let j=0;j<=radial;j++){const a=ring*(radial+1)+j;p.setXYZ(k+j+1,p.getX(a),p.getY(a),p.getZ(a));n.setXYZ(k+j+1,nn.x,nn.y,nn.z);}}
 p.needsUpdate=n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return {radiusMM,segments,radialSegments:radial,completeCaps:2,fullFaces:g.index.count/3,curveLengthMM:curve.getLength()};
}

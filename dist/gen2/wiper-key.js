import * as T from 'three';
// The manual specifies2.0mm AF. Arm lengths/bend are disclosed authored display
// dimensions, not manufacturer tool CAD or a torque/elasticity specification.
export const WIPER_KEY_SPEC=Object.freeze({acrossFlatsMM:2,longStraightMM:60,bendCentreRadiusMM:3,shortStraightMM:18,bendSegments:48,sourceStepID:1142391,sourceLineID:1142393});
export function createWiperKeyGeometry(s=WIPER_KEY_SPEC){
 const r=s.acrossFlatsMM/Math.sqrt(3),rows=[{p:[0,0,0],x:[1,0,0]},{p:[0,0,s.longStraightMM],x:[1,0,0]}];
 for(let i=1;i<=s.bendSegments;i++){const a=i/s.bendSegments*Math.PI/2;rows.push({p:[s.bendCentreRadiusMM*(1-Math.cos(a)),0,s.longStraightMM+s.bendCentreRadiusMM*Math.sin(a)],x:[Math.cos(a),0,-Math.sin(a)]});}
 rows.push({p:[s.bendCentreRadiusMM+s.shortStraightMM,0,s.longStraightMM+s.bendCentreRadiusMM],x:[0,0,-1]});
 const positions=[],indices=[];for(const row of rows)for(let j=0;j<6;j++){const a=j*Math.PI/3;positions.push((row.p[0]+r*Math.cos(a)*row.x[0])*.001,r*Math.sin(a)*.001,(row.p[2]+r*Math.cos(a)*row.x[2])*.001);}
 for(let k=0;k<rows.length-1;k++)for(let j=0;j<6;j++){const a=k*6+j,b=k*6+(j+1)%6,c=(k+1)*6+(j+1)%6,d=(k+1)*6+j;indices.push(a,b,c,a,c,d);}
 const first=positions.length/3;positions.push(0,0,0);const last=positions.length/3;positions.push(...rows.at(-1).p.map(x=>x*.001));for(let j=0;j<6;j++){indices.push(first,(j+1)%6,j);indices.push(last,(rows.length-1)*6+j,(rows.length-1)*6+(j+1)%6);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.userData={gen2WiperTool:true,referenceDimensions:s,fullClosedReference:true,manufacturerCAD:false};return g;
}
export function wiperKeyFrame(screwFrame){
 const m=new T.Matrix4().fromArray(screwFrame.matrixColumnMajorMetres);m.multiply(new T.Matrix4().makeTranslation(0,0,.0006));return m;
}

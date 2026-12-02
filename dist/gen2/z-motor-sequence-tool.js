import * as T from 'three';
import {GEN2_Z_SEQUENCE as S} from './z-motor-sequence-source.js';
// First support contact from the complete native1894-face flat and unchanged13.2mm jaw.
// The tool takes up its initial clearance before the shared90-degree lock.
export const GEN2_Z_TOOL_TAKEUP_DEG=Object.freeze({"right":1.2475768419725928,"left":-1.2475768419722302});
// Preferred editable original reference, not a manufacturer mesh.
export function createGen2ZSequenceTool(viewer){
 const group=viewer.groups.gen2Hardware;if(!group)throw Error('Known Gen2 stock group required');
 const outline=[[-58,10],[-43,13],[-34,5],[34,5],[43,14.5],[58,11.5],[58,8.1],[40,8.1],[40,-8.1],[58,-8.1],[58,-11.5],[43,-14.5],[34,-5],[-34,-5],[-43,-13],[-58,-10],[-58,-6.6],[-43.31,-6.6],[-43.31,6.6],[-58,6.6]];
 const shape=new T.Shape();outline.forEach(([x,y],i)=>shape[i?'lineTo':'moveTo']((x+52.81)*.001,y*.001));shape.closePath();
 const geometry=new T.ExtrudeGeometry(shape,{depth:S.tool.thicknessMM*.001,bevelEnabled:false,steps:1,curveSegments:16});geometry.translate(0,0,-S.tool.thicknessMM*.0005);
 const material=new T.MeshStandardMaterial({color:0xa9adb1,metalness:.55,roughness:.4});material.userData.originalColor=material.color.clone();material.userData.originalOpacity=1;
 const mesh=new T.Mesh(geometry,material);mesh.position.fromArray(S.tool.rightCentre).multiplyScalar(.001);mesh.visible=false;mesh.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),T.MathUtils.degToRad(GEN2_Z_TOOL_TAKEUP_DEG.right));
 mesh.userData={part:'gen2Hardware',component:S.tool.component,componentOnly:true,toolOnly:true,workspaceOnly:'base',cadPath:[],manualExcluded:false,cadName:'13–16mmレンチ',restPosition:mesh.position.clone(),sourceRestPosition:mesh.position.clone(),restQuaternion:mesh.quaternion.clone(),sourceQualification:S.tool.qualification};
 group.add(mesh);viewer.meshes.push(mesh);const record={key:'gen2Hardware',name:'13–16mmレンチ',mesh,id:mesh.uuid};viewer.records.push(record);let active=true;
 return{mesh,get active(){return active&&!viewer.disposed;},retire(){if(!active)return;active=false;mesh.removeFromParent();viewer.meshes.splice(viewer.meshes.indexOf(mesh),1);viewer.records.splice(viewer.records.indexOf(record),1);const retainedG=new Set(),retainedM=new Set();for(const root of [viewer.scene,viewer.printer,viewer.arrowLayer])root?.traverse(o=>{if(o.geometry)retainedG.add(o.geometry);for(const m of[o.material].flat())if(m)retainedM.add(m);});if(!retainedG.has(geometry))geometry.dispose();if(!retainedM.has(material))material.dispose();}};
}

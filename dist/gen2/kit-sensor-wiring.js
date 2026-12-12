// SPDX-License-Identifier: MIT
import * as T from 'three';
import {FLOWS} from '../data.js';
import {socketCentre} from '../loveboard-layout.js';
import {CurvedTermination} from '../loaded-material-curve.js';
import {canWriteLoadedCurvedPort} from '../loaded-curved-port.js';
import {writeLayeredGeometry} from '../loaded-layered-geometry.js';

const stepID=1130713;
const operations=[
  ['lbMotorLead',1130727,'Eモーターの線を上向きのJ4に差し込む','J4'],
  ['lbLoadcellLead',1130735,'下から出るロードセルの線を右上のJ14に差し込む','J14'],
  ['lbFilamentLead',1130743,'上から出るフィラメントセンサーの線を右下のJ2に差し込む','J2']
];
export function kitSensorConnectionsProgram(primary,primitive){
  const s=primary.gen2Source;
  if(s?.manualID!==2454||s.guideID!==1117463||s.stepID!==stepID||
     s.lineIDs?.length!==3||primitive?.actors?.length!==3||
     !operations.every(([id,line],i)=>s.lineIDs[i]===line&&primitive.actors[i].flex?.[0]===id&&primitive.actors[i].to===1))
    throw Error('Expected the J4, J14 and J2 operations of kit 6.53');
  return {...primitive,viewBounds:[-13,-41,408,14,-12,435],viewMinDistance:55,
    solidRefs:[...new Set([...(primitive.solidRefs??[]),'servicePrintLead','lbNtcLead','serviceHotendFanLead',
      'hotendThermistor0','hotendThermistor1','hotendHeater0','hotendHeater1','loveBoard'])],
    actors:primitive.actors.map((a,i)=>{
      const [,line,label,socket]=operations[i];
      const mouth=socketCentre(socket);
      const context=i?['lbLoadcellLead','lbFilamentLead']:['lbMotorLead'];
      return {...a,label,officialLine:line,gen2Source:{manualID:2454,guideID:1117463,stepID,
        lineIDs:[line],photoIDs:s.photoIDs,binding:'exact-line'},
        connectorContext:context,connectorDirectionCAD:i?[1,-.56,.19]:[-1,-.85,.85],
        connectorPadding:1.5,connectorMinDistance:48,anchors:[mouth],guideMouthCAD:mouth,
        calloutAvoidBounds:[mouth[0]-7,mouth[1]-5,mouth[2]-6,mouth[0]+7,mouth[1]+5,mouth[2]+6],
        guideRadius:2,guideTube:.17,guideArrowLength:3.5};
    })};
}

// Fitted free spans behind the lever cover. Handle fractions and bank
// directions use each plug's local axes. Keep the factory lead-in, stock
// length and straight terminal entry even when viewing the seated harness.
const tucked={
  lbFilamentLead:[
    [.28,[.994774,.065950,-.077946]],[.36,[.865814,.496899,-.058805]],[.40,[.815988,.575594,-.053431]]
  ],
  lbLoadcellLead:[
    [.12,[.720761,.367136,.587975]],[.36,[.714893,.417435,.560960]],
    [.40,[.686552,.510539,.517683]],[.44,[.623686,.638151,.451418]]
  ]
};
export function kitSensorWiring(viewer){
  const index=FLOWS.build.steps.findIndex(s=>s.officialId===stepID);
  const checkIndex=FLOWS.build.steps.findIndex(s=>s.officialId===1130803);
  const records=new Map();
  let enabled=false,active=true,packed=false;
  function restore(id){
    const rec=records.get(id);
    if(!rec)return;
    records.delete(id);
    const e=viewer.fasteners.entities.get(id);
    if(e===rec.entity&&e.loadedCurved===rec.result&&canWriteLoadedCurvedPort(e)){
      const s=e.mesh.userData.flexState;
      e.lastKey='';e.update(s.from,s.to,s.t);
    }
  }
  function restoreAll(){for(const id of records.keys())restore(id);}
  function dress(id){
    const e=viewer.fasteners.entities.get(id);
    const amount=e?.mesh.userData.flexState?.amount??0;
    const tuck=packed&&amount>=1;
    if(!e?.mesh.visible||!e.loadedCurved||amount===0||(!tuck&&id==='lbFilamentLead')){restore(id);return;}
    let rec=records.get(id);
    if(!canWriteLoadedCurvedPort(e))return;
    if(!rec||rec.entity!==e||rec.result!==e.loadedCurved){
      const source=e.loadedCurved;
      rec={entity:e,source,seeds:source.layout.layouts.map(l=>new T.Vector3().fromBufferAttribute(e.geometry.attributes.normal,l.outer))};
      records.set(id,rec);
    }else if(amount===rec.amount&&tuck===rec.tuck)return;
    const r=rec.source,inverse=r.nativeFrameMM.clone().invert();
    const curves=r.curves.map((c,i)=>{
      if(tuck){
        const [handle,direction]=tucked[id][i];
        return new CurvedTermination(c.source,c.stockMM,r.nativeFrameMM,r.slots[i],c.prefixMM,handle,0,direction);
      }
      // The outside conductor turns as J14 completes its axial approach. Its
      // longer tangent keeps the bend clear of the plug and the parked J2.
      const [start,end,turn,handleFraction]=[
        [0,.4,22,.14],[0,.4,-56,.26],[0,.4,-87,.35],[.73,1,-191,.44]
      ][i];
      const blend=T.MathUtils.smootherstep(amount,start,end);
      if(!blend)return c;
      const reach=i===3?5.5*Math.sin(Math.PI*blend)**2:0;
      const handle=Math.min(18,T.MathUtils.lerp(c.bank.h,Math.min(18,handleFraction*c.bankStockMM),blend)+reach);
      const direction=c.bank.D.clone().transformDirection(inverse);
      return new CurvedTermination(c.source,c.stockMM,r.nativeFrameMM,r.slots[i],c.prefixMM,handle/c.bankStockMM,
        T.MathUtils.degToRad(turn*blend),direction.toArray());
    });
    writeLayeredGeometry(r.layout,{curves,radii:r.radiiMM,seeds:rec.seeds,nativeFrame:r.nativeFrameMM,
      slots:r.slots,contactAngle:r.contact.angleRadians,contactAngles:r.contact.rows.map(c=>c.angleRadians)});
    rec.result={...r,curves,measuredMM:curves.map(c=>c.measuredMM),
      stripPointsMM:curves.map(c=>c.getPointAt(1-1.7/c.getLength()).toArray()),
      coreEndsMM:curves.map(c=>c.getPointAt(1).toArray())};
    rec.amount=amount;rec.tuck=tuck;e.loadedCurved=rec.result;
  }
  return {
    sync(s){
      enabled=index>=0&&s.flow==='build'&&FLOWS.build.manualID===2454&&(s.index>=index||s.explore);
      packed=checkIndex>=0&&(s.index>=checkIndex||s.explore);
      if(!enabled)restoreAll();
    },
    follow(){
      if(!active||!enabled||viewer.disposed)return;
      dress('lbLoadcellLead');
      dress('lbFilamentLead');
    },
    retire(){restoreAll();active=false;}
  };
}


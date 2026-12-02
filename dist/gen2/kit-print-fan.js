// SPDX-License-Identifier: MIT
import * as T from 'three';
import {FLOWS} from '../data.js';
import {CurvedTermination} from '../loaded-material-curve.js';
import {canWriteLoadedCurvedPort} from '../loaded-curved-port.js';
import {writeLayeredGeometry} from '../loaded-layered-geometry.js';

const stepID=1130683, print='servicePrintLead', sensor='hotendThermistor0';
const smooth=(x,a,b)=>T.MathUtils.smootherstep(x,a,b);
const window=(x,a,b,c,d)=>smooth(x,a,b)*(1-smooth(x,c,d));

export function kitPrintFanProgram(primary,primitive){
  const source=primary.gen2Source,lines=[1130705,1130697];
  if(source?.manualID!==2454||source.guideID!==1117463||source.stepID!==stepID||
    source.lineIDs?.length!==2||!lines.every((id,i)=>source.lineIDs[i]===id)||
    primitive?.actors.length!==2||!primitive.actors.every((a,i)=>a.flex?.[0]===print&&a.to===[.85,1][i]))
    throw Error('Expected the channel and J5 insertion operations from kit 6.52');
  const retained=['lbNtcLead','serviceHotendFanLead','hotendHeater0','hotendHeater1','hotendThermistor0','hotendThermistor1'];
  return {...primitive,viewBounds:[-62,-47,368,-20,8,404],viewMinDistance:70,
    solidRefs:[...new Set([...primitive.solidRefs,...retained])],
    actors:primitive.actors.map((a,i)=>({...a,officialLine:lines[i],
      gen2Source:{manualID:2454,guideID:1117463,stepID,lineIDs:[lines[i]],photoIDs:source.photoIDs,binding:'exact-line'},
      ...(i?{connectorDirectionCAD:[-.32,-1,.2],connectorPadding:2,connectorMinDistance:44}:
        {focusBounds:[-53,-44,370,-24,4,398],cameraDirectionCAD:[-1,-.55,.43],focusPadding:2,focusMinDistance:75})
    }))};
}

// The seated J1 wire yields sideways as the plug passes it. Keep both ends and
// the straight stripped entry. The upstream bow takes up the same material.
class SensorClearance extends T.Curve {
  constructor(base,side,forward){
    super();
    this.base=base;this.side=side;this.forward=forward;this.arcLengthDivisions=512;
    this.direction=base.bank.D;this.bow=0;
    const stock=base.getLength();
    // Evaluate the same arc grid used for the rendered material coordinates.
    const vertices=[],weights=[];
    for(let i=0;i<=this.arcLengthDivisions;i++){
      const u=i/this.arcLengthDivisions;
      vertices.push(this.getPoint(u));weights.push(this.bowWeight(u));
    }
    const deltas=vertices.slice(1).map((p,i)=>p.clone().sub(vertices[i]));
    const length=x=>{
      let total=0;
      for(let i=0;i<deltas.length;i++){
        const d=deltas[i],s=(weights[i+1]-weights[i])*x;
        total+=Math.hypot(d.x+s*this.direction.x,d.y+s*this.direction.y,d.z+s*this.direction.z);
      }
      return total;
    };
    let lo=0,hi=0,atZero=length(0);
    if(Math.abs(atZero-stock)>1e-7){
      for(let i=1;i<=40;i++){
        const a=i*.5;
        if((length(-a)-stock)*(atZero-stock)<=0){lo=-a;break;}
        if((length(a)-stock)*(atZero-stock)<=0){hi=a;break;}
      }
      if(lo===hi)throw Error('Insufficient free J1 bow for print fan clearance');
      const negativeAtLo=length(lo)<=stock;
      for(let i=0;i<30;i++){
        const mid=(lo+hi)/2;
        if((length(mid)<=stock)===negativeAtLo)lo=mid;else hi=mid;
      }
      this.bow=(lo+hi)/2;
    }
    this.measuredMM=length(this.bow);
  }
  bowWeight(t){
    const c=this.base,u=(t*c.stockMM-c.prefixMM)/c.bankStockMM;
    if(u<=0||u>=1)return 0;
    const k=c.bank.getUtoTmapping(u);
    return 64*(k*(1-k))**3;
  }
  getPoint(t,out=new T.Vector3()){
    const p=this.base.getPointAt(t,out),w=window(t,.68,.805,.918,.967);
    p.x+=this.side*w;p.y+=this.forward*w;
    return p.addScaledVector(this.direction,this.bow*this.bowWeight(t));
  }
}

function redraw(e,source,curves,seeds){
  const {layout,radiiMM,slots,nativeFrameMM,contact}=source;
  writeLayeredGeometry(layout,{curves,radii:radiiMM,seeds,nativeFrame:nativeFrameMM,slots,
    contactAngle:contact.angleRadians,contactAngles:contact.rows.map(c=>c.angleRadians)});
  const result={...source,curves,measuredMM:curves.map(c=>c.measuredMM),
    stripPointsMM:curves.map(c=>c.getPointAt(1-1.7/c.getLength()).toArray()),coreEndsMM:curves.map(c=>c.getPointAt(1).toArray())};
  e.loadedCurved=result;
  return result;
}

export function kitPrintFanWiring(viewer){
  const index=FLOWS.build.steps.findIndex(s=>s.officialId===stepID);
  const records=new Map();
  let enabled=false,routing=false,active=true;
  function restore(id){
    const rec=records.get(id);
    if(!rec)return;
    const e=viewer.fasteners.entities.get(id);
    if(e===rec.e&&e.loadedCurved===rec.written&&canWriteLoadedCurvedPort(e)){
      const state=e.mesh.userData.flexState;
      e.lastKey='';e.update(state.from,state.to,state.t);
    }
    records.delete(id);
  }
  function write(e,key,make){
    if(key===0){restore(e.id);return;}
    if(!canWriteLoadedCurvedPort(e))return;
    let rec=records.get(e.id);
    if(!rec||rec.e!==e||e.loadedCurved!==rec.written){
      const source=e.loadedCurved;
      rec={e,source,seeds:source.layout.layouts.map(l=>new T.Vector3().fromBufferAttribute(e.geometry.attributes.normal,l.outer))};
      records.set(e.id,rec);
    }else if(rec.key===key)return;
    rec.written=redraw(e,rec.source,make(rec.source),rec.seeds);rec.key=key;
  }
  return {
    sync(state){
      const on=index>=0&&state.flow==='build'&&FLOWS.build.manualID===2454&&state.index>=index&&
        state.comparison!=='before'&&!state.explore;
      if(enabled&&!on){restore(sensor);restore(print);}
      enabled=on;routing=on&&state.index===index;
    },
    follow(){
      if(!active||!enabled||viewer.disposed)return;
      const e=viewer.fasteners.entities.get(print);
      if(!e?.loadedCurved||!e.mesh.visible){restore(sensor);restore(print);return;}
      const clock=e.mesh.userData.flexState.amount;
      if(!routing&&clock!==1){restore(sensor);restore(print);return;}
      const blend=smooth(clock,.18,.48),turn=-T.MathUtils.degToRad(65)*blend;
      write(e,turn,r=>r.curves.map((c,i)=>{
        const direction=c.bank.D.clone().transformDirection(r.nativeFrameMM.clone().invert());
        // Stagger the free-span tangents where the three jackets leave the channel.
        const handle=.25*T.MathUtils.lerp(1,[.70,1.20,1.10][i],blend);
        return new CurvedTermination(c.source,c.stockMM,r.nativeFrameMM,r.slots[i],c.prefixMM,handle,turn,direction.toArray());
      }));
      const j1=viewer.fasteners.entities.get(sensor);
      if(!j1?.loadedCurved||j1.mesh.userData.flexState.amount!==1){restore(sensor);return;}
      const release=1-smooth(clock,.979,1);
      const side=-4.3*smooth(clock,.71,.835)*release;
      const forward=2*smooth(clock,.50,.65)*release;
      write(j1,side||forward?clock:0,r=>[new SensorClearance(r.curves[0],side,forward)]);
    },
    retire(){active=false;restore(sensor);restore(print);}
  };
}


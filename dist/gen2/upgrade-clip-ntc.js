// SPDX-License-Identifier: MIT
import {Curve, MathUtils, Matrix4, Vector3} from 'three';

const S = MathUtils.smoothstep;
const divisions = 2048;
const tailMM = 10;
const pivot = new Vector3(-17.9,-48.3,0);

// Draw the two free leads left before taking them forward past the hook.
// The exit bend and connector entry remain rigid. The unplugged connector
// descends as one body, supplying the slack for both leads.
function weights({x,z},wire) {
  return [
    S(-x,6,14.5)*(1-S(z,353,366.8)),
    S(z+wire,335.65,342)*(1-S(z,354,368)),
    S(z,369,396), S(z,381,396)
  ];
}

function solve(error) {
  let x = 0;
  for (let i=0;i<10;i++) {
    const e = error(x);
    if (Math.abs(e)<1e-8) return x;
    x -= e*.001/(error(x+.001)-e);
  }
  throw Error('Clip release could not preserve NTC stock');
}

function sampleSource(source,wire) {
  const stock = source.getLength(), start = source.lengths[0];
  const span = stock-start-tailMM;
  const samples = Array.from({length:divisions+1},(_,i)=>{
    const p = source.getPointAt((start+span*i/divisions)/stock);
    return [p.x,p.y,p.z,...weights(p,wire)];
  });
  return {source,stock,start,span,samples};
}

class FreeLead extends Curve {
  constructor(bank,left,front,turn) {
    super();
    Object.assign(this,bank,{left,front});
    this.samples = bank.samples.map(a=>{
      if (!a[6]) return a;
      const angle = turn*a[6], c = Math.cos(angle), s = Math.sin(angle);
      const x = a[0]-pivot.x, y = a[1]-pivot.y;
      return [pivot.x+x*c-y*s,pivot.y+x*s+y*c,a[2],a[3],a[4],a[5]];
    });
    this.distances = new Float64Array(divisions+1);
    this.points = new Float64Array(3*(divisions+1));
  }
  residual(drop,extra) {
    const {points,distances,samples,left,front} = this;
    let length = 0;
    for (let i=0;i<=divisions;i++) {
      const a = samples[i], j = 3*i;
      points[j] = a[0]-(left+extra)*a[3];
      points[j+1] = a[1]-front*a[4];
      points[j+2] = a[2]-drop*a[5];
      if (i>0) {
        const dx = points[j]-points[j-3], dy = points[j+1]-points[j-2], dz = points[j+2]-points[j-1];
        length += Math.sqrt(dx*dx+dy*dy+dz*dz);
        distances[i] = length;
      }
    }
    this.measuredMM = this.start + length + tailMM;
    return length - this.span;
  }
  getLength(){return this.stock;}
  getPointAt(u,out=new Vector3()) {
    const s = this.stock*u-this.start;
    if (s<=0) return this.source.getPointAt(u,out);
    if (s>=this.span) {
      this.source.getPointAt(u,out);
      out.applyMatrix4(this.pose);
      return out;
    }
    let lo = 0, hi = divisions;
    while (lo+1<hi) {
      const j = (lo+hi)>>1;
      if (this.distances[j] <= s) lo=j;
      else hi=j;
    }
    const f = (s-this.distances[lo])/(this.distances[hi]-this.distances[lo]);
    return out.fromArray(this.points,lo*3).lerp(new Vector3().fromArray(this.points,hi*3),f);
  }
  getPoint(u,out){return this.getPointAt(u,out);}
  getTangentAt(u,out=new Vector3()) {
    const s = this.stock*u;
    if (s<=this.start) return this.source.getTangentAt(u,out);
    if (s>=this.stock-tailMM) return this.source.getTangentAt(u,out).transformDirection(this.pose);
    const d = .025/this.stock;
    return this.getPointAt(u+d,out).sub(this.getPointAt(u-d)).normalize();
  }
  getTangent(u,out){return this.getTangentAt(u,out);}
}

export function createClipLeadMotion(released) {
  const banks = released.curves.map(sampleSource);
  return t => {
    // Turn the disconnected plug outboard before lowering it beside the main loom.
    const turn = Math.PI/2*S(t,0,.25);
    const left = 6*S(t,0,.83), front = [7.60,7.43].map(d=>d*S(t,.26,1));
    const curves = banks.map((bank,w)=>new FreeLead(bank,left,front[w],turn));
    // Fit the common drop on lead 0. Take up the differential length with
    // a small lateral adjustment on lead 1, keeping both terminal seats.
    const drop = solve(d=>curves[0].residual(d,0));
    const extra = solve(dx=>curves[1].residual(drop,dx));
    const guidePoints = released.guidePoints.map(row=>row.map(([x,y,z],wire)=>{
      const [a,b,c] = weights({x,z},wire);
      return [x-(left+wire*extra)*a,y-front[wire]*b,z-drop*c];
    }));
    const pose = new Matrix4().makeTranslation(pivot.x,pivot.y,-drop)
      .multiply(new Matrix4().makeRotationZ(turn))
      .multiply(new Matrix4().makeTranslation(-pivot.x,-pivot.y,0));
    for (const c of curves) c.pose = pose;
    return {curves,guidePoints,pose};
  };
}

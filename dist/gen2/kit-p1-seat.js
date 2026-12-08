// SPDX-License-Identifier: MIT
import {Curve,CubicBezierCurve3,Vector3} from 'three';

const clamp = x => Math.max(0, Math.min(x, 1));

const ease = x => x * x * (3 - 2 * x);

const bell = x => 16 * x * x * (1 - x) * (1 - x);

function fitSpan(guide, rest, points, tangent0, tangent1) {

  const n = points.length - 1, mm = rest[n];

  const edge = new Vector3(), gradient = new Vector3();

  let baseLength = 0;

  for (let i = 1; i <= n; i++) {

    edge.subVectors(points[i], points[i - 1]);

    baseLength += edge.length();

    gradient.addScaledVector(edge.normalize(), bell(i / n) - bell((i - 1) / n));

  }

  const expand = baseLength <= mm;

  let correction;

  if (expand) {

    if (gradient.lengthSq() < 1e-20) {

      gradient.set(1, 0, 0).projectOnPlane(tangent0);

      if (gradient.lengthSq() < 1e-10) gradient.set(0, 1, 0).projectOnPlane(tangent0);

    }

    gradient.normalize();

    correction = (x, p, out) => out.copy(gradient).multiplyScalar(bell(x));

  } else {

    const p = points[0], q = points[n], distance = p.distanceTo(q);

    if (distance >= mm) throw new RangeError('Plug exceeds available free wire stock');

    // The control polygon bounds the cubic length, including a tight approach.

    const handle = Math.min(mm * 0.18, (mm - distance) * 0.24);

    const short = new CubicBezierCurve3(p, p.clone().addScaledVector(tangent0, handle),

      q.clone().addScaledVector(tangent1, -handle), q);

    correction = (x, base, out) => short.getPoint(x, out).sub(base);

  }

  const changes = points.map((p, i) => correction(i / n, p, new Vector3()));

  const arc = new Float64Array(n + 1);

  const trial = (amount, save = false) => {

    let length = 0;

    for (let i = 1; i <= n; i++) {

      const a = points[i - 1], b = points[i], c = changes[i - 1], d = changes[i];

      const x = b.x - a.x + amount * (d.x - c.x);

      const y = b.y - a.y + amount * (d.y - c.y);

      const z = b.z - a.z + amount * (d.z - c.z);

      length += Math.sqrt(x*x + y*y + z*z);

      if (save) arc[i] = length;

    }

    return length;

  };

  let lo = 0, hi = expand ? mm : 1;

  for (let i = 0; i < 36; i++) {

    const mid = (lo + hi) / 2;

    if ((trial(mid) < mm) === expand) lo = mid;

    else hi = mid;

  }

  const amount = (lo + hi) / 2, measuredMM = trial(amount, true);

  if (Math.abs(measuredMM - mm) > 1e-6) throw new RangeError('Wire stock solve failed');

  const offset = new Vector3();

  function point(x, out) {

    const f = clamp(x) * n, i = Math.min(Math.floor(f), n - 1);

    const length = rest[i] + (rest[i + 1] - rest[i]) * (f - i);

    let left = 0, right = n;

    while (right - left > 1) {

      const mid = (left + right) >>> 1;

      if (arc[mid] <= length) left = mid;

      else right = mid;

    }

    const v = (left + clamp((length - arc[left]) / (arc[right] - arc[left] || 1))) / n;

    guide(v, out);

    return out.addScaledVector(correction(v, out, offset), amount);

  }

  return {point, measuredMM};

}

function cubicWeight(distance) {

  const d = Math.abs(distance);

  if (d < 1) return (4 - 6*d*d + 3*d*d*d) / 6;

  return d < 2 ? (2-d)**3 / 6 : 0;

}

class InsertionCurve extends Curve {

  constructor(stockMM, point, tangent, measuredMM) {

    super();

    Object.assign(this, {stockMM, point, tangent, measuredMM});

  }

  getLength() { return this.stockMM; }

  getPointAt(u, out = new Vector3()) { return this.point(clamp(u), out); }

  getPoint(u, out) { return this.getPointAt(u, out); }

  getTangentAt(u, out = new Vector3()) { return this.tangent(clamp(u), out); }

  getTangent(u, out) { return this.getTangentAt(u, out); }

}

function strokeBank(options,frame,bank){
  const {source,seatedFrame,stockMM,tailMM,wire}=options;
  // Clip 857 ends at CAD Z=365.00042. The last jacket-centre samples within
  // 1.9 mm of its surface lie at 61.32 and 62.59 mm respectively.
  const start=wire?65:64,end=stockMM-tailMM,span=end-start;
  const delta=frame.clone().multiply(seatedFrame.clone().invert());
  const q=new Vector3(),prev=new Vector3(),p=new Vector3();
  function guide(x,out){
    const s=start+x*span,u=s/stockMM;
    source.getPointAt(u,out);
    q.copy(out).applyMatrix4(delta);out.lerp(q,ease(x));
    const g=ease(clamp((s-start)/3))*ease(clamp((end-s)/2.2));
    const v=u*42,i=Math.floor(v);
    for(let j=Math.max(0,i-1);j<=Math.min(42,i+2);j++){
      const w=g*cubicWeight(v-j);
      out.x+=w*bank.coeff[3*j];out.y+=w*bank.coeff[3*j+1];out.z+=w*bank.coeff[3*j+2];
    }
    return out;
  }
  const n=Math.ceil(14*span),points=[],rest=new Float64Array(n+1);
  for(let i=0;i<=n;i++){
    source.getPointAt((start+span*i/n)/stockMM,p);
    if(i)rest[i]=rest[i-1]+p.distanceTo(prev);
    prev.copy(p);points.push(guide(i/n,new Vector3()));
  }
  const fit=fitSpan(guide,rest,points,source.getTangentAt(start/stockMM),source.getTangentAt(end/stockMM).transformDirection(delta));
  function point(u,out){
    const s=u*stockMM;
    if(s<=start)return source.getPointAt(u,out);
    if(s>=end)return source.getPointAt(u,out).applyMatrix4(delta);
    return fit.point((s-start)/span,out);
  }
  function tangent(u,out){
    const s=u*stockMM;
    if(s<=start)return source.getTangentAt(u,out);
    if(s>=end)return source.getTangentAt(u,out).transformDirection(delta);
    point(u-1e-6,prev);return point(u+1e-6,out).sub(prev).normalize();
  }
  return new InsertionCurve(stockMM,point,tangent,(source.measuredMM??stockMM)+fit.measuredMM-rest[n]);
}

const banks=[[[18,[-1,0,-1,132,220,457,-7,-7,-14,53,103,252,201,188,732,525,135,860,653,99,723,177,66,701,-338,53,721,-601,-17,642,-552,-46,512,-326,-10,453,43,6,428,604,21,481,1336,49,553,2122,247,675,1585,858,158,1349,870,-476,982,623,-667,571,355,-569,304,166,-397,250,1,-205,24,-66,10,48,-110,-203,46,-38,-25]],[19,[-37,-7,-342,-46,-23,-116,-8,-5,-74,156,-80,116,662,-171,1373,1191,-189,2094,1500,-189,1931,650,-133,1850,269,-166,1727,489,-329,1680,1105,-657,1714,1994,-1139,1761,2159,-1494,1771,1482,-829,1189,1098,271,33,1031,969,-788,1065,1418,-1399,1292,1226,-1388,945,754,-908,679,416,-635,612,141,-362,93,-110,8,297,-303,-429,122,-71,-55]]],[[18,[-1,0,0,130,144,279,-6,-5,-8,52,63,163,179,91,523,446,49,607,539,47,486,150,55,481,-251,62,514,-443,-4,461,-402,-76,360,-281,-42,287,-93,12,221,248,72,224,748,166,259,1554,265,408,1144,718,57,851,669,-507,546,423,-580,251,201,-433,120,71,-276,185,-17,-131,37,-52,3,35,-142,-142,48,-41,-20]],[19,[16,-4,-351,5,-14,-51,0,-2,-61,198,-52,222,557,-119,1186,951,-123,1612,1111,-101,1464,248,-20,1373,-139,1,1269,49,-87,1227,657,-322,1281,1565,-700,1338,2097,-1153,1426,1469,-878,1080,882,13,5,701,611,-776,719,1087,-1357,974,928,-1275,690,516,-772,499,258,-520,530,85,-289,104,-90,6,286,-359,-363,120,-82,-49]]],[[19,[65,38,126,-3,0,-5,29,17,74,100,24,231,235,17,235,267,16,165,77,22,180,-113,41,218,-197,43,201,-171,31,145,-106,16,104,-49,8,50,-9,17,-11,-14,69,-90,81,162,-135,22,314,-249,114,282,-318,130,161,-235,68,70,-134,34,21,-75,71,-13,-35,15,-22,-1,11,-60,-41,21,-17,-6]],[19,[7,1,-243,1,-3,-40,-7,1,-47,103,-17,75,266,-50,553,473,-52,733,573,-38,651,33,21,628,-271,66,577,-233,54,533,103,-51,560,599,-219,613,1339,-561,700,1237,-615,707,609,-126,61,331,279,-531,312,579,-873,500,469,-774,297,197,-369,198,62,-214,279,12,-110,68,-49,1,143,-246,-155,69,-55,-22]]],[[19,[20,15,26,-1,0,-1,9,7,18,31,9,63,73,5,60,79,3,37,21,3,45,-33,10,60,-57,12,57,-48,10,42,-33,9,28,-21,8,11,-13,8,-8,-11,17,-28,-12,42,-51,-9,90,-76,36,79,-88,37,38,-57,13,11,-27,3,0,-16,25,-6,-9,7,-8,-1,3,-25,-12,8,-7,-2]],[19,[-10,4,-77,-2,7,-20,-5,2,-17,26,16,-3,69,19,125,131,21,175,166,13,149,8,13,155,-90,18,148,-100,27,131,-43,23,129,75,-18,146,349,-157,187,462,-244,235,192,-101,59,42,54,-155,45,147,-247,117,107,-197,46,22,-47,23,-8,-18,73,-4,-13,22,-14,-2,34,-77,-28,22,-17,-5]]],[[0,[]],[0,[]]]];

export function kitInsertionFrame({seatedFrame,t}) {
  const frame=seatedFrame.clone(),d=6*(1-ease(clamp(t))),e=frame.elements;
  e[12]-=d*e[0]; e[13]-=d*e[1]; e[14]-=d*e[2];
  return frame;
}
export function createP1Seat(options) {
  const {wire,seatedFrame,source}=options,t=clamp(options.t);
  const frame=kitInsertionFrame(options);
  if(t===1)return {frame,curve:source};
  const clock=t*(banks.length-1),k=Math.floor(clock),f=clock-k;
  const coeff=new Float64Array(129);
  for(const [row,weight] of [[banks[k][wire],1-f],[banks[k+1][wire],f]]){
    const [start,xyz]=row;
    for(let i=0;i<xyz.length;i++)coeff[3*start+i]+=xyz[i]*weight*.001;
  }
  return {frame,curve:dressedStroke(options,frame,{coeff})};
}
// Use the tested connector and upper dressing from the mounted insertion.
function dressedStroke(options,frame,bank){
 const {source,socketReference,stockMM}=options;
 if(!socketReference)return strokeBank(options,frame,bank);
 const moving=strokeBank({...options,source:socketReference},frame,bank);
 const first=options.wire===0?61.5:63,last=89;
 const actual=new Vector3(),reference=new Vector3(),base=new Vector3();
 const N=160;
 const guide=(x,out)=>{
   const s=first+x*(last-first),u=s/stockMM;
   moving.getPointAt(u,actual);socketReference.getPointAt(u,reference);
   source.getPointAt(u,out).addScaledVector(actual.sub(reference),ease(x));
   // Dress the lifting loop around the lower edge of the extruder motor.
   const station=options.wire?74.3:71.6, width=options.wire?7:6;
   const f=Math.max(0,1-((s-station)/width)**2);
   const clearance=(1-ease(options.t))*f*f*f*(options.wire?.82:.50);
   out.x-=.55*clearance;out.z-=.84*clearance;
   // The lower J12 branch passes H1 at 71.5 mm and H0 at 82.8 mm.
   // These handles act only during withdrawal, along the measured jacket normals.
   const offset=(s-(options.wire?71.5:82.8))/(options.wire?3.1:4.6);
   const lift=(1-ease(options.t))*Math.max(0,1-offset*offset)**3;
   out.x+=lift*(options.wire?.02:.94);
   out.y+=lift*(options.wire?.24:.32);
   out.z+=lift*(options.wire?.04:.21);
   return out;
 };
 const points=[],stations=[];
 for(let j=0;j<=N;j++){points.push(guide(j/N,new Vector3()));stations.push((last-first)*j/N);}
 const start=source.getTangentAt(first/stockMM),end=moving.getTangentAt(last/stockMM);
 const join=fitSpan(guide,stations,points,start,end);
 const sample=(u,out)=>{
   const s=u*stockMM;
   if(s<=first)return source.getPointAt(u,out);
   if(s>=last)return moving.getPointAt(u,out);
   return join.point((s-first)/(last-first),out);
 };
 const tangent=(u,out)=>{
   if(u*stockMM<=first)return source.getTangentAt(u,out);
   if(u*stockMM>=last)return moving.getTangentAt(u,out);
   sample(u-1e-6,base);return sample(u+1e-6,out).sub(base).normalize();
 };
 return new InsertionCurve(stockMM,sample,tangent,stockMM);
}
export {createP1Seat as createKitInsertionCurve};

// Two adjacent source-drawn poses per conductor. The source owner calls
// drawKey(k / 64) to draw the exact tube, rigid contacts and movable latch.
// Displacement is linear in axial travel within each measured interval.
const seatCache=new WeakMap();
export function writeHeaterSeatSweep(record,t,drawKey) {
  const pa=record.attributes.position.array, na=record.attributes.normal.array;
  const clock=64*clamp(t), k=Math.min(63,Math.floor(clock)), f=clock-k;
  const cache=seatCache.get(record)??new Map();
  seatCache.set(record,cache);
  function pose(j) {
    if(!cache.has(j)){
      drawKey(j/64);
      cache.set(j,[pa.slice(),na.slice()]);
    }
    return cache.get(j);
  }
  const left=pose(k),right=pose(k+1);
  for(const j of cache.keys())if(j!==k&&j!==k+1)cache.delete(j);
  if(f===0||f===1){
    const p=f?right:left;pa.set(p[0]);na.set(p[1]);return;
  }
  const a=ease(k/64), b=ease((k+1)/64), w=(ease(t)-a)/(b-a);
  for(let i=0;i<pa.length;i+=3){
    for(let d=0;d<3;d++){
      pa[i+d]=left[0][i+d]+w*(right[0][i+d]-left[0][i+d]);
      na[i+d]=left[1][i+d]+w*(right[1][i+d]-left[1][i+d]);
    }
    const len=Math.hypot(na[i],na[i+1],na[i+2]);
    if(len){na[i]/=len;na[i+1]/=len;na[i+2]/=len;}
  }
  // Restore the authored radius at every moving jacket ring. The largest
  // radial correction on the mounted P1 seat was measured below 0.00017 mm.
  for(let ring=9;ring<246;ring++){
    const i=ring*27,o=i+12;
    const x=(pa[i]+pa[o])*.5,y=(pa[i+1]+pa[o+1])*.5,z=(pa[i+2]+pa[o+2])*.5;
    for(let side=0;side<=8;side++){
      const n=i+3*side,dx=pa[n]-x,dy=pa[n+1]-y,dz=pa[n+2]-z;
      const f=record.radius*.001/Math.hypot(dx,dy,dz);
      pa[n]=x+f*dx;pa[n+1]=y+f*dy;pa[n+2]=z+f*dz;
    }
  }
}

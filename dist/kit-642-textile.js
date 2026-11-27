import * as T from 'three';

// Millimetres. The existing textile renderer supplies the rounded free tip,
// integral slotted eye, ribbon thickness, material and fixed strip length.
const unit = v => v.clone().normalize();
export function fittedTextileFrame(point, tangent, id) {
  const width = unit(new T.Vector3(...tangent));
  if (width.x < 0) width.negate();
  const vertical = new T.Vector3(0, 0, 1);
  const up = unit(vertical.clone().addScaledVector(width, -width.z));
  const front = new T.Vector3().crossVectors(width, up);
  const span = 7 * up.z;
  // Bounds of the installed tube and sleeve over the entire ribbon width.
  // Include half the stock thickness to obtain the neutral bending contour.
  const sleeveRadius = (id === 'free1' ? 4.30 : 4.22) + .35;
  const tubeRadius = (id === 'free1' ? 2.17 : 2.06) + .35;
  const sin = (sleeveRadius - tubeRadius) / span;
  const cos = Math.sqrt(1 - sin * sin);
  const u = up.clone().multiplyScalar(cos).addScaledVector(front, -sin);
  const v = up.clone().multiplyScalar(sin).addScaledVector(front, cos);
  const origin = new T.Vector3(...point)
    .addScaledVector(width, -3.5 * width.z)
    .addScaledVector(v, (sleeveRadius + tubeRadius) / 2);
  return {p:origin.toArray(), u:u.toArray(), v:v.toArray(),
          fittedTextile:{half:span*cos/2, sleeveRadius, tubeRadius, lowerAngle:Math.atan2(sin*sin-cos*cos,2*sin*cos)}};
}

// The eye lies on the common tangent between the two circular sections.
// The reverse face follows their second external tangent. It does not narrow
// to a point below either member. Only the short eye return rises off the hull.
export class FittedTextileBase {
  constructor(def) {
    this.def = def;
    this.length = def.length ?? 100;
    this.origin = new T.Vector3(...def.p);
    this.U = new T.Vector3(...def.u);
    this.V = new T.Vector3(...def.v);
    this.W = new T.Vector3().crossVectors(this.U,this.V);
    const {half,sleeveRadius,tubeRadius,lowerAngle} = def.fittedTextile;
    const world = (u,v) => this.origin.clone().addScaledVector(this.U,u).addScaledVector(this.V,v);
    const points = [world(-1.6,.64)];
    const cubic = (a,b,c) => {
      const curve = new T.CubicBezierCurve3(points.at(-1),world(...a),world(...b),world(...c));
      points.push(...curve.getPoints(24).slice(1));
    };
    const arc = (cx,cy,r,start,end) => {
      const n = Math.ceil((end-start)*r/.13);
      for(let i=1;i<=n;i++){const a=start+(end-start)*i/n;points.push(world(cx+r*Math.cos(a),cy+r*Math.sin(a)));}
    };
    const bottom = lowerAngle+2*Math.PI;
    cubic([-2.28,.64],[-half+.5,0],[-half,0]);
    arc(-half,-sleeveRadius,sleeveRadius,Math.PI/2,bottom);
    points.push(world(half+tubeRadius*Math.cos(bottom),-tubeRadius+tubeRadius*Math.sin(bottom)));
    arc(half,-tubeRadius,tubeRadius,bottom,2.5*Math.PI);
    points.push(world(.75,0));
    // Quarter bend turns the free tip out through the slit.
    for(let i=1;i<=24;i++){const a=i*Math.PI/48;points.push(world(.75-.75*Math.sin(a),.75*(1-Math.cos(a))));}
    points.push(world(0,1.48));
    this.points=points;
    this.lengths=[0];
    for(let i=1;i<points.length;i++)this.lengths.push(this.lengths[i-1]+points[i].distanceTo(points[i-1]));
    this.head=points[0];this.entry=points.at(-1);this.loopLength=this.lengths.at(-1);
  }
  make(){return this;}
  at(s,out=new T.Vector3()){
    const p=this.points,a=this.lengths;
    if(s<=0)return out.copy(p[0]);
    if(s>=this.loopLength)return out.copy(this.entry);
    let lo=0,hi=a.length-1;
    while(hi-lo>1){const m=(lo+hi)>>1;if(a[m]<s)lo=m;else hi=m;}
    return out.lerpVectors(p[lo],p[hi],(s-a[lo])/(a[hi]-a[lo]));
  }
}

// SPDX-License-Identifier: MIT
// Blend the inherited free cubic into two tangent bends joined by a straight.
// Each curve has the same endpoint positions and tangents. The upstream
// neutral-length solver chooses h before sampling the existing material rings.
function split(c,t){
  const [a,b,d,e]=c,ab=a.clone().lerp(b,t),bd=b.clone().lerp(d,t),de=d.clone().lerp(e,t);
  const left=ab.clone().lerp(bd,t),right=bd.clone().lerp(de,t),middle=left.clone().lerp(right,t);
  return [[a,ab,left,middle],[middle,right,de,e]];
}
export function roundedPortSpan(native,h,weight){
  if(weight===0)return native;
  const [a,b,c,d]=native,entry=b.clone().sub(a).normalize(),exit=d.clone().sub(c).normalize();
  const p=a.clone().addScaledVector(entry,h),q=d.clone().addScaledVector(exit,-h);
  const axis=q.clone().sub(p).normalize(),l=p.clone().addScaledVector(axis,h),r=q.clone().addScaledVector(axis,-h);
  const leg=2*h/3,rounded=[
    a,a.clone().addScaledVector(entry,leg),l.clone().addScaledVector(axis,-leg),l,
    l,l.clone().addScaledVector(axis,leg),r.clone().addScaledVector(axis,-leg),r,
    r,r.clone().addScaledVector(axis,leg),d.clone().addScaledVector(exit,-leg),d
  ];
  if(weight===1)return rounded;
  const [first,rest]=split(native,1/3),original=[...first,...split(rest,.5).flat()];
  return original.map((p,i)=>p.clone().lerp(rounded[i],weight));
}


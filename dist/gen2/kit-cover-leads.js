// SPDX-License-Identifier: MIT
import {CatmullRomCurve3,Vector3} from 'three';

// Free loops tucked inside the left cover after checking the connectors.
// CAD mm, J1 pair first, followed by the three J5 lanes. The retained clip
// and blower outlet are upstream of these surface clearances.
const lanes=[
  [[-19,-45,368.9],[-22,-41,371],[-23,-38.924891,375],[-24,-41,379],[-24,-46.037555,383],[-24,-45,388],[-23.5,-38.924891,392],[-24,-41,396],[-25.5,-44,399],[-26.8,-41,400.5]],
  [[-17.8,-47,369.65],[-20.6,-42.5,371.6],[-21.4,-39.941845,375.9],[-22.4,-41,379.9],[-22.4,-45.529077,384],[-22.4,-45,389],[-21.9,-39.941845,393],[-22.4,-41,397],[-24.75,-44,400.5],[-26.8,-41,402]],
  [[-31.1,-32,376.7],[-30.48,-37,378.2],[-30.48,-43.522335,379.4],[-30.48,-45.522335,383],[-30.48,-45.522335,388],[-30.48,-42.261167,391.24],[-28.7,-39.3,390.44]],
  [[-30.18,-32,377.1],[-29.57,-37,379.1],[-29.57,-42.980389,380.65],[-29.57,-44.980389,384.4],[-29.57,-44.980389,389.4],[-29.57,-41.990195,392.74],[-28.25,-39.3,391.94]],
  [[-29.26,-32,377.5],[-28.66,-37,380],[-28.66,-42.567414,381.9],[-28.66,-44.567414,385.8],[-28.66,-44.567414,390.8],[-28.66,-41.783707,394.24],[-27.8,-39.3,393.44]]
];

export function coverLead(source,lane){
  const stock=source.getLength(),start=lane<2?58:source.prefixMM,end=stock-3.75;
  const a=start/stock,b=end/stock,from=source.getPointAt(a),to=source.getPointAt(b);
  const span=new CatmullRomCurve3([
    from,from.clone().addScaledVector(source.getTangentAt(a),1.4),
    ...lanes[lane].map(point=>new Vector3(...point)),
    to.clone().addScaledVector(source.getTangentAt(b),-1.4),to
  ]);
  span.arcLengthDivisions=768;
  const measured=span.getLength()+start+stock-end;
  if(Math.abs(measured-stock)>.001)throw Error('Unexpected free length at left cover lane '+lane);
  // Only the free span changes. Keep the complete contact, insulation strip,
  // source tangent and material distance mapping of the original lead.
  const curve=Object.create(source);
  curve.measuredMM=measured;
  curve.getPointAt=(u,out=new Vector3())=>u<=a||u>=b?source.getPointAt(u,out):span.getPointAt((u-a)/(b-a),out);
  curve.getTangentAt=(u,out=new Vector3())=>u<=a||u>=b?source.getTangentAt(u,out):span.getTangentAt((u-a)/(b-a),out);
  return curve;
}

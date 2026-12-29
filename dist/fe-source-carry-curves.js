// MIT. Authored centreline families; full radius and independently measured stock.
import * as T from 'three';
import {path,Section,cubic,lengthOf,join,Arc} from './cable-assembly/earth/curves.js';
const V=p=>new T.Vector3(...p);
// Keep the straight run through the forward right tie before starting the diagonal.
export const FE12_FRONT_TURN_Y=-122;
function rounded(points){const list=[];let previous=points[0];for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],ba=a.clone().sub(b),bc=c.clone().sub(b),n=Math.min(7,ba.length()*.24,bc.length()*.24),l=b.clone().addScaledVector(ba.normalize(),n),r=b.clone().addScaledVector(bc.normalize(),n);if(previous.distanceTo(l)>0)list.push(new T.LineCurve3(previous,l));const q=new T.QuadraticBezierCurve3(l,b,r);q.arcLengthDivisions=2048;q.getLength=()=>lengthOf(t=>b.clone().sub(l).multiplyScalar(2*(1-t)).addScaledVector(r.clone().sub(b),2*t),8);list.push(q);previous=r;}list.push(new T.LineCurve3(previous,points.at(-1)));return path(list);}
export function createSourceSpan12(){const stockMM=648.6865614990122,A=V([113,181.05,-1]),down=V([0,0,-1]),entryMM=6.2;
 return {stockMM,start:A.clone(),solve(end,away){const a=A.clone().addScaledVector(down,entryMM),b=end.clone().addScaledVector(away,entryMM),C=V([132,185,-7.2]),B=V([180.8,122.9,-5.3]),lead=cubic(a,a.clone().addScaledVector(down,2),C.clone().add(V([-8,0,0])),C),tail=()=>rounded([B,V([180.8,FE12_FRONT_TURN_Y,-5.3]),V([45,-174,-27.2]),V([41,-207,-27.2]),b.clone().addScaledVector(away,8),b]),candidate=h=>path([new T.LineCurve3(A,a),lead,join(C,V([1,0,0]),V([128,166,-12]),V([0,-1,0]),8),new T.LineCurve3(V([128,166,-12]),V([128,160-h,-12])),new Arc(V([136,160-h,-12]),V([-1,0,0]),V([0,-1,0]),8,Math.PI),new T.LineCurve3(V([144,160-h,-12]),V([144,148,-12])),join(V([144,148,-12]),V([0,1,0]),B,V([0,-1,0]),10),tail(),new T.LineCurve3(b,end)]);let lo=12,hi=180;const minimum=candidate(lo).getLength();if(minimum>stockMM||candidate(hi).getLength()<stockMM)throw Error('FE12 same-stock route cannot reach actual LCD frame '+minimum);for(let i=0;i<43;i++){const m=(lo+hi)/2;if(candidate(m).getLength()<stockMM)lo=m;else hi=m;}const curve=candidate((lo+hi)/2);return{curve,report:{stockMM,lengthMM:curve.getLength(),residualMM:curve.getLength()-stockMM,radiusMM:1.2,gripMM:entryMM,startMM:A.toArray(),endMM:end.toArray(),storageMM:(lo+hi)/2,qualification:'Authored continuous base-channel/slack layout, not an OEM routing dimension or inherited732mm earthR. Fixed FE2 port and full648.6865614990122mm stock.'}};}};
}
// The receptacle clears FE3–4 on the front side, then passes beside the
// ribbon. Move behind the board only once the crimp clears the bottom slot.
const point=(...p)=>new T.Vector3(...p);
const down=point(0,0,-1),up=point(0,0,1),right=point(1,0,0),front=point(0,-1,0);
const line=(a,b)=>new T.LineCurve3(a,b);
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b);
const stock=365,grip=6.2,bend=6;
export function bottomFivePort(end,t){
 const shift=ease(t,0,.04),z=-35+62*ease(t,.03,.19);
 const y=172.1-4*shift+1.4*ease(z,-26,-19)+9.2*ease(z,-3.7,7.4)+4*ease(z,9,16);
 return point(-105+3*shift,y,z).lerp(end,ease(t,.19,.28));
}

// Interpolate by distance along each subpath, then measure the resulting
// curve independently. The remaining stock is always paid out geometrically.
class FeedBlend extends T.Curve {
 constructor(a,b,w){super();Object.assign(this,{a,b,w});this.arcLengthDivisions=4096;}
 getPoint(t,out=new T.Vector3()){return out.copy(this.a.getPointAt(t)).lerp(this.b.getPointAt(t),this.w);}
 getTangent(t,out=new T.Vector3()){
  return out.copy(this.a.getTangentAt(t)).multiplyScalar(this.a.getLength()*(1-this.w))
   .addScaledVector(this.b.getTangentAt(t),this.b.getLength()*this.w).normalize();
 }
}
const blend=(a,b,w)=>w<=0?a:w>=1?b:new FeedBlend(a,b,w);

// Keep the original loose span on the 3.45 boundary. Feed the ring first,
// opening the two legs into a movable return below the plate.
function passRing(A,end,entry,exit,amount){
 const a=A.clone().addScaledVector(down,grip),b=end.clone().addScaledVector(down,grip);
 const l=point(-140-17*ease(A.z,-30,-29),168+5*ease(A.z,-30,-29),Math.min(-12,a.z-8)-5*ease(A.z,-30,-29)),r=point(-105,168,Math.min(-12,b.z-8));
 const left=blend(path([line(A,a),join(a,down,l,front,Math.min(8,a.distanceTo(l)/3))]),entry,amount);
 const back=front.clone().negate();
 const tail=blend(path([join(r,back,b,up,Math.min(8,r.distanceTo(b)/3))]),exit,amount);
 const from=left.getPointAt(1),to=tail.getPointAt(0),remaining=stock-grip-left.getLength()-tail.getLength();
 const turn=h=>cubic(from,from.clone().addScaledVector(front,h),to.clone().addScaledVector(front,h),to);
 let lo=0,hi=300;
 for(let i=0;i<40;i++){const m=(lo+hi)/2;if(turn(m).getLength()<remaining)lo=m;else hi=m;}
 const loose=turn((lo+hi)/2);
 if(!amount)return path([left,loose,tail,line(b,end)]);
 // The spread of the legs can include a small vertical offset while the
 // ring is moving. Roll the turn in the plane of that spread.
 const across=to.clone().sub(from),r0=across.length()/2,axis=across.normalize();
 const rounded=extra=>{
  const p=from.clone().addScaledVector(front,extra),q=to.clone().addScaledVector(front,extra);
  return path([line(from,p),new Arc(p.clone().lerp(q,.5),axis.clone().negate(),front,r0,Math.PI),line(q,to)]);
 };
 const bow=blend(loose,rounded((remaining-r0*Math.PI)/2),amount);
 const shift=Math.max(0,(remaining-bow.getLength())/2);
 if(!shift)return path([left,bow,tail,line(b,end)]);
 const displaced=new Section(bow,0,1);
 displaced.getPoint=(t,out)=>bow.getPointAt(t,out).addScaledVector(front,shift);
 return path([left,line(from,displaced.getPointAt(0)),displaced,line(displaced.getPointAt(1),to),tail,line(b,end)]);
}

// Extend the lower U with two equal straight legs. When it reaches the
// opening, unroll its shoulders and lift the last semicircle through.
function lowerFold(L,R,depth,angle=Math.PI/2,height=Math.min(-19,R.z)){
 const p=L.clone().setZ(height),q=R.clone().setZ(height);
 const a=new Arc(p.clone().addScaledVector(front,bend),front.clone().negate(),down,bend,angle);
 const c=new Arc(q.clone().addScaledVector(front,bend),front.clone().negate(),down,bend,angle);
 const v=a.getTangent(1),start=a.getPoint(1),stop=c.getPoint(1);
 const u=start.clone().addScaledVector(v,depth),w=stop.clone().addScaledVector(v,depth);
 const turn=new Arc(u.clone().lerp(w,.5),right.clone().negate(),v,(R.x-L.x)/2,Math.PI);
 const last=new Arc(c.centre,stop.clone().sub(c.centre).normalize(),v.clone().negate(),bend,angle);
 return [line(L,p),a,line(start,u),turn,line(w,stop),last,line(q,R)];
}

// Keep a nearly uniform feed speed during the long hand-over past each
// open tie. Both ends of each interval have zero velocity.
function pull(t,start,end){
 const u=T.MathUtils.clamp((t-start)/(end-start),0,1),r=.13;
 return (u<r?u*u/(2*r):u>1-r?1-r-(1-u)*(1-u)/(2*r):u-r/2)/(1-r);
}
export function earlySourceSpan45(reference,A,end,t=0){
 const ref=s=>reference.getPointAt(s/stock),section=(a,b)=>new Section(reference,a/stock,b/stock);
 const L=point(-124,167.4,3),R=point(-116,167.4,3);
 const lead=A.clone().addScaledVector(down,.7),gate=point(-124,180,12),d=point(1,-.45,-.4).normalize();
 const cross=path([line(A,lead),cubic(lead,lead.clone().addScaledVector(down,10),gate.clone().addScaledVector(d,-12),gate),join(gate,d,L,down,7)]);
 const b=end.clone().addScaledVector(down,grip),crimp=line(b,end);
 const foot=point(-105+3*ease(t,0,.04)-14*ease(t,.209,.252),167.4,Math.min(3,b.z-5));
 const rise=ease(t,.148,.209);
 const toPort=cubic(foot,foot.clone().addScaledVector(up,T.MathUtils.lerp(3,26,rise)),b.clone().addScaledVector(down,T.MathUtils.lerp(3,6,rise)),b);
 if(!t){
  const [l,a,,,,c,r]=lowerFold(L,foot,0);
  // Leave room on the left for the ring. Raise the return over its tip
  // before crossing to the other side of the bottom slot.
  const swing=ease(A.z,-20.5,-15),hoop=-24+20*ease(A.z,-21.5,-19.2)+4*ease(swing,.04,.22)*(1-ease(swing,.38,.75));
  const base=point(-148,179,-34+14*swing);
  const loopIn=point(-158+9*ease(A.z,-26,-23)+24*swing,176+2*swing,hoop),loopOut=point(-159+10*ease(A.z,-26,-23)+25*swing,169-1.6*swing,hoop);
  const winding=path([line(A,lead),join(lead,down,base,up,7),join(base,up,loopIn,up,3),join(loopIn,up,loopOut,down,8),join(loopOut,down,l.v2,down,16),a]);
  const level=-3+15*ease(A.z,7,17);
  const finish=ease(A.z,10,18);
  const shoulder=point(A.x-2,178,level),side=point(-124,178,level);
  const start=point(-124,167.4,Math.min(3,level-9));
  const channel=path([line(A,lead),join(lead,down,shoulder,right,6),line(shoulder,side),join(side,right,start,down,6),line(start,l.v2),a]);
  const lifted=blend(winding,channel,ease(A.z,-15,-7));
  return passRing(A,end,blend(lifted,path([cross,l,a]),finish),path([c,r,toPort]),ease(A.z,-30,-26));
 }
 if(t<=.28){
  const allowance=stock-cross.getLength()-toPort.getLength()-grip;
  const depth=(allowance-path(lowerFold(L,foot,0)).getLength())/2;
  return path([cross,...lowerFold(L,foot,depth),toPort,crimp]);
 }
 const radius=(R.x-L.x)/2;
 const paid=mm=>{
  const half=(mm-radius*Math.PI)/2,drop=L.z+19;
  if(half < -1e-7)throw Error('FE45 return exceeds stock');
  if(half<drop)return path(lowerFold(L,R,0,0,L.z-Math.max(0,half)));
  return path(lowerFold(L,R,Math.max(0,half-drop-bend*Math.PI/2),Math.min(Math.PI/2,(half-drop)/bend)));
 };
 // Match the prepared curve at material stations on the upper bight,
 // its vertical legs, and the terminal return. All dimensions are in mm.
 // Join the straight return above the bend around the prepared Box 4 tie.
 const returnStation=245;
 const I=ref(186),J=ref(returnStation),Q=ref(140),qT=reference.getTangentAt(140/stock);
 const across=I.clone().sub(J).setZ(0),r=across.length()/2;
 const turn=z=>new Arc(I.clone().lerp(J,.5).setZ(z),across.clone().normalize(),up,r,Math.PI);
 const exit=point(-119,185,23),tv=point(0,.55,1).normalize();
 const run=path([join(R,up,exit,tv,10),join(exit,tv,Q,qT,30)]);
 const over=path([run,section(140,186),turn(I.z),line(J.clone().setZ(I.z),J),section(returnStation,stock-grip)]);
 if(t<.825){
  // Sweep around the exposed tips of the two ties before drawing the
  // surplus back alongside the board. Keep the straight crimp separate.
  function through(points,cut){
   const knots=[R,...points.map(p=>point(...p)),ref(cut)];
   const dirs=knots.map((p,i)=>!i?up:i===knots.length-1?down:knots[i+1].clone().sub(knots[i-1]).normalize());
   return path([...knots.slice(0,-1).map((p,i)=>join(p,dirs[i],knots[i+1],dirs[i+1],p.distanceTo(knots[i+1])/3)),section(cut,stock-grip)]);
  }
  const mid=point(-123,185,17),slope=point(-1,.8,.2).normalize(),near=ref(353),last=reference.getTangentAt(353/stock);
  const approach=path([join(R,up,mid,slope,10),join(mid,slope,near,last,8),section(353,stock-grip)]);
  const lower=through([[-118,188,24],[-94,221,47],[-89,247,71],[-108,256,74],[-122,233,58],[-128,197,49],[-135,192,42]],345);
  const upper=through([[-118,188,24],[-105,206,63],[-116,245,105],[-133,256,111],[-146,241,92]],310);
  const arch=through([[-119,185,23],[-111,197,102],[-125,199,116],[-137,197,120],[-142,206,117]],310);
  let route=blend(toPort,approach,ease(t,.28,.32));
  route=blend(route,lower,pull(t,.32,.58));
  route=blend(route,upper,pull(t,.58,.68));
  route=blend(route,arch,pull(t,.68,.79));
  route=blend(route,over,ease(t,.79,.825));
  return path([cross,paid(stock-cross.getLength()-route.getLength()-grip),route,crimp]);
 }
 const allowance=stock-cross.getLength()-over.getLength()-grip;
 const fold=paid(T.MathUtils.lerp(allowance,radius*Math.PI,ease(t,.825,.865)));
 const pivot=point(-119,185,13);
 const raised=path([line(A,lead),cubic(lead,lead.clone().addScaledVector(down,11),point(-137,188,6),pivot),join(pivot,up,Q,qT,30)]);
 const emerging=blend(path([cross,fold,run]),raised,pull(t,.85,.925));
 const prefix=blend(emerging,section(0,140),pull(t,.925,1));
 const hold=path([prefix,section(140,186)]),tail=section(returnStation,stock);
 const surplus=stock-hold.getLength()-Math.PI*r-tail.getLength()-I.z+J.z;
 if(surplus < -1e-7)throw Error('FE45 top return exceeds stock');
 const top=I.z+Math.max(0,surplus)/2;
 return path([hold,line(I,I.clone().setZ(top)),turn(top),line(J.clone().setZ(top),J),tail]);
}

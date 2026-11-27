// Same original PtfeTube factory/section/stock. Only the existing phase5
// centreline sample is transported to the accepted571 final free-end route.
// Fixed fitting prefix and both native arm fixing intervals remain unchanged.
const length=p=>{let n=0;for(let i=3;i<p.length;i+=3)n+=Math.hypot(p[i]-p[i-3],p[i+1]-p[i-2],p[i+2]-p[i-1]);return n;};
export function transportSidePtfeFeed(base,target,u,kit642=false){
 if(u<=0)return base;if(u>=1){base.set(target);return base;}
 const originalLength=length(base),targetLength=length(target),p=new Float64Array(base),w=new Float64Array(1025);
 for(let i=92;i<=1024;i++)if(i<=410||i>660)for(let k=0;k<3;k++)p[i*3+k]=base[i*3+k]*(1-u)+target[i*3+k]*u;
 // Actual373 opening: follow the accepted final neck's Y(Z) while crossing
 // the plate, rather than interpolating through the solid front slot edge.
 const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
 for(let i=661;i<=1024;i++){const j=i*3,z=p[j+2];if(z<=325||z>=350)continue;let k=900;while(k<1023&&target[(k+1)*3+2]>z)k++;const a=k*3,b=a+3,t=(target[a+2]-z)/(target[a+2]-target[b+2]),y=target[a+1]+(target[b+1]-target[a+1])*t,g=smooth((z-325)/6)*smooth((350-z)/6);if(p[j+1]<y)p[j+1]+=(y-p[j+1])*g;}
 // Thread the free end through the actual guide before it reaches the plate.
 // Pin only the portion that has descended into the two apertures.
 if(kit642){
  for(let i=661;i<=1024;i++){
   const j=i*3,z=p[j+2];if(z>=440||z<target[target.length-1])continue;
   let lo=660,hi=1024;while(hi-lo>1){const mid=(lo+hi)>>1;if(target[mid*3+2]>z)lo=mid;else hi=mid;}
   const a=lo*3,b=hi*3,t=(z-target[a+2])/(target[b+2]-target[a+2]),g=smooth((440-z)/70)*smooth(u/.055);
   for(let k=0;k<2;k++)p[j+k]+=g*(target[a+k]+t*(target[b+k]-target[a+k])-p[j+k]);
  }
 }
 // Store the redistributed free material above the frame, away from the
 // last passage/port segment. Its endpoints and end tangents do not move.
 for(let i=661;i<1024;i++){const t=(i-660)/364/.65;if(t<1)w[i]=Math.sin(Math.PI*t)**2*(kit642?smooth((p[i*3+2]-377)/48):1);}
 // Only material that has reached the guide can emerge from it. During
 // approach the prescribed shape can initially be longer than the stock.
 // Transport ring stations by their original arc fractions and withhold
 // the excess at the free tip. The fixed arm end stays on its datum.
 const stock=originalLength*(1-u)+targetLength*u;
 if(kit642 && length(p)>stock){
  const anchor=660,arc=[0];
  for(let i=anchor+1;i<=1024;i++){const j=3*i;arc.push(arc.at(-1)+Math.hypot(p[j]-p[j-3],p[j+1]-p[j-2],p[j+2]-p[j-1]));}
  const scale=1-(length(p)-stock)/arc.at(-1);
  base.set(p.subarray(0,(anchor+1)*3));let end=1;
  for(let i=1;i<arc.length;i++){
   const s=arc[i]*scale;while(end<arc.length-1&&arc[end]<s)end++;
   const t=(s-arc[end-1])/(arc[end]-arc[end-1]),a=3*(anchor+end-1);
   for(let k=0;k<3;k++)base[3*(anchor+i)+k]=p[a+k]+t*(p[a+3+k]-p[a+k]);
  }return base;
 }
 const wanted=Math.max(length(p),originalLength*(1-u)+targetLength*u),gradient=[0,0,0];
 for(let i=1;i<=1024;i++){const j=i*3,d=[p[j]-p[j-3],p[j+1]-p[j-2],p[j+2]-p[j-1]],n=Math.hypot(...d),dw=w[i]-w[i-1];if(n)for(let k=0;k<3;k++)gradient[k]+=d[k]/n*dw;}
 let direction=[0,0,1];
 if(gradient[2]<0){const n=gradient.reduce((s,x)=>s+x*x,0);direction=direction.map((x,k)=>x-gradient[k]*gradient[2]/n);if(Math.hypot(...direction)<1e-8)direction=[1,0,0];const d=Math.hypot(...direction);direction=direction.map(x=>x/d);}
 const arc=a=>{let s=0;for(let i=1;i<=1024;i++){const j=i*3,dw=(w[i]-w[i-1])*a;s+=Math.hypot(p[j]-p[j-3]+direction[0]*dw,p[j+1]-p[j-2]+direction[1]*dw,p[j+2]-p[j-1]+direction[2]*dw);}return s;};
 let lo=0,hi=1;while(arc(hi)<wanted&&hi<512)hi*=2;for(let i=0;i<36;i++){const m=(lo+hi)/2;if(arc(m)<wanted)lo=m;else hi=m;}
 const amplitude=(lo+hi)/2;for(let i=0;i<=1024;i++)for(let k=0;k<3;k++)base[i*3+k]=p[i*3+k]+direction[k]*w[i]*amplitude;
 return base;
}

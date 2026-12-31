// Clip indexed triangles against a convex volume at assembly time. Fragments
// outside the next plane are final. Only the inner remainder needs more work.
// Interpolate all twelve channels so even the stone courses meet at a jamb.
import {bearing,locate} from './survey.js'
const {abs,cos,sin,min,max}=Math
function box(x,z,w,d,low,high,a=0){
 const c=cos(a),s=sin(a),rx=abs(c*w/2)+abs(s*d/2),rz=abs(c*d/2)+abs(s*w/2)
 const planes=[[0,1,0,-low],[0,-1,0,high]]
 for(const k of [-1,1])planes.push([c*k,0,s*k,w/2-k*(x*c+z*s)],[-s*k,0,c*k,d/2-k*(z*c-x*s)])
 return {x0:x-rx,x1:x+rx,z0:z-rz,z1:z+rz,low,high,planes}
}
function hall(a,b,c,d,l,h){return box(...locate((a+b)/2,(c+d)/2),b-a,d-c,l,h,bearing)}
function slot(x,z,X,Z,w,y,h){
 return box((x+X)/2,(z+Z)/2,Math.hypot(X-x,Z-z)+5.3,w,y-.03,y+h,Math.atan2(Z-z,X-x))
}
export const links=[
 // Ends run slightly inside the door reveals to avoid a hairline gap.
 [806.7,733,781.95,730,9.5,34.54,17],
 [806.7,733,653.45,747,9.5,69.08,17],
 [838,719.7,812,610.94,10.5,51.81,14],
 [831,729.5,821.65,724.83,8.6,239,12]
]
const well=box(838,733,63.2,27.2,-10,176)
const openings=[
 hall(74.55,79.55,-5.24,5.24,3.45,22.96),
 hall(-70.6,-64.4,-6.55,6.55,12.26,34.34),
 hall(64.1,75.6,-64,-14,3.43,18.44),
 ...links.map(args=>slot(...args)),
 box(731.5,730,101.1,24.1,34.53,55),
 box(812,595,34.1,32.1,51.79,77),
 box(838,733,14.7,14.7,165.5,254)
]
// Round cuts keep the outside skin of the narrow projecting towers intact.
for(const [x,z,r,y,Y] of [[640,747,14.44,69.06,88],[813.3,724.83,8.89,238.99,260]]){
 const cut=box(x,z,2*r,2*r,y,Y)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,c=cos(a),s=sin(a)
  cut.planes.push([c,0,s,r-x*c-z*s])
 }
 openings.push(cut)
}
function carve(part,cut){
 const {buffer:b,index}=part
 const {x0,x1,z0,z1,low,high,planes}=cut
 let result=null,extra=[],next=b.length/12
 const append=poly=>{
  if(poly.length<3)return
  const a=next
  for(const p of poly){extra.push(...p);next++}
  for(let i=2;i<poly.length;i++)result.push(a,a+i-1,a+i)
 }
 for(let i=0;i<index.length;i+=3){
  const a=index[i]*12,c=index[i+1]*12,d=index[i+2]*12
  if(max(b[a],b[c],b[d])<=x0||min(b[a],b[c],b[d])>=x1||
     max(b[a+1],b[c+1],b[d+1])<=low||min(b[a+1],b[c+1],b[d+1])>=high||
     max(b[a+2],b[c+2],b[d+2])<=z0||min(b[a+2],b[c+2],b[d+2])>=z1){
   if(result)result.push(index[i],index[i+1],index[i+2])
   continue
  }
  result??=Array.from(index.subarray(0,i))
  let poly=[b.subarray(a,a+12),b.subarray(c,c+12),b.subarray(d,d+12)]
  for(const [nx,ny,nz,w] of planes){
   const distance=p=>p[0]*nx+p[1]*ny+p[2]*nz+w
   const inside=[],outside=[]
   let last=poly.at(-1),f=distance(last)
   for(const pt of poly){
    const g=distance(pt)
    if((g<0)!==(f<0)){
     const t=f/(f-g),q=new Float32Array(12)
     for(let k=0;k<12;k++)q[k]=last[k]+(pt[k]-last[k])*t
     outside.push(q);inside.push(q)
    }
    ;(g<0?outside:inside).push(pt)
    last=pt;f=g
   }
   append(outside)
   poly=inside
   if(poly.length<3)break
  }
 }
 if(result){
  const out=new Float32Array(next*12);out.set(b);out.set(extra,b.length)
  part.index=next>65535?new Uint32Array(result):new Uint16Array(result);part.buffer=out
 }
}
export function cutDoors(parts){
 for(const part of parts){
  if(!['castle','stairWall','interior'].includes(part.category)||part.name.includes('tables'))continue
  const b=part.buffer
  let l=Infinity,r=-Infinity,u=Infinity,v=-Infinity
  for(let i=0;i<b.length;i+=12){l=min(l,b[i]);r=max(r,b[i]);u=min(u,b[i+2]);v=max(v,b[i+2])}
  if(part.category==='castle'&&l<870&&r>806&&v>719&&u<747)carve(part,well)
  for(const cut of openings){
   if(r>cut.x0&&l<cut.x1&&v>cut.z0&&u<cut.z1)carve(part,cut)
  }
 }
}

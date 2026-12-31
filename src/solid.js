// Two-sided narrow phase on the rendered triangles. Cells are sparse and hold
// packed (part, face) references, not a second copy of the vertex stream.
import {Vector3 as V, Triangle} from '../vendor/three.module.js'
import {lakeLevel} from './survey.js'
const {abs,min,max,floor,ceil,sqrt}=Math
const key=(x,y,z)=>x+512*(z+512*y)
const cell=v=>floor(v/8)
const delta=new V(), centre=new V(), normal=new V(), q=new V(), tri=new Triangle()
export function collision(parts){
 const cells=new Map()
 let count=0
 for(let part=0;part<parts.length;part++){
  const {buffer:b,index:f,category}=parts[part]
  if(category==='framing'||category==='decor')continue
  for(let i=0;i<f.length;i+=3){
   const a=f[i]*12,c=f[i+1]*12,d=f[i+2]*12
   const x=min(b[a],b[c],b[d]),X=max(b[a],b[c],b[d])
   const z=min(b[a+2],b[c+2],b[d+2]),Z=max(b[a+2],b[c+2],b[d+2])
   const y=min(b[a+1],b[c+1],b[d+1]),Y=max(b[a+1],b[c+1],b[d+1])
   if(Y<lakeLevel-1||X< -650||x>2150||Z< -690||z>1900)continue
   // Ignore crockery, candle wicks, fire and ornamental relief.
   if(max(X-x,Y-y,Z-z)<.76||b[a+8]===20||b[a+8]===34)continue
   const code=(part<<23)|i
   count++
   for(let j=cell(x);j<=cell(X);j++)for(let k=cell(z);k<=cell(Z);k++)for(let l=cell(y);l<=cell(Y);l++){
    const hash=key(j,l,k),list=cells.get(hash)
    if(list)list.push(code)
    else cells.set(hash,[code])
   }
  }
 }
 // One query covers the head and seat. Camera queries stop at first contact.
 function check(p,r,lo,hi,stop=false){
  let hit=false
  const x0=cell(p.x-r),x1=cell(p.x+r),z0=cell(p.z-r),z1=cell(p.z+r),y0=cell(p.y+lo-r),y1=cell(p.y+hi+r)
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++){
   const bin=cells.get(key(x,y,z))
   if(!bin)continue
   for(let j=0;j<bin.length;j++){
    const code=bin[j],part=parts[code>>>23],f=part.index,b=part.buffer,i=code&8388607
    const a=f[i]*12,c=f[i+1]*12,d=f[i+2]*12
    if(min(b[a],b[c],b[d])>p.x+r||max(b[a],b[c],b[d])<p.x-r||
      min(b[a+1],b[c+1],b[d+1])>p.y+hi+r||max(b[a+1],b[c+1],b[d+1])<p.y+lo-r||
      min(b[a+2],b[c+2],b[d+2])>p.z+r||max(b[a+2],b[c+2],b[d+2])<p.z-r)continue
    tri.a.fromArray(b,a);tri.b.fromArray(b,c);tri.c.fromArray(b,d)
    for(let h=lo;h<=hi;h+=1.1){
     centre.copy(p);centre.y+=h
     tri.closestPointToPoint(centre,q)
     normal.subVectors(centre,q)
     const dist=normal.lengthSq()
     if(dist>=r*r||dist<1e-12)continue
     if(stop)return part.name
     hit=true
     if(lo===-1.76&&h===lo&&normal.y>.12){
      // For the foot sphere a stair edge lifts rather than pushes back.
      p.y+=sqrt(max(0,(r+.001)**2-normal.x**2-normal.z**2))-normal.y
     }else p.addScaledVector(normal,(r+.001)/sqrt(dist)-1)
    }
   }
  }
  return hit
 }
 const before=new V(),test=new V()
 function move(p,d,walking=false,heavy=false){
  const r=heavy?2.18:walking?.93:1.28,lo=heavy?-3.08:walking?-1.76:-1.1,hi=lo+(heavy?4.41:walking?3.31:2.21)
  const n=max(1,ceil(d.length()/.55))
  delta.copy(d).multiplyScalar(1/n)
  let hit=false
  for(let i=0;i<n;i++){
   before.copy(p)
   if(walking){
    // Sweep the shins above one riser, then settle the sole vertically.
    p.x+=delta.x;p.z+=delta.z
    if(check(p,r,lo+.69,hi+.69))hit=true
    p.y+=delta.y
   }else p.add(delta)
   p.x=max(-610,min(2100,p.x));p.y=max(lakeLevel+(heavy?5.4:2.8),min(800,p.y));p.z=max(-650,min(1850,p.z))
   for(let j=0;j<4;j++){
    if(!check(p,r,lo,hi))break
    hit=true
    if(j===3||p.distanceToSquared(before)>1.45){p.copy(before);break}
   }
  }
  return hit
 }
 function boom(origin,to,radius=.49){
  const n=ceil(origin.distanceTo(to)/.45)
  function blocked(f){
   test.lerpVectors(origin,to,f)
   return test.y<lakeLevel+radius||check(test,radius,0,0,true)
  }
  for(let i=1;i<=n;i++){
   if(!blocked(i/n))continue
   // Subdivide only the last interval. Quantizing to whole samples makes
   // the image shudder when the camera slides along a sloped ceiling.
   let a=(i-1)/n,b=i/n
   for(let j=0;j<6;j++){
    const mid=(a+b)/2
    if(blocked(mid))b=mid
    else a=mid
   }
   return a
  }
  return 1
 }
 return {move,check,boom,count,cells:cells.size}
}

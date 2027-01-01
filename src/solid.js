// Two-sided narrow phase on the rendered triangles. Cells are sparse and hold
// packed (part, face) references, not a second copy of the vertex stream.
import {Vector3 as V,Triangle,Box3,Matrix4,Ray} from '../vendor/three.module.js'
import {lakeLevel} from './survey.js'
import {WOOD,TREE,GRASS,HILL,PATH,FLAME,EMBER,PITCH_GOLD} from './mesh.js'
const {abs,min,max,floor,ceil,sqrt}=Math
const key=(x,y,z)=>x+512*(z+512*y)
const cell=v=>floor(v/8)
const delta=new V(), centre=new V(), normal=new V(), q=new V(), tri=new Triangle()
const up=new V(0,1,0),deepNormal=new V(),deepPoint=new V()
function surface(part,code){
 if(part.stride===3)return 'wood'
 const material=part.buffer[part.index[code&8388607]*12+8]
 if(material===PITCH_GOLD)return 'brass'
 if(material===WOOD||material===TREE)return 'wood'
 if(material===HILL||material===GRASS||material===PATH)return 'earth'
 return 'stone'
}
// The first 36 indices of either pine LOD are its six-sided trunk. Reuse
// the tree's actual scale and lean. Needles and leaf cards stay flexible.
function trunks(meshes){
 const groups=meshes.filter(o=>o.isInstancedMesh&&o.userData.forest)
 const count=groups.reduce((n,g)=>n+g.count,0)
 if(!count)return
 const buffer=new Float32Array(count*14*3),index=new Uint32Array(count*36)
 const m=new Matrix4(),v=new V()
 let first=0,n=0
 for(const mesh of groups){
  const {attributes:{position},index:faces}=mesh.geometry
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m)
   for(let j=0;j<14;j++)v.fromBufferAttribute(position,j).applyMatrix4(m).toArray(buffer,(first+j)*3)
   for(let j=0;j<36;j++)index[n++]=first+faces.getX(j)
   first+=14
  }
 }
 return {name:'Scots pines',buffer,index,stride:3}
}
export function collision(parts,meshes=[]){
 const wood=trunks(meshes)
 if(wood)parts=[...parts,wood]
 const cells=new Map()
 let count=0
 for(let part=0;part<parts.length;part++){
  const {buffer:b,index:f,category,stride=12}=parts[part]
  if(category==='framing'||category==='decor')continue
  for(let i=0;i<f.length;i+=3){
   const a=f[i]*stride,c=f[i+1]*stride,d=f[i+2]*stride
   const x=min(b[a],b[c],b[d]),X=max(b[a],b[c],b[d])
   const z=min(b[a+2],b[c+2],b[d+2]),Z=max(b[a+2],b[c+2],b[d+2])
   const y=min(b[a+1],b[c+1],b[d+1]),Y=max(b[a+1],b[c+1],b[d+1])
   if(Y<lakeLevel-1||X< -650||x>2150||Z< -690||z>1900)continue
   // Each arc of a goal is shorter than the detail cutoff. Keep the
   // entire hollow rim and its shaft in the same grid as the rider and
   // camera. Dropping small faces here leaves holes at every angle.
   const material=stride===12?b[a+8]:null
   if(material===FLAME||material===EMBER)continue
   if(max(X-x,Y-y,Z-z)<.76&&material!==PITCH_GOLD)continue
   const code=(part<<23)|i
   count++
   for(let j=cell(x);j<=cell(X);j++)for(let k=cell(z);k<=cell(Z);k++)for(let l=cell(y);l<=cell(Y);l++){
    const hash=key(j,l,k),list=cells.get(hash)
    if(list)list.push(code)
    else cells.set(hash,[code])
   }
  }
 }
 // All queries share the packed grid and the same inexpensive bounds test.
 // Only unpack the vertices when a face overlaps the requested interval.
 function face(code,x0,x1,y0,y1,z0,z1){
  const part=parts[code>>>23],f=part.index,b=part.buffer,i=code&8388607
  const stride=part.stride??12
  const a=f[i]*stride,c=f[i+1]*stride,d=f[i+2]*stride
  if(min(b[a],b[c],b[d])>x1||max(b[a],b[c],b[d])<x0||
     min(b[a+1],b[c+1],b[d+1])>y1||max(b[a+1],b[c+1],b[d+1])<y0||
     min(b[a+2],b[c+2],b[d+2])>z1||max(b[a+2],b[c+2],b[d+2])<z0)return null
  tri.a.fromArray(b,a);tri.b.fromArray(b,c);tri.c.fromArray(b,d)
  return part
 }
 // One query covers the head and seat. Camera queries stop at first contact.
 function check(p,r,lo,hi,stop=false,contact){
  let hit=false,depth=0,material
  const x0=cell(p.x-r),x1=cell(p.x+r),z0=cell(p.z-r),z1=cell(p.z+r),y0=cell(p.y+lo-r),y1=cell(p.y+hi+r)
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++){
   const bin=cells.get(key(x,y,z))
   if(!bin)continue
   for(let j=0;j<bin.length;j++){
    const part=face(bin[j],p.x-r,p.x+r,p.y+lo-r,p.y+hi+r,p.z-r,p.z+r)
    if(!part)continue
    for(let h=lo;h<=hi;h+=1.1){
     centre.copy(p);centre.y+=h
     tri.closestPointToPoint(centre,q)
     normal.subVectors(centre,q)
     const dist=normal.lengthSq()
     if(dist>=r*r)continue
     if(stop)return part.name
     if(dist<1e-12)continue
     hit=true
     if(contact){
      // Resolve the deepest overlap first. A sphere spanning a diagonal
      // seam must hit the flat face, not bounce off its neighbour's edge.
      const distance=sqrt(dist)
      if(r-distance>depth){
       depth=r-distance
       deepNormal.copy(normal).multiplyScalar(1/distance)
       deepPoint.copy(q)
       material=surface(part,bin[j])
      }
     }else if(lo===-1.76&&h===lo&&normal.y>.12){
      // For the foot sphere a stair edge lifts rather than pushes back.
      p.y+=sqrt(max(0,(r+.001)**2-normal.x**2-normal.z**2))-normal.y
     }else p.addScaledVector(normal,(r+.001)/sqrt(dist)-1)
    }
   }
  }
  if(depth>0){
   contact(deepNormal,deepPoint,material)
   p.addScaledVector(deepNormal,depth+.001)
  }
  return hit
 }
 // Student sightlines need only a boolean, zero-width result. Visit each
 // crossed cell once, stopping at the first face between the two eyes.
 const ray=new Ray()
 function occluded(start,end){
  ray.origin.copy(start)
  const {x:dx,y:dy,z:dz}=ray.direction.subVectors(end,start)
  const length2=ray.direction.lengthSq()
  if(!Number.isFinite(length2)||length2<1e-8)return false
  let x=cell(start.x),y=cell(start.y),z=cell(start.z)
  const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz)
  const tx=8/abs(dx),ty=8/abs(dy),tz=8/abs(dz)
  let X=dx?((x+(dx>0))*8-start.x)/dx:Infinity
  let Y=dy?((y+(dy>0))*8-start.y)/dy:Infinity
  let Z=dz?((z+(dz>0))*8-start.z)/dz:Infinity
  const x0=min(start.x,end.x),x1=max(start.x,end.x)
  const y0=min(start.y,end.y),y1=max(start.y,end.y)
  const z0=min(start.z,end.z),z1=max(start.z,end.z)
  while(true){
   const bin=cells.get(key(x,y,z))
   if(bin)for(let j=0;j<bin.length;j++){
    if(!face(bin[j],x0,x1,y0,y1,z0,z1))continue
    if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,q)){
     const d2=q.distanceToSquared(start)
     if(d2>1e-8&&d2<length2-1e-8)return true
    }
   }
   if(min(X,Y,Z)>=1)return false
   if(X<=Y&&X<=Z){x+=sx;X+=tx}
   else if(Y<=Z){y+=sy;Y+=ty}
   else{z+=sz;Z+=tz}
  }
 }
 // Test the wing or cloth envelope against the rendered triangles. Keep
 // broad-phase cells in world space and transform only candidate faces.
 const bounds=new Box3(),frame=new Matrix4()
 function obstructed(p,rotation,box,visit){
  frame.makeRotationFromQuaternion(rotation).setPosition(p)
  bounds.copy(box).applyMatrix4(frame)
  const lo=bounds.min,hi=bounds.max
  if(!visit&&lo.y<lakeLevel)return true
  let hit=false
  frame.invert()
  const X=cell(hi.x),Y=cell(hi.y),Z=cell(hi.z)
  for(let x=cell(lo.x);x<=X;x++)for(let z=cell(lo.z);z<=Z;z++)for(let y=cell(lo.y);y<=Y;y++){
   const bin=cells.get(key(x,y,z))
   if(!bin)continue
   for(let j=0;j<bin.length;j++){
    if(!face(bin[j],lo.x,hi.x,lo.y,hi.y,lo.z,hi.z))continue
    tri.a.applyMatrix4(frame);tri.b.applyMatrix4(frame);tri.c.applyMatrix4(frame)
    if(box.intersectsTriangle(tri)){
     if(!visit)return true
     hit=true
     visit(tri)
    }
   }
  }
  return hit
 }
 const before=new V(),test=new V(),orb=new V()
 function hullContact(p,shape,stop=true,contact){
  let hit=false
  for(const {offset,r} of shape){
   orb.copy(p).add(offset)
   if(orb.y<lakeLevel+r){
    if(stop)return true
    hit=true
    contact?.(up,q.set(orb.x,lakeLevel,orb.z),'water')
    p.y+=lakeLevel+r-orb.y+.001
    orb.y=lakeLevel+r+.001
   }
   if(check(orb,r,0,0,stop,contact)){
    if(stop)return true
    hit=true
    p.copy(orb).sub(offset)
   }
  }
  return hit
 }
 function move(p,d,walking=false,heavy=false,shape=null,contact){
  const r=heavy?2.18:walking?.93:1.28,lo=heavy?-3.08:walking?-1.76:-1.1,hi=lo+(heavy?4.41:walking?3.31:2.21)
  const n=max(1,ceil(d.length()/(contact?.45:.55)))
  delta.copy(d).multiplyScalar(1/n)
  let hit=false
  for(let i=0;i<n;i++){
   before.copy(p)
   if(walking){
    // Sweep the shins above one riser, then settle the sole vertically.
    p.x+=delta.x;p.z+=delta.z
    if(check(p,r,lo+.69,hi+.69))hit=true
    p.y+=delta.y
   }else{
    p.add(delta)
    if(contact&&p.y<lakeLevel+(heavy?5.4:2.8)){
     contact(up,q.set(p.x,lakeLevel,p.z),'water')
     hit=true
    }
   }
   p.x=max(-610,min(2100,p.x));p.y=max(lakeLevel+(heavy?5.4:2.8),min(800,p.y));p.z=max(-650,min(1850,p.z))
   for(let j=0;j<4;j++){
    const body=check(p,r,lo,hi,false,contact)
    const extremity=shape&&hullContact(p,shape,false,contact)
    if(!body&&!extremity)break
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
 return {move,check,boom,occluded,hullContact,obstructed,count,cells:cells.size}
}

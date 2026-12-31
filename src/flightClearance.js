// The collision frame follows the rendered saddle (including pitch and bank).
// Rows are in rider space. Adjacent spheres overlap even at the maximum .55
// movement step. Leave a little room for the local bob of the flight rig.
import {Euler,Quaternion,Vector3 as V,Box3,MathUtils} from '../vendor/three.module.js'
import {shaft} from './broom.js'
import {lakeLevel} from './survey.js'
const broom=[
 [0,1.62,-.87,.98],
 ...[-1.58,-2.34,-3.08].map(z=>[0,shaft(z),z,.53]),
 ...[1.34,2.03,2.72,3.39].map(z=>[0,-.49-.053*(z-.85)**2,z,.68])
]
const kestrel=[
 [0,.05,-2.55,1.55],[0,.72,-3.49,1.31],[0,.65,-4.24,.94],
 [0,-2.74,-1.76,1.54],[0,-3.94,-2.29,1.38],
 [0,-1.22,2,1.69],[0,-2.89,2.28,1.49],[0,-3.81,3.45,1.43],
 [0,-1.78,3.92,1.58],[0,-2.68,5.41,1.82]
]
// Keep room for the primaries when tucked alongside the hindquarters.
for(const side of [-1,1]){
 for(const [x,z,r] of [[1.13,1.46,1.44],[1.31,2.82,1.52],[1.48,4.11,1.5],[1.82,5.28,1.33],[2.16,6.09,1.02]]){
  kestrel.push([x*side,-.29,z,r])
 }
}

export function flightClearance(){
 const e=new Euler(),q=new Quaternion(),box=new Box3()
 const shapes=[broom,kestrel].map(rows=>rows.map(([x,y,z,r])=>({local:new V(x,y,z),offset:new V(),r})))
 function hull(heavy,yaw,angle,bank){
  const shape=shapes[+heavy]
  q.setFromEuler(e.set(angle,yaw,bank,'YXZ'))
  for(const orb of shape)orb.offset.copy(orb.local).applyQuaternion(q)
  return shape
 }
 // These nested boxes bound the wing skin through a *whole* beat, not
 // just the current pose. Changing sweep folds the fingers back to +Z.
 // Binary search puts a hard limit on extension. A second, wider envelope
 // starts easing the wing in before it reaches that limit.
 function wings(world,p,quaternion,state,dt){
  const {speed,fold}=state
  const margin=Math.min(4,1.2+Math.abs(speed)*.034)
  function blocked(f,extra){
   const width=12.55-3.55*f-6.25*f*f+extra
   box.min.set(-width,-7.98+6.25*f-extra,-3.31+1.67*f-extra)
   box.max.set(width,6.32-5.05*f+extra,6.93+extra)
   return world.obstructed(p,quaternion,box)
  }
  let limit=0,goal=0
  if(blocked(0,margin)){
   if(blocked(0,0)){
    let hi=1,lo=0
    for(let i=0;i<5;i++){
     const f=(lo+hi)*.5
     if(blocked(f,0))lo=f
     else hi=f
    }
    limit=hi
   }
   goal=Math.min(1,limit+margin*.082)
  }
  state.fold=Math.max(limit,MathUtils.damp(fold,goal,goal>fold?17:3.2,dt))
 }
 return {hull,wings}
}

// Constrain the skirt without making a cloth edge steer the rigid rider.
// Cast to a sparse lattice below the waist and interpolate in cloth space.
// Pressure gathers the pleats immediately, release follows the airflow.
export function robeClearance(w,h){
 const box=new Box3(),sample=new V(),normal=new V(),nearest=new V()
 const cols=8,rows=4,waist=h/3
 const scales=new Float32Array((cols+1)*(rows+1)).fill(1)
 const clips=new Float32Array(scales.length),grid=Array.from(scales,()=>new V())
 let gathered=false
 // Query the mesh once per frame. In a room the floor, table and benches
 // share dense grid cells. Separate world-space rays cost much more here.
 function constrain(tri){
  tri.getNormal(normal)
  let height=normal.dot(tri.a)
  if(height<0){height=-height;normal.negate()}
  for(let k=0;k<grid.length;k++){
   const point=grid[k],depth=normal.dot(point)
   if(depth<height-.21)continue
   const fraction=depth>height?height/depth:1
   sample.copy(point).multiplyScalar(fraction)
   tri.closestPointToPoint(sample,nearest)
   const gap=sample.distanceTo(nearest)
   if(gap<.25){
    const scale=fraction-(.25-gap)/Math.max(1,point.length())
    clips[k]=Math.min(clips[k],Math.max(0,scale))
   }
  }
 }
 return function drape(world,root,attr,dt){
  if(!world?.obstructed)return
  const pos=root.position,rot=root.quaternion
  box.makeEmpty()
  clips.fill(1)
  const water=pos.y-lakeLevel-.09
  for(let j=0,k=0;j<=rows;j++){
   const off=(waist+j*(h-waist)/rows)*(w+1)
   for(let i=0;i<=cols;i++,k++){
    const point=grid[k].fromBufferAttribute(attr,off+i*w/cols)
    box.expandByPoint(point)
    if(water<4){
     const depth=-sample.copy(point).applyQuaternion(rot).y
     if(depth>water)clips[k]=water/depth
    }
   }
  }
  const near=world.obstructed(pos,rot,box.expandByScalar(.24),constrain)
  if(!near&&!gathered&&water>=4)return
  gathered=false
  const recovery=1-Math.exp(-dt*12)
  for(let k=0;k<scales.length;k++){
   const amount=Math.min(clips[k],scales[k]+(1-scales[k])*recovery)
   scales[k]=amount>.999?1:amount
   if(scales[k]<1)gathered=true
  }
  if(!gathered)return
  for(let j=waist;j<=h;j++){
   const v=(j-waist)*rows/(h-waist),y=Math.min(rows-1,Math.floor(v))
   for(let i=0;i<=w;i++){
    const u=i*cols/w,x=Math.min(cols-1,Math.floor(u)),k=y*(cols+1)+x
    const a=MathUtils.lerp(scales[k],scales[k+1],u-x)
    const b=MathUtils.lerp(scales[k+cols+1],scales[k+cols+2],u-x)
    const scale=MathUtils.lerp(a,b,v-y),index=j*(w+1)+i
    if(scale<1){
     sample.fromBufferAttribute(attr,index).multiplyScalar(scale)
     attr.setXYZ(index,sample.x,sample.y,sample.z)
    }
   }
  }
 }
}

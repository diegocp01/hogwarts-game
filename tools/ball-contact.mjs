// Use the actual animated glove triangles. Testing only the distance from
// the wrist misses clipping at the thumb and the tips of curling fingers.
import assert from 'node:assert/strict'
import {Vector3 as V,Triangle,Matrix4} from '../vendor/three.module.js'
import {gripRadius,wrapGrip} from '../src/gloves.js'
import {batch} from '../src/loft.js'
import {supportGlove,gloveSurface,quaffleRadius,snitchRadius,seat,give} from '../src/ballContact.js'
import {quaffle,snitch} from '../src/matchBalls.js'
import {riderRig} from '../src/broom.js'
import {fixture} from '../src/quidditch.js'

const tri=new Triangle(),out=new V(),center=new V(),inverse=new Matrix4()
function glove(radius){
 const parts=batch(),animate=gloveSurface(parts,radius),mesh=parts.mesh(null)
 const {index,attributes:{position}}=mesh.geometry
 return (local,reach,curl)=>{
  animate(mesh,reach,curl)
  // Clear the upload queue, normally consumed by WebGLRenderer.
  mesh.geometry.attributes.normal.clearUpdateRanges()
  position.clearUpdateRanges()
  let distance=Infinity
  for(let j=0;j<index.count;j+=3){
   tri.setFromAttributeAndIndices(position,index.getX(j),index.getX(j+1),index.getX(j+2))
   distance=Math.min(distance,tri.closestPointToPoint(local,out).distanceToSquared(local))
  }
  return Math.sqrt(distance)-radius
 }
}
// Inspect each digit separately. The minimum over a whole glove also
// passes when just one knuckle touches and the rest of the hand floats.
function measureGlove(radius,side){
 const parts=batch(),starts=[],tube=parts.tube
 parts.tube=(...args)=>{starts.push(parts.count());tube(...args)}
 const animate=side<0?supportGlove(parts):gloveSurface(parts,radius)
 const mesh=parts.mesh(null),{index,attributes:{position}}=mesh.geometry
 // The last five lofts are the four fingers in order and the thumb.
 const digits=starts.slice(-5),axis=new V()
 function check(held){
  const gaps=Array(6).fill(Infinity)
  seat(center,new Matrix4(),radius)
  for(let i=0;i<index.count;i+=3){
   const a=index.getX(i)
   const part=digits.filter(begin=>a>=begin).length
   tri.setFromAttributeAndIndices(position,a,index.getX(i+1),index.getX(i+2))
   // The projection of an end cap along the handle can be degenerate.
   if(!held)tri.a.x=tri.b.x=tri.c.x=0
   const origin=held?center:axis
   const gap=tri.closestPointToPoint(origin,out).distanceTo(origin)-(held?radius:gripRadius)
   if(Number.isFinite(gap))gaps[part]=Math.min(gaps[part],gap)
  }
  for(const g of gaps)assert.ok(g>=-1e-6&&g<(held?.003:.0015),'Glove clearance '+gaps.join(', '))
 }
 check(false)
 if(side>0){
  animate(mesh,1,0)
  let thumb=-Infinity,pinky=Infinity
  for(let i=digits[3];i<digits[4];i++)pinky=Math.min(pinky,position.getX(i))
  for(let i=digits[4];i<position.count;i++)thumb=Math.max(thumb,position.getX(i))
  assert.ok(thumb>.3&&pinky<-.1,'Inverted receiving hand')
  animate(mesh,1,1)
  check(true)
  if(radius===snitchRadius){
   // The thumb and fingertips must oppose each other across the gold
   // shell. A tangent open hand would also pass a clearance test.
   for(let j=0;j<5;j++){
    const end=digits[j+1]??position.count
    for(let i=end-12;i<end;i++){
     assert.ok((position.getZ(i)-center.z)*(j===4?1:-1)>.055,'Digit on wrong side of Snitch')
     assert.ok(position.getY(i)>center.y,'Digit failed to curl past Snitch equator')
    }
   }
  }
 }
}
measureGlove(snitchRadius,-1)
for(const radius of [quaffleRadius,snitchRadius])measureGlove(radius,1)
for(const slope of [.139,.32]){
 const parts=batch()
 wrapGrip(parts,(z,r)=>[0,-.493-slope*z,z,r],-2.1,-.84,24,20)
 const {position}=parts.mesh(null).geometry.attributes
 for(let i=0;i<position.count;i++){
  out.fromBufferAttribute(position,i)
  const distance=Math.hypot(out.x,(out.y+.493+slope*out.z)/Math.hypot(1,slope))
  assert.ok(Math.abs(distance-gripRadius)<1e-6,'Leather is not concentric with handle')
 }
}
const large=glove(quaffleRadius),small=glove(snitchRadius)
for(const [gap,radius,mesh,scale] of [
 [large,quaffleRadius,quaffle(),1],
 [small,snitchRadius,snitch().root.children[0],snitchRadius/.78]
]){
 const pos=mesh.geometry.attributes.position
 let outer=0
 for(let i=0;i<pos.count;i++)outer=Math.max(outer,out.fromBufferAttribute(pos,i).length()*scale)
 assert.ok(Math.abs(outer-radius)<1e-6,'Shell and contact radius disagree')
 seat(center,inverse,radius)
 for(let i=0;i<=64;i++){
  const clearance=gap(center,1,i/64)
  assert.ok(clearance>=-1e-6&&clearance<.0001,'Ball must touch the glove throughout closure')
 }
}
assert.equal(give(-.01,100),0)
assert.ok(give(.06,75)>give(.06,15)&&give(.06,75)>give(.28,75))

const solve=riderRig(),idle=new V(110,83,0)
let approaches=0,possessions=0
for(let seed=104;seed<204;seed++){
 const sim=fixture(seed)
 for(let tick=0;tick<3550&&sim.winner<0;tick++){
  sim.step(1/120,idle,false)
  for(const p of sim.players){
   if(p.role==='beater'||p.role==='seeker'||p.p.distanceToSquared(sim.quaffle)>16)continue
   const wrist=solve(p)[7]
   if(sim.carrier===p.id){
    assert.ok(seat(center,wrist,quaffleRadius).distanceTo(sim.quaffle)<1e-6,'Held ball drifted')
    assert.ok(out.set(0,1,0).transformDirection(wrist).dot(sim.axis)>.99999,'Grip well rotated into palm')
    possessions++
    continue
   }
   center.copy(sim.quaffle).applyMatrix4(inverse.copy(wrist).invert())
   if(center.length()>1.05)continue
   const clearance=large(center,Math.max(p.reach,p.present),p.curl)
   assert.ok(clearance>=-1e-6,`Quaffle clipped ${p.name} by ${-clearance} at seed ${seed}, tick ${tick}`)
   approaches++
  }
 }
}
assert.ok(approaches>4000&&possessions>100000)
console.log('Both shells passed 65 grip poses each ·',approaches,'moving approaches and',possessions,'held positions')

// Use the actual animated glove triangles. Testing only the distance from
// the wrist misses clipping at the thumb and the tips of curling fingers.
import assert from 'node:assert/strict'
import {Vector3 as V,Triangle,Matrix4} from '../vendor/three.module.js'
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
// In the palm frame a right hand opens with the thumb extending toward
// +X. Check the real mesh, including its mirrored left supporting grip.
const left=batch()
supportGlove(left)
const support=left.mesh(null).geometry
support.computeBoundingBox()
for(const radius of [quaffleRadius,snitchRadius]){
 const parts=batch(),animate=gloveSurface(parts,radius),mesh=parts.mesh(null)
 const g=mesh.geometry
 g.computeBoundingBox()
 assert.ok(g.boundingBox.max.x>g.boundingBox.min.x*-1,'Gripping thumb on wrong side')
 assert.ok(Math.abs(g.boundingBox.max.x+support.boundingBox.min.x)<.001,'Supporting grip must mirror the right')
 animate(mesh,1,0)
 g.computeBoundingBox()
 assert.ok(g.boundingBox.max.x>.3&&g.boundingBox.min.x>-.2,'Inverted receiving hand')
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

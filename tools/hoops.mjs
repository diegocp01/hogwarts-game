// Exercise the actual tessellated brass, including the seams between arcs.
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from '../vendor/three.module.js'
import {stadium} from '../src/pitch.js'
import {takeParts} from '../src/mesh.js'
import {collision} from '../src/solid.js'
import {pilot} from '../src/flight.js'
import {field,pitchAxes} from '../src/path.js'
import {hoops} from '../src/quidditch.js'

stadium()
const world=collision(takeParts())
const at=(x,y,z)=>new Vector3(...field(x,y,z))
const along=p=>pitchAxes(p.x,p.z)[0]
function fly(start,end,rate,boost=false){
 const camera=new PerspectiveCamera(56,16/9,.18,18000)
 const f=pilot(camera,{root:new Group(),update(){}},world)
 f.guide([start,end])
 f.take()
 const s=f.state
 if(boost){s.keys.add('KeyW');s.keys.add('KeyB')}
 for(let i=0;i<rate;i++){
  f.update(1/rate,i/rate,false)
  assert.ok(!world.check(camera.position,.16,0,0,true),'Camera entered the rim')
  if(s.impact)break
 }
 return {s,camera}
}

for(const sign of [-1,1])for(const [y,z] of hoops){
 const x=sign*184
 function blocked(h,w){
  assert.ok(world.check(at(x,h,w),.4,0,0,true),'Hole in the goal mesh')
  assert.ok(world.boom(at(x-4,h,w),at(x+4,h,w))<.5,'Camera moved through brass')
 }
 for(let i=0;i<112;i++){
  const a=i*Math.PI/56
  blocked(y+6.15*Math.cos(a),z+6.15*Math.sin(a))
 }
 blocked(y-11,z)
 assert.equal(world.boom(at(x-4,y,z),at(x+4,y,z)),1)
 for(const rate of [24,60,144]){
  const through=offset=>fly(field(211*sign,y,z+offset,114),field(120*sign,y,z+offset,114),rate,true)
  const hit=through(6.15).s
  assert.equal(hit.impact?.surface,'brass')
  assert.ok(hit.speed<0&&sign*along(hit.p)>184,'Expected rebound in front of the hoop')
  const {s,camera}=through(0)
  assert.equal(s.contacts,0)
  assert.ok(sign*along(s.p)<184&&sign*along(camera.position)<184,'The opening must stay flyable')
 }
}
// The original trailer skimmed the top of the centre hoop.
const old=fly(field(202,98,0,30),field(120,88,0,30),60)
assert.equal(old.s.impact?.surface,'brass')
console.log('Six goals · 672 rim samples · clean passes and rebounds at 24, 60 and 144 Hz')

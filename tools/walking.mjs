// Walk through the physical openings, ride the moving landing in both
// directions and follow every runner. Only the initial spawn uses a guide.
import assert from 'node:assert/strict'
import {Vector3 as V,Group,PerspectiveCamera} from '../vendor/three.module.js'
import {assemble} from '../src/assembly.js'
import {takeParts} from '../src/mesh.js'
import {collision} from '../src/solid.js'
import {pilot} from '../src/flight.js'
import {interior} from '../src/places.js'
import {entry} from '../src/path.js'
import {locate} from '../src/survey.js'
import {landings,carriage} from '../src/movingStair.js'

assemble()
const world=collision(takeParts())
const camera=new PerspectiveCamera(60,1.6,.18,18000)
const dummy=()=>({root:new Group(),update(){}})
const drive=pilot(camera,dummy(),world,dummy()),s=drive.state
const car=s.landing=carriage(s,world)
const prev=new V(),q=camera.quaternion.clone()
let clock=0,frame=0
function advance(){
 const dt=[1/60,1/60,1/30,1/48,1/72][frame++%5]
 prev.copy(s.p);q.copy(camera.quaternion)
 drive.update(dt,clock+=dt,!!interior(s.p))
 assert.ok(s.walk&&!s.heavy&&!s.auto,'Remain on foot')
 assert.ok(s.p.distanceTo(prev)<dt*39+.56,'No sudden changes in position')
 if(frame>1)assert.ok(q.angleTo(camera.quaternion)<.1,'Camera follows smoothly')
 assert.ok(!world.check(camera.position,.32,0,0,true),'Camera clear of masonry')
 assert.ok(!world.check(s.p,.926,-1.76,1.56,true),'Clearance under stairs and doorways')
}
function follow(path){
 for(const [x,z] of path){
  for(let i=0;i<1200;i++){
   const dx=s.p.x-x,dz=s.p.z-z,d=Math.hypot(dx,dz)
   if(d<.25)break
   const a=Math.atan2(dx,dz)-s.yaw,turn=Math.atan2(Math.sin(a),Math.cos(a))
   s.stick.x=Math.max(-1,Math.min(1,-1.85*turn))
   s.stick.thrust=Math.abs(turn)<.5?Math.min(1,d*.39):0
   advance()
  }
  assert.ok(Math.hypot(x-s.p.x,z-s.p.z)<.26,'Walk to '+[x,z])
 }
 s.stick.x=s.stick.thrust=0
 for(let i=0;i<24;i++)advance()
}
function transfer(index){
 assert.ok(car.depart(index),'Can board for '+landings[index].name)
 assert.ok(!drive.ride()&&!drive.walk()&&!car.depart(0),'Cannot dismount over the well')
 for(let i=0;i<700&&car.moving;i++)advance()
 assert.ok(!car.moving)
 assert.equal(car.nearby(),landings[index])
}
drive.guide(entry);drive.take()
assert.ok(drive.walk())
const gallery=[locate(69.85,0),locate(69.85,-55),[852,745],[845,740],[838,733]]
follow(gallery)
assert.equal(car.nearby(),landings[0])
// Verify straight-ahead controls after each ride, then walk back far enough
// to reach the guardrail. A return trip should be available even there.
for(const [index,name,distance] of [[1,'Library',47],[2,'Defence Classroom',120],[3,'Gryffindor Common Room',157],[4,'Dumbledore’s Office',10]]){
 transfer(index)
 const start=s.p.clone()
 s.keys.add('KeyW')
 for(let i=0;i<900&&s.p.distanceTo(start)<distance-1.2;i++)advance()
 s.keys.clear()
 for(let j=0;j<30;j++)advance()
 assert.equal(interior(s.p),name)
 s.keys.add('KeyS')
 for(let j=0;j<1900&&s.p.distanceTo(start)>1;j++)advance()
 for(let j=0;j<66;j++)advance()
 s.keys.clear()
 assert.equal(car.nearby(),landings[index])
}
transfer(0)
// The tour above used stride one. The other three circuits cover every
// remaining ordered pair, including the short flights between upper floors.
for(const stride of [2,3,4]){
 for(let i=1;i<=landings.length;i++)transfer(i*stride%landings.length)
}
follow([...gallery.slice(0,-1).reverse(),locate(134,0)])
assert.ok(s.p.y<3)
console.log('Walked from the court through the Hall to all four upper rooms and back. All 20 moving landing journeys passed.')

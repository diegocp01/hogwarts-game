import {assemble} from '../src/assembly.js'
import {takeParts} from '../src/mesh.js'
import {collision} from '../src/solid.js'
import {eyrie,traverse,track,entry,library,common,classroom,study} from '../src/path.js'
import {Vector3 as V} from '../vendor/three.module.js'
assemble()
const parts=takeParts(),world=collision(parts)
console.log(parts.length,'parts',world.count,'solid faces',world.cells,'cells')
function verify(nodes){
 const heavy=nodes===eyrie,path=track(nodes),p=path.at(0),v=new V()
 let contacts=new Set(),bad=0
 for(let t=0;t<=path.duration;t+=1/180){
  const goal=path.at(t)
  const obj=heavy?world.check(goal,2.18,-3.08,1.33,true):world.check(goal,1.28,-1.1,1.11,true)
  if(obj&&!contacts.has(obj)){console.log('obstacle',obj,t,goal.toArray());contacts.add(obj)}
  world.move(p,v.subVectors(goal,p).clampLength(0,1),false,heavy)
  if(goal.distanceTo(p)>.05)bad++
 }
 console.log(path.duration.toFixed(1),'s,',bad,'displaced frames')
 if(bad)process.exitCode=1
}
for(const [name,,nodes] of routes){
 process.stdout.write(name+'  ')
 verify(nodes)
}
const start=entry[0],foot=new V(start[0],2.72,start[2])
for(let j=0;j<900;j++)world.move(foot,new V(-.12*.809017,-.18,.12*.587785),true)
console.log('walk to hall',foot)
import assert from 'node:assert/strict'
import {hallAxes,locate} from '../src/survey.js'
const [u,v]=hallAxes(foot.x,foot.z)
assert.ok(u<30&&Math.abs(v)<.1&&foot.y>6&&foot.y<6.5,'walk across the stair nosings and threshold')
// Simulate a missed turn at high speed, a glancing blow and a retreat.
for(const speed of [30,86,156,211]){
 const [x,z]=locate(21,0),p=new V(x,12,z),a=new V(.587785,0,.809017)
 for(let i=0;i<30;i++)world.move(p,a.clone().multiplyScalar(speed/30))
 const [,side]=hallAxes(p.x,p.z)
 assert.ok(side<16.1&&side>10,'No tunnelling through hall side walls')
 const before=p.clone()
 for(let i=0;i<40;i++)world.move(p,a.clone().multiplyScalar(-.33))
 assert.ok(p.distanceTo(before)>10,'Can back away after collision')
 assert.ok(world.boom(p,before.clone().addScaledVector(a,8))<1,'Camera must retract')
}
console.log('Walk, wall impacts, recovery and camera clearance passed')

import {pilot} from '../src/flight.js'
import {PerspectiveCamera,Group} from '../vendor/three.module.js'
import {interior,zone,routes} from '../src/places.js'
const dummy=()=>({root:new Group(),update(){}})
const camera=new PerspectiveCamera(60,1.6,.18,18000),pilotTest=pilot(camera,dummy(),world,dummy())
const s=pilotTest.state
function simulate(keys,seconds){
 s.keys.clear();for(const key of keys)s.keys.add(key)
 for(let j=0;j<seconds*60;j++)pilotTest.update(1/60,j/60,!!interior(s.p))
}
for(const [path,room] of [[traverse,'Quidditch Pitch'],[library,'Library'],[common,'Gryffindor Common Room'],[classroom,'Defence Classroom'],[study,'Dumbledore’s Office'],[eyrie,'Hogwarts Castle']]){
 pilotTest.guide(path)
 const start=s.p.clone(),target=path.at(-1),time=s.auto.duration
 let t=0,maxJump=0,maxAngle=0
 const previous=new V(),prev=camera.quaternion.clone()
 for(let i=0;s.auto&&i<4000;i++){
  const dt=[.017,.025,.016,.033,.016,.016][i%6]
  pilotTest.update(dt,t,!!interior(s.p))
  if(i){maxJump=Math.max(maxJump,s.p.distanceTo(previous));maxAngle=Math.max(maxAngle,prev.angleTo(camera.quaternion))}
  t+=dt;previous.copy(s.p);prev.copy(camera.quaternion)
 }
 assert.ok(start.distanceTo(s.p)>50&&Math.abs(t-time)<.04)
 assert.ok(s.p.distanceTo(new V(...target))<(s.heavy?.12:.02),"End within one substep of stroke lift")
 if(path!==eyrie)assert.equal(zone(s.p),room)
 assert.ok(maxAngle<.18&&maxJump<4.5,'No camera or rider jumps')
 console.log(zone(s.p),t.toFixed(2)+'s','max camera turn',maxAngle.toFixed(3)+' rad')
}
pilotTest.guide()
simulate([],1)
pilotTest.take()
simulate(['KeyW'],2)
const levelSpeed=s.speed
simulate(['KeyW','ArrowDown'],.81)
assert.ok(s.speed>levelSpeed+15,'dive acceleration')
simulate(['KeyA'],.4)
assert.ok(s.bank>.22&&s.speed>0,'banking and coasting')
simulate([],4)
assert.ok(s.speed<1,'return to hover')
console.log('Variable frame intervals, endpoints, dive, bank and coasting passed')
// A narrow gap at a library desk admits the walker but blocks the broom.
pilotTest.guide(library);pilotTest.take();s.walk=true
s.p.set(752,37.3,730);s.yaw=Math.PI
simulate(['KeyW'],1.8)
assert.ok(s.p.z>738&&s.p.z<744)
assert.equal(pilotTest.walk(),false)
assert.equal(s.walk,true)
simulate(['KeyS'],2.2)
assert.ok(s.p.z<739)
assert.equal(pilotTest.walk(),true)
console.log('Blocked takeoff, retreat and remount passed')
// The look over the shoulder belongs only to the first approach. Control
// returns immediately while the neck and shoulders ease back into position.
pilotTest.guide()
assert.equal(s.glance,1)
simulate([], .34)
assert.ok(s.glance>.98)
pilotTest.take()
simulate(['KeyA'],1/60)
assert.ok(!s.auto&&s.glance>.8&&s.glance<1&&s.bank>0)
simulate([],1)
assert.ok(s.glance<.001)
for(const [, ,route] of routes.slice(1)){
 pilotTest.guide(route)
 assert.equal(s.glance,0)
}
console.log('Opening pose, smooth return and guide selection passed')

// Check the actual game asset, including the transparent pass and both
// expression channels. Regeneration in Blender is not required for tests.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {decodePortrait} from '../src/riderHead.js'
const bytes=gunzipSync(readFileSync(new URL('../assets/harry-head.bin',import.meta.url)))
const {geo:portrait,lake:reflection}=decodePortrait(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
const {position,part,shut,lift}=portrait.attributes
assert.ok(portrait.index.count/3>500000)
assert.equal(portrait.groups.length,2)
assert.equal(portrait.groups[0].count+portrait.groups[1].count,portrait.index.count)
assert.ok(portrait.index.array.every((i,j)=>i<position.count&&part.getX(i)===2&&
  (part.getY(i)===11)===(j>=portrait.groups[1].start)))
assert.ok(shut.array.some(x=>x<-400)&&shut.array.some(x=>x>0))
assert.ok(lift.array.some(x=>x>16)&&lift.array.some(x=>x<-16))
assert.equal(reflection.attributes.position,position)
assert.ok(reflection.index.count<portrait.index.count*.3)
assert.ok(reflection.index.array.every(i=>i<position.count&&part.getY(i)!==11))
console.log('Portrait geometry, glasses, blink and look back passed')

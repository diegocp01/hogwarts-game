import {checkSchool} from './students.mjs'
import {assemble} from '../src/assembly.js'
import {takeParts} from '../src/mesh.js'
import {collision} from '../src/solid.js'
import {hutPoint,hutTrail,inHut} from '../src/hutSite.js'
import {hutRoute,hutApproach,eyrie,traverse,track,entry,library,common,classroom,study} from '../src/path.js'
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
// Walk from the stones to the porch and through both octagons. Keep
// gravity on so that changes to the terrain and step heights are covered.
{
 const p=new V(90,2.9,662),step=new V()
 const waypoints=[...hutTrail.map(([x,z,y])=>[x,y,z]),hutPoint(0,3,0),hutPoint(-14,3,0),hutPoint(-17,3,0)]
 for(const [x,,z] of waypoints){
  const limit=Math.hypot(x-p.x,z-p.z)*15+25
  for(let j=0;j<limit;j++){
   step.set(x-p.x,0,z-p.z).clampLength(0,.081)
   step.y=-.19
   world.move(p,step,true)
  }
  assert.ok(Math.hypot(x-p.x,z-p.z)<.1,'Clear walking path to the hut and through its side door')
 }
 assert.ok(inHut(p))
}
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
for(const [path,room] of [[hutRoute,'Hagrid’s Hut'],[traverse,'Quidditch Pitch'],[library,'Library'],[common,'Gryffindor Common Room'],[classroom,'Defence Classroom'],[study,'Dumbledore’s Office'],[eyrie,'Hogwarts Castle']]){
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
for(const walking of [false,true]){
 pilotTest.guide(hutApproach)
 simulate([],5)
 assert.ok(!s.auto)
 if(walking)assert.ok(pilotTest.walk())
 s.keys.add('KeyW')
 for(let j=0;j<(walking?210:70);j++){
  pilotTest.update(1/60,j/60,!!interior(s.p))
  assert.ok(!world.check(camera.position,.3,0,0,true),'Camera clears the porch')
 }
 assert.ok(inHut(s.p),'Straight ahead enters the hut')
}
console.log('Hut trail, annex, broom, landing and porch clearance passed')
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
import {decodeHippogriff} from '../src/plumage.js'
{
 const raw=gunzipSync(readFileSync(new URL('../assets/hippogriff.bin',import.meta.url)))
 const file=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)
 const bird=decodeHippogriff(file)
 const {position,normal,surface,pigment,uv}=bird.attributes
 assert.throws(()=>decodeHippogriff(file.slice(0,-1)),/Invalid Hippogriff/)
 for(const attribute of [normal,surface,pigment,uv])assert.equal(attribute.count,position.count)
 const joints=new Set(),paint=new Set()
 for(let i=0;i<position.count;i++){
  joints.add(surface.getX(i));paint.add(surface.getY(i))
  const length=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))
  assert.ok(length>.98&&length<1.02)
 }
 assert.deepEqual([...joints].sort(),[0,1,2,3,4,5,6,7])
 assert.ok([0,1,2,4,5,6,7,8,9].every(value=>paint.has(value)))
 for(let i=0;i<bird.index.count;i+=3){
  const a=bird.index.array[i],b=bird.index.array[i+1],c=bird.index.array[i+2]
  assert.equal(surface.getX(a),surface.getX(b))
  assert.equal(surface.getX(a),surface.getX(c))
 }
 bird.computeBoundingBox()
 const {min,max}=bird.boundingBox
 assert.ok(min.x< -12&&min.x> -12.55&&max.x>12&&max.x<12.55)
 assert.ok(min.z> -5.18&&max.z<6.93&&max.y<2.03)
 console.log('Hippogriff joints, feathers, normals and wing span passed')
}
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

// Verify the actual compact geometry used in free flight, sampling each
// attribute at the original indices. No cropped-off lenses or broken blinks.
const packed=gunzipSync(readFileSync(new URL('../assets/harry-flight.bin',import.meta.url)))
const {geo:flightHead,lake:mirror}=decodePortrait(packed.buffer.slice(packed.byteOffset,packed.byteOffset+packed.byteLength))
assert.equal(flightHead.groups[0].count,reflection.index.count)
assert.equal(flightHead.groups[1].count,portrait.groups[1].count)
assert.equal(mirror.index.count,reflection.index.count)
for(const name of Object.keys(portrait.attributes)){
 const before=portrait.attributes[name],after=flightHead.attributes[name],n=before.itemSize
 for(let j=0;j<flightHead.index.count;j+=23){
  const a=j<reflection.index.count?reflection.index.getX(j):portrait.index.getX(portrait.groups[1].start+j-reflection.index.count)
  const b=flightHead.index.getX(j)
  for(let k=0;k<n;k++)assert.equal(before.array[n*a+k],after.array[n*b+k])
 }
}
console.log('Compact flight mesh attributes and lenses passed')

// Use the playable approaches on the complete castle collision grid.
import {nave,impactRuns,pitchAxes} from '../src/path.js'
for(const [approach,path] of impactRuns){
 pilotTest.guide(path);pilotTest.take();s.speed=0
 s.keys.add('KeyW')
 for(let i=0;i<120&&!s.impact;i++)pilotTest.update(1/60,i/60,false)
 if(approach==='centre'){
  assert.equal(s.contacts,0)
  for(const p of [s.p,camera.position])assert.ok(pitchAxes(p.x,p.z)[0]<184)
  continue
 }
 assert.equal(s.impact?.surface,approach==='hoop'?'brass':'stone')
 if(approach==='hoop'){
  assert.ok(s.speed<0&&pitchAxes(s.p.x,s.p.z)[0]>184)
  continue
 }
 const contact=s.p.clone()
 if(approach==='wall'){
  assert.ok(s.speed<0&&s.impact.slip<.01)
  simulate(['KeyW'],.15)
  assert.ok(s.p.clone().sub(contact).dot(s.impact.normal)>1&&s.brace>.5)
 }else{
  assert.ok(s.speed>32&&s.airspeed>s.speed&&s.impact.slip>s.impact.closing)
  simulate(['KeyW'],.15)
  assert.ok(s.p.distanceTo(contact)>6&&Math.abs(s.sway)>.2)
 }
}
console.log('Hall rebound, wall slide, brass rim and open centre passed')
// Sweep a wide chase camera against both side walls and the trusses, then
// let the player fly clear. Measure the camera independently of the rider.
camera.aspect=2.17
for(const dir of [1,-1]){
 pilotTest.guide([nave(21,12),nave(21,12,dir*12)])
 pilotTest.take()
 s.keys.add('KeyW')
 for(let j=0;j<480;j++){
  if(j===80){s.keys.clear();s.keys.add('KeyA')}
  if(j===260){s.keys.clear();s.keys.add('KeyS')}
  pilotTest.update([1/30,.0166,.0167][j%3],j/60,true)
  assert.ok(!world.check(camera.position,.33,0,0,true),'Camera intersects wall')
  assert.equal(world.boom(s.p,camera.position,.27),1,'Wall between camera and rider')
 }
 assert.ok(s.contacts>0)
}
console.log('Wide camera clearance on turn, wall impact and reverse passed')

import {frameBudget,renderBudget} from '../src/frameBudget.js'
import {twill} from '../src/quidditchKit.js'
import {rooms,walkMaps} from '../src/rooms.js'
import {shots} from '../src/roomViews.js'
const tune=frameBudget()
const wool=twill()
assert.equal(wool,twill())
assert.ok(wool.generateMipmaps&&wool.image.data.every(v=>v>0&&v<255),'Filter the yarns without clipping the weave')
const desktop=(density,level)=>renderBudget(1440,900,density,false,level)
assert.deepEqual(desktop(2,0),{output:2,scene:2880*1800})
assert.deepEqual(desktop(1,0),{output:1,scene:2880*1800})
assert.ok(desktop(2,1).scene<desktop(2,0).scene&&desktop(2,2).scene<desktop(2,1).scene)
assert.equal(desktop(2,2).output,2)
assert.ok(desktop(2,2).scene>=2880*1800/3)
assert.ok(renderBudget(390,844,3,true,0).scene<=1100000)
assert.ok(renderBudget(3840,2160,2,false,0).scene<=5600000)
function runBudget(fps,seconds){
 let level
 for(let i=0;i<fps*seconds;i++)level=tune(1/fps)
 return level
}
assert.equal(runBudget(46,2),0)
assert.equal(tune(3),0)
const briefStall=frameBudget()
for(let i=0;i<120;i++)assert.equal(briefStall(i===42?.37:1/60),0)
assert.equal(runBudget(44,2),1)
assert.equal(runBudget(30,3),2)
assert.equal(runBudget(51,12),2)
assert.equal(runBudget(60,11),1)
assert.equal(runBudget(60,11),0)
for(const room of [...rooms,...walkMaps].filter(r=>!r.skip)){
 for(const [local] of shots[room.key]??[]){
  const p=new V(...local).add(new V(...room.origin))
  assert.equal(world.check(p,1.28,-1.1,1.11,true),false,'Obstructed starting position in '+room.title)
  assert(interior(p))
 }
 const chart=gunzipSync(readFileSync(new URL('../assets/rooms/'+room.key+'.bin',import.meta.url)))
 let offset=0
 for(const prefix of room.parts){
  const piece=parts.find(p=>p.name.startsWith(prefix))
  const uv=new Uint16Array(chart.buffer,chart.byteOffset+offset,piece.buffer.length/6)
  offset+=uv.byteLength
  assert.ok(uv.some(x=>x>0))
  for(let i=0;i<piece.index.length;i+=3){
   const f=piece.index
   const mapped=uv[2*f[i]]>0
   assert.equal(uv[2*f[i+1]]>0,mapped)
   assert.equal(uv[2*f[i+2]]>0,mapped)
  }
 }
 assert.equal(offset,chart.byteLength)
}
console.log('45 FPS adaptation, recovery and streamed lightmap bindings passed')

checkSchool(world)

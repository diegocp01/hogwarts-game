// Exercise the same flight model and pitch coordinate system as the browser.
// World collision has a separate sweep in verify.mjs.
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3 as V} from '../vendor/three.module.js'
import {shaft,riderRig,gripZ,upper,lower,balance,coast} from '../src/broom.js'
import {fixture,launch} from '../src/quidditch.js'
import {handHeel} from '../src/ballContact.js'
import {pilot} from '../src/flight.js'
import {field,pitchAxes} from '../src/path.js'
import {snapshot,tape} from '../src/replay.js'

const fixed=1/120
const home=new V(...launch),away=new V(117,100,35)
const idle=fixture(104),threat=fixture(104)
for(let i=0;i<48;i++){
 idle.step(fixed,away,false)
 threat.step(fixed,threat.snitch.clone().addScalar(14),false)
}
assert.ok(threat.snitch.distanceTo(idle.snitch)>2,'A second challenger changes the Snitch path')
const solo=fixture(12,false)
solo.step(fixed,solo.snitch.clone(),false)
assert.equal(solo.winner,-1,'Walking cannot claim a catch')
solo.step(fixed,solo.snitch.clone(),true)
assert.equal(solo.winner,0)

const events=new Set()
function play(seed,fps,throttle){
 const sim=fixture(seed)
 const camera=new PerspectiveCamera(56,1.6,.18,18000),rider={root:new Group(),update(){}}
 const f=pilot(camera,rider,{move(p,d){p.add(d);return false},boom(){return 1}})
 const s=f.state
 f.kickoff([field(...launch),field(69,85)])
 assert.equal(s.first,true)
 assert.equal(s.lock,true)
 s.playing=true
 if(throttle)s.keys.add('KeyW')
 assert.equal(sim.players.length,13)
 const role=r=>sim.players.filter(p=>p.role===r).length
 assert.deepEqual(['keeper','chaser','beater','seeker'].map(role),[2,6,4,1])
 const previous=home.clone(),hero=new V(),step=new V(),film=tape()
 const out=snapshot(),target=new V(),origin=new V(-25,0,365)
 const dt=1/fps
 for(let i=0;i<51*fps&&sim.winner<0;i++){
  s.target=target.set(...field(...sim.snitch))
  s.targetVelocity=new V(...field(...sim.velocity)).sub(origin)
  f.update(dt,i*dt,false)
  const [x,z]=pitchAxes(s.p.x,s.p.z)
  hero.set(x,s.p.y,z)
  const n=Math.ceil(dt/fixed)
  for(let j=1;j<=n;j++)sim.step(dt/n,step.lerpVectors(previous,hero,j/n),true)
  previous.copy(hero)
  target.set(...field(...sim.snitch))
  film.write(sim,i*dt,rider.root,s,target)
  for(const p of sim.players){
   assert.ok(p.p.y>=54&&p.p.y<=117&&Math.hypot(p.p.x/220,p.p.z/81)<1)
   assert.ok(Number.isFinite(p.yaw+p.bank+p.pitch))
  }
 }
 assert.ok(sim.winner>=0,'No stalled match')
 assert.ok(sim.score[sim.winner]>=150)
 for(const [key,value] of Object.entries(sim.stats))if(value>0)events.add(key)
 const score=[...sim.score],time=sim.time
 sim.step(fixed,hero,true)
 assert.deepEqual(sim.score,score)
 assert.equal(sim.time,time)
 assert.ok(time-film.start<=9.1||fps<55)
 film.sample(out,time)
 assert.ok(out.hero.p.distanceTo(rider.root.position)<.001)
 assert.ok(out.players[12].p.distanceTo(sim.rival.p)<.001)
 assert.ok(out.snitch.distanceTo(target)<.001)
 assert.deepEqual(out.score,score)
 if(time>1){
  film.sample(out,time-.55)
  assert.ok(out.score[sim.winner]<150)
  assert.ok(out.snitch.distanceTo(target)>1)
  assert.ok(Math.abs(out.hero.q.length()-1)<.0001)
  out.hero.p.set(0,0,0)
  film.sample(out,time)
  assert.notEqual(out.hero.p.y,0)
 }
 film.clear()
 assert.equal(film.sample(out,0),null)
 return [sim.winner,sim.time,...score]
}
assert.deepEqual(play(104,60,true),play(104,60,true))
assert.equal(play(104,60,true)[0],0)
for(const fps of [30,60,120])assert.equal(play(104,fps,false)[0],1)
for(let i=0;i<10;i++)play(100+i,i%2?60:30,true)
for(const key of ['passes','shots','blocks','steals','deflections','hits'])assert.ok(events.has(key),key)
console.log('House matches passed • two winners, six field events, evasive flight and interpolated replay')

// A broom may touch the saddle, but never run through the pelvis. Reserve
// the largest ferrule radius and check the entire width of the seat.
for(let z=-.39;z<=.41;z+=.005)assert.ok(shaft(z)+.095<-.26)
// Ferrules, grip and brush all lie on the line between the two ends.
for(let i=0;i<=100;i++){
 const t=i/100
 assert.ok(Math.abs(shaft(-3.31+7.07*t)-((1-t)*shaft(-3.31)+t*shaft(3.76)))<1e-8)
}
const solve=riderRig(),one=new V(),two=new V()
let poses=0
function checkRig(p){
 const frames=solve(p)
 for(const side of [-1,1]){
  const b=side<0?2:5
  const wrist=frames[b+2]
  // Both rigid segments must meet their neighbour exactly, even under load.
  for(const [i,length] of [[b,upper],[b+1,lower]]){
   one.set(0,-length,0).applyMatrix4(frames[i])
   const reach=side<0?0:Math.max(p.reach,p.present||0)
   if(i===b+1&&(side<0||p.id%6<4))handHeel(two,wrist,reach,side)
   else two.setFromMatrixPosition(frames[i+1])
   assert.ok(one.distanceTo(two)<1e-6,'Disconnected elbow or wrist')
  }
  if(side<0||p.reach===0&&!p.present&&p.id%6<4){
   const z=gripZ(side)
   one.set(0,shaft(z),z).applyMatrix4(frames[0])
   two.setFromMatrixPosition(wrist)
   assert.ok(one.distanceTo(two)<1e-6,'Glove left the grip')
   one.set(0,shaft(1)-shaft(0),1).transformDirection(frames[0])
   two.set(side,0,0).transformDirection(wrist)
   assert.ok(one.dot(two)>.99999,'Hand misaligned with shaft')
  }
 }
 poses++
}
const test=fixture(104)
for(let i=0;i<3600&&test.winner===-1;i++){
 test.step(fixed,home,false)
 for(const p of test.players)checkRig(p)
}
for(let i=0;i<=100;i++)checkRig({...test.rival,reach:i/100})
for(let i=0;i<=80;i++){
 const p={...test.rival,reach:1,curl:1,draw:i/80,shock:.12*(1-i/80)}
 checkRig(p)
 const frames=solve(p)
 one.set(0,-1,0).transformDirection(frames[6])
 two.set(0,0,-1).transformDirection(frames[7])
 assert.ok(one.dot(two)>.999999,'Rival wrist bent during the catch')
 one.set(0,-1,0).transformDirection(frames[0])
 two.set(0,1,0).transformDirection(frames[7])
 assert.ok(one.dot(two)>.65,'Rival held the Snitch from below')
}
const lean={...fixture(101).rival,yaw:0,v:new V(0,0,-55)}
for(let i=0;i<60;i++)balance(lean,fixed,80,0)
assert.ok(lean.bank<-.8,'Rightward acceleration must bank the broom to the right')
const finish={...lean,p:lean.p.clone()}
coast(finish,lean,0)
assert.ok(finish.p.equals(lean.p)&&finish.bank===lean.bank)
coast(finish,lean,1.34)
assert.ok(finish.p.z<lean.p.z&&Math.abs(finish.bank)<.005)
for(let i=0;i<120;i++)balance(lean,fixed,0,0)
assert.ok(Math.abs(lean.bank)<.002&&Math.abs(lean.sway)<.002,'Roll should settle after a turn')
console.log('Seat clearance, two-link arms, planted grips and banking passed over',poses,'rider poses')

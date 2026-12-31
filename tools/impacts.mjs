import assert from 'node:assert/strict'
import {Vector3 as V,Group,PerspectiveCamera} from '../vendor/three.module.js'
import {resolve} from '../src/impact.js'
import {pilot} from '../src/flight.js'
import {collision} from '../src/solid.js'
import {lakeLevel} from '../src/survey.js'
import {WOOD,HILL,WALL} from '../src/mesh.js'
import {shaft} from '../src/broom.js'

const normal=new V(0,0,1)
for(const material of ['stone','wood','earth','water','brass']){
 for(const approach of [-15,0,2,13,44,100,210])for(const slip of [0,2,30,105]){
  const v=new V(slip,0,-approach),before=v.clone()
  resolve(v,normal,material)
  assert.ok(v.lengthSq()<=before.lengthSq()+1e-8,'No energy added')
  assert.ok(v.z>=0&&v.x>=0&&v.x<=slip,'No penetration or reversed slide')
  if(approach<=0)assert.deepEqual(v,before)
  if(approach===2)assert.equal(v.z,0,'No bounce at resting speed')
  if(slip===105&&approach===13)assert.ok(v.x>98,'A graze preserves travel')
 }
}

function wall(axis,material=WALL){
 const buffer=new Float32Array(48)
 for(const [i,p] of [[-145,-145],[145,-145],[145,145],[-145,145]].entries()){
  p.splice(axis,0,0)
  buffer.set(p,i*12);buffer[i*12+8]=material
 }
 return {buffer,index:[0,1,2,0,2,3],name:'test'}
}
function run(parts,start,end,speed){
 const world=collision(parts),f=pilot(new PerspectiveCamera(60,1.6,.18,18000),{root:new Group(),update(){}},world)
 f.guide([[...start,speed],[...end,speed]]);f.take()
 return f
}
const restarts=[]
for(const rate of [24,30,60,120,144]){
 // A direct hit on the diagonal between two triangles should rebound
 // straight back, even if the tick ends right on the seam.
 const f=run([wall(2)],[0,0,24],[0,0,0],114)
 const s=f.state
 s.keys.add('KeyW');s.keys.add('KeyB')
 let first,peak=0,events=0
 for(let i=0;i<rate*2;i++){
  f.update(1/rate,i/rate,false)
  assert.ok(s.p.z>=3.6&&Math.abs(s.p.x)<1e-5&&Math.abs(s.yaw)<1e-5)
  if(s.impact&&s.impact!==first){
   first=s.impact;events++
   assert.ok(s.speed<0&&first.normal.distanceTo(normal)<.0001)
   assert.ok(Math.abs(first.point.z)<.0001)
  }
  if(first&&first.age<.25)peak=Math.max(peak,s.p.z)
 }
 assert.equal(events,1,'Holding thrust cannot repeatedly fire crash effects')
 assert.ok(peak>6&&Math.abs(s.speed)<.01)
 restarts.push(peak)
 s.keys.clear();s.keys.add('KeyS')
 for(let i=0;i<rate/2;i++)f.update(1/rate,i/rate,false)
 assert.ok(s.p.z>11)
 f.guide()
 assert.equal(s.impact,null)
 assert.equal(s.brace,0)
}
assert.ok(Math.max(...restarts)-Math.min(...restarts)<.25,'Consistent rebound across frame rates')

for(const [id,kind] of [[WOOD,'wood'],[WALL,'stone'],[HILL,'earth']]){
 const f=run([wall(2,id)],[0,0,6],[0,0,-8],75),s=f.state
 for(let i=0;i<10;i++)f.update(1/60,i/60,false)
 assert.equal(s.impact.surface,kind)
 assert.ok(s.brace>.6)
}

// Holding full lift and sidestep against a wall must not add the same
// input twice. The nose pitches up as the broom climbs.
{
 const f=run([wall(2)],[0,0,5],[0,0,0],38),s=f.state
 s.keys.add('KeyW');s.keys.add('Space');s.stick.strafe=1
 for(let i=0;i<120;i++){
  const start=s.p.clone()
  f.update(1/60,i/60,false)
  assert.ok(s.p.y-start.y<=37/60+.001&&s.p.x-start.x<=21/60+.001)
 }
 const tip=new V(0,shaft(-3.08),-3.08).applyAxisAngle(new V(1,0,0),.08).applyAxisAngle(new V(0,1,0),s.yaw)
 assert.ok(s.p.y>50&&s.p.x>25&&s.p.z+tip.z>=.53)
}
{
 const f=run([wall(2),wall(0)],[18,0,18],[0,0,0],116),s=f.state
 s.keys.add('KeyW')
 for(let i=0;i<65;i++){
  f.update(1/30,i/30,false)
  assert.ok(s.p.x>=1.28&&s.p.z>=1.28)
 }
 s.keys.clear();s.keys.add('KeyS')
 const corner=s.p.clone()
 for(let i=0;i<28;i++)f.update(1/30,i/30,false)
 assert.ok(s.p.distanceTo(corner)>12)
}
{
 const f=run([],[0,lakeLevel+8,0],[0,lakeLevel+8,-14],50),s=f.state
 s.keys.add('ShiftLeft')
 for(let i=0;i<30;i++)f.update(1/60,i/60,false)
 assert.equal(s.impact.surface,'water')
 assert.equal(s.impact.point.y,lakeLevel)
 assert.ok(s.p.y>=lakeLevel+2.8)
}
console.log('Impulse, friction, seams, corners, lift, retreat and lake checks passed at 24–144 Hz')

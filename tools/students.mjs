import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {Vector3} from '../vendor/three.module.js'
import {campus} from '../src/campus.js'
import {conversations} from '../src/conversations.js'
import {attention} from '../src/attention.js'

export function checkSchool(world){
 const day=campus(),{people}=day,player=new Vector3(812,58,608)
 assert.equal(people.length,177)
 assert.equal(new Set(people.map(p=>p.name)).size,people.length)
 const chairs=people.filter(p=>p.pose==='walk'&&p.room==='defence')
 const diners=people.filter(p=>p.pose==='eat')
 const previous=people.map(p=>new Vector3().copy(p))
 const schedules=people.map(()=>new Set())
 const seated=new Set(),left=new Set()
 const point=new Vector3()
 // A complete timetable including the seam into tomorrow. At each sample,
 // check that walking pupils have cleared the building and one another.
 for(let i=0;i<1800;i++){
  day.update(i*.1,.1,player)
  for(const p of people){
   schedules[p.id].add(p.period)
   const last=previous[p.id]
   assert(last.distanceTo(p)<.85,'No jumping between activities')
   last.copy(p)
   if(i%5||p.seated)continue
   assert(!world.check(point.set(p.x,p.y+2.6,p.z),.565,-1.1,1.8,true),'Pupil route crossed solid scenery')
   for(const other of people)if(other.id<p.id&&!other.seated){
    assert(last.distanceToSquared(other)>1,'Walkers must leave space at turns')
   }
  }
  for(const p of diners)if(!p.seated&&p.room==='entrance')left.add(p)
  for(const p of chairs)if(p.seated===1&&p.period==='lessons')seated.add(p)
  if(i===890)for(const p of seated)assert(!p.seated,'Leave class after the lesson')
  if(i===1340)for(const p of left)assert(p.seated===1,'Back at the table before supper')
 }
 assert.equal(left.size,4)
 assert.equal(seated.size,2)
 assert(schedules.every(s=>s.size===4),'Each student saw all four periods')
 const passer=people.find(p=>p.pose==='walk'&&p.room==='court')
 player.copy(passer);player.y+=2.7
 day.update(181,.04,player)
 assert.equal(passer.activity,'yield')

 // The common room is close enough to hear a coherent exchange. Subsequent
 // visits recall that conversation. A wall or the map flight silences it.
 const talk=conversations(people)
 const state={p:player.set(644,72,747),speed:0,walk:true}
 talk.update(0,state,()=>false)
 assert.equal(talk.current,null)
 talk.update(.4,state,()=>true)
 const first=talk.current.speaker,line=talk.current.text
 assert.equal(first.room,'common')
 assert(first.speaking&&people[first.partner].listening)
 talk.update(4.9,state,()=>true)
 assert.equal(talk.current.speaker.id,first.partner)
 assert(!first.speaking&&first.listening)
 state.auto=true
 talk.update(5.2,state,()=>true)
 assert.equal(talk.current,null)
 state.auto=false
 talk.update(16,state,()=>true)
 assert.notEqual(talk.current.text,line)
 state.speed=60
 talk.update(16.2,state,()=>true)
 assert.equal(talk.current,null)

 // Staggered visibility checks leave head easing active on intervening
 // frames. Switching from flight guide to manual control clears old sight.
 const pupil={id:0,x:0,y:0,z:0,yaw:0,seated:0,attention:1,turn:0,look:0,delay:0,partner:-1}
 const scene={blocked:false,check(){return this.blocked},occluded(){return this.blocked}}
 const watch=attention([pupil],{update(){}},scene)
 state.p.set(1,9,-9);state.auto=true;state.walk=false
 watch(0,.016,state)
 const glance=pupil.look
 assert(glance>0&&pupil.flyBy>0)
 watch(.016,.016,state)
 assert(pupil.look>glance&&pupil.checked===0)
 const raised=pupil.look
 scene.blocked=true
 state.auto=false
 watch(.032,.016,state)
 assert(pupil.look<raised&&!pupil.visible)
 console.log('177 timetables, walking clearance, class seats, conversations and sightline checks passed')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {assemble}=await import('../src/assembly.js')
 const {takeParts}=await import('../src/mesh.js')
 const {collision}=await import('../src/solid.js')
 assemble()
 checkSchool(collision(takeParts()))
}

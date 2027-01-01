import assert from 'node:assert/strict'
import {BufferAttribute,BufferGeometry,Group,InstancedMesh,Matrix4,PerspectiveCamera,Vector3} from '../vendor/three.module.js'
import {pilot} from '../src/flight.js'
import {shaft} from '../src/broom.js'
import {robeClearance} from '../src/flightClearance.js'
import {collision} from '../src/solid.js'

// Two triangles in the castle's vertex format, with controllable axes so
// sensor positions can be checked independently of the collision solver.
function plane(axis,value=0){
 const buffer=new Float32Array(48)
 for(const [i,corner] of [[-140,-140],[140,-140],[140,140],[-140,140]].entries()){
  corner.splice(axis,0,value)
  buffer.set(corner,12*i)
 }
 return {buffer,index:[0,1,2,0,2,3],name:'Test stone'}
}
const dummy=()=>({root:new Group(),update(){}})
function setup(world){
 const rider=dummy(),camera=new PerspectiveCamera(65,1.7,.18,18000)
 const f=pilot(camera,rider,world,dummy())
 f.guide([[0,0,0,10],[0,0,-10,10]])
 f.take()
 const s=f.state
 let t=0
 function step(){
  const dt=[1/24,.016,.033,.05][Math.round(t*100)%4]
  t+=dt
  f.update(dt,t,false)
 }
 return {s,f,step,body:rider.root}
}

// Rays crossing cell boundaries in either direction must stop at a wall,
// while rays on the same side and rays ending before the wall stay clear.
for(const axis of [0,1,2]){
 const world=collision([plane(axis,8)])
 const a=new Vector3(-24,-24,-24),b=a.clone().setComponent(axis,27)
 assert.equal(world.occluded(a,b),true)
 assert.equal(world.occluded(b,a),true)
 assert.equal(world.occluded(a,a),false)
 assert.equal(world.occluded(a,b.clone().setComponent(axis,7.99)),false)
 assert.equal(world.occluded(a,new Vector3(24,24,24)),true)
 assert.equal(world.occluded(a,new Vector3(24,24,24).setComponent(axis,4)),false)
}

// The trunk and visible foliage share the same instance transform. Only
// the trunk should block travel. Back out and steer around it.
{
 const geometry=new BufferGeometry(),positions=[],indices=[]
 for(let i=0;i<=6;i++){
  const u=i*Math.PI/3,x=Math.cos(u),z=Math.sin(u),j=2*i
  positions.push(x,-1,z,x,1,z)
  if(i)indices.push(j-2,j-1,j,j,j-1,j+1)
 }
 geometry.setAttribute('position',new BufferAttribute(new Float32Array(positions),3))
 geometry.setIndex(indices)
 const pine=new InstancedMesh(geometry,undefined,1)
 pine.userData.forest=true
 pine.setMatrixAt(0,new Matrix4().makeScale(.65,20,.65).setPosition(0,0,-20))
 const world=collision([],[pine]),{s,step}=setup(world)
 assert.equal(world.count,12)
 s.keys.add('KeyW')
 for(let i=0;i<35;i++)step()
 assert.ok(s.contacts&&s.p.z> -16.5&&s.p.z< -14)
 s.keys.clear();s.keys.add('KeyS')
 for(let i=0;i<19;i++)step()
 assert.ok(s.p.z> -8)
 s.keys.clear();s.keys.add('KeyA')
 for(let i=0;i<12;i++)step()
 s.keys.clear();s.keys.add('KeyW')
 for(let i=0;i<60;i++)step()
 assert.ok(s.p.z< -21&&s.p.x< -5)
}

const tip=new Vector3()
for(const heavy of [false,true])for(const side of [-1,1])for(const axis of [0,1,2]){
 const world=collision([plane(axis)])
 const {s,step,body}=setup(world)
 s.p.setComponent(axis,24*side)
 s.heavy=heavy
 if(axis===0)s.yaw=side*Math.PI/2
 const sign=axis===2?side:1
 if(axis===1)s.keys.add(side>0?'ShiftLeft':'Space')
 else{
  s.speed=sign*172
  s.keys.add(sign>0?'KeyW':'KeyS')
  s.keys.add('KeyB')
 }
 for(let frame=0;frame<126;frame++){
  if(frame===56){
   s.keys.clear()
   s.keys.add('KeyA')
   if(axis===1)s.keys.add(side>0?'ArrowDown':'ArrowUp')
  }
  if(frame===98)s.keys.clear()
  step()
  if(!heavy&&axis===2&&frame===55)assert.ok(Math.abs(s.speed)<.01,'Stopped broom has no forward speed')
  const clear=(x,y,z)=>{
   tip.set(x,y,z).applyQuaternion(body.quaternion).add(body.position)
   assert.ok(side*tip.getComponent(axis)>0,'End of rig crossed the wall')
  }
  if(heavy){
   clear(0,.24,-4.81)
   clear(0,-3.04,6.1)
   for(const k of [-1,1]){
    clear(k*.75,-4.4,3.45)
    clear(k*.65,-4.36,-2.43)
    clear(k*2.22,-.53,6.54)
   }
  }else{
   clear(0,shaft(-3.21),-3.34)
   clear(0,shaft(3.76),3.76)
   for(const k of [-1,1])clear(.39*k,shaft(2.88),2.88)
  }
 }
 assert.ok(s.contacts>0,'Impact registered')
}

// A 4.4 unit-wide slot admits a standing person but a crosswise broom
// cannot fit. Turning to face the passage makes takeoff possible again.
{
 const {s,f,step}=setup(collision([plane(0,-2.2),plane(0,2.2)]))
 s.walk=true;s.yaw=Math.PI/2
 assert.equal(f.walk(),false)
 s.yaw=0
 assert.equal(f.walk(),true)
 s.keys.add('KeyA')
 for(let i=0;i<65;i++)step()
 s.keys.clear();s.keys.add('KeyS')
 for(let i=0;i<40;i++)step()
 assert.ok(Math.abs(s.p.z)>5,'Can back out after a blocked turn')
}

// A glancing approach requires folding before contact. Verify the wing
// reopens progressively as the rider moves back into the clear.
{
 const {s,f,step}=setup(collision([plane(0)]))
 s.p.x=22
 assert.ok(f.ride())
 for(let i=0;i<70;i++)step()
 assert.ok(s.fold<.03)
 s.stick.strafe=-1
 for(let i=0;i<45;i++){
  step()
  if(s.p.x<6)assert.ok(s.fold>.7)
 }
 assert.ok(s.fold>.85&&s.p.x>2.5)
 s.stick.strafe=1
 for(let i=0;i<110;i++)step()
 assert.ok(s.fold<.03)
}

// Exercise the same skirt lattice as the live rider. Side pleats touching
// stone should gather while the far side remains free to trail in the wind.
{
 const world=collision([plane(0)]),root=new Group(),w=56,h=48
 const drape=robeClearance(w,h)
 const attr=new BufferAttribute(new Float32Array((w+1)*(h+1)*3),3)
 function reset(){
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const b=Math.max(0,(j-16)/32)
   attr.setXYZ(j*(w+1)+i,(i/w*2-1)*(.45+1.41*b),.36-b,b*2.4)
  }
  drape(world,root,attr,.016)
 }
 root.position.x=1.3
 reset()
 for(let i=0;i<attr.count;i++)assert.ok(root.position.x+attr.getX(i)>0)
 assert.ok(attr.getX(attr.count-1)>1.85)
 root.position.x=12
 reset()
 const hem=h*(w+1)
 assert.ok(attr.getX(hem)>-1.82,'Pleats relax over time')
 for(let i=0;i<60;i++)reset()
 assert.ok(attr.getX(hem)<-1.85)
}
console.log('Broom, robe, mount, wing recovery and tight turns passed')

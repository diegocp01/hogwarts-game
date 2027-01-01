import {Vector3 as V,MathUtils as M} from '../vendor/three.module.js'
import {eyrie,traverse,track} from './path.js'
import {interior} from './places.js'
import {flightClearance} from './flightClearance.js'
import {impacts} from './impact.js'
import {lakeLevel} from './survey.js'
const {sin,cos,atan2,max,min,abs}=Math
const ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-dt*k))
const diff=(a,b)=>atan2(sin(b-a),cos(b-a))
const retained=(input,speed)=>M.clamp(speed,min(0,input),max(0,input))
function forward(yaw,pitch,out){
 return out.set(-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch))
}
export function pilot(camera,rider,world,mount){
 const clearance=flightClearance()
 const p=new V(),dir=new V(),v=new V(),eye=new V(),arm=new V(),previous=new V(),look=new V()
 const keys=new Set(),stick={x:0,y:0,thrust:0,strafe:0},state={p,keys,stick,speed:0,reach:0,bank:0,pitch:0,yaw:0,walk:false,heavy:false,beat:false,phase:0,glide:0,fold:0,contacts:0,auto:null,clock:0}
 let tilt=0,steer=0,vert=0,slide=0,yaw=0,pitch=0,roll=0,boom=1,zoom=1,sweep=0,bias=0,follow=1,match=0,mountRatio=0,walkRatio=0,eyeLift=1,groundRush=0
 const impact=impacts(state),step=new V()
 const bodyPitch=()=>state.pitch*.76+M.clamp(vert*.003,-.08,.08)
 const hull=(heavy=state.heavy)=>clearance.hull(heavy,state.yaw,bodyPitch(),state.bank)
 function guide(nodes=traverse){
  impact.reset()
  state.landing?.cancel()
  const path=track(nodes)
  state.auto=path;state.braking=false;state.reach=state.curl=state.shock=state.draw=0;state.clock=0;state.walk=false;state.heavy=nodes===eyrie;state.first=false;state.lock=false;state.fold=0;state.phase=0;state.glide=0;state.contacts=0;mountRatio=+state.heavy;walkRatio=0
  path.at(0,p);path.at(.1,v).sub(p).normalize()
  yaw=state.yaw=atan2(-v.x,-v.z);pitch=state.pitch=Math.asin(v.y)
  sweep=nodes===eyrie?.505:nodes[0][0]===1730?1:0;bias=sweep;state.glance=+(sweep===1);follow=1;state.speed=nodes[0][3];tilt=steer=vert=slide=state.bank=roll=0;boom=zoom=eyeLift=1;groundRush=0
  state.airspeed=abs(state.speed)
  keys.clear()
 }
 function kickoff(nodes){
  guide(nodes)
  bias=sweep=follow=0
  state.speed=state.airspeed=0;state.auto=null;state.first=true;state.lock=true
 }
 function take(){state.auto=null}
 function ride(){
  if(state.landing?.moving)return false
  if(state.heavy){
   if(world.hullContact?.(p,hull(false)))return false
   state.heavy=false;return true
  }
  if(!mount||interior(p)||p.y<lakeLevel+6||world.check(p,2.55,-3.2,1.5,true)||world.hullContact?.(p,hull(true)))return false
  state.walk=false;state.heavy=true;state.phase=0;state.fold=1;state.glide=0
  return true
 }
 function walk(){
  if(state.landing?.moving)return false
  if(!state.walk){
   const land=p.clone(),down=new V(0,-.37,0)
   for(let i=0;i<45;i++){
    if(world.move(land,down,true)){
     if(land.y>lakeLevel+3&&Math.hypot(land.x-p.x,land.z-p.z)<.85){
      impact.reset()
      state.walk=true;state.heavy=false;state.speed=vert=slide=0;return true
     }
     break
    }
   }
   return false
  }
  // A standing rider fits beside shelves that are too close for takeoff.
  if(world.check(p,1.28,-1.1,1.11,true)||world.hullContact?.(p,hull(false)))return false
  state.walk=false;vert=6
  return true
 }
 function wheel(d){zoom=M.clamp(zoom*Math.exp(d*.0013),.58,3.2)}
 function go(dt,room,t){
  previous.copy(p)
  const auto=state.auto
  if(state.heavy){
   // A brief pressure pulse leads the lowest wing position. The impulse is
   // balanced over one cycle so a hovering mount never gains height by itself.
   const rate=1.09+.22*M.smoothstep(vert,0,18)+.09*(1-M.smoothstep(state.speed,0,48))
   const old=state.phase
   state.phase=(old+dt*rate*2*Math.PI)%(2*Math.PI)
   const speed=M.smoothstep(state.speed,34,70)
   const glide=speed*M.clamp(.37-.94*state.pitch+.29*sin(t*.91)-vert*.027,0,1)
   state.glide=ease(state.glide,glide,3.8,dt)
   state.wingGain=(1-state.glide)*(1-.62*state.fold)
   if(state.phase>=.52&&old<.52)state.beat=state.wingGain>.11
  }
  follow=ease(follow,+!!auto,6,dt)
  bias=ease(bias,auto?sweep*(1-M.smoothstep(state.clock,0,5)):0,4,dt)
  const glance=auto&&sweep===1?1-M.smoothstep(state.clock,.46,1.53):0
  state.glance=ease(state.glance,glance,8,dt)
  if(auto){
   state.clock+=dt
   const t=state.clock
   auto.at(t,v).sub(p)
   world.move(p,v,false,state.heavy,hull())
   state.speed=p.distanceTo(previous)/dt
   auto.at(t+.19,dir).sub(auto.at(t-.09,v)).normalize()
   const y=abs(dir.y)>.973?state.yaw:atan2(-dir.x,-dir.z)
   const spin=M.clamp(diff(state.yaw,y),-dt*1.72,dt*1.72)
   steer=ease(steer,spin/dt,6,dt)
   state.yaw+=spin;state.pitch=Math.asin(dir.y)
   if(t>=auto.duration||p.distanceTo(auto.at(t,v))>1.6){state.speed=0;take()}
  }else if(state.walk&&state.landing?.advance(dt)){
   state.speed=state.landing.step||0
   steer=tilt=vert=slide=state.pitch=0
  }else{
   const prevYaw=state.yaw,prevPitch=state.pitch,prevVert=vert
   if(!state.walk)impact.advance(dt)
   const pressed=(...arr)=>+arr.some(key=>keys.has(key))
   let turn=M.clamp(pressed('KeyA','ArrowLeft')-pressed('KeyD','ArrowRight')-stick.x,-1,1)
   const lift=M.clamp(pressed('KeyE','Space','Rise')-pressed('KeyQ','ShiftLeft','ShiftRight','Drop'),-1,1)
   let angle=M.clamp(pressed('ArrowUp')-pressed('ArrowDown')-stick.y,-1,1)
   if(state.braking&&!pressed('KeyW','Fwd'))state.braking=false
   const drive=state.braking?0:M.clamp(pressed('KeyW','Fwd')-pressed('KeyS','Back')+stick.thrust,-1,1)
   const walk=state.walk,heavy=state.heavy,fast=pressed('KeyB','Boost')
   const assist=state.target&&state.lock&&!walk
   let error=0,closing=0
   if(assist){
    dir.subVectors(state.target,p)
    const range=dir.length()
    if(state.targetVelocity){
     closing=state.targetVelocity.dot(dir)/Math.max(.1,range)
     dir.addScaledVector(state.targetVelocity,min(.21,range*.006))
    }
    const aim=atan2(-dir.x,-dir.z)
    error=diff(state.yaw,aim)
    angle=M.clamp(angle+atan2(dir.y,Math.hypot(dir.x,dir.z))*1.06,-1,1)
    turn=M.clamp(turn+error*2.25,-1,1)
   }
   const k=heavy?3.1:walk?14:assist?13:16
   steer=ease(steer,turn*(walk?2.6:heavy?1.04:assist?3.14:room?1.91:1.55),k,dt)
   state.yaw+=steer*dt
   tilt=ease(tilt,angle*1.04,k*.77,dt)
   state.pitch=ease(state.pitch,tilt,assist?11:walk||heavy?5.4:10.8,dt)
   const cruise=walk?12:room?20:heavy?63:78
   const lockSpeed=assist?M.clamp(dir.length()*.8+closing+23,43,82)*(1-.77*M.smoothstep(abs(error),.36,1.84)):cruise
   forward(state.yaw,walk?0:state.pitch,dir)
   // As the rider folds over the grips, ease off only the thrust aimed
   // back into the obstacle. Turning away or reversing works immediately.
   const hit=state.impact
   const pressure=hit&&hit.age<.38?M.smoothstep(hit.closing,15,64)*(1-M.smoothstep(hit.age,.09,.38)):0
   const throttle=pressure?drive*(1-pressure*M.smoothstep(-Math.sign(drive)*dir.dot(hit.normal),.4,.93)):drive
   const target=throttle*lockSpeed*(drive<0?.48:fast?(state.playing?1.17:1.58):1)
   const slowing=throttle*state.speed<0
   const accel=state.braking?5.9:slowing?5.3:walk?9:room?4:heavy?1.04:assist&&drive?3.3:drive?1.65+1.7*(1-M.smoothstep(abs(state.speed),0,46)):1.34
   const gravity=walk?0:-sin(state.pitch)*min(1,max(0,state.speed*.09))*(heavy?57:71)
   state.speed=ease(state.speed,target+gravity/accel,accel,dt)
   if(!drive&&abs(state.speed)<.08)state.speed=0
   vert=ease(vert,lift*(room?14:heavy?25:37),k,dt)
   slide=ease(slide,stick.strafe*(room?11:21),k,dt)
   v.copy(dir).multiplyScalar(state.speed)
   v.x+=cos(state.yaw)*slide;v.z-=sin(state.yaw)*slide
   v.y+=walk?-18:vert
   const push=heavy?-cos(state.phase)*state.wingGain:0
   if(push){v.y+=push*3.54;v.addScaledVector(dir,push*1.54)}
   if(!walk)v.add(impact.drift)
   step.copy(v).multiplyScalar(dt)
   const shape=walk?null:hull()
   const blocked=world.move(p,step,walk,heavy,shape,walk?null:impact.contact)
   if(blocked){
    state.contacts++
    // A narrow passage can fit the current attitude but not the proposed
    // turn. Keep the previous clear attitude until the rider backs out.
    if(shape&&world.hullContact?.(p,shape)){
     p.copy(previous)
     state.yaw=prevYaw;state.pitch=prevPitch;vert=prevVert
     forward(state.yaw,state.pitch,dir)
    }
   }
   if(!walk){
    const hitSurface=blocked&&impact.respond(v,dir)
    // Speedometer and wind follow the whole velocity, including sideways
    // travel. Only the signed component along the broom drives the throttle.
    state.airspeed=v.length()
    if(hitSurface){
     // The wing pulse is added afresh each step. Preserve the remaining
     // control velocities so holding lift against a wall can't stack it
     // on top of the same momentum in the next step.
     if(push){v.y-=push*3.54;v.addScaledVector(dir,-push*1.54)}
     vert=retained(vert,v.y)
     slide=retained(slide,v.x*cos(state.yaw)-v.z*sin(state.yaw))
     v.y-=vert;v.x-=slide*cos(state.yaw);v.z+=slide*sin(state.yaw)
     state.speed=v.dot(dir)
     // Off-axis momentum keeps moving in world space through a turn.
     impact.drift.copy(v).addScaledVector(dir,-state.speed)
    }
   }
  }
  if(auto||state.walk)state.airspeed=abs(state.speed)
  const amount=state.walk?.035:state.heavy?.4:.65
  state.bank=ease(state.bank,M.clamp(steer*.68,-1,1)*amount*min(1,.28+abs(state.speed)/37),auto||state.heavy?5.8:10.4,dt)
  yaw+=diff(yaw,state.yaw)*(1-Math.exp(-dt*(state.walk?15:state.first?13:auto||state.heavy?7.1:10.3)))
  pitch=ease(pitch,state.pitch,state.first?12:6,dt);roll=ease(roll,state.bank*.155,3.9,dt)
 }
 function update(dt,t,room){
  const count=Math.ceil(dt*100)
  state.beat=false
  for(let i=0;i<count;i++)go(dt/count,room,t)
  const {speed,bank,walk,heavy}=state
  const rush=M.smoothstep(state.airspeed,8,125)
  match=ease(match,+!!state.target,4.8,dt)
  mountRatio=ease(mountRatio,+heavy,4.6,dt)
  walkRatio=ease(walkRatio,+(walk&&!state.first),7.8,dt)
  const bob=heavy?-.133*sin(state.phase)*state.wingGain:walk?0:.078*sin(t*3.65)+.041*sin(t*5.14)
  const body=rider.root
  body.position.copy(p);body.position.y+=bob
  body.rotation.set(walk?0:bodyPitch(),state.yaw,bank,'YXZ')
  if(heavy&&world.obstructed)clearance.wings(world,body.position,body.quaternion,state,dt)
  rider.update(t,dt,state,world)
  if(mount&&heavy){
   mount.root.position.copy(body.position);mount.root.quaternion.copy(body.quaternion)
   mount.update(t,dt,state)
  }
  // A spring follows yaw/pitch independently from the body. Retract immediately
  // on obstruction, then damp the return so a pillar never flips the camera.
  const portrait=1-M.smoothstep(camera.aspect,.5,.91)
  // A slightly closer over-shoulder view eases out into the normal boom.
  const close=sweep===1?bias*(1-.84*portrait):0
  // Let the chase arm coast forward on a hard stop and extend once,
  // without adding noise to the camera or bypassing the clearance tests.
  const age=state.impact?.age
  const compression=age<.75?state.impact.strength*max(0,state.impact.forward)*age*43*Math.exp(-8*age):0
  const distance=state.first?0:(walk?10.35:12.6+rush*1.1-1.89*close-compression+mountRatio*(10.6+22*portrait))*zoom
  eye.copy(p);eye.y+=walk?1.8:1.04+match*1.28+mountRatio*1.4
  const liftLimit=world.boom(p,eye)
  eyeLift=min(liftLimit,ease(eyeLift,liftLimit,6,dt))
  eye.lerpVectors(p,eye,eyeLift)
  const aimed=pitch*(state.first?1:.86-.22*follow)
  const az=yaw+bias*(.099+.442*min(1,camera.aspect*.69)*(1-portrait*(.285+.455*mountRatio)))
  forward(az,aimed-(walk?.144:.132+match*.074-.053*close),dir)
  arm.copy(eye).addScaledVector(dir,-distance)
  // Keep a collision margin for the corners of the near plane on wide
  // phones. Ease extension independently of the height of the eye.
  const radius=max(.49,camera.near*Math.hypot(1,Math.tan(camera.fov*Math.PI/360)*Math.hypot(1,camera.aspect))+.13)
  const limit=distance?world.boom(eye,arm,radius):1
  boom=min(limit,ease(boom,limit,5,dt))
  camera.position.lerpVectors(eye,arm,boom)
  // A ledge can cut across the diagonal even if both legs are clear.
  const clear=world.boom(p,camera.position,radius)
  if(clear<1){camera.position.lerpVectors(p,camera.position,clear);boom*=clear}
  body.visible=boom*distance>(heavy?6.9:4.25)
  if(mount)mount.root.visible=heavy&&body.visible
  const lookAngle=state.first?aimed-.037:aimed+.006-match*.054+follow*.049-mountRatio*.122-portrait*(.122-.061*mountRatio)-walkRatio*(.117-.091*portrait)
  forward(yaw+bias*.099,lookAngle,look)
  camera.lookAt(look.add(camera.position));camera.rotateZ(roll)
  // Peripheral motion grows at low clearance. Suppress sudden changes
  // over roof edges, and preserve authored camera paths and match aim.
  const gap=p.y-max(lakeLevel,world.ground?.(p.x,p.z)??lakeLevel)
  const low=room||state.auto||state.playing||walk||heavy||gap<0?0:1-M.smoothstep(gap,5,37)
  groundRush=ease(groundRush,low*M.smoothstep(speed,25,99),3.5,dt)
  camera.fov=ease(camera.fov,(camera.aspect<.83?73:56)+rush*7+(room?7:0)+groundRush*7,4,dt)
  camera.updateProjectionMatrix()
 }
 guide()
 return {state,guide,kickoff,update,take,wheel,walk,ride}
}

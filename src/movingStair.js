// Each medallion sits a few paces inside the doorway. Borrow the corridor's
// centreline both for placement and to face the player down the exit path.
import * as T from '../vendor/three.module.js'
import {links} from './apertures.js'
import {hallAxes,locate} from './survey.js'
const {abs,hypot,atan2,PI,sin,cos,min,max}=Math
const V=T.Vector3
function stop(name,index,inset,climb){
 const [x,z,X,Z,,y]=links[index]
 const u=inset/hypot(X-x,Z-z)
 return {name,point:new V(x+(X-x)*u,y+.056,z+(Z-z)*u),yaw:atan2(x-X,z-Z),climb}
}
export const landings=[
 {name:'Great Hall',point:new V(838,3.44,733),yaw:atan2(-14,-11.9)},
 stop('Library',0,5.7,10.08),stop('Defence',2,4.8,3.7),
 stop('Gryffindor',1,5.7,10.08),stop('Office',3,4.8,3.7)
]
const sole=2.691
function pathToWell({point,climb}){
 if(!climb)return [point]
 const y=point.y+climb
 // Clear the banisters over the western doorways before entering the shaft.
 const middle=climb>5?733:point.z+(733-point.z)*.13
 return [point,new V(point.x,y,middle),new V(838,y,733)]
}
function journey(from,to){
 const path=[...pathToWell(from),...pathToWell(to).reverse()]
 const samples=[path[0]],times=[0]
 const add=p=>{
  const a=samples.at(-1)
  const d=p.distanceTo(a)
  if(d<.0001)return
  // Ease into the long vertical runs. Every turn and horizontal crossing
  // is approached at the same speed, regardless of the previous floor.
  const steps=abs(a.y-p.y)>6?Math.ceil(d):1
  for(let i=1;i<=steps;i++){
   const dist=min(i-.5,steps-i+.5)*d/steps
   const v=steps===1?13:13+24*sin(min(1,dist/24)*PI*.5)**2
   times.push(times.at(-1)+d/(steps*v))
   samples.push(i===steps?p:a.clone().lerp(p,i/steps))
  }
 }
 for(let i=1;i<path.length-1;i++){
  const a=path[i-1],b=path[i],c=path[i+1]
  const ab=a.distanceTo(b),bc=b.distanceTo(c)
  const r=min(3.6,.42*ab,.42*bc)
  const u=b.clone().lerp(a,r/ab),v=b.clone().lerp(c,r/bc)
  add(u)
  // A quadratic fillet rounds each corner inside the clear part of the
  // tower. Unconstrained splines can swing through the arch over the door.
  for(let j=1;j<=18;j++){
   const t=j/18
   add(u.clone().multiplyScalar((1-t)**2).addScaledVector(b,2*t*(1-t)).addScaledVector(v,t*t))
  }
 }
 add(path.at(-1))
 const cruise=times.at(-1),ramp=min(.54,cruise*.32),duration=cruise+ramp
 const ease=u=>u*u*u*(1-.5*u)
 let i=1
 function at(t,out){
  const time=t<ramp?ramp*ease(t/ramp):t>cruise?cruise-ramp*ease((duration-t)/ramp):t-ramp*.5
  while(i>1&&times[i-1]>time)i--
  while(i+1<times.length&&times[i]<time)i++
  return out.lerpVectors(samples[i-1],samples[i],(time-times[i-1])/(times[i]-times[i-1]))
 }
 return {duration,at}
}

// The pilot advances the platform at its usual small collision substeps.
// Boarding uses the same floor and walking capsule as a manual approach.
export function carriage(s,world){
 let ride=null,elapsed=0,boarding=false,reverse=false
 const v=new V(),target=new V()
 const car={
  step:0,from:null,to:null,
  get moving(){return !!ride},
  get progress(){return ride?elapsed/ride.duration:0},
  nearby(radius=3.6){
   if(!s.walk||s.auto||s.heavy||s.playing||ride)return null
   for(const stop of landings){
    const {point:p,yaw}=stop
    if(abs(s.p.y-p.y-sole)>.48)continue
    const x=s.p.x-p.x,z=s.p.z-p.z
    if(hypot(x,z)<radius)return stop
    // Include the few paces between the medallion and guardrail. A player
    // who holds Walk all the way to the end can still travel back.
    const beyond=x*sin(yaw)+z*cos(yaw)
    if(beyond>0&&beyond<5.8&&abs(x*cos(yaw)-z*sin(yaw))<3.84)return stop
   }
   return null
  },
  depart(index){
   const from=car.nearby(),to=landings[index]
   if(!from||!to||to===from)return false
   car.from=from;car.to=to
   ride=journey(from,to)
   elapsed=car.step=0
   boarding=true;reverse=false
   return true
  },
  cancel(){ride=null;car.from=car.to=null;car.step=0},
  advance(dt){
   if(!ride)return false
   if(boarding){
    v.subVectors(car.from.point,s.p).setY(0)
    if(v.length()>.012){
     car.step=min(6,v.length()/dt)
     v.clampLength(0,car.step*dt)
     v.y=-dt*18
     const x=s.p.x,z=s.p.z
     world.move(s.p,v,true)
     if(hypot(s.p.x-x,s.p.z-z)<.0001)car.cancel()
     return true
    }
    boarding=false
    car.step=0
   }
   const t=reverse?max(0,elapsed-dt):min(ride.duration,elapsed+dt)
   ride.at(t,target)
   target.y+=sole
   if(world.check(target,.928,-1.76,1.56,true)){
    // A changed doorway must never strand a passenger inside the wall.
    if(reverse){car.cancel();return true}
    reverse=true
    car.to=car.from
    return true
   }
   elapsed=t
   const dx=target.x-s.p.x,dz=target.z-s.p.z
   s.p.copy(target)
   const swivel=(reverse?elapsed:ride.duration-elapsed)<1.5||abs(dx)+abs(dz)<.0001
   const angle=(swivel?car.to.yaw:atan2(-dx,-dz))-s.yaw
   const error=atan2(sin(angle),cos(angle))
   s.yaw+=T.MathUtils.clamp(error*(1-Math.exp(-dt*8)),-dt*2.52,dt*2.52)
   if(reverse?elapsed<=0:elapsed>=ride.duration)ride=null
   return true
  }
 }
 return car
}

// A compass rose made from inlaid wedges, chased bands and a dark stone
// step. Each stop shares one geometry, including the rotating underside.
function compass(scene){
 const pos=[],tint=[]
 const dark=0x35313b,brass=0xca8d45,bevel=0x824525,gold=0xffdf8e
 function point(a,r,y){return [r*sin(a),y,-r*cos(a)]}
 function tri(a,b,c,color){
  pos.push(...a,...b,...c)
  const tone=new T.Color(color)
  for(let i=0;i<3;i++)tint.push(tone.r,tone.g,tone.b)
 }
 function band(r,y,R,Y,color){
  for(let j=0;j<72;j++){
   const a=PI*j/36,b=a+PI/36
   const h=point(a,r,y),k=point(b,r,y),l=point(b,R,Y),m=point(a,R,Y)
   if(r>0)tri(h,k,l,color)
   tri(l,m,h,color)
  }
 }
 band(0,.036,2.05,.036,0x524858)
 band(.68,.046,.72,.046,bevel)
 band(1.33,.046,1.36,.046,brass)
 band(1.86,.052,1.91,.052,brass)
 band(2.02,.054,2.13,.054,gold)
 band(2.13,.054,2.2,0,brass)
 band(2.2,0,2,-.16,bevel)
 band(2,-.16,1.83,-.31,dark)
 band(1.83,-.31,1.68,-.36,brass)
 band(0,-.36,1.68,-.36,dark)
 for(let j=0;j<16;j++){
  const a=j*PI/8,L=j%2?1.12:j%4?1.47:1.78
  const tip=point(a,L,.055),root=point(a,.31,.069)
  for(const k of [-1,1]){
   const edge=point(a+k*PI/16,.62,.057)
   tri(root,tip,edge,k<0?brass:gold)
   const A=point(a,1.61,.048),B=point(a,1.83,.048)
   tri(A,B,point(a+k*.040,1.73,.048),k<0?gold:bevel)
  }
 }
 band(0,.096,.32,.073,brass)
 band(.25,.081,.36,.081,gold)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 const metal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 const discs=landings.map(stop=>{
  const mesh=new T.Mesh(geo,metal)
  mesh.name='Compass · '+stop.name
  mesh.position.copy(stop.point)
  mesh.rotation.y=stop.yaw
  scene.add(mesh)
  return mesh
 })
 const car=discs[0].clone()
 car.name='Moving landing'
 scene.add(car)
 return (s,ride,show)=>{
  for(let i=0;i<discs.length;i++){
   discs[i].visible=show&&s.p.distanceToSquared(landings[i].point)<85**2
  }
  car.visible=show&&ride.moving&&ride.progress>0
  if(car.visible){
   car.position.copy(s.p);car.position.y-=sole
   car.rotation.y=ride.progress*PI*2
   // The medallion stays behind when the moving stair lifts away.
   for(const disc of discs)if(disc.position.distanceToSquared(car.position)<.12)disc.visible=false
  }
 }
}
const sideArch=locate(69.85,-16)
function direction(s,x,z){
 const relative=s.yaw-atan2(s.p.x-x,s.p.z-z)
 return '↑↗→↘↓↙←↖'[(Math.round(relative*4/PI)%8+8)%8]
}
function hint(s,car){
 if(car.moving)return 'Moving landing  ·  '+car.to.name
 if(s.playing||s.auto)return ''
 const {x,y,z}=s.p
 if(x<610||x>903||z<570||z>818)return ''
 if(!s.walk){
  if(y<18&&y>6&&abs(s.speed)<1&&hypot(x-838,z-733)<3.6)return 'Land here to reach the upper rooms'
  return ''
 }
 if(y<8&&y>5){
  const [u,v]=hallAxes(x,z)
  if(u>62&&u<83&&abs(v)<15.9)return direction(s,...sideArch)+'  Grand Staircase  ·  Take the side arch'
  if(u>63&&u<76&&v< -15.9&&v> -58){
   const forward=direction(s,838,733)
   if('↑↗↖'.includes(forward))return forward+'  Follow the carpet to the brass compass'
  }
 }
 const close=car.nearby(21)
 if(close){
  const forward=direction(s,close.point.x,close.point.z)
  if('↑↗↖←→'.includes(forward))return forward+'  Step on the compass to change floors'
 }
 return ''
}
export function movingStair(scene,flight,world){
 const s=flight.state
 const car=s.landing=carriage(s,world),draw=compass(scene)
 const hud=document.querySelector('#hud')
 const menu=document.createElement('section')
 menu.id='landing';menu.hidden=true
 menu.setAttribute('aria-label','Moving landing')
 const title=document.createElement('div')
 title.setAttribute('role','status')
 menu.append(title)
 const choices=document.createElement('div')
 menu.append(choices)
 const buttons=landings.map(({name},i)=>{
  const button=document.createElement('button')
  button.type='button'
  button.dataset.floor=i
  button.setAttribute('aria-keyshortcuts',String(i+1))
  const key=document.createElement('kbd')
  key.textContent=i+1
  button.append(key,name)
  button.onclick=()=>car.depart(i)
  choices.append(button)
  return button
 })
 hud.append(menu)
 window.addEventListener('keydown',e=>{
  if(menu.hidden||choices.hidden||hud.hidden||e.repeat||e.metaKey||e.altKey||e.ctrlKey||document.querySelector('dialog[open]'))return
  if(/^[1-5]$/.test(e.key))car.depart(Number(e.key)-1)
 })
 let last=null,arrival=0
 function update(dt,paused){
  const show=!paused&&!s.playing
  draw(s,car,show)
  const here=show?car.nearby():null
  if(here!==last){
   arrival=here&&car.to===here?2.5:0
   choices.hidden=!here
   if(here)for(let i=0;i<buttons.length;i++)buttons[i].hidden=here===landings[i]
   last=here
  }
  arrival-=dt
  const words=here?(arrival>0?here.name+'  ·  Walk ahead':'Moving landing  ·  Choose a floor'):show?hint(s,car):''
  if(title.textContent!==words){
   title.textContent=words
   menu.hidden=!words
  }
  hud.classList.toggle('onLanding',car.moving)
 }
 return {update}
}

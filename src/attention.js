import {Vector3} from '../vendor/three.module.js'
import {heading,delta} from './campus.js'

const {abs,exp,hypot,atan2,min,max,PI}=Math
const clamp=(x,lo,hi)=>max(lo,min(x,hi))

// Nearby students ease their heads every frame. Recheck a quarter of the
// sightlines per frame, with priority for new arrivals and a hard expiry on
// old samples. A camera cut or a change of control invalidates the cache.
export function attention(people,talk,solid){
 const face=new Vector3(),aim=new Vector3()
 let previousAuto,frame=0
 const eye=p=>face.set(p.x,p.y+4.54-p.seated*2.48,p.z)
 const audible=p=>!solid.occluded(eye(p),aim)
 return function update(t,dt,state){
  const cut=previousAuto!==state.auto||aim.distanceToSquared(state.p)>12**2
  previousAuto=state.auto
  aim.copy(state.p);aim.y+=1.4
  talk.update(t,state,audible)
  const e=talk.current,decay=exp(-dt*3.7)
  // Rotate the starting pupil to prevent the distant end of a table from
  // being starved if a direct room link puts everyone in range at once.
  let probes=0
  const start=(frame*19)%people.length
  for(let i=0;i<people.length;i++){
   const p=people[(start+i)%people.length]
   eye(p)
   const dx=aim.x-face.x,dz=aim.z-face.z,h=aim.y-face.y
   let weight=0,look=0,turn=0
   const near=(!state.walk||e?.speaker===p)&&h>-.8&&h<37&&dx*dx+dz*dz<34*34
   const yaw=near?delta(p.yaw,heading(dx,dz)):PI
   if(cut||abs(yaw)>=2.24||t-p.checked>.1)p.visible=null
   if(abs(yaw)<2.24){
    if(probes<20&&(p.visible==null||(p.id&3)===(frame&3))){
     p.visible=!solid.occluded(face,aim)
     p.checked=t
     probes++
    }
    if(p.visible){
     const range=hypot(dx,dz),a=clamp((range-11)/23,0,1)
     weight=p.attention*(1-a*a*(3-2*a))
     if(!state.walk&&range<17&&abs(state.speed)>13)p.flyBy=t+8
     look=clamp(atan2(h,range),-.18,.92)*weight
     turn=clamp(yaw,-1.07,1.07)*weight
    }
   }
   if((p.speaking||p.listening)&&p.partner>=0){
    const b=people[p.partner]
    turn+=clamp(delta(p.yaw,heading(b.x-p.x,b.z-p.z)),-.94,.94)*(1-weight)
   }
   const k=1-(weight>0?exp(-dt*(5.4-p.delay)):decay)
   p.look+=(look-p.look)*k
   p.turn+=(turn-p.turn)*k
  }
  frame++
 }
}

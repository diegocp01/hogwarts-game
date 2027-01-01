import {Vector3 as V,MathUtils as M} from '../vendor/three.module.js'

// Restitution at speed and sliding friction. Tuned for the flying rig,
// including the flex in the shaft. Quantities are per unit mass.
const surfaces={
 brass:{bounce:.31,friction:.13},
 stone:{bounce:.24,friction:.19},
 wood:{bounce:.16,friction:.26},
 earth:{bounce:.07,friction:.39},
 water:{bounce:.035,friction:.32}
}

// A static surface absorbs the closing velocity. Coulomb friction can
// spend at most the tangential momentum, so a scrape never reverses it.
export function resolve(velocity,normal,surface,heavy=false){
 const closing=-velocity.dot(normal)
 if(closing<=0)return 0
 const {bounce,friction}=surfaces[surface]
 const rebound=closing*bounce*M.smoothstep(closing,7,36)*(heavy?.55:1)
 velocity.addScaledVector(normal,closing)
 const slip=velocity.length()
 if(slip>0)velocity.multiplyScalar(Math.max(0,1-friction*(closing+rebound)/slip))
 velocity.addScaledVector(normal,rebound)
 return closing
}

export function impacts(state){
 const planes=Array.from({length:8},()=>({normal:new V(),point:new V()}))
 const drift=new V(),incoming=new V(),arm=new V(),impulse=new V()
 let count=0,spin=0
 function reset(){
  drift.set(0,0,0)
  spin=count=state.brace=state.sway=0
  state.impact=null
 }
 // The body, broom and adjacent triangles can touch the same wall in one
 // step. Collect one constraint per direction, copying the grid's scratch data.
 function contact(n,p,surface){
  for(let i=0;i<count;i++)if(planes[i].normal.dot(n)>.995)return
  if(count===planes.length)return
  const plane=planes[count++]
  plane.normal.copy(n);plane.point.copy(p);plane.surface=surface
 }
 function advance(dt){
  state.yaw+=spin*dt
  spin*=Math.exp(-9*dt)
  drift.multiplyScalar(Math.exp(-(state.heavy?1.55:2.65)*dt))
  const hit=state.impact
  if(!hit)return
  hit.age+=dt
  // Under-damped shoulder motion. Peak deflection comes after contact,
  // while the hands and saddle stay fixed to the broom.
  const t=hit.age
  const flex=t<1?1.96*Math.exp(-6*t)*Math.sin(11.5*t):0
  state.brace=hit.forward*flex
  state.sway=hit.side*flex
 }
 function respond(velocity,dir){
  if(!count)return false
  incoming.copy(velocity)
  let strongest=0,hit
  for(let i=0;i<count;i++){
   const plane=planes[i]
   const closing=resolve(velocity,plane.normal,plane.surface,state.heavy)
   if(closing>strongest){strongest=closing;hit=plane}
  }
  // At an inside corner the second impulse can point back into the first
  // wall. Settle the constraints without paying restitution a second time.
  if(count>1)for(let pass=0;pass<3;pass++)for(let i=0;i<count;i++){
   const n=planes[i].normal
   velocity.addScaledVector(n,-Math.min(0,velocity.dot(n)))
  }
  count=0
  if(!hit)return false

  const {point,normal,surface}=hit
  impulse.subVectors(velocity,incoming)
  const slip=Math.sqrt(Math.max(0,incoming.lengthSq()-incoming.dot(normal)**2))
  // An off-centre strike twists the nose away. Only the yaw component
  // couples into steering, the rider damps it through the grips.
  if(strongest>6){
   arm.subVectors(point,state.p)
   const torque=arm.z*impulse.x-arm.x*impulse.z
   spin=M.clamp(spin+torque/(state.heavy?220:56),-1.9,1.9)
  }
  const old=state.impact
  const audible=strongest>6||strongest>1&&slip>25
  if(audible&&(!old||old.age>.54||strongest>Math.max(10,old.closing*1.6))){
   const scale=1/Math.max(60,impulse.length())
   const side=impulse.x*Math.cos(state.yaw)-impulse.z*Math.sin(state.yaw)
   state.impact={
    age:0,point:point.clone(),normal:normal.clone(),surface,closing:strongest,slip,
    strength:Math.min(1,strongest/79),direction:incoming.clone().projectOnPlane(normal).normalize(),
    forward:M.clamp((-impulse.dot(dir)+.65*impulse.y)*scale,-1,1),side:side*scale
   }
  }
  return true
 }
 reset()
 return {reset,advance,contact,respond,drift}
}

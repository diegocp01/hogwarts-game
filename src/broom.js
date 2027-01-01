// All seat and hand constraints are expressed in the broom's rigid frame.
// -Z points to the nose. A single axis runs from the ferrule through
// both hands, below the saddle and into the bound brush.
import {Vector3 as V,MathUtils as M,Quaternion,Euler,Matrix4} from '../vendor/three.module.js'
import {armReach,orientPalm,followWrist,handHeel,quaffleRadius,snitchRadius} from './ballContact.js'
const slope=.32
export const shaft=z=>-.493-slope*z
export const gripAngle=Math.atan(slope)
export const gripZ=side=>side<0?-1.75:-1.26
export const upper=.82,lower=.87,rows=9
const {sin,cos,sqrt,min,max}=Math
export function saddle(tube,oval,hero=false){
 const leather=0x44241b,brass=0xd4943e
 // Under-rail, pad, rolled edge, and two rigid foot supports. The lower
 // surface of the breeches rests at y = -.16.
 tube([[0,-.364,-.435,.082,.064],[0,-.349,-.28,.123,.101],[0,-.326,.139,.193,.108],[0,-.331,.369,.142,.123],[0,-.38,.498,.067,.061]],0x28191a,2,20)
 tube([[0,-.303,-.392,.09,.042],[0,-.276,-.257,.14,.079],[0,-.25,-.045,.186,.095],[0,-.257,.166,.219,.107],[0,-.238,.292,.226,.114],[0,-.203,.405,.159,.088]],leather,2,28)
 for(const z of [-.409,.444]){
  tube([[0,shaft(z-.032),z-.032,.094],[0,shaft(z+.032),z+.032,.095]],brass,1,16)
  tube([[0,shaft(z),z,.073],[0,-.349,z,.081]],leather,2,12)
 }
 for(const side of [-1,1]){
  const x=(hero?.62:.55)*side,y=hero?-1.41:-1.577,z=hero?.213:.164
  tube([[.075*side,-.455,-.41,.038],[.181*side,-.529,-.357,.033],[.248*side,-.923,-.155,.026],[x-.235*side,y+.168,z,.032],[x-.203*side,y+.04,z,.039],[x,y,z,.036],[x+.207*side,y+.038,z,.037],[x+.235*side,y+.148,z,.029]],brass,1,10)
  tube([[x-.187*side,y+.031,z,.04],[x+.187*side,y+.031,z,.04]],leather,2,12)
  oval(x+.237*side,y+.143,z,.042,.042,.042,brass,1,10,6)
 }
}

// One spring for roll and two for the loaded rider's centre of mass. Targets
// use measured accelerations in grid units/s² (1 m = 2.833 grid units).
export function balance(p,dt,ax,az){
 const lateral=ax*cos(p.yaw)-az*sin(p.yaw)
 const thrust=-ax*sin(p.yaw)-az*cos(p.yaw)
 const speed=Math.hypot(p.v.x,p.v.z)
 const bank=M.clamp(Math.atan2(-lateral,27.8),-.99,.99)*M.smoothstep(speed,3,23)
 // The shoulders lag the turn and pitch forward on braking.
 const tuck=M.clamp(.025+.205*M.smoothstep(speed,5,76)-thrust*.00056+.048*p.reach,-.027,.295)
 const sway=M.clamp(-lateral*.00075+.18*(p.bank-bank),-.17,.17)
 // Semi-implicit integration at the match's <= 1/120 s substep.
 p.rollRate+=(144*(bank-p.bank)-19*p.rollRate)*dt
 p.bank+=p.rollRate*dt
 p.tuckRate+=(121*(tuck-p.tuck)-18*p.tuckRate)*dt
 p.tuck+=p.tuckRate*dt
 p.swayRate+=(100*(sway-p.sway)-16*p.swayRate)*dt
 p.sway+=p.swayRate*dt
}

export function riderRig(){
 const axis=new V(0,-1,0),d=new V(),pole=new V(),joint=new V(),shoulder=new V(),wrist=new V(),tmp=new V()
 const target=new V(),angles=new Euler(),q=new Quaternion(),m=new Matrix4()
 const frames=Array.from({length:rows},()=>new Matrix4())
 function bone(index,a,b){
  q.setFromUnitVectors(axis,tmp.subVectors(b,a).normalize())
  frames[index].makeRotationFromQuaternion(q).setPosition(a)
 }
 // Fixed-length upper arm and gauntlet. Rotate each around its own pivot.
 function solve(index,side,draw=0){
  d.subVectors(wrist,shoulder)
  const radius=min(d.length(),upper+lower-.001)
  d.normalize()
  wrist.copy(shoulder).addScaledVector(d,radius)
  pole.set(.95*side,-.65+.19*draw,.81)
  pole.addScaledVector(d,-pole.dot(d)).normalize()
  const along=(upper*upper-lower*lower+radius*radius)/(2*radius)
  joint.copy(shoulder).addScaledVector(d,along).addScaledVector(pole,sqrt(max(0,upper*upper-along*along)))
  bone(index,shoulder,joint)
  bone(index+1,joint,wrist)
 }
 function solvePose(p){
  const reach=max(p.reach,p.present||0),beater=p.id%6>=4
  const base=frames[0],body=frames[1]
  base.makeRotationFromEuler(angles.set(p.pitch,p.yaw,p.bank,'YXZ')).setPosition(p.p)
  body.makeRotationFromEuler(angles.set(-p.tuck,.056*p.bank,p.sway,'YXZ'))
  // Counter-rotate about the collar to keep the eyes on the horizon.
  const pivot=tmp.set(0,1.49,-.816).applyMatrix4(body)
  frames[8].makeRotationFromEuler(angles.set(-.41*p.pitch,.34*p.bank,-.42*p.bank,'YXZ')).setPosition(pivot)
  frames[8].multiply(m.makeTranslation(0,-1.49,.816))
  for(const side of [-1,1]){
   const i=side<0?2:5,k=side<0?0:reach,z=gripZ(side)
   shoulder.set(side*.491,1.182,-.624).applyMatrix4(body)
   wrist.set(0,shaft(z),z)
   if(side>0){
    if(beater)wrist.set(.936+.312*k,.434+.481*k,-1.307-.416*k)
    else{
     const shock=p.shock||0
     const extended=armReach(k)
     const draw=p.id===12?p.draw||0:0
     wrist.lerp(tmp.set(.869-.03*draw,1.214-shock*.5-.04*draw,-2.134+shock+.38*draw),extended)
     wrist.x+=.213*sin(extended*Math.PI)
    }
   }
   const hand=frames[i+2]
   if(beater&&side>0){
    solve(i,side)
    hand.makeRotationFromEuler(angles.set(1.14-.73*k,-.33-.45*k,-.35,'YXZ')).setPosition(wrist)
   }else{
    orientPalm(hand,wrist,gripAngle,k,p.id===12?snitchRadius:quaffleRadius,side)
    handHeel(wrist,hand,k,side)
    target.copy(wrist)
    solve(i,side,p.id===12&&side>0?p.draw:0)
    // If the arm is at full stretch, carry the glove along with its wrist.
    hand.setPosition(tmp.setFromMatrixPosition(hand).add(wrist).sub(target))
    if(p.id===12&&k)followWrist(hand,joint,wrist,k,p.draw)
   }
  }
  for(let j=1;j<rows;j++)frames[j].premultiply(base)
  return frames
 }
 return solvePose
}

// End play without freezing the Seeker at peak bank. Integrate a coast
// with linear drag, and release the springs from their actual angular
// velocities. Evaluate from the catch every time so scrubbing can't drift.
export function coast(p,impact,time){
 const t=Math.max(0,time)
 const settle=(x,v,w)=>(x+(v+w*x)*t)*Math.exp(-w*t)
 const travel=-Math.expm1(-4.1*t)/4.1
 p.p.addScaledVector(impact.v,travel)
 p.p.x=M.clamp(p.p.x,-175,175)
 p.p.z=M.clamp(p.p.z,-60,60)
 p.p.y=M.clamp(p.p.y,54,117)
 p.bank=settle(impact.bank,impact.rollRate,6.9)
 p.pitch=settle(impact.pitch,0,6)
 p.tuck=.107+settle(impact.tuck-.107,impact.tuckRate,6.2)
 p.sway=settle(impact.sway,impact.swayRate,8)
}

// All lengths are in pitch space. The collision radii include the stitching
// on the Quaffle and the outer edge of the raised rings on the Snitch.
import {batch} from './loft.js'
import {heelX,heelY,heelZ,sculpt,palmY,palmZ} from './gloves.js'
import {Vector3,Quaternion,Euler,MathUtils as M} from '../vendor/three.module.js'
export const quaffleRadius=.424,snitchRadius=.132
const {sqrt,PI,max,min}=Math
export const gripPad=-.14
const angles=new Euler(),gripping=new Quaternion(),offset=new Vector3()
// First uncurl the fingers around the wood, then lift and turn the palm.
// The same parameter runs backwards to close around the handle again.
const release=k=>M.smoothstep(k,0,.19)
export const armReach=k=>M.smoothstep(k,.16,.98)
export const openAmount=k=>M.smoothstep(k,.21,.79)
export function orientPalm(matrix,center,pitch,k,radius,side=1){
 const open=openAmount(k)
 // In a grip, X follows the shaft. Anchor the heel on the rider's side
 // and swing the open hand about it, rather than twisting about the wood.
 gripping.setFromEuler(angles.set(pitch,side*PI/2,PI,'XYZ'))
 matrix.makeRotationFromQuaternion(gripping).setPosition(center)
 if(open){
  const large=radius===quaffleRadius
  const roll=M.lerp(PI+pitch,large?-.27:PI-.08,open)
  offset.set(side*heelX,heelY,heelZ).applyQuaternion(gripping).multiplyScalar(1-open).add(center)
  matrix.makeRotationFromEuler(angles.set((large?-.39:-.12)*open,M.lerp(PI/2,large?.075:.14,open),roll,'YXZ'))
  matrix.setPosition(offset.sub(localHeel(k,side).applyMatrix4(matrix)))
 }
 if(k)matrix.elements[13]+=.245*M.smoothstep(k,.11,.37)*(1-M.smoothstep(k,.36,.88))
 return matrix
}
const local=new Vector3()
function localHeel(k,side=1){
 const closed=1-openAmount(k)
 return local.set(side*heelX*closed,heelY*closed,heelZ*closed)
}
export function handHeel(out,palm,k,side=1){
 return out.copy(localHeel(k,side)).applyMatrix4(palm)
}
// Reach over the ball with the thumb toward the body. As the elbow
// folds, use the solved forearm for the hand axis in both camera views.
export function followWrist(matrix,elbow,wrist,k,draw=0,scale){
 const t=M.smoothstep(k,.22,.79)
 if(!t)return
 // The first-person camera stretches the arm rig but keeps an open hand
 // at uniform scale. Aim in that same space before solving the wrist.
 const d=offset.subVectors(wrist,elbow)
 if(scale)d.multiply(scale)
 const yaw=Math.atan2(-d.x,-d.z),pitch=Math.atan2(d.y,Math.hypot(d.z,d.x))
 // Roll the whole forearm in after contact. The four distal finger
 // joints then point about 15 degrees below level in the result shot.
 const roll=M.lerp(PI+.2,PI-.08-.70*draw,openAmount(k))
 // Roll around the forearm, keeping the metacarpals on its exact axis.
 angles.set(pitch,yaw,roll,'YXZ')
 gripping.setFromRotationMatrix(matrix).slerp(target.setFromEuler(angles),t)
 matrix.makeRotationFromQuaternion(gripping)
 matrix.setPosition(offset.copy(wrist).sub(localHeel(k).applyQuaternion(gripping)))
}
const target=new Quaternion()
export function seat(out,matrix,radius){
 return out.set(0,palmY(radius===quaffleRadius)+radius,palmZ).applyMatrix4(matrix)
}
// The hand yields in the direction of impact. Analytic critical damping
// allows a replay to be scrubbed without integrating the spring a second time.
export function give(seconds,speed){
 return seconds>0?min(7,speed*.115)*seconds*Math.exp(-16*seconds):0
}
// Resolve an approaching sphere against the open hand. The glove is
// bounded by a palm disk with a slightly raised rim at the fingertips.
// The outer edge rolls off as the sphere passes it. Work in the moving
// palm frame so first-person scale and rider roll cannot change contact.
const delta=new Vector3()
export function guard(point,center,normal,radius,scale=1){
 delta.subVectors(point,center).multiplyScalar(1/scale)
 const h=delta.dot(normal)
 const height=radius===quaffleRadius?.172:.09
 if(h>=height||h< -2*(.38+radius))return point
 const side=sqrt(max(0,delta.lengthSq()-h*h))
 const edge=max(0,side-.44)
 if(edge>=radius+.083)return point
 const rim=min(height,side*.73)+sqrt(max(0,radius*radius-edge*edge))-radius
 const support=1-M.smoothstep(edge,radius*.91,radius+.083)
 return point.addScaledVector(normal,scale*max(0,rim-h)*support)
}
// Precompute wrap poses once. Only the glove's ranges in the existing
// character buffers change during a catch, with no additional draw calls.
export function supportGlove(parts){
 sculpt(parts,quaffleRadius,0,true,-1)
}
const library=new Map()
export function gloveSurface(parts,radius){
 const first=parts.count()
 sculpt(parts,radius,0,true)
 const length=(parts.count()-first)*3,start=first*3
 if(!library.has(radius)){
  const shapes=[]
  for(let j=-5;j<=8;j++){
   const b=batch()
   sculpt(b,radius,max(j,0)/8,j<0,1,(j+5)/4)
   shapes.push(b.mesh(null).geometry.attributes)
  }
  library.set(radius,shapes)
 }
 const shapes=library.get(radius)
 let previous=-1
 return (mesh,k,curl=0)=>{
  const open=openAmount(k)
  const key=open<1?4*release(k)+open:5+8*M.clamp(curl,0,1)
  if(previous===key)return
  previous=key
  const index=min(shapes.length-2,Math.floor(key)),f=key-index
  for(const name of ['position','normal']){
   const attr=mesh.geometry.attributes[name],data=attr.array
   const a=shapes[index][name].array,b=shapes[index+1][name].array
   for(let i=0;i<length;i++)data[start+i]=a[i]+(b[i]-a[i])*f
   attr.addUpdateRange(start,length)
   attr.needsUpdate=true
  }
 }
}

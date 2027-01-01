import {bracer,kit} from './quidditchKit.js'
import {wrapGrip} from './gloves.js'
// First-person arms have a shorter camera-space reach than the world model.
// The same material, joint palette, sun and shadows light both pairs of gloves.
import * as T from 'three'
import {armReach,handHeel,followWrist,supportGlove,gloveSurface,orientPalm,seat,snitchRadius,openAmount} from './ballContact.js'
import {batch} from './loft.js'
import {embroidery} from './rider.js'
const {sin,cos,PI}=Math
const V=T.Vector3,gold=kit.brass
const metal=1
const grip=z=>-.71-.139*z
const pitch=Math.atan(.139)
export function gauntlets(scene,camera,lights){
 const pose=Array.from({length:16},()=>new T.Matrix4()),mat=embroidery(lights,pose)
 mat.defaultAttributeValues.shut=[0,0,0]
 mat.defaultAttributeValues.lift=[0]
 const parts=batch(),{tube,oval,bone,mesh}=parts
 let grasp
 const line=(z,r)=>[0,grip(z),z,r]
 tube(Array.from({length:52},(_,i)=>line(-2.61+i*.05,.058+.008*cos(i*.28))),0x90603b,5,32)
 wrapGrip(parts,line,-2.025,-.82,32,20)
 for(const z of [-2.57,-2.49,-2.32,-2.103,-2.01,-.784]){
  tube([line(z,.068),line(z-.012,.078),line(z-.033,.078),line(z-.043,.066)],gold,metal,30)
 }
 oval(0,grip(-2.61),-2.61,.067,.067,.08,gold,metal,28)
 for(let j=0;j<4;j++){
  const a=PI*j*.5+.71
  tube(Array.from({length:23},(_,i)=>{
   const z=-2.31+i*.009,f=a+sin(i*.14)*.84
   return [cos(f)*.061,grip(z)+sin(f)*.061,z,.0045]
  }),gold,metal,6)
 }
 for(const side of [-1,1]){
  const right=side>0
  bone(right?2:1)
  // The elbow-to-wrist sections are in units of forearm length.
  const row=(z,r)=>[0,0,z,r]
  bracer(parts,side,true)
  bone(right?14:13)
  tube([row(.55,.136),row(.571,.187),row(.601,.198),row(.637,.18),row(.668,.199),row(.701,.193),row(.768,.231),row(.862,.244),row(1.1,.276)],kit.robe,0,52,.101)
  tube([row(.583,.194),row(.59,.201),row(.606,.2)],kit.wine,0,52,.098)
  // Raised knuckles, separate finger joints, folded thumb and stitched cuff.
  bone(right?4:3)
  if(right)grasp=gloveSurface(parts,snitchRadius)
  else supportGlove(parts)
 }
 const rig=mesh(mat)
 rig.name='Seeker • articulated gloves & ash handle'
 rig.layers.set(5);camera.layers.enable(5);rig.frustumCulled=false;rig.visible=false
 scene.add(rig)
 const hand=new V(),elbow=new V(),wrist=new V(),arm=new V(),axis=new V(0,0,1),rotation=new T.Quaternion()
 const normal=new V(),uniform=new T.Matrix4(),gripRotation=new T.Quaternion()
 const gripPoint=new V(),offset=new V(),q=new T.Quaternion(),e=new T.Euler()
 function update(t,s,show){
  rig.visible=show&&s.first&&!s.walk&&!s.heavy
  if(!rig.visible)return
  const turn=s.bank,rush=Math.min(1,Math.abs(s.speed)/112),reach=s.reach||0
  grasp(rig,reach,s.curl)
  const f=Math.tan(camera.fov*PI/360)/.56
  const width=Math.min(1,camera.aspect/.97)
  rig.position.copy(camera.position)
  rig.quaternion.copy(camera.quaternion).multiply(q.setFromEuler(e.set(.018*sin(t*3)+.025*rush,-turn*.094,turn*.31,'YXZ')))
  rig.scale.set(.43*f*(.57+.43*width),.43*f,.5)
  offset.set(-.063*width+.014*sin(t*3.7),-.034*rush+.012*sin(t*4.7)+.005*rush*sin(31*t),0)
  offset.x+=.089*s.sway
  offset.y+=.058*s.brace
  offset.z+=.16*s.brace
  pose[0].makeTranslation(offset.x,offset.y,offset.z)
  for(const side of [-1,1]){
   const right=side>0,z=right?-1.19:-1.826,k=right?reach:0,draw=right?s.draw||0:0
   hand.set(0,grip(z),z).add(offset)
   hand.lerp(gripPoint.set((.45-.05*draw)*width,.045+.02*sin(5*t)-.51*(s.shock||0)+.1*draw,-1.49+(s.shock||0)+.22*draw),armReach(k))
   elbow.set(side*(.97*width+.08),-.956-.041*rush+turn*.13*side,-.659+.34*armReach(k))
   if(right){
    const palm=orientPalm(pose[4],hand,pitch,k,snitchRadius)
    handHeel(wrist,palm,k)
    // The portrait rig pulls the elbow in. Limit the corresponding
    // forearm roll so the palm still covers the top of the Snitch.
    followWrist(palm,elbow,wrist,k,draw*width,rig.scale)
    gripRotation.setFromRotationMatrix(palm).premultiply(rig.quaternion)
    // Counter the camera rig’s aspect correction so a sphere stays round.
    const sc=rig.scale,open=openAmount(k)
    uniform.makeScale(1+open*(sc.y/sc.x-1),1,1+open*(sc.y/sc.z-1))
    hand.setFromMatrixPosition(palm)
    palm.premultiply(uniform).setPosition(hand)
    seat(gripPoint,palm,snitchRadius)
    normal.set(0,1,0).transformDirection(palm)
    // Terminate the bracer at the heel throughout the wrist roll.
    handHeel(wrist,palm,k)
   }else handHeel(wrist,orientPalm(pose[3],hand,pitch,0,snitchRadius,-1),0,-1)
   arm.subVectors(elbow,wrist)
   const length=arm.length()
   rotation.setFromUnitVectors(axis,arm.normalize())
   const forearm=pose[right?2:1].compose(wrist,rotation,arm.set(1,1,length))
   pose[right?14:13].copy(forearm).multiply(pose[15].makeRotationZ(.04*sin(13*t+side)*(.35+rush)))
  }
  rig.updateMatrixWorld()
 }
 return {update,ball(out,n,orientation){
  orientation?.copy(gripRotation)
  n.copy(normal).transformDirection(rig.matrixWorld)
  out.copy(gripPoint).applyMatrix4(rig.matrixWorld)
  return rig.scale.y
 }}
}

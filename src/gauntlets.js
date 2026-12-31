// First-person arms have a shorter camera-space reach than the world model.
// The same material, joint palette, sun and shadows light both pairs of gloves.
import * as T from 'three'
import {handHeel,supportGlove,gloveSurface,orientPalm,seat,snitchRadius,openAmount} from './ballContact.js'
import {batch} from './loft.js'
import {embroidery} from './rider.js'
const {sin,cos,PI}=Math
const V=T.Vector3,hide=0x361b19,seam=0x26171a,welt=0x805038,gold=0xe5a34a
const leather=2,metal=1
const grip=z=>-.71-.139*z
const pitch=Math.atan(.139)
export function gauntlets(scene,camera,lights){
 const pose=Array.from({length:16},()=>new T.Matrix4()),mat=embroidery(lights,pose)
 mat.defaultAttributeValues.shut=[0,0,0]
 mat.defaultAttributeValues.lift=[0]
 const parts=batch(),{tube,oval,bone,mesh}=parts
 let grasp
 const line=(z,r)=>[0,grip(z),z,r]
 tube(Array.from({length:52},(_,i)=>line(-2.61+i*.05,.058+.008*cos(i*.28))),0x985029,5,32)
 for(let i=0;i<20;i++){
  const z=-1.7+.047*i
  tube([line(z,.066),line(z+.013,.072),line(z+.047,.069)],i%2?0x522619:0x3c2017,leather,24)
 }
 for(const z of [-2.57,-2.49,-2.32,-1.77,-1.716,-.78]){
  tube([line(z,.068),line(z-.012,.078),line(z-.033,.078),line(z-.043,.066)],gold,metal,30)
 }
 oval(0,grip(-2.61),-2.61,.067,.067,.08,gold,metal,28)
 for(let j=0;j<4;j++){
  const a=PI*j*.5+.71
  tube(Array.from({length:23},(_,i)=>{
   const z=-2.31+i*.024,f=a+sin(i*.14)*.84
   return [cos(f)*.061,grip(z)+sin(f)*.061,z,.0045]
  }),gold,metal,6)
 }
 for(const side of [-1,1]){
  const right=side>0
  bone(right?2:1)
  // The elbow-to-wrist sections are in units of forearm length.
  const row=(z,r)=>[0,0,z,r]
  tube([row(.0,.084),row(.08,.107),row(.4,.139),row(.65,.157),row(1,.206)],hide,leather,32)
  for(let i=0;i<14;i++){
   const a=i*2*PI/14
   tube([[.13,.111],[.38,.138],[.59,.154]].map(([z,r])=>[cos(a)*r,sin(a)*r,z,.013]),0x542b21,leather,9)
  }
  for(const [z,r] of [[.08,.121],[.18,.134],[.49,.168],[.58,.174]]){
   tube([row(z,r-.01),row(z+.009,r),row(z+.044,r),row(z+.058,r-.01)],seam,leather,30)
   tube([row(z+.014,r+.001),row(z+.018,r+.001)],welt,leather,30)
   for(let i=0;i<7;i++)oval(r*sin(i*.91),r*cos(i*.91),z+.032,.012,.012,.012,gold,metal,8,5)
  }
  bone(right?14:13)
  tube([row(.62,.175),row(.63,.239),row(.659,.237),row(.687,.219),row(.75,.21),row(.78,.23),row(.92,.255),row(1.1,.29)],0xab211e,0,52,.083)
  for(const [z,d] of [[.632,.027],[.674,.012]])tube([row(z,.245),row(z+d,.241)],gold,0,52,.083)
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
 const normal=new V(),uniform=new T.Matrix4()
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
  offset.set(.014*sin(t*3.7),-.034*rush+.012*sin(t*4.7)+.005*rush*sin(31*t),0)
  offset.x+=.089*s.sway
  offset.y+=.058*s.brace
  offset.z+=.16*s.brace
  pose[0].makeTranslation(offset.x,offset.y,offset.z)
  for(const side of [-1,1]){
   const right=side>0,z=right?-1.13:-1.49,k=right?reach:0
   hand.set(0,grip(z),z).add(offset)
   hand.lerp(gripPoint.set(.32*width,-.142+.03*sin(5*t)-.7*(s.shock||0),-1.26+(s.shock||0)),k)
   if(right){
    const palm=orientPalm(pose[4],hand,pitch,k,snitchRadius)
    // Counter the camera rig’s aspect correction so a sphere stays round.
    const sc=rig.scale,open=openAmount(k)
    uniform.makeScale(1+open*(sc.y/sc.x-1),1,1+open*(sc.y/sc.z-1))
    palm.premultiply(uniform).setPosition(hand)
    seat(gripPoint,palm,snitchRadius)
    normal.set(0,1,0).transformDirection(palm)
    // Terminate the bracer at the heel throughout the wrist roll.
    handHeel(wrist,palm,k)
   }else handHeel(wrist,orientPalm(pose[3],hand,pitch,0,snitchRadius,-1),0)
   elbow.set(side*(.97*width+.08),-.839-.049*rush+turn*.13*side,-.934)
   arm.subVectors(elbow,wrist)
   const length=arm.length()
   rotation.setFromUnitVectors(axis,arm.normalize())
   const forearm=pose[right?2:1].compose(wrist,rotation,arm.set(1,1,length))
   pose[right?14:13].copy(forearm).multiply(pose[15].makeRotationZ(.04*sin(13*t+side)*(.35+rush)))
  }
  rig.updateMatrixWorld()
 }
 return {update,ball(out,n){
  n.copy(normal).transformDirection(rig.matrixWorld)
  out.copy(gripPoint).applyMatrix4(rig.matrixWorld)
  return rig.scale.y
 }}
}

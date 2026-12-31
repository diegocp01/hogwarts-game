// All lengths are in pitch space. The collision radii include the stitching
// on the Quaffle and the outer edge of the raised rings on the Snitch.
import {batch} from './loft.js'
import {Vector3,Quaternion,Euler,MathUtils as M} from '../vendor/three.module.js'
export const quaffleRadius=.424,snitchRadius=.132
const {sin,cos,sqrt,PI,max,min}=Math
export const gripPad=-.171
const palmHeight=.046,pad=.084,lead=.128
const angles=new Euler(),gripping=new Quaternion(),receiving=new Quaternion()
export const openAmount=k=>M.smoothstep(k,.025,.79)
export function orientPalm(matrix,wrist,pitch,k,radius,side=1){
 const open=openAmount(k)
 // Local +Y is the pad normal, -Z runs from the heel to the fingers.
 gripping.setFromEuler(angles.set(pitch,side*PI/2,PI,'XYZ'))
 receiving.setFromEuler(angles.set(radius===quaffleRadius?-.39:-.26,.075,-.27,'YXZ'))
 return matrix.makeRotationFromQuaternion(gripping.slerp(receiving,open)).setPosition(wrist)
}
// The gripping pose is centred on the wood. The forearm terminates
// outside it at the heel. When open, the hand pivots about that heel.
export function handHeel(out,palm,k){
 const open=openAmount(k)
 return out.set(0,-.176*(1-open),.112*(1-open)).applyMatrix4(palm)
}
export function seat(out,matrix,radius){
 return out.set(0,palmHeight+pad+radius,-lead).applyMatrix4(matrix)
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
 const height=radius===quaffleRadius?.155:.09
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
function sculpt({tube,oval},r,angle,shaft,side=1){
 const y=shaft?gripPad:palmHeight,z=shaft?0:-lead
 const leather=2,hide=0x44241b
 oval(0,y,z,.151,pad,.152,hide,leather,22,12)
 oval(0,y-.038,z+.021,.131,.067,.115,0x341a16,leather,16,9)
 for(let i=-1;i<=1;i++)tube([[-.056*i,y-.076,z+.084,.006],[-.062*i,y-.107,z+.01,.006],[-.075*i,y-.077,z-.07,.004]],0x885033,leather,7)
 for(let j=0;j<5;j++){
  const thumb=j===4,d=j-1.5
  const size=thumb?.044:.034-.002*max(0,d)
  const path=[],seam=[]
  // The pad of each finger rolls along its own small circle on the
  // sphere. The opposed thumb wraps the inside edge on a separate plane.
  for(let i=0;i<=10;i++){
   const t=i/10,width=size*(1-.13*t+.055*cos(t*4*PI))*(i===10?.35:i===9?.86:1)
   const offset=thumb?.046-.084*t:-d*(.067+.029*t*(r===quaffleRadius?1:1-angle))
   const s=thumb?.63:.34
   const reach=(thumb?.246:.288-.027*Math.abs(d))+(r===quaffleRadius?.068:0)
   const shell=r+size+.004
   const span=sqrt(max(.0001,shell*shell-offset*offset))
   const a=s*min(1,.172/span)+t*min(1.96,reach/span)
   let f=span*sin(a),h=r-span*cos(a)
   if(shaft){
    // Fingers come over the far side of the handle. Oppose them with
    // a thumb on the wrist side, running back under the cylinder.
    const phi=(thumb?.58:.38)+t*(thumb?2.16:3.41)
    const distance=thumb?.137:.128
    f=distance*sin(phi);h=-y-pad-distance*cos(phi)
   }else{
    f=M.lerp((thumb?.096:.06)+reach*t, f,angle)
    h=M.lerp(-.055+.027*t+.063*t*t,h,angle)
   }
   // Palm up, fingers toward -Z: the right thumb is on +X.
   const x=side*(shaft?(thumb?.09+.049*sin(t*PI*.78):-d*.065):thumb?f:offset)
   const b=thumb?(shaft?f:offset):-f
   // Bury the root in the palm, with the distal pads free to curl.
   const base=shaft?0:1-M.smoothstep(t,0,.32)
   path.push([x*(1-.22*base),y+pad+h-(.061+max(0,h))*base,z+b*(1-.28*base),width])
   // Topstitch the backs of the leather fingers, away from the ball.
   const phi=shaft?(thumb?.58:.38)+t*(thumb?2.16:3.41):angle*a
   const lift=width+.0007
   seam.push([x+(thumb&&!shaft?side*lift*sin(phi):0),y+pad+h-lift*cos(phi),z+b+(thumb?(shaft?1:0):-1)*lift*sin(phi),.0029])
  }
  tube(path,thumb?0x51291b:j%2?0x60331f:0x53271d,leather,10)
  tube(seam.slice(3,10),0x905b39,leather,5)
 }
}
const library=new Map()
export function gloveSurface(parts,radius){
 const first=parts.count()
 sculpt(parts,radius,0,true)
 const length=(parts.count()-first)*3,start=first*3
 if(!library.has(radius)){
  const shapes=[]
  for(let j=-1;j<=8;j++){
   const b=batch()
   sculpt(b,radius,max(j,0)/8,j<0)
   shapes.push(b.mesh(null).geometry.attributes)
  }
  library.set(radius,shapes)
 }
 const shapes=library.get(radius)
 let previous=-1
 return (mesh,k,curl=0)=>{
  const open=openAmount(k),u=1+8*M.clamp(curl,0,1)
  const key=open<1?open:u
  if(previous===key)return
  previous=key
  const index=min(8,Math.floor(key)),f=key-index
  for(const name of ['position','normal']){
   const attr=mesh.geometry.attributes[name],data=attr.array
   const a=shapes[index][name].array,b=shapes[index+1][name].array
   for(let i=0;i<length;i++)data[start+i]=a[i]+(b[i]-a[i])*f
   attr.addUpdateRange(start,length)
   attr.needsUpdate=true
  }
 }
}

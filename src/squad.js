import {teamUniform} from './teamUniform.js'
import {teamMarks} from './quidditchKit.js'
import {names} from './quidditch.js'
import {teamFace} from './teamFaces.js'
import {quaffle} from './matchBalls.js'
import * as T from 'three'
import {seat,quaffleRadius,snitchRadius} from './ballContact.js'
import {riderRig,rows} from './broom.js'
import {batch} from './loft.js'
import {embroidery} from './rider.js'
const {sin,cos,PI}=Math
export function squad(scene,lights){
 const root=new T.Group()
 root.name='House teams'
 root.rotation.y=-PI*2/3;root.position.set(-25,0,365)
 scene.add(root)
 const solve=riderRig(),palette=new Float32Array(16*16*rows)
 const joints=new T.DataTexture(palette,4,16*rows,T.RGBAFormat,T.FloatType)
 const material=embroidery(lights,[])
 material.defines={SQUAD:1}
 material.uniforms.joints={value:joints}
 material.uniforms.tempo={value:0}
 material.uniforms.shirt.value=teamMarks(names)
 material.defaultAttributeValues.shut=[0,0,0]
 material.defaultAttributeValues.lift=[0]
 const hands=[],parts=batch(),{bone,mesh}=parts
 const skin=[0xae6140,0xd48a5f,0x874528,0xe8ae83,0xb56940,0x8b4b34,0xdf9b71]
 const hair=[0x311c16,0x201312,0x864127,0xb6813f,0x241716,0x502819,0x382220]
 for(let i=0;i<13;i++){
  const face=i===12?0xb07861:skin[(i*5)%7],locks=hair[(i+3)%7]
  hands[i]=teamUniform(parts,i,face)
  bone(i+16*8)
  const h=1.848+(i%3)*.034
  if(i===12)vesper(parts,h)
  else teamFace(parts,h,face,locks,i)
 }
 const team=mesh(material)
 team.frustumCulled=false;team.name='13 riders • 1 draw'
 root.add(team)
 const leather=quaffle(),up=new T.Vector3(0,1,0)
 root.add(leather)
 // The two iron balls share the riders’ joint palette.
 const balls=batch()
 for(let i=1;i<3;i++){
  balls.bone(13+i)
  const r=.49
  balls.oval(0,0,0,r,r,r,0x271e25,1,22,14)
  for(let j=0;j<3;j++){
   const a=j*PI/3,path=[]
   for(let k=0;k<=28;k++){
    const b=k*PI/14
    path.push([r*sin(b)*cos(a),r*cos(b),r*sin(a)*sin(b),.023])
   }
   balls.tube(path,0x50474c,1,5)
  }
 }
 const orbs=balls.mesh(material)
 orbs.frustumCulled=false;root.add(orbs)
 const spin=new T.Matrix4(),glovePose=new T.Matrix4(),held=new T.Vector3()
 function update(frame,show){
  root.visible=show
  if(!show)return
  material.uniforms.tempo.value=frame.clock
  for(const p of frame.players){
   const parts=solve(p)
   for(let j=0;j<rows;j++)parts[j].toArray(palette,(j*16+p.id)*16)
   hands[p.id]?.(team,p.reach,p.curl)
   if(p.id===12)glovePose.copy(parts[7])
   // Interpolating two ball centres cuts through the arc of a turning
   // hand. Re-evaluate the constraint on the interpolated skeleton.
   if(p.id===frame.carrier){
    seat(held,parts[7],quaffleRadius)
    leather.material.uniforms.palm.value.set(0,1,0).transformDirection(parts[7]).transformDirection(root.matrixWorld)
   }
  }
  leather.position.copy(frame.carrier>=0?held:frame.balls[0])
  leather.quaternion.setFromUnitVectors(up,frame.axis)
  leather.rotateY(frame.spin)
  leather.material.uniforms.held.value=frame.carrier>=0?1:0
  for(let i=1;i<3;i++){
   spin.makeRotationZ(frame.clock*8).setPosition(frame.balls[i]).toArray(palette,(13+i)*16)
  }
  joints.needsUpdate=true
 }
 function glove(out,normal,orientation){
  orientation?.setFromRotationMatrix(glovePose).premultiply(root.quaternion)
  normal.set(0,1,0).transformDirection(glovePose).transformDirection(root.matrixWorld)
  return seat(out,glovePose,snitchRadius).applyMatrix4(root.matrixWorld)
 }
 root.updateMatrixWorld()
 return {update,glove}
}

// Vesper has a dedicated close-up mesh for the finish camera. The tinted
// lenses, temple straps and swept fringe are surfaces in the team batch.
function vesper(parts,h){
 const {tube,oval}=parts,skin=0xb07861,hair=0x2d1b19,brass=0xac8150
 teamFace(parts,h,skin,hair,12)
 // Wrap the eyecups around the cheekbones. Leave the centres clear so
 // the eyes are visible through the green glass in the finish shot.
 for(const side of [-1,1]){
  function rim(scale,z,radius,col,material,from=0,to=2*PI,steps=48){
   const path=[]
   for(let i=0;i<=steps;i++){
    const a=from+(to-from)*i/steps,x=scale*cos(a),y=scale*sin(a)
    path.push([side*(.144+.114*x),h-.021+.071*y+.006*x,
     -1.29+.05*x+.017*x*x+z,radius])
   }
   tube(path,col,material,8,0,steps===48)
  }
  // The seal is deeper near the temples where the face curves away.
  const start=parts.count(),segments=48
  for(let j=0;j<=4;j++)for(let i=0;i<segments;i++){
   const a=2*PI*i/segments,t=j/4,x=cos(a),y=sin(a)
   const d=.025+t*(.025+.091*Math.max(0,x)**2)
   const r=1.07+.039*sin(t*PI)
   parts.point(side*(.144+.114*x*r),h-.021+.071*y*r+.006*x,
    -1.29+.05*x+.017*x*x+d,0x32211c,16,i/segments,t,.79)
   if(j){
    const k=start+j*segments,l=(i+1)%segments
    parts.quad(k+i-segments,k+i,k+l-segments,k+l)
   }
  }
  rim(1.03,.025,.016,0x38251f,16)
  rim(1,.005,.011,brass,1)
  rim(.91,.003,.004,0x42645e,10)
  rim(.87,.002,.002,0xb4ccbe,10,1.23,1.89,9)
  rim(.88,.002,.0016,0x739489,10,4.06,4.53,6)
  // Curved leather strap, folded edges and an adjustable buckle.
  const strap=[[.251,.001,-1.224],[.276,.006,-1.192],[.318,.022,-1.102],
   [.349,.036,-1.022],[.364,.047,-.936],[.366,.052,-.847],
   [.349,.052,-.748],[.303,.04,-.641],[.216,.027,-.545],[.1,.02,-.488],[0,.018,-.48]]
  tube(strap.map(([x,y,z])=>[side*x,h+y,z,.013,.033]),0x39261e,16)
  for(const edge of [-1,1])
   tube(strap.map(([x,y,z])=>[side*x,h+y+.029*edge,z,.004]),0x694936,2,6)
  oval(.263*side,h+.004,-1.216,.018,.022,.019,brass,1)
  oval(.279*side,h+.004,-1.219,.005,.007,.007,0x57371f,1)
  const buckle=[[-.023,-.034],[-.023,.033],[-.016,.04],[.017,.04],
   [.023,.033],[.023,-.033],[.017,-.04],[-.016,-.04],[-.023,-.034]]
  tube(buckle.map(([v,u])=>[side*(.363+.28*v),h+.036+u+.13*v,-1.02+v,.005]),brass,1,7)
  tube([[side*.356,h+.033,-1.047,.004],[side*.373,h+.038,-1.014,.004]],brass,1,7)
  oval(side*.346,h-.112,-.89,.012,.012,.011,brass,1)
 }
 tube([[-.036,h-.009,-1.323,.01],[-.024,h+.003,-1.332,.009],[0,h+.008,-1.334,.009],
  [.024,h+.003,-1.332,.009],[.036,h-.009,-1.323,.01]],brass,1,10)
 // A high side part. Shorter copper strands cross a darker underlayer,
 // with a few finer wisps breaking the contour over the temple.
 for(let i=0;i<72;i++){
  const layer=i/71,d=sin(i*13.1),w=.003+.009*(.5+.5*cos(i*17))
  const path=[]
  for(let j=0;j<=15;j++){
   const t=j/15,bow=sin(PI*t)
   const x=.153-.404*t-.034*layer+.083*bow+.014*d
   const y=.422+.024*bow-(.324-.094*layer)*t+.049*layer+.017*d*t
   const z=-1.034-.118*t-.193*bow+.067*layer+.017*d
   const r=.0004+(w+.004*(i%3===0))*sin(PI*t)**.68
   path.push([x,h+y,z,r,.65*r,.82+.24*sin(6*i)])
  }
  tube(path,[0x44291e,0x382019,0x633b26,hair][i%4],4,5)
 }
}

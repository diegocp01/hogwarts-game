import {locate,galleryFloor} from './survey.js'
import {Vector3,MathUtils} from 'three'
import {scholars} from './scholars.js'
const {min,max,cos,sin,PI,hypot,atan2}=Math
const offset=(x,y,z)=>{const [X,Z]=locate(x,z);return [X,y,Z]}
const angle=(x,z)=>atan2(-x,-z)
const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
const court=(u,v)=>offset(u,.065+(Math.abs(v)<19?galleryFloor:0)*MathUtils.clamp((102.5-u)/9.45,0,1),v)
const schoolWay=(z,side)=>[812+MathUtils.clamp((z-611)/108.7,0,1)*26+side,51.89,z]
export function school(scene,uniforms,solid){
 const people=[],paths=[]
 let seed=47623
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function student(point,yaw,pose,house=Math.floor(4*random())){
  const [x,y,z]=point,person={x,y,z,yaw,pose,house,phase:random()*6.28,look:0,turn:0,attention:.42+random()*.58,delay:random()*.74}
  people.push(person);return person
 }
 function talk(a,b){
  const yaw=angle(b[0]-a[0],b[2]-a[2])
  student(a,yaw-.16,'talk');student(b,yaw+PI+.12,'talk')
 }
 function walk(peopleCount,points,width=1.42,speed=4.06,stop=2.84){
  // Give returning walkers a separate lane. Rounded turns and a shared clock
  // keep the different groups spaced without any teleport at the loop seam.
  const segments=[],lengths=[0],lane=new Vector3(...points.at(-1)).sub(new Vector3(...points[0])).setY(0).normalize()
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j],dir=new Vector3(...b).sub(new Vector3(...a))
   lengths.push(lengths.at(-1)+dir.length());segments.push(dir.normalize())
  }
  const end=lengths.at(-1),duration=end/speed,lap=2*(duration+stop)
  for(let i=0;i<peopleCount;i++){
   const person=student(points[0],angle(segments[0].x,segments[0].z),'walk')
   paths.push({person,lane,segments,lengths,points,duration,stop,lap,speed,width,offset:lap*(i+random()*.31)/peopleCount})
  }
 }
 for(let table=0;table<4;table++){
  const v=[-12.26,-5.19,5.19,12.26][table]
  for(const side of [-1,1]){
   // Adjacent tables share a narrow bench aisle. Stagger the place settings.
   for(let n=0;n<36;n++){
    if(random()>.54||((table===0||table===2)?side===1:side===-1)&&n%2===table%2)continue
    const u=9+(n-17.5)*2.87,[x,y,z]=offset(u,4.904,v+2.23*side),[a,,b]=offset(u,0,v)
    student([x,y,z],angle(a-x,b-z)+random()*.12-.06,'eat',table)
   }
  }
 }
 for(let j=0;j<4;j++)for(const x of [801.3,805.7,818.3,822.7]){
  if(random()<.74)student([x,53.18,593.745+j*4.6],.02*(x-812),'sit')
 }
 for(const side of [-1,1])for(const x of [705.5,731.5,757.5]){
  student([x,35.95,730-side*9.3],side>0?PI:0,'sit')
 }
 walk(5,[schoolWay(714,0),schoolWay(664,0),schoolWay(613,0),schoolWay(597,0)],1.84,4.43,4.05)
 walk(3,[[791,34.62,731.2],[778,34.62,730],[701,34.62,730]],1.37,3.5)
 walk(5,[[793,69.17,734.25],[660,69.17,746.4]],1.5,4.4)
 walk(6,[court(197,0),court(103,0),offset(94.32,3.18,0),offset(88.36,3.18,0),court(87.72,0),court(68,0)],1.87,4.83,2.6)
 walk(9,[court(551,0),court(270,0)],2.55,4.96)
 for(let side of [-1,1]){
  walk(3,[court(101,side*33),court(216,side*33)],1.57,4.67)
  for(let u of [125,162,204])talk(court(u,side*13),court(u+2.64,side*15))
 }
 talk(court(168,23),court(165,24.1))
 talk(court(116,-23),court(118.4,-24.7))
 talk([766,34.65,733.3],[763.3,34.65,733.51])
 talk([800,52.63,583.4],[802,52.63,584.9])
 talk(offset(66,3.5,9),offset(63.4,3.5,10))
 const animate=scholars(scene,uniforms,people)
 const face=new Vector3(),aim=new Vector3()
 function update(t,dt,camera,state,quality=0){
  for(const {person:p,lane,segments,lengths,points,duration,stop,lap,speed,width,offset} of paths){
   const time=(t+offset)%lap,back=time>=lap/2,along=time%(lap/2),d=min(duration,along)*speed
   const distance=back?lengths.at(-1)-d:d
   let i=0
   while(i<segments.length-1&&lengths[i+1]<distance)i++
   const local=distance-lengths[i],dir=segments[i],start=points[i]
   const off=(back?-1:1)*width*cos(PI*MathUtils.smoothstep(along-duration,0,lap*.5-duration))
   const y=angle(dir.x,dir.z)+(back?PI:0)+(along>duration?PI*MathUtils.smoothstep(along-duration,0,lap*.5-duration):0)
   p.x=start[0]+dir.x*local-lane.z*off;p.z=start[2]+dir.z*local+lane.x*off;p.y=start[1]+dir.y*local
   p.yaw+=delta(p.yaw,y)*(1-Math.exp(-dt*8))
   const r=MathUtils.clamp((along-duration)/stop,0,1)
   const pace=along<duration?speed:width*PI*sin(PI*MathUtils.smoothstep(r,0,1))*6*r*(1-r)/stop
   p.pose=pace>.27?'walk':'talk'
   p.phase+=pace*dt*1.76
  }
  aim.copy(state.p);aim.y+=1.4
  const decay=Math.exp(-dt*2.6)
  for(const p of people){
   face.set(p.x,p.y+(p.pose==='walk'||p.pose==='talk'?4.27:2.76),p.z)
   const dx=aim.x-face.x,dz=aim.z-face.z,h=aim.y-face.y
   // Out of range, only the easing back to a neutral gaze is visible.
   if(state.walk||h<=-.8||h>=37||dx*dx+dz*dz>=34*34){
    p.look*=decay;p.turn*=decay
    continue
   }
   const range=hypot(dx,dz)
   const heading=delta(p.yaw,angle(dx,dz))
   let attention=0
   if(Math.abs(heading)<2.24){
    attention=p.attention*(1-MathUtils.smoothstep(range,11,34))
    if(solid.boom(face,aim)<.85)attention=0
   }
   const k=1-Math.exp(-dt*(attention>0?5.4-p.delay:2.6))
   p.look+=(MathUtils.clamp(atan2(h,range),-.18,.92)*attention-p.look)*k
   p.turn+=(MathUtils.clamp(heading,-1.07,1.07)*attention-p.turn)*k
  }
  animate(t,dt,camera,quality)
 }
 return {people,update}
}

import {
  PI,half,tau,sin,cos,atan2,place,radial,face,block,beam,turn,profile,scale,add,WALL,TRIM,
  SLATE,COPPER,WOOD,PAVING,IRON,BRASS,BLACK,GLASS,CARVE
} from './mesh.js'
import {bezel,opening,dormer,ring,slit,pinnacle,corbels,finial,gate,arch} from './detail.js'
import {lamp,pool} from './lanterns.js'

// The objective, drawtube, two collars and the setting circle are separate
// pieces. Build the body around its optical axis so the brass rings stay round.
function telescope(x,y,z,angle){
 place(x,y,z,angle,()=>{
  for(let i=0;i<3;i++)place(0,0,0,i*tau/3,()=>{
   beam([0,.16,2.53],[0,4,.49],.26,.35,WOOD)
   beam([0,1.27,1.98],[0,1.44,0],.12,.13,BRASS)
   turn(0,0,2.53,.26,.15,.37,BRASS,8)
  })
  profile(0,0,0,[[1.25,.21],[3.24,.23],[3.43,.72],[3.56,.75],[3.78,.41],[4.03,.49],[4.28,.49],[4.39,.37],[5.33,.24]],BRASS,18)
  for(let j of [-1,1])place(.8*j,5.74,0,-j*half,()=>{
   beam([0,-1.58,-.42],[0,0,0],.21,.28,BRASS)
   bezel(0,0,0,[[1.18,0],[1.17,.16],[.99,.21],[.98,-.08]],BRASS,36)
   bezel(0,0,0,[[.395,0],[.31,.37],[.08,.39]],BRASS,24)
   for(let i=0;i<8;i++)beam([0,0,.11],[1.08*cos(i*PI/4),1.08*sin(i*PI/4),.11],.076,.06,BRASS)
   beam([0,0,.23],[0,0,-.81],.25,.25,IRON)
  })
  let a=.389,dir=[0,sin(a),cos(a)],right=[1,0,0],up=[0,cos(a),-sin(a)]
  const at=(t,u,v)=>add(add(add([0,5.74,0],scale(dir,t)),scale(right,u)),scale(up,v))
  function tube(z0,z1,r0,r1,m,b=0){
   for(let i=0;i<24;i++){
    const p=(z,r,j)=>at(z,cos(j*tau/24)*r,b+sin(j*tau/24)*r)
    face(p(z0,r0,i),p(z0,r0,i+1),p(z1,r1,i+1),p(z1,r1,i),m)
   }
  }
  tube(-5.83,-3.12,.144,.251,BRASS)
  tube(-3.23,5.87,.446,.645,COPPER)
  for(let t of [-3.25,-2.79,-.62,.41,4.64,5.22,5.61]){
   let r=.59+.021*(t+3.26)
   tube(t-.06,t,r-.14,r,BRASS)
   tube(t,t+.17,r,r,BRASS)
   tube(t+.17,t+.25,r,r-.14,BRASS)
  }
  tube(5.76,6.55,.743,.825,BRASS)
  tube(6.55,6.7,.825,.68,IRON)
  tube(6.7,6.34,.68,.64,BRASS)
  tube(6.34,6.4,.64,0,GLASS)
  tube(-6.12,-5.73,.26,.26,IRON)
  tube(-6.12,-6.19,.26,.012,BLACK)
  for(let i of [-1,1])beam(at(1.83+i,0,.47),at(1.83+i,0,1.02),.09,.12,BRASS)
  tube(.21,3.38,.1,.162,BRASS,1.03)
  tube(3.38,3.47,.162,.01,BLACK,1.03)
 })
}
// Radial triangulation between a circular void and the five edges of the
// limestone gable. Include exact corner angles so the peaks remain sharp.
function oculus(){
 const Y=246,Z=28.49,R=13.45
 const corners=[[26.74,224],[26.74,235],[0,322],[-26.74,235],[-26.74,224]]
 const ts=Array.from({length:96},(_,i)=>i*tau/96)
 for(const [x,y] of corners)ts.push((atan2(y-Y,x)+tau)%tau)
 const angles=[...new Set(ts)].sort((a,b)=>a-b)
 const at=(a,r,z)=>[cos(a)*r,Y+sin(a)*r,z]
 function edge(t,z){
  const v=sin(t),u=Math.abs(cos(t)),l=(v+u*87/26.74)
  const r=Math.min(26.74/u,v<0?-22/v:1e3,l>0?76/l:1e3)
  return at(t,r,z)
 }
 for(let i=0;i<angles.length;i++){
  let a=angles[i],b=angles[(i+1)%angles.length]
  if(b-a<1e-6&&b>a)continue
  for(let z of [Z,Z-2.93])face(at(a,R,z),edge(a,z),edge(b,z),at(b,R,z),WALL,z===Z?1:.63)
  face(at(a,R,Z),at(b,R,Z),at(b,R,Z-2.93),at(a,R,Z-2.93),TRIM,i%3===1?.79:.66)
 }
 bezel(0,Y,Z,[[15.04,-.07],[15.03,.49],[14.64,.85],[14.49,1.16],[14.05,1.16],[13.84,.92],[13.49,.89],[13.43,.0,IRON,.66]],TRIM,96)
 bezel(0,Y,Z-2.93,[[14.61,0],[14.45,-.71],[13.64,-.71],[13.41,0]],WOOD,96)
 for(let j=0;j<48;j++){
  const t=(j+.5)*tau/48
  beam(at(t,14.12,Z+1.18),at(t,14.58,Z+1.18),.062,.071,IRON)
  beam(at(t,13.462,Z+.76),at(t,13.462,Z-2.94),.04,.035,IRON)
 }
}
function roof(){
 // Round rear with a straight ridge over the south-facing circular light.
 const rad=31.82
 const P=(u,y,r)=>[cos(u)*r,y,-3.36-sin(u)*r]
 for(let i=0;i<36;i++){
  let a=i*PI/36,b=(i+1)*PI/36
  face(P(a,226.55,30.23),P(b,226.55,30.23),P(b,237.35,30.23),P(a,237.35,30.23),WALL)
  face(P(a,237.18,rad),P(b,237.18,rad),P(b,319,.15),P(a,319,.15),SLATE,.99,[i*3.31,0,i*3.31+3.31,0,i*3.31+3.31,88,i*3.31,88])
 }
 for(let s of [-1,1]){
  face([s*rad,237.18,-3.36],[s*27.21,235,28.42],[s*.22,322,28.42],[s*.15,319,-3.36],SLATE,.93,[0,0,31.8,0,31.8,91,0,88])
  face([s*30.23,226.55,-3.36],[s*26.74,224,28.49],[s*26.74,235,28.49],[s*30.23,237.35,-3.36],WALL)
  beam([s*30.13,236.82,-3.36],[s*26.86,234.7,28.45],1.27,1.62,TRIM)
  beam([s*26.28,225.76,-3.4],[s*26.74,224.1,28.45],2.66,1.68,TRIM)
 }
 beam([0,319,-3.36],[0,322,28.89],1.61,1.22,COPPER)
 // Splayed oak trusses and a boarded floor are visible through the aperture.
 for(let i=0;i<=3;i++){
  let z=23.72-8.37*i
  for(let s of [-1,1]){
   beam([s*25,231,z],[0,308,z],1.23,1.06,WOOD)
   beam([s*23.4,235,z],[s*8.29,263,z],.71,.71,WOOD)
   beam([0,258,z],[s*12,268,z],.74,.73,WOOD)
   beam([s*17.71,259.8,z],[s*17.71,259.8,z-8.37],.76,.74,WOOD)
  }
  block(0,262.86,z,35.7,.81,1.3,WOOD)
  block(0,257,z,.87,39,.99,WOOD)
 }
 block(0,229.8,11.64,51.77,1.97,33.02,TRIM)
 for(let i=-12;i<=12;i++)block(i*2.01,231.76,10,1.985,.16,30.99,WOOD,1.16)
 block(0,231.87,-2.16,53,9,1.5,WOOD,.45)
 for(let z of [-1.41,-2.91])face([-26.5,240.87,z],[26.5,240.87,z],[0,317.5,z],null,WOOD,.45)
 for(let j=-2;j<=2;j++){
  arch(j*10.6,232.1,-1.26,9.4,21,.84,WOOD,1.12,true,12,.37)
  block(j*9.84+4.92,232,-.88,1.2,76-Math.abs(j*9.84+4.92)*2.72,1.1,WOOD)
  for(let i=0;i<2;i++)slit(j*10.6-1.7+i*3.4,240,-1.26,1.56,7.53,j===0?.74:.18)
 }
 for(let s of [-1,1]){
  lamp(s*10.72,231.94,18.24,6.28,.53)
  block(s*16.1,231.91,10,3.6,2.74,15,WOOD)
 }
 // Safety rail inside the lower chord of the opening.
 for(let i=-5;i<=5;i++)turn(i*1.57,231.92,25.13,.092,.082,3.92,IRON,8)
 for(let h of [233.3,235.81])block(0,h,25.13,16.3,.15,.17,h<234?IRON:BRASS)
 telescope(1.6,231.94,17.52,.47)
}
export function upperChamber(){
 roof();oculus()
}

export function gallery(){
 // Eight-bay belvedere. A short projecting platform wraps every outer arch.
 place(19,0,-15,0,()=>{
  turn(0,135,0,.76,16.73,16,TRIM,36)
  turn(0,151,0,16.73,16.73,77,WALL,36)
  for(let j=0;j<4;j++)radial(13,16.77,(i,a)=>{
   if(sin(a)<0||cos(a)<0)slit(0,165+j*14,.045,1.6,4)
  })
  corbels(0,222,0,16.71,5.16,2.18)
  ring(0,227,0,20.8,4,40)
  ring(0,231,0,21.2,.94,40)
  ring(0,231.95,0,20.34,.18,40,PAVING)
  telescope(12.3,232.13,-5.18,1.96)
  const radius=18.87,w=2*radius*Math.tan(PI/8)
  radial(8,radius,(i,a)=>{
   opening(0,231.86,0,w-3.37,16.34,1.94,w,18.66,TRIM,1,true,.46,14)
   arch(0,232.01,1.21,w-4.39,15.82,.41,CARVE,.79,true,18,.39)
   for(let k of [-1,1]){
    for(let j=0;j<2;j++){
     turn(k*(5.68+j*.72),232.03,1.35,.31,.26,6.67,TRIM,10)
     turn(k*(5.68+j*.72),238.11,1.35,.29,.61,.57,CARVE,10)
    }
    beam([k*7.47,241.5,1.09],[0,252.61,1.07],.79,.8,TRIM)
   }
   pinnacle(w/2,248,.49,15,1.65)
   if(i===3||i===4||i===6||i===7){
    block(0,231.65,2.25,10.91,.49,5.74,TRIM)
    for(let k of [-1,1]){
     beam([k*3.21,227,1.06],[k*3.21,231.74,4.77],.77,.86,TRIM)
     for(let j=0;j<=3;j++){
      const x=k*5.27*j/3
      turn(x,232.11,5.03,.076,.072,3.17,IRON,8)
      turn(x,235.26,5.03,.14,.11,.24,BRASS,8)
     }
     for(let y of [233.31,234.22,235.25]){
      beam([0,y,5.03],[k*5.32,y,5.03],.109,.105,IRON)
      beam([k*5.32,y,5.03],[k*5.32,y,1.02],.111,.109,IRON)
     }
    }
   }
  })
  // The open stair turret stands across a short crenellated span.
  place(0,0,0,-3*PI/4,()=>{
   place(0,0,22.3,half,()=>{
    opening(0,225.38,0,7.98,5.63,4.2,10,6.51,WALL,1,false,.44)
    block(0,231.87,0,10,.35,4.41,PAVING)
    for(let s of [-1,1]){
     block(0,232.19,2.11*s,10,1.81,.73,TRIM)
     for(let i=-2;i<=2;i++)block(i*2,234,2.11*s,1.31,1.29,.77,CARVE)
    }
   })
   place(0,232.19,24.23,PI,()=>gate(0,0,.04,3.41,8.6,2))
  })
  pool(0,239,0,1.57)
  ring(0,250,0,20.54,1.26,36)
  turn(0,251,0,21.3,.26,57,SLATE,36)
  radial(8,18.76,()=>dormer(0,259,.28,4.22,8.2,5.12))
  finial(0,307,0,14,.7)
 })
}

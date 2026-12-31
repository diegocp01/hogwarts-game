import {lamp} from './lanterns.js'
import {
  PI,half,sin,cos,rnd,seed,place,radial,segment,face,block,beam,turn,profile,ridge,spire,
  finish,WALL,TRIM,SLATE,COPPER,WOOD,PAVING,GLASS,CARVE,GRASS
} from './mesh.js'
import {
  arch,opening,windowAt,slit,gate,finial,buttress,battlement,dormer,ring,corbels,turret,
  roundWindows,facades,cloister
} from './detail.js'
import {rose} from './south.js'
import {link} from './terrace.js'
import {upperChamber,gallery as belvedere} from './observatory.js'

function portalTower(x,z){
 place(x,0,z,0,()=>{
  turn(0,-135,0,23,13.25,131,WALL,36)
  turn(0,-4,0,13.25,13.25,73,WALL,36)
  for(let y of [-5,16.5,38.5,60,65.5]){
   profile(0,y,0,[[-.5,13.24],[0,14],[.85,14],[1.17,13.24]],TRIM,36)
  }
  roundWindows(13.25,24,10,2.6,5.9,0,true,.15)
  roundWindows(13.25,45,10,2.6,5.9,0,true,.15)
  corbels(0,67,0,13.33,4.5,2.51)
  ring(0,71.26,0,16.87,12.7,40,WALL)
  radial(16,16.87,()=>slit(0,75,.03,1.9,3.5))
  ring(0,83.6,0,17.7,1.04,40,TRIM)
  turn(0,84.5,0,18.1,.27,46.5,SLATE,40)
  radial(6,16.6,()=>dormer(0,87,.04,3.34,6.1,4.7))
  finial(0,130,0,13.3,.8)
 })
}
function viaductEntrance(){
 place(939,0,537,0,()=>{
  block(0,-103,0,134,102.8,40)
  block(0,0,0,135,53,40)
  ridge(0,52.72,0,137,43,17.5,17)
  block(0,70,0,104,.87,1.53,CARVE)
  for(let s of [-1,1]){
   place(0,0,s*20,s>0?0:PI,()=>{
    for(let x of [-41,-27,27,41]){
     buttress(x,-5,0,4,4.3,58,3,14)
     for(let t of [-1,1])windowAt(x+t*4.12,13,.12,3,34,1)
    }
    for(let y of [11.6,34,52])block(0,y,.12,104,.97,2,TRIM)
    block(0,-7,3,37.5,61,6.4)
    gate(0,s===1?2.17:0,6.24,13.75,21.7,5,true)
    for(let x of [-4.5,4.5])windowAt(x,28,6.21,6.6,16,2,true)
    block(0,25.25,6.29,34,.82,1.82,TRIM)
    block(0,48.5,6.28,32,1.5,1.86,TRIM)
    for(let x of [-16,16]){
     lamp(x*.76,0,10,6.8,.9)
     buttress(x,-6,6,5.7,4.4,59,3)
     turret(x,50,8,2.45,5,17,{n:8,levels:0,flared:false})
    }
    place(0,0,-9.8,half,()=>ridge(0,50,0,33,30,21))
    face([-15,50,6.8],[15,50,6.8],[0,71,6.8],null,WALL)
    rose(0,57,6.91,4.28)
    for(let k of [-1,1])beam([k*15.6,50,6.98],[0,72,6.98],1.33,1.36,TRIM)
    finial(0,71.41,6.91,9.3,.47)
   })
  }
  for(let k of [-1,1]){
   portalTower(67*k,20)
   turret(67*k,-39,-19,9.5,95,39,{top:9,levels:5})
  }
 })
 finish('Viaduct Entrance · twin drums and west door')
 link()
}
function towerCrown(x,z,y,w,central){
 place(x,0,z,0,()=>{
  let r=w/2,h=central?110:82
  block(0,y,0,w,27,w)
  block(0,y-.2,0,w+2,1.7,w+2,TRIM)
  block(0,y+26,0,w+1.1,1.4,w+1.1,TRIM)
  spire(0,y+27,0,w+.8,w+.8,h)
  finial(0,y+26+h,0,13,.64)
  facades(w,w,(l,i)=>{
   const s=w*.237
   face([-s,y+23,.08],[s,y+23,.08],[0,y+44,.08],null,WALL)
   windowAt(0,y+4,.23,w*.318,28,central?3:2,true,central?.76:-2,true)
   if(!central)for(let k=0;k<10;k++)block(0,y+6+k*1.85,.66,w*.291,.46,1.02,WOOD)
   for(let sign of [-1,1]){
    beam([sign*(s+.32),y+23,.64],[0,y+44.8,.64],.76,1.1,TRIM)
    buttress((s+.42)*sign,y,0,1.96,1.4,24,3,6)
    beam([sign*r,y+27,0],[0,y+27+h,-r],.49,.49,COPPER)
   }
   dormer(0,y+54,-r*27/h+.29,5.97,11.77,4)
   if(central)dormer(0,y+88,-r*61/h+.31,3.91,8.73,3.8)
  })
  for(let s of [-1,1])for(let k of [-1,1]){
   let X=s*(r-2.51),Z=k*(r-2.51)
   turret(X,y+1,Z,4.29,29,central?40:29,{n:8,flared:false,levels:3,tip:6})
  }
 })
}
function centralTower(){
 place(938,0,457,0,()=>{
  block(0,-59,0,46,178,46)
  for(let h of [45,63,89,117])block(0,h,0,47.65,1.4,47.65,TRIM)
  facades(46,46,l=>{
   for(let i=-1;i<=1;i++){
    for(let j=0;j<3;j++)slit(i*11,55+j*20,.05,2.33,5.15)
    windowAt(i*10,101,.05,2.85,8,1)
   }
   for(let i of [-1,1])buttress(i*21,-18,.02,4.06,2.62,136,5)
  })
 })
 towerCrown(938,457,119,46,true)
 finish('Central Tower')
}
function bellTower(x,z){
 place(x,0,z,0,()=>{
  block(0,-79,0,35,193,35)
  for(let y of [-2,19,48,65,82,99,107,112])block(0,y,0,36.7,1.09,36.7,TRIM)
  facades(35,35,l=>{
   for(let s of [-1,1]){
    buttress(s*15,-23,0,4.3,3.24,138,6)
    windowAt(s*6.2,4,.1,5.3,11,1,false)
   }
   windowAt(0,27,.1,5.9,13,1,true)
   windowAt(0,52,.1,4.3,10,1,true)
   for(let i=-1;i<=1;i++)windowAt(i*7.1,67.4,.12,5.78,13,1,false,-2)
   for(let i=-2;i<=2;i++)windowAt(i*4.8,85,.12,3.15,11.4,0,false,-2)
   for(let i=-4;i<=4;i++)windowAt(i*2.68,101,.12,1.75,5,0,false,-2)
   block(0,108,.11,30,.87,1.47,CARVE)
  })
 })
 towerCrown(x,z,114,35,false)
}
function gallery(){
 // Long gallery nave, aisles and the two Norman bell towers.
 place(938,0,368,half,()=>{
  block(0,-49,0,179,115,41)
  ridge(0,66,0,180,43,18.8,12)
  block(0,84.48,0,156,.77,1.8,CARVE)
  for(let side of [-1,1])place(0,0,20.5*side,side===1?0:PI,()=>{
   block(0,-49,9,179,86,18)
   face([-89.5,36.8,19.4],[89.5,36.8,19.4],[89.5,47,0],[-89.5,47,0],SLATE)
   for(let yy of [0,17.5,35.6])block(0,yy,18,170,1.04,1.5,TRIM)
   for(let yy of [48,65.2])block(0,yy,0,170,.79,1.65,TRIM)
   for(let i=0;i<10;i++){
    let x=-71+i*15.43
    windowAt(x,51,.04,4.6,10.1,0,false)
    windowAt(x,3.5,18.03,5.4,10.5,0,false)
    windowAt(x,21.5,18.03,4.4,8.4,0,false)
    for(let k of [-1,1])arch(x+k*3.45,-14,18.12,5.45,12,.78,TRIM,.95,false)
    buttress(x-7.66,-18,18,2.91,2.06,54.55,3)
    buttress(x-7.66,46,0,2.72,1.66,20.3,1)
   }
  })
 })
 place(938,0,278,0,()=>{
  block(0,-55,0,65,121,35)
  ridge(0,66,0,65,36,18,6)

  place(0,0,-17.6,PI,()=>{
   gate(0,0,0,11,19,4)
   windowAt(0,28,0,16,32,4,true,-1,true)
  })
 })
 bellTower(904,278);bellTower(972,278)
 finish('Long Gallery & Bell Towers')
}
function abbey(){
 place(938,0,490,half,()=>{
  block(0,-74,0,57,133,44)
  ridge(0,59,0,57,44,17)
 })
 place(986,0,469,-half,()=>{
  block(0,-67,0,61,140,47)
  ridge(0,73,0,61.5,49,18)
  place(0,0,23.8,0,()=>{
   for(let k of [-1,1]){
    buttress(k*15,-29,0,4.05,4.05,103,5,10)
    windowAt(k*22,9,.06,4,13,1,false)
    windowAt(k*22,38,.06,4.2,13.5,0,false)
    turret(k*29,-28,-.6,4.1,102,30,{n:10,levels:5,top:6})
   }
   block(0,-38,1,29,105,3.15)
   windowAt(0,29,2.6,19.7,33.5,5,true,.23,true)
   windowAt(0,7,2.6,6.5,15.75,1,false)
   for(let y of [3,25.7,65.6])block(0,y,2,31,.98,3,TRIM)
   for(let j=-1;j<=1;j++)windowAt(6*j,-10,2.61,4.9,9,1,false,-2)
   face([-15,66,2.68],[15,66,2.68],[0,83.3,2.68],null,WALL)
   for(let s of [-1,1])beam([s*15.3,66,2.72],[0,84,2.72],1.08,1.12,TRIM)
   rose(0,71,2.75,3.6)
  })
  for(let side of [-1,1])place(side*30.5,0,0,side>0?-half:half,()=>{
   for(let x of [-13,0,13]){
    windowAt(x,40,0,6,13,1,false)
    windowAt(x,56,0,4,8,0,false)
    buttress(x+6.5,-9,0,2.6,2.3,82,4)
   }
  })
 })
 finish('Transept & east rose window')
}
function northCourt(){
 // Durham cloister. The astronomy building takes a bite out of the south walk.
 block(828,-51,377,177,48.8,219)
 block(828,-2.28,375,169,1.93,214,PAVING)
 block(833,-.45,368,76,.57,73,GRASS)
 for(let side of [-1,1])for(let s of [-1,1]){
  block(833+side*19,-.52,368+s*18.35,36.5,.7,34.8,GRASS,rnd(.81,1.05))
 }
 for(let i=0;i<4;i++)place(833,0,369,i*half,()=>place(0,0,0,0,()=>{
  let l=i%2?125:136,p=i%2?71:76
  block(0,-35,p,l,94,32)
  ridge(0,59,p,l+1,34,16.5,12)
  block(0,75.2,p,l-22,.82,1.1,CARVE)
  if(i!==0)cloister(94,0,p-20.2,11,15,8.72)
  for(let sign of [-1,1])place(0,0,p+16*sign,sign===1?0:PI,()=>{
   for(let j=0;j<9;j++){
    let x=(j-4)*12
    windowAt(x,21,.06,5.2,12.5,1,false)
    windowAt(x,39,.06,5.2,12.5,1,false)
    if(sign>0)windowAt(x,4,.06,4.78,11.4,1,false)
    buttress(x+6,0,.01,2.22,1.8,59,3)
   }
   for(let yy of [18,36,57.7])block(0,yy,.09,l,.73,1.56,CARVE)
  })
 }))
 // Recessed central lawn with a cross walk, stone benches and garden lanterns.
 for(let i=0;i<4;i++)place(833,0,368,i*half,()=>{
  block(0,.16,27,4,.19,31,PAVING)
  lamp(31.7,.1,31.4,5,.52)
  block(13.6,1.58,37,8,.41,1.83,TRIM)
  for(let k of [-1,1])block(13.6+k*2.9,.12,37,.88,1.51,1.67,TRIM)
 })
 ring(833,.14,368,11.5,.43,16,PAVING)
 ring(833,.57,368,6.55,1.32,12,TRIM)
 ring(833,1.86,368,5.93,.19,12,GLASS)
 turn(833,2.04,368,1.65,.67,4.28,TRIM,12)
 turn(833,6.3,368,1.12,3.49,1.27,TRIM,12)
 finial(833,7.2,368,4.64,.55,TRIM)
 // West wall and training grounds gate.
 block(747,-72,363,29,125,150)

 place(747,0,363,half,()=>{
  ridge(0,52.83,0,152,30,16,12)
  for(let j=-5;j<=5;j++){
   windowAt(j*12,17,14.53,4.1,11,1)
   windowAt(j*12,35,14.53,3.8,10,1)
  }
 })
 for(let [x,z,r,h] of [[746,287,14,78],[739,455,13,70],[779,480,9,81]]){
  turret(x,-24,z,r,h+24,43,{levels:5,top:13})
 }
 block(759,-60,464,73,130,54)
 ridge(759,70,464,76,57,22,17)
 place(759,0,491,0,()=>{
  gate(0,0,0,14,28,4)
  for(let j=-2;j<=2;j++)windowAt(j*12,44,.1,6,17,1)
  for(let k of [-1,1])buttress(k*19,-14,0,4,3.3,84,4,16)
 })
 segment(684,470,736,470,l=>{
  opening(0,-51,0,29,49,7,l,59,TRIM,.84,false)
  battlement(l,0,8)
 })
 block(684,-69,470,26,117,26)
 facadesOfGate()
 finish('Transfiguration courtyard & training grounds')
}
function facadesOfGate(){
 place(684,0,470,0,()=>{
  facades(26,26,()=>{
   battlement(27,0,48)
   for(let x of [-6,0,6])for(let y of [13,28,39])slit(x,y,.03)
  })
  for(let i of [-1,1])for(let j of [-1,1])turret(i*12,24,j*12,2.71,30,13,{levels:2})
 })
}
function astronomy(){
 // D-shaped cross section; the rear half follows a circle, with a straight south face.
 place(833,0,420,0,()=>{
  const rings=[[-11,34,35],[58,29,31],[118,25.8,28],[221,25.8,28],[224,26.74,28.49]]
  function section([y,r,s]){
   return [[r,y,s],[-r,y,s],...Array.from({length:33},(_,i)=>[-r*cos(i*PI/32),y,-r*sin(i*PI/32)])]
  }
  for(let j=0;j<rings.length-1;j++){
   let a=section(rings[j]),b=section(rings[j+1])
   for(let i=0;i<a.length;i++){
    let k=(i+1)%a.length
    face(a[i],a[k],b[k],b[i],WALL)
   }
  }
  for(let j=0;j<11;j++){
   let y=89+12.4*j,z=y<118?28+(118-y)/20:28.08
   for(let i=-2;i<=2;i++)slit(i*9.5,y,z+.13,2.13,5.63)
   for(let side of [-1,1])place(side*(25.81+Math.max(0,118-y)*.054),0,12,-half*side,()=>{
    if(j%3===0)slit(0,y,.21,2.22,5.02)
   })
  }
  for(let j=0;j<8;j++){
   radial(11,25.86,(i,a)=>{
    if(Math.cos(a)<-.02&&i%2===j%2)slit(0,125+j*12.05,.1,1.91,4.9)
   })
  }
  corbels(0,221,-2.5,25.62,5.75,3.31)
  upperChamber()
  for(let k of [-1,1])beam([k*27.14,235,29],[0,322,29],1.46,1.2,CARVE)
  for(let k of [-1,1]){
   beam([k*24.68,235,28.83],[0,317.5,28.83],.8,.9,TRIM)
   windowAt(k*15,217,28.06,2.25,5.13,0,true)
  }
  windowAt(0,271,28.64,2.5,6.2,0,true)
  finial(0,319,28.34,19,.84)
  function pendant(x,y,z,r,h,roof,n){
   turn(x,y,z,.22,r,12,TRIM,n)
   turret(x,y+12,z,r,h-12,roof,{top:6,n,levels:5,base:false,flared:false})
  }
  pendant(-24,166,26,7.9,92,35,18)
  pendant(40.21,186,-36.21,5.71,116,39,8)
  belvedere()
 })
 finish('Astronomy Tower · observation gallery')
}
export function north(){
 seed(194)
 viaductEntrance();centralTower();gallery();abbey();northCourt();astronomy()
}

// Great Hall. The interior section follows F1274B. The side elevation, pepperpot
// and stone walk follow F1154. Local X is the centreline towards the court.
import {
  PI,half,sin,cos,rnd,seed,place,radial,face,block,beam,turn,spire,finish,WALL,TRIM,SLATE,
  COPPER,WOOD,PAVING,CARVE
} from './mesh.js'
import {arch,opening,windowAt,slit,gate,finial,buttress,dormer,ring} from './detail.js'
import {lamp} from './lanterns.js'
import {baseX,baseZ,bearing,foot,galleryFloor} from './survey.js'
import {banquet} from './table.js'

const bay=15*foot,inside=20*foot,outside=21.23,back=-66.16,front=back+11*bay
const eave=54.18,peak=107.35
const width=front-back,middle=(front+back)*.5
function stonePeak(x,y,z){
 place(x,y,z,0,()=>{
  block(0,0,0,2.73,2.76,2.73,TRIM)
  block(0,2.47,0,3.94,.81,3.94,CARVE)
  for(let i=0;i<4;i++)place(0,0,0,i*half,()=>{
   turn(1.29,3,1.29,.42,.39,5.15,TRIM,8)
   for(const yy of [3.37,7.22])ring(1.29,yy,1.29,.54,.42,8,TRIM)
   arch(0,7.01,1.34,1.91,2.37,.44,CARVE,.93,true,6)
  })
  block(0,8.93,0,4,.59,4,TRIM)
  block(0,9.5,0,4.44,.36,4.44,CARVE)
  spire(0,9.82,0,3.91,3.91,10.88,TRIM)
  for(let j=0;j<6;j++){
   let d=1.87-j*.287
   for(let u of [-1,1])for(let v of [-1,1])block(d*u,10.38+j*1.68,d*v,.53,.41,.53,CARVE)
  }
  finial(0,19.22,0,4.92,.48,TRIM)
 })
}
function hallGlass(x,y,z,w,h,n,hi){
 // Two traceried levels in each bay, with a deeper splayed stone surround.
 windowAt(x,y,z,w,h,n,true,hi,true,.27)
 const spring=h-Math.min(h*.8,w*.82),front=z+.04+.72*Math.min(w*.14,1.1)
 for(let a of [-1,1]){
  const shaft=x+a*(w*.5+.41)
  block(shaft,y-.47,front-.257,.5,spring+.25,.55,TRIM)
  block(shaft,y+spring-.244,front-.23,.67,.128,.712,TRIM)
  block(shaft,y+spring-.13,front-.21,.91,.27,.806,CARVE)
 }
}
function terrace(){
 block(2,-93,0,164,87.52,69.4)
 block(2,-5.59,0,165.87,7.61,72.99,TRIM)
 block(2,1.94,0,166.46,1.49,73.5,PAVING)
 for(let s of [-1,1]){
  place(2,0,36.24*s,s===1?0:PI,()=>{
   block(0,.61,0,166,.87,2.12,TRIM)
   block(0,1.36,.13,166.46,.38,2.56,CARVE)
   for(let j=0;j<41;j++){
    const u=(j-20)*4.03
    block(u,-13,-1.56,1.51,11.42,3.16,TRIM)
    for(let k=0;k<4;k++)block(u,-5.2+1.23*k,-1.03+k*.35,2.19,1.25,2.29,TRIM)
    if((s===1&&Math.abs(u+22.5)<14)||u>73)continue
    for(let k of [-1,1]){
     const x=u+k*1.01
     opening(x,3.43,0,1.33,1.95,.61,2.02,2.16,TRIM,.96,true,.11,6)
     block(x,5.54,0,2.02,.35,1.04,CARVE)
    }
    if(j%5===0)lamp(u,3.39,-1,4.55,.46)
   }
  })
 }
 place(-80.33,0,0,half,()=>{
  block(0,3.41,0,72.43,.43,1.25,TRIM)
  for(let i=0;i<36;i++)opening((i-17.5)*2,3.83,0,1.43,1.65,.86,2,1.81,TRIM,1,true,.09,6)
  block(0,5.55,0,72,.41,1.21,CARVE)
 })
 // Round pepperpot on the south terrace. Its doorway opens back onto the walk.
 place(-20.77,0,52*foot,0,()=>{
  turn(0,-62,0,18.37,15.95,61,WALL,48)
  turn(0,-1,0,15.95,15.43,11.61,WALL,48)
  ring(0,10.27,0,15.72,.57,48,TRIM)
  turn(0,10.83,0,16.09,.45,20.57,SLATE,48)
  turn(0,30.31,0,1.21,.29,2.78,COPPER,18)
  finial(0,32.42,0,9.12,.55)
  radial(6,15.94,()=>slit(0,4.26,-.19,1.08,3.84,-2))
  radial(6,16.29,()=>slit(0,-9.32,-.02,1.03,3.73,-2),-.23)
  place(0,0,-15.73,PI,()=>gate(0,3.41,.15,3.42,5.38,1))
 })
 finish('South terrace & pepperpot')
}
function shell(){
 // Stone walls surround an empty room. Under the shingles the separate wood
 // lining slopes up at the 20-degree angle to the vertical on the film drawing.
 block(middle,-5,0,width,5.15,42.17,PAVING)
 block(back-.96,0,0,2.06,eave,42.46)
 block(front+.96,0,0,2.06,eave,42.46)
 for(let s of [-1,1]){
  const m=s*(outside+inside)/2
  block(middle,0,m,width,eave,outside-inside)
  let a=[back-1.99,eave,s*21.96],b=[front+2,eave,s*21.96],c=[front+2,peak,0],d=[back-1.99,peak,0]
  face(a,b,c,d,SLATE,1,[0,0,width+4,0,width+4,57.47,0,57.47])
  face([back,eave-.5,s*inside],[front,eave-.5,s*inside],[front,peak-5,0],[back,peak-5,0],WOOD,.82)
  face(a,b,[front+2,eave-.38,s*16.9],[back-2,eave-.38,s*16.9],TRIM)
  for(let h of [0,5.46,27.91,47.21]){
   const X=s*21.86*(1-h/(peak-eave))
   block(middle,eave+h,X,width+4,.31,.49,COPPER)
  }
  place(middle,0,s*outside,s>0?0:PI,()=>{
   for(let h of [1.23,52.76])block(0,h,.38,width+3.9,.54,1.61,CARVE)
   // Stop the middle string course just clear of the hood over the
   // double-width east window on each elevation.
   for(const side of [-1,1]){
    const a=side*(width/2+1.95),b=s*4.5*bay+side*3.17
    block((a+b)/2,29.93,.38,Math.abs(a-b),.54,1.61,CARVE)
   }
   block(0,53.57,0,width+4,1.13,2.74,TRIM)
   for(let j=0;j<=11;j++){
    const x=(j-5.5)*bay
    if(j!==(s===1?10:1)){
     buttress(x,.1,.01,3.98,3.53,53.57,2)
     block(x,27.5,1.19,3.79,2.61,2.55,WALL)
     stonePeak(x,52.9,1.47)
    }
    if(j===11)continue
    let cx=x+bay/2
    const jj=s===1?j:10-j
    if(jj<9){
     hallGlass(cx,4.25,.06,5.11,22.05,2,rnd(.41,.99))
     hallGlass(cx,32.46,.06,5.01,11.53,2,rnd(.39,.99))
    }else if(jj===9){
     hallGlass(cx+s*bay*.5,4.28,.06,10.41,25.61,4,.69)
     windowAt(cx+s*bay*.5,37.11,.06,5.21,6.27,2,true,.46)
    }
    for(let j=0;j<3;j++){
     const rise=7.32+14.77*j
     dormer(cx,54.31+rise,1.67-rise*.413,3.32,6.18,4.65)
    }
   }
   for(let j=0;j<34;j++)block((j-16.5)*4.22,54.15,.09,2.42,2.51,1.48,TRIM)
  })
 }
 for(let k of [-1,1])place(k>0?front+2.05:back-2.05,0,0,-half*k,()=>{
  face([-21.89,eave-.31,0],[21.89,eave-.31,0],[0,peak+.02,0],null,WALL)
  for(let s of [-1,1]){
   beam([s*22.01,eave,.44],[0,peak+.85,.44],1.57,1.65,TRIM)
   for(let j=0;j<16;j++){
    let x=(21.28-j*1.32)*s
    block(x,eave+3.21*j,.4,1.58,3.68,1.55,TRIM)
    block(x,eave+3.21*j+3.33,.49,1.74,.52,1.87,CARVE)
   }
  }
  finial(0,peak+.73,.34,7.96,.59)
  if(k<0)hallGlass(0,4,.12,24.47,44.38,6,.93)
  windowAt(0,65,.17,5.72,13.54,2,true,.67,true)
  for(let h of [85,94])slit(0,h,.19,1.56,3.82)
 })
 block(middle,peak-.25,0,width+4,.76,1.33,CARVE)
 // Octagonal lantern.
 ring(0,97.79,0,4.09,13.69,8,TRIM)
 radial(8,3.97,()=>windowAt(0,106,.2,1.86,5.62,1,true,.84))
 turn(0,111.56,0,4.72,.17,18.6,SLATE,8)
 finial(0,129.97,0,5.41,.41)
 finish('Great Hall · dressed stone, three tiers of dormers & lantern')
}

function hammerbeam(){
 // Section B. Each truss is solid timber, with openwork above the double arch,
 // paired hammer posts, short braces and three purlin levels.
 for(let s of [-1,1]){
  const a=[s*inside,53.52,0],end=[0,102.42,0]
  beam(a,end,1.07,1.32,WOOD)
  beam([s*(inside-.73),53.41,0],[0,100.36,0],.77,.65,WOOD)
  beam([s*17.21,53.45,0],[s*9.07,53.45,0],1.05,.95,WOOD)
  beam([s*9.71,53.27,0],[s*9.71,74.49,0],.73,.93,WOOD)
  turn(s*9.69,52.18,0,.11,.83,1.48,WOOD,8)
  let last=[]
  for(let j=0;j<=8;j++){
   let t=j/8
   let p=[s*(17.37-7.54*(1-cos(t*half))),44.38+8.94*sin(t*half),0]
   let q=[s*(9.72*cos(t*half)),53.84+15.53*sin(t*half),0]
   let v=[s*17.03*(1-t),44.46+24.96*(2*t-t*t),0]
   if(j){
    for(let [x,y,r] of [[last[0],p,.51],[last[1],q,.64],[last[2],v,.78]])beam(x,y,r,r,WOOD)
   }
   last=[p,q,v]
  }
  for(let j=0;j<4;j++){
   const x=11.61+j*1.15
   let h=99.7-x*2.75
   if(h>54.1)beam([x*s,53.74,0],[x*s,h,0],.21,.21,WOOD)
  }
 }
 for(let [y,w,n] of [[70.41,22.53,16],[85.08,12.62,10]]){
  beam([-w/2,y,0],[w/2,y,0],1,.85,WOOD)
  for(let i=0;i<=n;i++){
   const x=(i/n-.5)*w,H=Math.min(y+14.69,100.4-Math.abs(x)*2.74)
   if(H>y+.12)block(x,y,0,.23,H-y,.31,WOOD)
   if(i<n&&H>y+4)arch(x+w/n/2,H-2.35,0,w/n-.22,2.13,.12,WOOD,1,true,6)
  }
 }
}
function joinery(){
 for(let i=0;i<=11;i++){
  const X=back+bay*i
  place(X,0,0,half,hammerbeam)
  if(i===11)continue
  for(let k of [-1,1])place(X+bay*.5,0,k*inside,k>0?PI:0,()=>{
   hallGlass(0,3.94,.13,5.24,22.02,2,2.12+.08*(i%4))
   hallGlass(0,32.47,.13,5.12,11.87,2,2.1+.08*(i%4))
   block(0,0,.21,bay,3.58,.49,WOOD)
   for(let x=-4;x<=4;x++){
    const u=x*1.37
    block(u,0,.5,.17,3.56,.21,WOOD,.78)
    arch(u-.68,1,.53,1.04,2.03,.12,WOOD,1.13)
   }
   for(let y of [.33,3.43,29.84,53.41])block(0,y,.38,bay,.55,.97,y>20?TRIM:WOOD)
   const x=bay*.5
   block(x,0,.13,1.39,44.61,1.01,WALL)
   for(let j of [-1,1])turn(x+.57*j,3.69,.68,.29,.29,40.34,TRIM,8)
   for(let y of [3.72,29.64,43.69])block(x,y,.28,2.15,.86,2.01,CARVE)
   for(let y of [44.3,69.94,84.16]){
    let z=Math.max(.53,(y-53.2)/2.73)
    arch(0,y,z,bay-1.08,8.16,.47,WOOD,1,true,14)
    block(0,y+8.02,z,bay,.46,.49,WOOD)
   }
  })
 }
 for(let s of [-1,1]){
  place(s<0?back+.19:front-.15,0,0,s*half,()=>{
   // Close off the gable over each end of the room.
   face([-inside,53.39,0],[inside,53.39,0],[0,102.45,0],null,WALL)
   if(s<0)hallGlass(0,5.39,.05,23.44,43.82,6,2.47)
   else {
    gate(0,0,.03,13.62,24,6)
    hallGlass(0,28.38,.11,14.76,20.18,4,2.22)
   }
   for(let j of [-1,1]){
    block(j*14.79,0,.46,1.75,45,1.66,TRIM)
    if(s<0)gate(j*13.81,1.76,1.21,4.19,9.38,2)
   }
   windowAt(0,64,.05,5.77,14.17,2,true,2.2,true)
  })
  for(let t of [0,6,12,18,25,32,39,46]){
   let z=inside*(1-t/48.66)
   block(middle,eave+t-.81,s*z,width,.69,.83,WOOD,1.27)
  }
 }
 finish('Great Hall · hammerbeam trusses & panelling','interior')
}
export function greatHall(){
 seed(340)
 place(baseX,0,baseZ,bearing,()=>{
  terrace()
  place(0,galleryFloor,0,0,()=>{
   shell();joinery();banquet()
  })
 })
}

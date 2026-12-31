import {
  PI,half,place,block,beam,face,turn,ridge,disk,finish,TRIM,WALL,CARVE,WOOD,PAVING,COBBLES,
  GRANITE
} from './mesh.js'
import {arch,opening,buttress,finial,pinnacle,slit} from './detail.js'
import {lamp} from './lanterns.js'
import {flambeau} from './viaduct.js'
import {baseX,baseZ,bearing,galleryFloor,foot} from './survey.js'

// F1114C. Repeated pairs of inner and outer columns create an open passage.
function walk(length,count,width=13.8){
 const p=length/count
 for(let side of [-1,1])place(0,0,side*width/2,side>0?0:PI,()=>{
  const d=p*.788
  for(let j=0;j<count;j++){
   let x=p*(j+.5)-length/2
   opening(x,0,0,d,13.84,1.36,p,15.91,TRIM,.92,true,.43,12)
   const h=3.2
   block(x,0,0,d,h,1.02,WALL)
   block(x,h-.34,0,d+.15,.41,1.37,CARVE)
   for(let i=-1;i<=1;i++){
    const u=x+d/3*i
    arch(u,h,.06,d*.29,6.84,.301,CARVE,1,true,8,.09)
    arch(u,h,-.11,d*.29,6.84,.301,TRIM,1,true,8,-.09)
    if(i<1)block(u+d/6,h,0,.41,5.61,.77,TRIM)
   }
   for(let k of [-1,1]){
    arch(x+k*d*.176,8.22,.14,d*.33,3.44,.34,CARVE,1,true,8)
    disk(x+k*d*.164,10.38,.18,.55,.31,TRIM,12)
   }
   disk(x,11.82,.06,.79,.51,CARVE,16)
   if(j<count-1){
    const u=x+p*.5
    block(u,0,.3,1.67,14.82,1.91,TRIM)
    for(let [yy,w,h] of [[0,2.54,1.39],[1.39,2.19,.48],[8.56,2.33,.51],[14.65,2.34,.91]])block(u,yy,.31,w,h,w,CARVE)
    turn(u,.71,-1,.59,.47,14.61,TRIM,8)
    if(j%2===1&&side===1)pinnacle(u,16.13,.11,8.66,1.78)
   }
  }
  block(0,14.93,0,length,.77,1.96,CARVE)
  block(0,15.78,0,length,.55,2.18,TRIM)
  block(0,16.19,0,length,.38,2.52,CARVE)
 })
 block(0,15.61,0,length,.64,width,TRIM)
 block(0,16.28,0,length,.23,width-.56,PAVING)
 for(let i=0;i<=count;i++){
  const x=i*p-length/2
  block(x,15.07,0,.75,.6,width,WOOD)
  for(let s of [-1,1])beam([x,11.85,s*(width*.5-.61)],[x,15.31,s*3.57],.36,.44,WOOD)
 }
}
function archway(s){
 // Paired gatehouses astride the axial entrance. Build the arch on all four sides.
 place(239.67,0,18.2*s,0,()=>{
  for(let k of [-1,1]){
   place(k*9.26,0,0,-k*half,()=>{
    opening(0,0,0,5.28,11.84,1.57,11.42,20.6,WALL,1,true,.67)
    slit(0,13.18,.87,1.28,4.39)
    face([-5.72,20.45,.83],[5.72,20.45,.83],[0,31.49,.83],null,WALL)
    block(0,18.78,.88,1.33,5.87,.72,TRIM)
    for(let i of [-1,1]){
     beam([i*5.97,20.41,1.01],[0,32.1,1.01],.74,.91,CARVE)
     buttress(i*4.68,0,.84,1.76,1.25,19.73,3,5)
    }
    finial(0,31.51,1.01,5.44,.43,TRIM)
   })
   place(0,0,5.07*k,k===1?0:PI,()=>{
    opening(0,0,0,10,14.29,1.26,17.1,19.9,WALL,1,true,.81)
    arch(0,0,.96,10.57,14.74,.76,CARVE,.97,true,16,.18)
    block(0,19.39,.41,18.53,.83,1.58,CARVE)
    for(let j of [-1,1]){
     turn(5.57*j,0,.91,.49,.49,6.17,TRIM,10)
     block(5.57*j,5.2,.91,1.4,.59,1.31,CARVE)
    }
   })
  }
  ridge(0,20.05,0,19.53,12.18,11.7)
  for(let k of [-1,1])flambeau(231.3-239.67,0,k*6.44,5.52,.87)
 })
}
export function entranceCourt(){
 place(baseX,0,baseZ,bearing,()=>{
  block(162,-91,0,184,89,147.21)
  block(162,-2.3,0,184.6,1.94,148.07,TRIM)
  block(162,-.45,0,184.68,.45,148.23,PAVING)
  // F1114C, four beds of granite chippings. The transverse lane is 22 ft 2 in.
  // One corner is clipped to clear the curved wall of the staircase tower.
  block(165.55,.002,0,126.2,.019,90.58,COBBLES)
  const length=(53+7/12)*foot,gap=(22+2/12)*foot
  for(let i of [-1,1]){
   for(let j of [-1,1]){
    const x=165.56+i*(gap+length)/2,w=(i<0?32.75:33+4/12)*foot
    const z=j*(i<0?12.38:12+8/12)*foot
    const a=x-length/2,b=x+length/2,c=z+w*j
    const pts=[[a,z],[b,z],[b,c],...(i===-1&&j===-1?[[a+7.23,c],[a,c+7.92]]:[[a,c]])]
    for(let m=0;m<pts.length;m++){
     const [l,L]=pts[m],[r,R]=pts[(m+1)%pts.length]
     face([l,.044,L],[r,.044,R],[x,.044,(c+z)*.5],null,GRANITE)
     beam([l,.041,L],[r,.041,R],.277,.071,TRIM,.9)
    }
   }
   // Two-foot margin slabs face the inner cloister.
   for(let p=0;p<73;p++)block(103.38+p*1.727,.018,i*46.082,1.683,.038,1.726,TRIM,.83+p%5*.022)
   for(let p=-26;p<=26;p++)block(165.55+i*63.93,.017,p*1.727,1.72,.037,1.69,TRIM,.81+p%3*.022)
  }
  const rise=galleryFloor/11
  for(let n=0;n<10;n++){
   let h=(n+1)*rise,w=(43+8/12-2*n)*foot
   const u=93.9+(9.5-n)*foot
   block(u,0,0,foot+.01,h,w,TRIM)
   block(u+foot/2,h-.097,0,.11,.12,w+.09,CARVE)
  }
  block(93.85,0,0,.37,10*rise,20.79,TRIM)
  block(88,10*rise-.042,0,.19,rise+.05,13.98,CARVE)
  // High transverse cloister, then the two ranges alongside the court.
  place(163.84,0,59.29,0,()=>walk(158.21,15))
  place(177.17,0,-59.29,PI,()=>walk(123.5,12))
  for(let k of [-1,1]){
   place(239.7,0,38.26*k,half,()=>walk(29.74,3,13.91))
   archway(k)
   place(86.5,0,37.86*k,half,()=>walk(k===1?29.01:25.81,3,12.88))
   for(let j=0;j<5;j++){
    let x=119.9+j*23.3
    lamp(x,0,50.11*k,6.12,.54)
   }
   for(let z of [27,49])lamp(230,0,k*z,5.22,.54)
   for(let x of [85.3,242.67])pinnacle(x,16.21,k*66.19,12.87,2.39)
  }
  // Crenellated walls support the perimeter walk, leaving a stair exit on the lake side.
  for(let k of [-1,1])place(162,0,73.64*k,k===1?0:PI,()=>{
   for(let j=0;j<49;j++){
    const u=(j-24)*3.737
    block(u,-5.36,.16,1.79,3.47,1.68,TRIM)
    block(u,-3.78,.44,2.12,1.6,1.78,CARVE)
    if(k===1&&Math.abs(u-77.3)<5||k===-1&&u>45)continue
    block(u,0,.04,3.74,1.62,1.46,TRIM)
    block(u,1.61,.05,3.21,1.71,1.55,TRIM)
    block(u,3.27,.05,3.26,.24,1.63,CARVE)
   }
   block(0,-7,.24,183,.69,1.43,TRIM)
   for(let j=-3;j<=3;j++)buttress(j*26,-70,.04,3.71,3.19,62.91,2)
  })
  for(let k of [-1,1]){
   place(253.94,0,k*44.78,-half,()=>{
    block(0,0,0,58,1.58,1.41,TRIM)
    for(let j=0;j<16;j++)block((j-7.5)*3.62,1.55,0,3.26,1.91,1.47,TRIM)
   })
   flambeau(239.3+k*4.48,0,73.42,5.31,.92)
  }
 })
 finish('Main courtyard · tracery, paired gatehouses & terraces')
}

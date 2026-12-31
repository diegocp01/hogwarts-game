import {PI,half,sin,cos,place,segment,block,beam,turn,profile,finish,TRIM,WALL,PAVING,CARVE} from './mesh.js'
import {arch,opening,gate,ring,slit} from './detail.js'
import {flambeau} from './viaduct.js'
import {foot} from './survey.js'

// F1113D. The terrace at F is 156 feet across, with a projecting 18 ft
// radius lookout between the two newels. The service walk at E is lower.
function parapet(x,z,X,Z,y=0){
 segment(x,z,X,Z,len=>{
  block(0,y,0,len,2.84,1.15,TRIM)
  block(0,y+2.81,0,len+.16,.34,1.54,CARVE)
  block(0,y-.88,0,len,.88,1.85,CARVE)
  const n=Math.round(len/3.44)
  for(let i=0;i<n;i++){
   let u=len*((i+.5)/n-.5)
   arch(u,y+.13,.63,len/n*.69,2.28,.26,CARVE,.93,false,8,.11)
   block(u,y-3.45,.37,.89,2.66,1.74,TRIM)
   block(u,y-2,.67,1.44,.97,1.55,CARVE)
  }
 })
}
function newel(x,z,r=5.18){
 turn(x,-86,z,r+2.36,r,72,WALL,24)
 turn(x,-14,z,r,r,14,WALL,24)
 ring(x,-8.23,z,r+.18,.61,24)
 ring(x,-2,z,r+.52,1.37,24)
 ring(x,-.63,z,r+.76,.69,24,PAVING)
 for(let j=-2;j<=2;j++)place(x,0,z,j*PI/5,()=>slit(0,-6.46,r+.08,1.18,3.55,-2))
}
export function link(){
 const r=18*foot,front=581.14,midZ=574.23
 block(939,-104,566.22,134.68,103.41,29.84,WALL)
 block(939,-.59,566.22,134.68,.59,29.84,PAVING)
 for(let j=0;j<6;j++){
  block(939,0,569.46-1.06*j,24.8-.32*j,.36*(j+1),1.14,TRIM)
  block(939,.36*(j+1)-.14,570.01-1.06*j,24.93-.32*j,.15,.22,CARVE)
 }
 // A drum projecting over the ravine. Keep the full length of the terrace open.
 turn(939,-103,midZ,r*.67,r*.56,68,WALL,48)
 profile(939,0,midZ,[[-35,.56*r],[-30,.58*r],[-27,.62*r],[-16,.97*r],[-15,r],[-.56,r]],WALL,48)
 ring(939,-.67,midZ,r+.06,.69,48,PAVING)
 for(let h of [-16,-15,-4.58,-2.98,-1.04])ring(939,h,midZ,r+(h===-16?.08:.57),.61,48)
 let a=Math.acos((front-midZ)/r),extent=r*sin(a)
 for(let i=0;i<14;i++){
  const u=a*(i/7-1),v=u+a/7
  parapet(939+sin(u)*r,midZ+cos(u)*r,939+sin(v)*r,midZ+cos(v)*r)
  if(i%2===0)place(939,0,midZ,-(u+v)/2,()=>slit(0,-12.22,r+.05,1.36,4.51,-2))
 }
 for(let k of [-1,1]){
  let x=939+k*67
  newel(x,front)
  parapet(939+k*extent,front,x,front)
  flambeau(x,0,front,5.72,1.04)
  flambeau(939+k*extent,0,front,5,.82)
  for(let i=0;i<3;i++){
   let u=939+k*(20.4+i*16.5)
   block(u,-91,front,3.4,87.96,3.22,TRIM)
   for(let y of [-25,-5])block(u,y,front,4.31,1.03,4.07,CARVE)
  }
 }
 parapet(1006,front,1006,568)
 // Stair rises from 155 ft 10 in over the lake to the court at 184 ft 6 in.
 const low=(155+10/12-184.5)*foot
 block(839,-73,614,15.91,73+low,38,WALL)
 block(839,low-.28,614,16,.33,38,PAVING)
 place(839.05,low,615,-half,()=>gate(0,0,0,5.73,12.74,3))
 parapet(846.6,607,846.6,632,low)
 parapet(846.6,632,838.8,632,low)
 segment(842,604,873.3,577,l=>{
  const n=42,step=l/n,dy=-low/n
  opening(0,-84,0,l*.78,54,7.47,l,84+low,WALL,.86,false,.82,18)
  for(let i=0;i<n;i++){
   const y=low+(i+1)*dy,X=-l*.5+step*(i+.5)
   block(X,low-.12,0,step+.012,y-low+.12,7.5,WALL)
   block(X,y-.32,0,step+.15,.33,7.6,TRIM)
   for(let s of [-1,1])block(X,y-.5,s*3.62,step+.02,3.02,1.04,TRIM)
  }
  for(let s of [-1,1]){
   for(let h of [-1.5,2.52])beam([-l*.5,low+h,s*3.62],[l*.5,h,s*3.62],1.45,.51,CARVE)
  }
 })
 finish('E and F · stepped link, terrace & lookout')
}

import {
  PI,half,sin,cos,atan2,seed,place,face,block,beam,turn,disk,finish,WOOD,TRIM,CARVE,IRON,
  BRASS,PAVING,FLAME,PORTRAIT,MARBLE,PLASTER,GILT
} from './mesh.js'
import {arch,windowAt,gate} from './detail.js'
import {foot} from './survey.js'
import {ratios} from './portraits.js'

// A static interpretation of the first two films' miniature. Two opposed
// runs turn about adjacent wells and cross over near the ends. In plan the
// paths are formed from three squares, each eighteen drawing units across.
const step=10*foot,N=16,w=7.6,run=18-w,max=18,ceiling=175.8
const x0=31.46,z0=13.46
const flightPath=[
 [-27,9],[-27,-9],[-9,-9],[9,-9],
 [27,-9],[27,9],[9,9],[9,-9],
 [27,-9],[27,9],[9,9],[9,-9],
 [27,-9],[27,9],[9,9],[-9,9],
 [-27,9],[-27,-9],[-9,-9]
]
function spindle(x,y,z,r){
 // Low-sided turned balusters cast the characteristic striped shadows.
 const p=[[0,.96],[.27,.96],[.32,.66],[.54,.42],[.93,.83],[1.19,.84],[1.39,.53],[2.02,.34],[2.15,.78],[2.28,.81]]
 for(let j=0;j<6;j++){
  const a=j*PI/3,b=a+PI/3
  const P=(i,t)=>[x+cos(t)*r*p[i][1],y+p[i][0],z+sin(t)*r*p[i][1]]
  for(let i=1;i<p.length;i++)face(P(i-1,a),P(i-1,b),P(i,b),P(i,a),CARVE,.86)
 }
}
function newel(x,z){
 block(x,-.28,z,.64,3.17,.64,MARBLE)
 for(let [y,d,h] of [[-.22,.86,.72],[.52,.78,.18],[2.09,.76,.15],[2.73,.83,.28],[2.99,.93,.12]]){
  block(x,y,z,d,h,d,CARVE)
 }
 for(let k of [-1,1])block(x,.93,z+.314*k,.275,1.01,.03,WOOD,.62)
 turn(x,3.12,z,.23,.32,.18,TRIM,8)
 turn(x,3.29,z,.32,.067,.39,TRIM,8)
}
function rail(x,y,z,X,Y,Z,count){
 const at=(t,h)=>[x+(X-x)*t,y+(Y-y)*t+h,z+(Z-z)*t]
 for(let [h,d,b,m] of [[-.165,.59,.68,MARBLE],[.21,.57,.18,TRIM],[2.51,.54,.26,CARVE],[2.67,.72,.19,TRIM],[2.82,.65,.13,WOOD]]){
  beam(at(0,h),at(1,h),d,b,m)
 }
 for(let i=0;i<count;i++)spindle(...at((i+.5)/count,.22),.231)
}
function marbleFlight(a,b,j){
 const angle=atan2(b[1]-a[1],b[0]-a[0])
 place((a[0]+b[0])/2,j*step,(a[1]+b[1])/2,angle,()=>{
  const x=-run*.5,dx=run/N,dy=step/N
  // Separate nosings and vertical faces. Under every flight is a raking stone slab.
  for(let i=0;i<N;i++){
   let u=x+i*dx,h=i*dy
   planeOfStep(u,h,dx,dy)
   if(i%2===0)block(u+.023,h+.17,0,.046,.065,w-.85,TRIM)
  }
  beam([x-.38,-.74,0],[-x+.29,step-.74,0],w-.54,1.17,MARBLE,.83)
  for(let sign of [-1,1]){
   const z=sign*(w*.5-.29)
   rail(x,0,z,-x,step,z,12)
   beam([x-.56,-1.1,z],[-x+.17,step-1.1,z],.68,.75,MARBLE)
   beam([x-.56,-1.51,z],[-x+.21,step-1.51,z],.75,.14,TRIM)
   face([x-.03,-.96,z],[-x,step-.96,z],[-x,step,z],[x,0,z],TRIM)
  }
 })
}
function planeOfStep(x,y,dx,dy){
 const z=w/2-.25
 face([x,y,-z],[x,y,z],[x,y+dy,z],[x,y+dy,-z],MARBLE,.78)
 face([x,y+dy,z],[x+dx,y+dy,z],[x+dx,y+dy,-z],[x,y+dy,-z],MARBLE)
 block(x,y+dy-.11,0,.15,.119,w-.46,TRIM,1.07)
 for(let k of [-1,1])face([x,y,k*z],[x+dx,y+dy,k*z],[x,y+dy,k*z],null,TRIM)
}
function light(x,y,z,h=2.6){
 turn(x,y-h,z,.057,.057,h,IRON,6)
 turn(x,y-h-.21,z,.69,.18,.48,BRASS,8)
 turn(x,y-h-1.19,z,.44,.62,1.04,FLAME,8)
 turn(x,y-h-1.61,z,.11,.53,.48,IRON,8)
 for(let j=0;j<6;j++){
  let a=j*PI/3
  beam([x+cos(a)*.48,y-h-1.22,z+sin(a)*.48],[x+cos(a)*.68,y-h-.13,z+sin(a)*.68],.086,.091,IRON)
 }
}
function landing(a,j,prev,next){
 const [x,z]=a,y=j*step
 place(x,y,z,0,()=>{
  block(0,-1.64,0,w+.05,1.39,w+.05,MARBLE)
  block(0,-.27,0,w+.16,.27,w+.16,PAVING,1.14)
  block(0,-1.74,0,w+.15,.23,w+.15,CARVE)
  for(let k of [-1,1]){
   for(let s of [-1,1])newel((w/2-.29)*k,(w/2-.29)*s)
   for(let u of [-2.36,2.36])beam([u,-1.58,1.72*k],[u,-2.21,3.54*k],.32,.55,TRIM)
  }
  const space=w*.5-.29
  for(let angle of [0,half,PI,-half]){
   const X=x+Math.round(-sin(angle))*18,Z=z+Math.round(cos(angle))*18
   if(Math.abs(Z)>10||prev&&X===prev[0]&&Z===prev[1]||next&&X===next[0]&&Z===next[1])continue
   place(0,0,0,angle,()=>rail(-space,0,space,space,0,space,7))
  }
  block(0,-.31,4.04*Math.sign(z),w,.33,.98,PAVING)
  light(0,-1.72,0,j===0?1.36:2.64)
 })
}
let idx=0
function portrait(x,y,z,w,h){
 const id=(idx*11+Math.floor(idx/36)*7+4)%36
 idx++
 const r=ratios[id],hh=Math.min(h,w*r),ww=hh/r
 y+=(h-hh)*.5
 const u=id%6/6,v=1-(1+Math.floor(id/6))/6
 const q=.001
 face([x-ww/2,y,z+.083],[x+ww/2,y,z+.083],[x+ww/2,y+hh,z+.083],[x-ww/2,y+hh,z+.083],PORTRAIT,1,
   [u+q,v+q,u+1/6-q,v+q,u+1/6-q,v+1/6-q,u+q,v+1/6-q])
 const t=ww>.3?Math.min(.34,.078*ww):.077
 for(let s of [-1,1]){
  for(let [off,d,b,m,g] of [[.51,1,.09,WOOD,.91],[.15,.29,.244,GILT,.88],[.81,.43,.17,GILT,.73]]){
   let len=d*t
   block(x+s*(ww/2+t*off),y-t,z+b,len,hh+t*2,b*1.04,m,g)
   block(x,y+.5*hh+s*(hh*.5+t*off)-len*.5,z+b,ww+1.52*t,len,b*1.04,m,g)
  }
  if(hh>3.6)for(let v of [y,hh+y])disk(x+s*(ww/2+t*.62),v,z+.31,t*.94,t*.37,GILT,8)
 }
 if(hh>4.25)block(x,y-t*.83,z+.329,.21*ww,t*.71,.029,BRASS,.75)
}
function stairWalls(){
 const h=ceiling+10
 block(0,-11.6,0,x0*2+2,1.61,z0*2+2,PAVING)
 for(let s of [-1,1]){
  place(0,0,z0*s,s>0?PI:0,()=>{
   block(0,-10,-.44,x0*2,h,.88,PLASTER)
   for(let i=-3;i<=3;i++){
    block(i*9,-10,.06,.32,h,.32,TRIM,.82)
    block(i*9,-10,.28,.13,h,.19,WOOD)
   }
   for(let j=0;j<=max;j++){
    let H=j*step
    const here=flightPath[j]
    // Each landing leads to a different archway, with oak boards and a ribbed hood.
    const door=here[1]===s*9?here[0]*-s:here[0]*s
    gate(door,H,.06,4.91,8.19,3)
    arch(door,H,.04,7.6,9.81,.49,TRIM,1,true,14,.41)
    for(let sign of [-1,1]){
     block(door+3.68*sign,H,.39,.31,5.29,.5,TRIM)
     block(door+3.68*sign,H+4.69,.39,.63,.59,.92,CARVE)
    }
    for(let i=-3;i<=3;i++){
     const x=i*9
     if(x===door)continue
     const last=flightPath[j-1]
     const below=last&&(last[1]===s*9?last[0]*-s:last[0]*s)===x
     const y=H+(below?2.01:.59),avail=below?5.32:6.98
     if((j*13+i*53+s)%3===0){
      for(let u of [-1,1])portrait(x+2.03*u,y,.23,3.23,avail)
     }else{
      portrait(x,y,.21,6.85,avail)
     }
    }
   }
   for(let i=-3;i<=3;i++){
    portrait(i*9,-8.49,.17,6.77,6.74)
    windowAt(i*9,166.64,.06,5.41,7.84,2,true,2.27)
   }
   for(let y of [-9.4,-.38,165.19,174.89])block(0,y,.16,x0*2,.44,.55,CARVE)
  })
  place(x0*s,0,0,s*half,()=>{
   block(0,-10,-.49,z0*2+1,h,.98,PLASTER)
   for(let i=-1;i<=1;i++){
    let x=i*8.67
    block(x-4.32,-10,.32,.83,h,.96,TRIM)
    block(x-3.95,-10,.72,.28,h,.51,CARVE)
    for(let j=0;j<5;j++){
     const y=-7.9+j*4*step
     if(i===0){
      windowAt(0,y+.77,.06,6.13,29.86,3,true,2.05,true)
      for(let t=1;t<=3;t++)block(0,y+6.23*t,.26,6.35,.37,.44,TRIM)
     }else{
      for(let k=0;k<4;k++)portrait(x,y+k*step+.71,.11,6.41,6.95)
     }
     block(x,y+33.34,.11,8.68,.91,1.03,CARVE)
    }
    windowAt(x,166.64,.11,5.67,7.85,2,true,2.23,true)
   }
  })
 }
 block(0,175.85,0,x0*2+1,.71,z0*2+1,WOOD,.67)
 for(let i=-3;i<=3;i++)place(i*9,0,0,half,()=>{
  arch(0,164.82,0,25.1,10.61,.87,WOOD,1.11,false,20,.45)
  block(0,174.32,0,27,.93,.82,WOOD)
  for(let k of [-1,1])beam([k*12.72,168,0],[4.67*k,174.78,0],.49,.72,WOOD)
  light(0,174.32,0,3.84)
 })
 for(let i=-4;i<=4;i++)block(0,175.31,i*2.97,x0*2,.63,.42,WOOD)
}
export function staircase(){
 seed(771)
 idx=0
 place(838,0,733,0,()=>{
  stairWalls()
  finish('Stairwell · leaded windows, portraits and doorways','stairWall')
  for(let k=0;k<2;k++)place(0,0,0,k*PI,()=>{
   for(let [i,a] of flightPath.entries()){
    const b=flightPath[i+1]
    landing(a,i,flightPath[i-1],b)
    if(b)marbleFlight(a,b,i)
   }
   finish(k?'Grand Staircase · west flights':'Grand Staircase · east flights','stairs')
  })
 })
}

import {
  PI,half,sin,cos,tau,rnd,seed,place,radial,face,plane,block,beam,turn,profile,finish,WOOD,
  TRIM,IRON,COPPER,BRASS,PAVING,BLACK,GLAZING,LEAF,CLAY,FLOWER
} from './mesh.js'
import {lamp} from './lanterns.js'

// A leaf is a curved ribbon with a raised midrib and a drooping tip.
// Grow broad leaves, spiky rosettes and flowering plants from the same pot.
function plant(x,y,z,h,bloom,shade){
 const r=.49+.064*h
 turn(x,y,z,r*.62,r,.81,CLAY,9,shade)
 turn(x,y+.71,z,r+.074,r+.067,.16,CLAY,9,shade*1.12)
 turn(x,y+.87,z,r*.92,r*.92,.019,BLACK,9)
 let phase=rnd(0,tau),n=bloom?8:11
 for(let i=0;i<n;i++){
  const t=phase+i*2.4,dx=cos(t),dz=sin(t)
  const w=rnd(.13,.25)*h,l=rnd(.68,1.06)*h
  const p=(d,v,u)=>[x+l*d*dx-w*dz*u,y+.87+l*v,z+l*d*dz+w*dx*u]
  const gain=rnd(.7,1.24),k=(i+.3)/n
  const base=p(.01,.02,0),middle=p(.22,.36+.46*k,0),tip=p(.75-k*.55,.14+k*.87,0)
  for(let sign of [-1,1]){
   const end=p(.35,.27+.45*k,sign*.58)
   face(base,end,middle,null,LEAF,gain)
   face(middle,end,tip,null,LEAF,gain)
  }
 }
 if(bloom){
  const Y=y+h+.99
  turn(x,y+.86,z,.036,.023,h+.19,LEAF,5)
  turn(x,Y,z,.09,.18,.32,BRASS,6)
  for(let i=0;i<6;i++){
   let a=i*PI/3
   face([x,Y,z],[x+.33*sin(a-.46),Y+.18,z+.33*cos(a-.46)],
    [x+.6*sin(a),Y+.42,z+.6*cos(a)],
    [x+.33*sin(a+.46),Y+.18,z+.33*cos(a+.46)],FLOWER,shade)
  }
 }
}
function bench(x,z,l){
 block(x,2.04,z,l,.22,3.57,WOOD,1.34)
 block(x,1.8,z,l,.25,3.01,IRON)
 for(let i=-3;i<=3;i++)for(let s of [-1,1]){
  const u=x+(l-1)*i/6
  block(u,.11,z+s*1.27,.19,1.89,.21,IRON)
  beam([u,.45,z+s*1.27],[u,1.84,z],.16,.14,IRON)
 }
}
export function herbs(l,kind){
 const pitch=l/Math.round(l/4)
 block(0,.18,0,l-.16,.11,15.76,PAVING)
 for(let s of [-1,1]){
  bench(0,s*4.77,l-5.8)
  const n=Math.floor((l-5.8)/pitch)
  for(let j=0;j<n;j++){
   const x=(j-(n-1)*.5)*pitch
   plant(x,2.27,s*4.92,rnd(2.21,5.24),j%4===kind%4,rnd(.72,1.15))
   if(j%3===0){
    const ox=x+1.73,oz=s*3.24
    block(ox,2.31,oz,.08,.74,.09,WOOD)
    block(ox,3.04,oz,.76,.46,.055,BRASS)
   }
  }
  for(let i=-2;i<=2;i++){
   const x=i*l*.207
   beam([x,9.41,8.06*s],[x,14.81,0],.23,.18,COPPER)
   beam([x,5.3,7.77*s],[x,9.25,5.01*s],.16,.22,COPPER)
   if(s===1){
    beam([x,9.27,-7.93],[x,9.27,7.93],.2,.25,COPPER)
    beam([x,9.28,0],[x,15.21,0],.16,.16,COPPER)
   }
  }
  if(kind%3!==2)lamp(s*l*.27,.17,-2.44*s,6.77,.61)
 }
}
export function garden(){
 seed(1846)
 // Low potting beds flank the entry to the domed palm house.
 for(let s of [-1,1])for(let j=0;j<2;j++)place(938+s*9.35,0,222+j*23,half,()=>{
  block(0,.13,0,15,.71,5,TRIM)
  block(0,.83,0,14.24,.08,4.17,WOOD,.47)
  for(let i=-2;i<=2;i++)plant(i*2.72,.87,0,rnd(1.96,3.57),i%2===0,rnd(.75,1.08))
 })
 for(let z of [286,320,350,384,418])lamp(1025,.12,z,5.22,.63)
 for(let x of [751,802,846,899,973,1022])lamp(x,.24,231,5.22,.58)
 for(let s of [-1,1])lamp(938+5.45*s,.19,211.89,5.5,.71)
 // The tall fan palms are visible through the dome.
 place(938,9,195,0,()=>{
  plant(0,0,0,14.81,false,1)
  radial(10,9,()=>plant(0,0,0,rnd(4.54,7.2),true,1))
 })
 finish('Herbology · potting gardens, iron stands and palms')
}
export function cover(houses){
 seed(1321)
 for(const [x,z,a,l] of houses)place(x,0,z,a,()=>{
  const n=Math.round(l/4)
  for(let k of [-1,1]){
   place(0,0,0,k<0?PI:0,()=>{
    for(let i=0;i<n;i++){
     const u=(i/n-.5)*l,v=u+l/n
     plane((u+v)*.5,2.89,8,l/n,6.51,GLAZING,rnd(.83,1.14))
     if(k===1&&i%5===2){
      face([u,9.4,8.2],[v,9.4,8.2],[v,12.45,4.1],[u,12.45,4.1],GLAZING,.95)
      face([u,14.36,4.99],[v,14.36,4.99],[v,15.64,0],[u,15.64,0],GLAZING,1.09)
     }else face([u,9.4,8.2],[v,9.4,8.2],[v,15.5,0],[u,15.5,0],GLAZING,rnd(.76,1.13))
    }
   })
   place(l*.5*k,0,0,-k*half,()=>{
    plane(0,2.88,0,16,6.56,GLAZING)
    face([-8.2,9.4,0],[8.2,9.4,0],[0,15.5,0],null,GLAZING)
   })
  }
 })
 turn(938,9,195,14.4,14.4,8,GLAZING,16,1,false)
 profile(938,0,195,[[17,15.34],[20,15],[23,14],[26,12],[28,9.4],[30,5.43],[31,2.53]],GLAZING,16)
 finish('Herbology · glass envelope','glass')
}

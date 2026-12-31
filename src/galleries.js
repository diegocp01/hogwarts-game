import {place,segment,block,beam,turn,radial,profile,finish,PI,half,WOOD,GILT,FABRIC,PLASTER,MARBLE,PAVING,BRASS,TRIM,FLAME,IRON,WALL,CARVE} from './mesh.js'
import {arch,opening,windowAt} from './detail.js'
import {baseX,baseZ,bearing} from './survey.js'
import {links} from './apertures.js'

function sconces(x,y,z){
 block(x,y,z,.63,1.21,.2,WOOD)
 beam([x,y,z],[x,y+.27,z+.74],.13,.13,BRASS)
 profile(x,y+.18,z+.75,[[0,.17],[.14,.39],[.31,.51],[.4,.39],[1.36,.32,FLAME],[1.43,.45],[1.62,.16],[1.87,.04]],GILT,8)
 for(let i of [-1,1])turn(x+i*.33,y+.55,z+.93,.035,.035,1,BRASS,5)
}
// A ribbed vault, running carpet and closely spaced wall lanterns keep the
// long links legible at the pace of a broom as well as on foot.
function corridor(length,w,y,h,colour){
 const n=Math.ceil(length/10.8),stride=length/n
 block(0,y-.6,0,length,.6,w+1.8,PAVING)
 block(0,y+.026,0,length,.03,w*.62,FABRIC,colour)
 block(0,y+h,0,length,.81,w+1.8,WOOD)
 for(let s of [-1,1]){
  block(0,y+.059,w*.277*s,length,.025,.12,GILT)
  place(0,y,-s*w/2,s>0?0:PI,()=>{
   block(0,-.2,-.48,length,h+.57,.96,PLASTER)
   block(0,0,0,length,3.39,.29,WOOD,.91)
   for(let H of [.22,3.35,h-.44])block(0,H,.16,length,.22,.28,WOOD,1.31)
   for(let j=0;j<n;j++){
    let x=(j+.5)*stride-length/2
    for(let t=-2;t<=2;t++)block(x+t*stride/5,.38,.16,.11,2.97,.11,WOOD,1.25)
    if(j%3!==1)sconces(x,5.65,.1)
    else windowAt(x,4,.08,3.2,6.44,1,true,2.16)
    arch(x,3.62,.12,stride-.97,h-4.14,.34,TRIM,.87,true,12,.23)
   }
  })
 }
 for(let j=0;j<=n;j++)place(j*stride-length/2,y,0,half,()=>{
  arch(0,0,.09,w-.94,h-.33,.45,TRIM,1,true,14,-.36)
  for(const k of [-1,1]){
   turn(k*(w/2-.14),0,0,.35,.3,h*.53,TRIM,10)
   for(const h1 of [0,.33,h*.48])turn(k*(w/2-.14),h1,0,.48,.45,.32,GILT,8)
  }
 })
}

// The moving landing departs above the handrail. Keep a walker who has
// missed the brass compass on solid ground, even at the high lantern.
function balustrade(x,z,X,Z,y){
 segment(x,z,X,Z,length=>{
  const n=Math.ceil(length/1.38)
  block(0,y,0,length,.3,.46,MARBLE)
  block(0,y+1.98,0,length,.23,.31,WOOD)
  block(0,y+2.21,0,length,.08,.25,BRASS)
  for(let j=0;j<=n;j++){
   const a=length*(j/n-.5)
   if(!j||j===n){
    block(a,y,0,.45,2.36,.45,MARBLE)
    block(a,y+2.36,0,.54,.12,.54,GILT)
    turn(a,y+2.48,0,.24,.07,.27,BRASS,6)
   }else{
    turn(a,y+.29,0,.115,.115,1.71,IRON,6)
    turn(a,y+1.08,0,.21,.21,.13,BRASS,6)
   }
  }
 })
}
export function galleries(){
 place(baseX,0,baseZ,bearing,()=>{
  place(77.08,3.454,0,half,()=>opening(0,0,0,10.49,19.52,3.04,10.49,19.6,WALL,.9,true,.38,24))
  // Raised flight window behind the high table.
  place(-67.15,12.24,0,half,()=>{
   opening(0,0,0,13.1,22.09,3.98,13.14,22.15,TRIM,1,true,.93,24)
   for(const k of [-1,1]){
    block(0,-.79,0,14.8,.81,5.33,TRIM)
    arch(0,0,2.36*k,13.71,22.46,.14,BRASS,1,true,24)
   }
  })
 })
 finish('Open oak threshold and lake arch')
 place(baseX,0,baseZ,bearing,()=>{
  // Join the end of the Hall paving to the vestibule across the old wall
  // cavity. The nose and carpet are shallow enough to cross in both directions.
  block(69.85,2.57,-15.36,11.46,.96,3.48,PAVING)
  block(69.85,3.53,-15.36,7.1,.04,3.48,FABRIC,.18)
  for(const s of [-1,1])block(69.85+s*3.18,3.57,-15.36,.12,.018,3.48,GILT)
  place(69.85,0,-37.14,half,()=>corridor(41.22,11.47,3.454,14.95,.18))
  place(69.85,3.454,-16.54,0,()=>opening(0,0,0,10.64,14.43,.77,11.56,15.05,TRIM,1,true,.54))
 })
 block(850.3,2.83,741.1,19.53,.61,10.68,MARBLE)
 // The passage mouth meets the oblique face of the drum.
 block(840.24,2.83,734.55,11.5,.61,11.25,MARBLE)
 const ledge=[[840.8,745.7],[840.8,739.85],[834.8,739.85],[834.8,729.2],[845.7,729.2],[845.7,736],[859,736]]
 for(let i=1;i<ledge.length;i++)balustrade(...ledge[i-1],...ledge[i],3.44)
 finish('Entrance gallery','chamber')
 for(const [i,[x,z,X,Z,w,y,h]] of links.entries()){
  segment(x,z,X,Z,l=>corridor(l+.34,w,y,h,i===1?.26:.71))
  if(i>=2){
   const dx=X-x,dz=Z-z,s=(w-.65)/(2*Math.hypot(dx,dz))
   balustrade(x-s*dz,z+s*dx,x+s*dz,z-s*dx,y)
  }
  finish(['Reading gallery','South cloister','School passage','Study landing'][i],'chamber')
 }
 // Observatory-like light well at the head of the portrait stair.
 place(838,0,733,0,()=>{
  for(let s=0;s<4;s++)place(0,0,0,half*s,()=>{
   const end=s===1?239:254
   block(0,169,7.8,15.6,end-169,1,PLASTER)
   if(s===1)block(0,251,7.8,15.6,3.1,1,PLASTER)
   for(let j=0;j<5;j++){
    if(s===1&&j===4)continue
    place(0,171+16*j,7.24,PI,()=>{
     windowAt(0,1,.05,6.3,12.62,2,true,2.21)
     for(let k of [-1,1])sconces(5.47*k,5.3,.31)
    })
   }
   for(let k of [-1,1])block(k*6.91,169,6.91,.64,85,.64,WOOD)
   for(let j=0;j<=5;j++){
    block(0,170+16*j,7.1,14.6,.5,.7,WOOD)
    block(0,170.48+16*j,7.1,14.6,.14,.75,GILT)
   }
  })
  block(0,254,0,16,1,16,WOOD)
  for(let r of [1.5,3,4.5,6])radial(22,r,()=>block(0,253.8,0,.28*r,.22,.11,GILT))
  turn(0,253.45,0,1,1,.3,FLAME)
 })
 finish('Headmaster’s lantern','chamber')
}

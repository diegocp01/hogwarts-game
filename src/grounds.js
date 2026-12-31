import {pool,lamp} from './lanterns.js'
import {
  PI,tau,half,sin,cos,mix,seed,place,radial,segment,face,block,beam,turn,disk,finish,WALL,
  TRIM,SLATE,COPPER,WOOD,PAVING,IRON,PANE,CARVE,GRASS
} from './mesh.js'
import {slit,gate,finial,dormer,ring,corbels,turret,roundWindows} from './detail.js'

import {herbs,cover,garden} from './herbology.js'
import {bentBridge} from './survey.js'
import {shoreline} from './boathouse.js'
export {lakeLevel as water,stairPath} from './survey.js'
function greenhouse(x,z,a,l,kind){
 place(x,0,z,a,()=>{
  for(let k of [-1,1]){
   block(0,-.37,k*7.57,l,3.32,1.14,TRIM)
   for(let s of [-1,1])block(l*.5*k,.02,s*5.34,.93,2.98,5.52,TRIM)
  }
  herbs(l,kind)
  block(0,15.27,0,l,.6,.49,TRIM)
  const n=Math.round(l/4)
  block(0,15.86,0,l,.21,.26,COPPER)
  for(let k of [-1,1]){
   for(let y of [3.1,6.3,9.23])block(0,y,k*8.18,l,.32,.42,CARVE)
   for(let j=1;j<=3;j++)block(0,9.48+1.525*j,(8.3-2.04*j)*k,l,.15,.23,COPPER)
   block(0,9.18,8.38*k,l,.47,.41,COPPER)
   for(let i=0;i<=n;i++){
    let X=l*(i/n-.5)
    block(X,2.53,8.14*k,.28,7.18,.38,CARVE)
    beam([X,9.33,k*8.28],[X,15.73,0],.28,.23,CARVE)
    if(i<n&&k===1&&i%5===2){
     // Hinged lights over the planting benches, kept open with a pair of stays.
     for(let t of [X,X+l*.5/n,X+l/n]){
      beam([t,15.69,0],[t,14.37,5.05],.14,.19,COPPER)
      if(t!==X+l*.5/n)beam([t,12.44,4.1],[t,14.37,4.89],.083,.096,IRON)
     }
     for(let t of [.5,1])block(X+l*.5/n,15.58-1.31*t,5.04*t,l/n+.16,.19,.19,COPPER)
    }
    if(i%4===0&&k>0)finial(X,15.52,0,2.54,.16,COPPER)
    if(i<n)beam([X+l*.5/n,9.4,k*8.21],[X+l*.5/n,15.64,0],.12,.16,COPPER)
    if(i%4===0)turn(X,.17,8.58*k,.22,.17,9.03,COPPER,8)
   }
   place(l*.5*k,0,0,-k*half,()=>{
    gate(0,.03,.1,4.9,8.61,1)
    for(let s of [-1,1]){
     block(5*s,2.68,.02,.42,8.71,.54,TRIM)
     beam([s*8.46,9.38,.12],[0,15.58,.12],.3,.36,COPPER)
     beam([s*7.89,4.13,.14],[3.7*s,9.16,.14],.18,.13,COPPER)
     for(let j=1;j<=6;j++)block(s*j*1.16,9.48,.17,.11,6.08-j*.86,.11,COPPER)
    }
    block(0,9.18,.11,16.46,.52,.53,TRIM)
    disk(0,11.73,.21,1.62,1.32,COPPER,24)
    for(let j=0;j<6;j++)beam([0,11.73,.2],[1.49*cos(j*PI/3),11.73+1.49*sin(j*PI/3),.2],.17,.12,COPPER)
   })
  }
 })
}
function greenhouses(){
 const houses=[]
 block(896,-76,233,329,75.88,76,WALL)
 block(1021,-62,383,78,61.82,225,WALL)
 block(896,-.16,233,329,.19,76,GRASS)
 block(1021,-.2,383,78,.27,225,GRASS)
 for(let [x,z,X,Z] of [[731,270,731,195],[731,195,1047,195],[1047,195,1060,207],[1060,207,1060,495],[1060,495,1007,495]]){
  segment(x,z,X,Z,l=>{
   block(0,0,0,l,3.5,1.45,TRIM)
   block(0,3.48,0,l,.55,1.83,CARVE)
   for(let i=0;i<l;i+=19.5){
    block(i-l/2,-31,0,2.57,35,2.52,TRIM)
    block(i-l/2,4,0,3,.51,3,CARVE)
   }
  })
 }
 for(let z of [216,243]){
  for(let [x,l] of [[773,78],[873,85],[1004,86]])houses.push([x,z,0,l])
  block(889,.09,z+13,311,.18,5.11,PAVING)
 }
 for(let x of [1012,1038]){
  houses.push([x,301,half,77],[x,386,half,79])
 }
 block(938,.11,233,7,.16,69,PAVING)
 block(1025,.13,359,6,.17,200,PAVING)
 place(938,0,195,0,()=>{
  turn(0,-48,0,17,15.5,56,TRIM,8)
  ring(0,8,0,15.8,1,8)
  turn(0,16.61,0,15.18,15.18,.59,COPPER,16,1,false)
  radial(16,14.51,()=>block(0,8,0,.51,9,.61,CARVE))
  let p=[[17,15.34],[20,15],[23,14],[26,12],[28,9.4],[30,5.43],[31,2.53]]
  for(let [y,r] of p)turn(0,y,0,r+.18,r+.18,.21,COPPER,16,1,false)
  radial(16,0,()=>{for(let j=1;j<p.length;j++)beam([0,p[j-1][0],p[j-1][1]],[0,p[j][0],p[j][1]],.31,.31,CARVE)})
  ring(0,31,0,3,2.69,12)
  turn(0,33.67,0,3.77,0,4.3,COPPER,12)
  finial(0,37.9,0,4.1,.44)
 })
 for(let [i,house] of houses.entries())greenhouse(...house,i)
 finish('Ten greenhouses & domed conservatory')
 garden()
 cover(houses)
}

function woodBridge(){
 const n=40,pts=Array.from({length:n+1},(_,i)=>bentBridge(i/n))
 // Timber bents follow the same slight lateral kinks as the deck.
 for(let j=0;j<=n;j++){
  let [x,y,z]=pts[j]
  const depth=k=>Math.max(1,Math.round(Math.max(7.4-Math.abs(k-12)*.72,5.35-Math.abs(k-31)*.74)))
  let levels=depth(j)
  for(let k of [-1,1]){
   let a=[x,y,z+4.32*k]
   block(x,y-1.52,z+k*4.32,.52,10.77,.53,WOOD)
   for(let s of [-1,1])beam([x,y+5.98,a[2]],[x+s*2.76,y+9,a[2]],.31,.42,WOOD)
   for(let i=0;i<levels;i++){
    let Y=y-i*15
    block(x,Y-15.7,a[2],.55,16.29,.62,WOOD)
    if(k>0)block(x,Y-15,z,.6,.58,10.3,WOOD)
    beam([x,Y-14,a[2]],[x,Y-1,z-4.32*k],.47,.33,WOOD)
   }
  }
  // Collar beams, iron straps and paired roof principals.
  block(x,y+9.06,z,.49,.56,9.88,WOOD)
  block(x,y+11.32,z,.46,.46,6.32,WOOD)
  block(x,y+9.56,z,.45,5.46,.48,WOOD)
  for(let k of [-1,1]){
   beam([x,y+9.1,z+k*4.79],[x,y+15.16,z],.43,.5,WOOD)
   beam([x,y+9.38,z],[x,y+11.43,z+k*3],.28,.31,WOOD)
   for(let h of [3.21,7.26,8.91])block(x,y+h,z+4.32*k,.64,.26,.66,IRON)
  }
  if(j%6===1){
   turn(x,y+6.53,z,.39,.53,1.13,PANE,8,1.17)
   turn(x,y+6.4,z,.48,.41,.19,IRON,8)
   turn(x,y+7.66,z,.66,.11,.65,IRON,8)
   block(x,y+8.31,z,.08,.84,.08,IRON)
   for(let i=0;i<6;i++){
    let a=i*tau/6,u=sin(a),v=cos(a)
    beam([x+.4*u,y+6.51,z+.4*v],[x+.55*u,y+7.73,z+.55*v],.048,.05,IRON)
   }
   pool(x,y+7,z,1.45)
  }
  if(j===n)break
  const [X,Y,Z]=pts[j+1]
  const p=(x,y,z)=>[x,y,z]
  for(let s of [-1,1]){
   const side=(i,h,w=4.3)=>[pts[i][0],pts[i][1]+h,pts[i][2]+s*w]
   face(side(j,8.92,5.44),side(j+1,8.92,5.44),side(j+1,15.54,0),side(j,15.54,0),SLATE,.79)
   for(let h of [-1,.1,3.24,8.92,15.56])beam(side(j,h,h===15.56?0:4.39),side(j+1,h,h===15.56?0:4.39),.77,.51,WOOD)
   face(side(j,9.42,4.31),side(j+1,9.42,4.31),side(j+1,14.91,0),side(j,14.91,0),WOOD,.66)
   for(let h of [10.47,12.11,13.22]){
    const w=(14.87-h)*.78
    beam(side(j,h,w),side(j+1,h,w),.26,.27,WOOD)
   }
   // Carved trefoils run along the top of the handrail openings.
   const at=(t,h)=>[mix(x,X,t),mix(y,Y,t)+h,mix(z,Z,t)+s*4.34]
   for(let t of [.25,.5,.75]){
    beam(at(t,7.08),at(t,8.93),.14,.19,WOOD)
    turn(...at(t,6.86),.021,.155,.43,WOOD,6)
   }
   for(let ix=0;ix<4;ix++){
    let q=.125+ix*.25
    for(let k of [-1,1]){
     const P=at(q+k*.125,7.34),Q=at(q+k*.092,7.86),R=at(q,8.53)
     beam(P,Q,.16,.19,WOOD);beam(Q,R,.17,.2,WOOD)
     beam(at(q,8.43),at(q+k*.064,8.89),.1,.12,WOOD)
    }
   }
   if(levels!==depth(j+1)){
    beam(side(j,-15*levels,4.36),side(j+1,-15*depth(j+1),4.36),.88,.76,WOOD)
   }
   face(side(j,.05),side(j+1,.05),side(j+1,3.14),side(j,3.14),WOOD,.86)
   for(let k=0;k<Math.min(levels,depth(j+1));k++){
    let u=-15*k
    beam(side(j,u),side(j+1,u-15),.46,.57,WOOD)
    beam(side(j,u-15),side(j+1,u),.46,.57,WOOD)
    beam(side(j,u-15),side(j+1,u-15),.58,.61,WOOD)
   }
   if(j%11===4)place(x,y,z+4.94*s,s===1?0:PI,()=>{
    // The short cheeks sit outside the rafters. Run a pair of dark valleys
    // back onto the main slope, leaving the roof over the walkway open.
    dormer(0,9,.1,4.51,5.26,1.32)
    for(let k of [-1,1]){
     face([k*2.58,11.89,-1.15],[k*2.58,11.89,-2.27],[0,14.26,-3.58],[0,14.26,-1.15],SLATE)
     beam([k*2.58,11.89,-2.27],[0,14.26,-3.58],.14,.19,IRON)
    }
   })
  }
  for(let k=0;k<8;k++){
   const t=(k+.5)/8,px=mix(x,X,t),py=mix(y,Y,t),pz=mix(z,Z,t)
   block(px,py-.025,pz,1.148,.186,8.61,WOOD,.78+Math.sin(j*11+k*23)*.077)
   for(let s of [-1,1])turn(px,py+.154,pz+s*3.56,.081,.074,.018,IRON,6)
  }
  beam(p(x,y-.32,z),p(X,Y-.32,Z),9.11,.78,WOOD)
 }
 let [x,y,z]=pts[23]
 ring(x,y+12,z,2.12,6,8,WOOD)
 turn(x,y+18,z,3,0,8.6,SLATE,8)
 finial(x,y+26.5,z,4,.3)
 turn(382,-163,662,11.41,8.58,89,WALL,32)
 ring(382,-78.18,662,9.65,1.46,28,TRIM)
 ring(382,-75.61,662,10.71,1.62,28,TRIM)
 for(let j of [10,11,12]){
  let [u,v,w]=pts[j]
  for(let s of [-1,1])turn(u,-119,w+s*4.29,1.72,1.27,121+v-depthFor(j),TRIM,10)
 }
 function depthFor(j){return 15*Math.round(7.4-Math.abs(j-12)*.72)}
 finish('Covered bridge · forty timber bays')
}
function owlery(){
 place(289,100,335,0,()=>{
  turn(0,-37,0,11.4,9.54,92,WALL,24)
  ring(0,8,0,10.86,.66,24,TRIM)
  ring(0,51,0,10.11,.86,24,TRIM)
  gate(0,-5,10.89,4.44,9.91,2)
  lamp(4.56,-5,10.96,5,.48)
  for(let i=0;i<5;i++)block(0,-5.7+i*.12,17-i,6.4,.61,1.21,TRIM)
  corbels(0,54,0,9.58,3.54,1.84)
  turn(0,57.48,0,12.35,12.35,15,WALL)
  roundWindows(12.36,59.5,10,3.68,10.42,1,true)
  turn(0,72.45,0,13.6,.13,32,SLATE)
  radial(5,11.04,()=>dormer(0,74,1.34,4.05,6.9,5.75))
  finial(0,104,0,8.73,.46)
  turret(-7.6,26,-3.6,4.42,63,28,{top:8.2,levels:4})
  for(let j=0;j<18;j++)place(0,j*2.97,0,j*1.294,()=>slit(0,0,10.4-j*.04,1.43,3.41,-2))
 })
 finish('Owlery')
}
export function grounds(){seed(815);greenhouses();woodBridge();shoreline();owlery()}

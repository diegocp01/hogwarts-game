import {
  PI,half,tau,sin,cos,atan2,mix,place,segment,face,block,beam,profile,turn,spire,finish,WALL,TRIM,SLATE,
  WOOD,PAVING,IRON,BRASS,CARVE
} from './mesh.js'
import {arch,opening,windowAt,finial,ring,facades} from './detail.js'
import {stairPath,quay,quayAngle,lakeLevel} from './survey.js'
import {flambeau} from './viaduct.js'
import {lamp,pool} from './lanterns.js'
const radius=i=>[6,9,10,11].includes(i)?4.87:3.6
function steps(){
 // Each run ends in a level section. The two step sizes match sheet F1155.
 for(let i=0;i<stairPath.length-1;i++){
  const [x,z,y,n]=stairPath[i],[X,Z,Y]=stairPath[i+1]
  const r=radius(i),u=radius(i+1)
  turn(x,y-67,z,r+2.8,r,67,WALL,24)
  ring(x,y-.28,z,r+.09,.3,24,TRIM)
  if(i>0&&![4,6,12,14].includes(i)){
   place(x,y,z,atan2(Z-z,X-x),()=>{
    let side=i%2?1:-1
    block(0,0,side*2.94,1.61,2.52,1.5,TRIM)
    block(0,2.47,side*2.94,1.88,.42,1.77,CARVE)
    flambeau(0,2.85,side*2.94,4.1,.96)
   })
  }
  segment(x,z,X,Z,l=>{
   const left=-l/2,right=l/2
   const a=left+Math.min(l*.2,r*.88),b=right-Math.min(l*.2,u*.88)
   if(n){
    const step=(b-a)/n
    for(let j=0;j<n;j++){
     let yy=mix(y,Y,(j+.5)/n)
     block(a+step*(j+.5),yy-1.71,0,step+.025,1.73,5.3,TRIM,j%3?.99:.915)
     block(a+step*(j+1),yy-.13,0,.119,.15,5.05,CARVE)
    }
   }
   for(const [start,end,high,low] of [[left,a,y,y],[a,b,y,Y],[b,right,Y,Y]]){
    if(high===low)block((start+end)/2,high-1.03,0,end-start+.03,1.06,5.43,PAVING)
    for(let s of [-1,1]){
     const zz=s*3.04
     let p=[start,high,zz],q=[end,low,zz]
     face([start,high-62,zz],[end,low-62,zz],q,p,WALL)
     beam([start,high+.91,zz],[end,low+.91,zz],1.13,2.68,TRIM)
     beam([start,high+2.12,zz],[end,low+2.12,zz],1.49,.56,CARVE)
    }
    beam([start,high-3.15,0],[end,low-3.15,0],6.11,4.62,WALL)
   }
  })
 }
 finish('Boathouse steps · eleven flights and 318 risers')
}

// The open hull is lofted through transverse sections, with a keel, thwarts,
// coaming, rowlocks and two crossed oars. X is the keel axis.
function skiff(x,z,angle,light){
 place(x,0,z,angle,()=>{
  const pt=(j,k,side)=>{
   let t=j/16*2-1,lift=t*t*t*t
   return [t*(6.67+k*.64),-.85+1.91*k+.38*t*t+.83*lift*k,side*((.91+1.3*k)*(1-Math.pow(Math.abs(t),2.49))+.048)]
  }
  for(let j=0;j<16;j++){
   for(let s of [-1,1]){
    for(let k=0;k<4;k++){
     const a=pt(j,k/4,s),b=pt(j+1,k/4,s),c=pt(j+1,k/4+.25,s),d=pt(j,k/4+.25,s)
     // Run the grain along each overlapping strake, including the turn at the bow.
     const U=.56+1.86*k,V=j*.703+k*3.18
     face(a,b,c,d,WOOD,.75+.07*k,[U,V,U,V+.703,U+.54,V+.703,U+.54,V])
     beam(c,d,k===3?.182:.052,k===3?.139:.054,WOOD,k===3?1.32:.69)
     if(k===3&&j%2===0)turn(d[0],d[1]+.049,d[2],.041,.031,.049,BRASS,7,.73)
    }
    if(j%2===0)beam(pt(j,.3,s),pt(j,.96,s),.14,.18,WOOD,1.23)
   }
   face(pt(j,.56,-1),pt(j+1,.56,-1),pt(j+1,.56,1),pt(j,.56,1),WOOD,.81,
     [-1.72,j*.764,-1.72,(j+1)*.764,1.72,(j+1)*.764,1.72,j*.764])
  }
  for(let i of [4,8,12]){
   const X=pt(i,.76,0)[0],b=pt(i,.77,1)[2]
   block(X,.68,0,1.16,.24,b*2,WOOD,1.09)
   for(let s of [-1,1]){
    beam([X,.296,s*(b-.56)],[X,.745,s*(b-.14)],.213,.17,WOOD)
    for(let k of [-1,1])turn(X+.384*k,.908,s*(b-.212),.046,.035,.035,IRON,6)
   }
  }
  for(let k of [-1,1]){
   // The blades nest inside the narrowing stern. The upper oar rests on
   // the lower shaft where they cross and returns to the forward thwart.
   const level=k===1?.991:1.238
   const shaft=t=>[mix(-3.37,3.71,t),mix(level,.991,t),mix(-.56,.665,t)*k]
   beam(shaft(0),shaft(1),.126,.137,WOOD,1.47)
   beam([-4.648,level,-.769*k],shaft(.016),.34,.13,WOOD,1.29)
   beam(shaft(.852),shaft(.882),.147,.16,BRASS,.74)
   turn(.36,1.06,k*2.23,.138,.081,.22,BRASS,10)
   for(let j of [-1,1])beam([.36,1.24,k*2.23],[.36+.135*j,1.461,k*2.23],.065,.062,BRASS)
   beam(pt(k===1?16:0,0,0),pt(k===1?16:0,1,0),.21,.22,WOOD)
  }
  if(light){
   block(5.58,1.183,0,.873,.177,1.886,WOOD)
   lamp(5.58,1.36,0,1.55,.293)
  }
  turn(7.29,2.126,0,.129,.111,.32,IRON,12)
  turn(7.29,2.413,0,.172,.165,.061,BRASS,12)
 })
}
// A slack, three-strand painter between the bow cleat and the mooring pile.
function painter(s){
 const u=s*8+1.7+7.29*cos(.029),v=s*(20.85+7.29*sin(.029))
 const x=s===1?19:2,z=s*17.56,d=Math.hypot(x-u,z-v)
 const at=(t,a)=>{
  const theta=a+t*tau*13
  return [mix(u,x,t)+.036*cos(theta)*(z-v)/d,mix(2.336,2.907,t)-2.65*t*(1.-t)+.036*sin(theta),
   mix(v,z,t)-.036*cos(theta)*(x-u)/d]
 }
 for(let j=0;j<3;j++){
  const a=tau*j/3
  for(let k=0;k<89;k++)beam(at(k/89,a),at((k+1)/89,a),.064,.061,TRIM,.65+.117*j)
 }
}
function lattice(x,y,z,w,h,n){
 const pitch=w/n
 for(let i=0;i<n;i++){
  const X=x-w/2+pitch*(i+.5)
  block(X-pitch*.5,y,z,.15,h,.19,IRON)
  arch(X,y+h-pitch*1.41,z,pitch*.79,pitch*1.21,.14,IRON,1,true,8)
  for(let s of [-1,1])arch(X+s*pitch*.201,y+h-pitch*1.31,z+.032,pitch*.34,pitch*.65,.11,IRON,1,true,6)
  for(let j=0;j<8;j++){
   const Y=y+j*(h-pitch*.61)/8,H=(h-pitch*.61)/8
   for(let k of [-1,1])beam([X+k*.5*pitch,Y,z],[X-k*.5*pitch,Y+H,z],.043,.049,IRON)
  }
 }
}
function shed(){
 place(quay[0],lakeLevel,quay[1],quayAngle,()=>{
  // The slip is cut right through the landing and into the central aisle.
  block(-21.9,-16,0,20.28,17.35,35.01,WALL)
  block(-21.9,1.31,0,20.34,.41,35.11,PAVING)
  for(let s of [-1,1]){
   block(6,-14,s*11.28,36,15.37,12.69)
   block(6,1.35,s*11.28,36,.38,12.69,PAVING)
   face([24,1.72,s*4.96],[24,1.72,s*17.66],[34,-.58,s*17.66],[34,-.58,s*4.96],PAVING)
   for(let w of [4.98,17.59])face([24,1.72,s*w],[24,-11,s*w],[34,-11,s*w],[34,-.58,s*w],WALL)
   block(3.8,1.72,s*8.97,32.5,.85,8.2,TRIM)
   for(let x of [-13,-5,3,11,19]){
    turn(x,2.57,s*5.69,.31,.25,.59,IRON,10)
    turn(x,3.15,s*5.69,.4,.39,.15,IRON,10)
   }
   for(let j=-2;j<=2;j++){
    let x=j*8
    place(x,0,s*12.6,s>0?0:PI,()=>{
     block(0,1.72,0,8,3.05,.64,WOOD)
     lattice(0,4.74,0,8,9.92,4)
     block(0,14.36,0,8,.6,.9,CARVE)
     block(0,14.95,0,8,.55,1.02,WOOD)
    })
    // Paired clerestory lights along the raised central roof.
    place(x,0,s*5.43,s>0?0:PI,()=>lattice(0,19.61,.06,8,4.08,4))
    block(x,19.46,s*5.43,8,.54,.71,WOOD)
    for(let k=0;k<4;k++){
     let xx=x-4+2*k
     beam([xx,15.24,13.24*s],[xx,19.81,5.52*s],.29,.32,WOOD)
     beam([xx,23.8,5.81*s],[xx,31.9,0],.35,.33,WOOD)
    }
   }
   for(let i=0;i<=5;i++){
    const x=-20+8*i
    block(x,1.72,12.57*s,.82,13.74,.83,TRIM)
    block(x,1.72,5.5*s,1.01,22.61,1.03,WOOD)
    for(let z of [5.5,12.57]){
     block(x,1.7,s*z,1.43,1.29,1.46,TRIM)
     for(let yy of [12.42,14.49])block(x,yy,s*z,1.17,.57,1.13,TRIM)
    }
    beam([x,14.96,13.18*s],[x,19.7,5.6*s],.87,.81,TRIM)
    beam([x,23.61,5.73*s],[x,31.7,0],.91,.71,TRIM)
    beam([x,9,12.7*s],[x,15.75,9.38*s],.58,.55,WOOD)
    beam([x,13,5.56*s],[x,18.11,8.15*s],.58,.55,WOOD)
    if(s===1)place(x,0,0,-half,()=>{
     arch(0,2.7,0,9.76,21.08,.73,WOOD,1,true,20)
     arch(0,3.1,.21,9.48,20.34,.29,TRIM,1,true,20)
     block(0,23.82,0,11.43,.61,.81,WOOD)
    })
   }
   // Slate roofs leave light slots between the lower and upper spans.
   for(let [a,b,h,H] of [[13.82,5.27,15.28,19.98],[6.29,0,23.63,32.31]]){
    face([-20.91,h,s*a],[20.91,h,s*a],[20.91,H,s*b],[-20.91,H,s*b],SLATE)
    block(0,h-.14,s*a,42.01,.45,.43,CARVE)
   }
   for(let j of [-1,1]){
    place(20.21*j,0,s*12.57,-half*j,()=>{block(0,1.72,0,1.19,13.63,1.13,TRIM)})
    beam([20.89*j,15.2,s*13.98],[20.89*j,20.19,s*5.38],.71,.83,CARVE)
    beam([20.89*j,23.54,s*6.37],[20.89*j,32.69,0],.76,.75,CARVE)
   }
   lamp(21.26,1.72,s*13.91,5.33,.54)
   lamp(-22,1.72,s*13.91,5.33,.54)
  }
  place(-20.05,0,0,half,()=>{
   gateBack()
   for(let s of [-1,1])lattice(s*7.62,2.6,.1,9.35,10.16,4)
  })
  for(let i=-6;i<=6;i++)block(20.08,23.84,i*.813,.128,7.26-1.13*Math.abs(i),.169,IRON)
  block(0,31.89,0,42,.68,.94,WOOD)
  // Open belfry with a brass bell, clapper and weathervane.
  place(10.3,0,0,0,()=>{
   block(0,27.39,0,7.7,5.45,7.7,TRIM)
   facades(7.1,7.1,()=>opening(0,32.7,0,5.5,7.94,.81,7.55,9,TRIM,1,true,.41))
   block(0,41.67,0,8.23,.55,8.23,CARVE)
   profile(0,33.91,0,[[0,1.86],[.123,1.94],[.272,1.937],[.46,1.61],[.86,1.34],[1.02,1.352],
    [1.08,1.257],[1.64,1.084],[2.54,1.012],[2.65,1.042],[2.77,.976],[3.22,.837],
    [3.47,.612],[3.68,.324],[3.71,.104]],BRASS,36,.814)
   profile(0,33.03,0,[[0,.08],[.215,.34],[.473,.39],[.85,.116]],IRON,14)
   block(0,37.924,0,6.61,.495,.924,WOOD)
   for(let s of [-1,1])block(s*.588,37.47,0,.26,1.145,1.088,IRON)
   turn(0,33.47,0,.14,.2,8.56,IRON,12)
   spire(0,42.17,0,9.12,9.12,15.63)
   finial(0,57.56,0,6.9,.41)
   beam([-2.82,62,0],[2.93,62,0],.17,.17,BRASS)
   face([-2,62.86,0],[-3.55,62,0],[-2,61.12,0],null,BRASS)
  })
  // Wood pilings and mooring lines.
  for(let s of [-1,1]){
   for(let x of [-15,2,19]){
    turn(x,-5,s*17.56,.43,.42,8.5,WOOD,14)
    for(let k=0;k<3;k++)ring(x,2.74+.14*k,s*17.56,.493,.121,14,TRIM)
    for(let h of [.41,2.52,3.31])ring(x,h,s*17.56,.453,.107,14,IRON)
   }
   skiff(s*8+1.7,s*20.85,s*.029,s===1)
   painter(s)
  }
  skiff(8,0,.04,true)
  pool(9,6,0,.94)
 })
 finish('Boathouse · covered slip, belfry & moorings')
}
function gateBack(){
 block(0,1.72,0,5.91,10.72,.37,WOOD)
 windowAt(0,13,.05,8.36,9.23,3,true,.87,true)
 for(let s of [-1,1]){
  block(s*1.32,4,.22,2.45,7.68,.21,TRIM)
  windowAt(s*1.32,5,.37,1.91,6.25,1)
 }
}
export function shoreline(){steps();shed()}

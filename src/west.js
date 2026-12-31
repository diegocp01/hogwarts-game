import {lamp} from './lanterns.js'
import {
  PI,tau,half,sin,cos,seed,place,radial,segment,face,block,beam,turn,ridge,spire,disk,finish,
  WALL,TRIM,COPPER,PAVING,IRON,BRASS,BLACK,GLASS,CARVE,GRASS,DIAL
} from './mesh.js'
import {
  bezel,arch,opening,windowAt,slit,gate,finial,pinnacle,buttress,battlement,dormer,chimney,
  ring,turret,facades,rows,cloister
} from './detail.js'
function wing(x,z,a,l,w,h,roof,steps=0,hospital=false){
 place(x,0,z,a,()=>{
  block(0,-104,0,l,h+104,w)
  ridge(0,h,0,l+.1,w+1.48,roof,steps?0:w*.41)
  block(0,h+roof-.36,0,l-(steps?0:.82*w),.91,1.43,CARVE)
  for(let sign of [-1,1])place(0,0,sign*w/2,sign>0?0:PI,()=>{
   let count=Math.floor(l/12.7),pitch=(l-12)/count
   for(let i=0;i<count;i++){
    let X=(i-(count-1)*.5)*pitch
    for(let k=0;k<3;k++){
     for(let s of [-1,1])slit(X+s*1.65,7+k*15,.07,1.84,4.13)
    }
    if(!hospital)windowAt(X,h-23,.07,4.78,14.1,2,true)
    if(steps)dormer(X,h+4,w*.5*(-4/roof)+1.02,3.39,5.92,5.27)
   }
   block(0,h-1.19,0,l,1.19,2.13,TRIM)
   battlement(l,.01,h-.31,Math.round(l/4.4),1.21,1.56)
  })
  if(steps)for(let s of [-1,1])place(l*s*.5,0,0,-s*half,()=>{
   for(let k=0;k<steps;k++){
    let pitch=(w*.5)/steps
    for(let i of [-1,1]){
     let X=i*((steps-k)*pitch-pitch*.5),y=h+k*roof/steps
     block(X,y,.33,pitch,roof/steps+2.13,1.58,TRIM)
     block(X,y+roof/steps+1.86,.31,pitch+.46,.66,1.94,CARVE)
    }
   }
   windowAt(0,h+11,.29,4.7,11.86,1)
   for(let i=-2;i<=2;i++)for(let j=1;j<=4;j++)slit(i*w*.16,h-j*16.4,.08,2,4.85)
  })
 })
}
function quad(){
 // West and south residential ranges.
 wing(657,663,half,167,34,78,28,0)
 wing(719,730,0,158,34,89,35,9)
 wing(729,596,0,175,36,81,29,0)
 block(731,-81,665,137,37,105)
 block(731,-44.1,665,138,.4,106,PAVING)
 for(let a=0;a<4;a++)place(733,-43.8,665,half*a,()=>cloister(a%2?98:118,0,a%2?54:44,a%2?9:11,13.1,8))
 // Arched east range overlooking the ravine.
 place(820,0,657,half,()=>{
  block(0,-101,0,139,102,38)
  opening(0,0,0,24,47,38,139,73,WALL,1,true,1.35,20)
  ridge(0,73,0,140,40.83,29,17)
  for(let k of [-1,1])place(0,0,k*19,k>0?0:PI,()=>{
   block(0,71.2,0,139,1.97,2.31,TRIM)
   for(let i=0;i<32;i++)block((i-15.5)*4.29,68,.79,1.42,3.6,1.51,TRIM,.72)
   battlement(139,.16,72.7,26,1.6,1.52)
   for(let s of [-1,1]){
    chimney(42*s,91,-19,19,5.14)
    for(let x of [21,33,45,57]){
     for(let y of [11,29,47])slit(s*x,y,.08,2.5,5.6)
    }
    buttress(16*s,0,.03,2.88,2.29,70.8,3)
   }
  })
 })
 for(let j=0;j<5;j++)chimney(669+j*22,116,728,16,3.16)
 for(let z of [637,690])chimney(655,94,z,19,4.1)
 place(747,0,746,0,()=>{
  block(0,-35,0,20.1,122,10)
  for(let i=0;i<6;i++)for(let k of [-1,1])slit(k*2.26,12+i*11.7,5.12,2.44,5.6)
  spire(0,87,0,21,11,32)
 })
 finish('Quad · four residential ranges')
 // NW & SW corner turrets, with round bays and conical caps.
 for(let [x,z,r,y] of [[640,747,15.1,108],[640,578,14.3,133]]){
  place(x,0,z,0,()=>{
   turn(0,-108,0,r*1.37,r,-(-108)-8,WALL,40)
   turret(0,-8,0,r,y+8,z===747?53:61,{levels:7,top:16,windowCount:12,base:false})
   for(let yy of [27,63,y-19])ring(0,yy,0,r+.62,.85,40,TRIM)
   radial(6,r+1.4,()=>dormer(0,y+3,.06,4.13,7,5.52))
  })
 }
 // The steep, nearly pyramidal roof of the Defence Against the Dark Arts tower.
 place(818,0,589,0,()=>{
  turn(0,-81,0,24,20,117,WALL,40)
  block(-6,-5,6,45,144,46)
  facades(46,46,(w,i)=>{
   let x=i===0?-6:i===2?6:0
   let off=[6.09,6.09,-5.85,-5.85][i]
   for(let j=0;j<6;j++)for(let k=-1;k<=1;k++)slit(x+k*9,42+j*14,off,2.7,5.4)
  })
  block(-6,136,6,54,19,54,TRIM)
  for(let j=0;j<2;j++){
   let w=46+4*j
   block(-6,129+3.5*j,6,w,3.5,w,TRIM)
  }
  place(-6,0,6,0,()=>facades(54,54,()=>{
   for(let j=-4;j<=4;j++){
    slit(j*5,142,.05,2.16,5.6)
    block(j*5,132,-.1,2.27,4.31,1.67,TRIM)
   }
   block(0,153,0,54,1.48,1.77,CARVE)
   dormer(0,159,-1.06,4.63,9.5,6.73)
  }))
  ridge(-6,154,6,56,56,46,23)
  for(let s of [-1,1])for(let t of [-1,1]){
   turret(-6+s*23,139,6+t*23,4.3,25,23.5,{levels:2,top:4,n:12})
  }
  finial(-6,200,6,10,.62)
 })
 turret(820,-11,605,12.4,92,57,{levels:4,top:15})
 turret(838,64,696,8.17,40,40,{top:9,levels:2})
 finish('Corner towers & Defence Against the Dark Arts')
 // Suspended stone walks, above the deep ravine.
 for(let [x,z,X,Z,y] of [[773,581,773,486,11]]){
  segment(x,z,X,Z,l=>{
   opening(0,y-82,0,l*.69,75,11,l,82,WALL,.87,false,1.22,24)
   block(0,y,0,l,.33,12,PAVING)
   for(let k of [-1,1]){
    block(0,y,k*5,l,3.51,1.31,TRIM)
    block(0,y+3.43,k*5,l,.43,1.75,CARVE)
    for(let i=0;i<l/4;i++)arch(-l/2+2.1+i*4,y,k*5.87,2.53,2.88,.33,TRIM,.67,false,6)
   }
  })
 }
 for(let x of [756,790])turret(x,13,580,6.2,76,31,{levels:4,top:7.4})
 finish('Stone Bridge & suspended walks')
}
function clockFace(x,y,z,r){
 const d=r/11.4
 function mould(p,m){bezel(x,y,z,p.map(([a,b,o])=>[a*r,b*d,o]),m,76)}
 disk(x,y,z,r*1.31,0,BLACK,80)
 mould([[1.37,-.49],[1.37,.38],[1.34,.59],[1.31,.59],[1.29,.42],[1.26,.44],[1.25,.71],[1.22,.74],[1.2,.32],[1.1,.16]],TRIM)
 mould([[1.13,.13],[1.11,.69],[1.08,.81],[1.04,.81],[1.02,.62],[1,.63],[.98,.84],[.91,.85],[.9,.26]],COPPER)
 disk(x,y,z+.56*d,r*.95,0,DIAL,84)
 for(let [a,b,m] of [[.921,.89,IRON],[.72,.684,COPPER],[.629,.602,IRON],[.487,.442,COPPER],[.313,.3,BRASS]]){
  mould([[a,.57],[a,.88],[a-.011,1.02],[b,1.01],[b,.58]],m)
 }
 for(let j=0;j<60;j++){
  let a=tau*j/60,u=cos(a),v=sin(a)
  const stem=j%5===0?.565:.585
  beam([x+u*r*stem,y+v*r*stem,z+.72*d],[x+u*r*.685,y+v*r*.685,z+.72*d],(j%5===0?.125:.068)*d,.082*d,IRON)
  if(j%5===0)disk(x+u*r*.521,y+v*r*.521,z+.82*d,r*.017,0,BRASS,8)
 }
 const nums=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
 nums.forEach((num,i)=>{
  for(let k=0;k<num.length;k++){
   let a=i*PI/6+(k-(num.length-1)/2)*.091
   const point=(offset,len)=>[x+sin(a+offset)*r*len,y+cos(a+offset)*r*len,z+.89*d]
   const stroke=(b,c)=>beam(point(b,.724),point(c,.881),r*.015,r*.018,IRON)
   if(num[k]==='I')stroke(0,0)
   else if(num[k]==='V'){stroke(0,.036);stroke(0,-.036)}
   else {stroke(-.037,.037);stroke(.037,-.037)}
   for(const len of [.73,.877])beam(point(-.039,len),point(.039,len),r*.009,r*.012,IRON)
  }
 })
 // Offset annulus, radial braces and pierced, counterweighted hands.
 for(let j of [-1,1])disk(x,y+r*.159,z+1.12*d,r*(.332+j*.027),r*(.32+j*.027),COPPER,52)
 disk(x,y,z+1.25*d,r*.123,0,BRASS,32)
 for(let [a,l] of [[.513,.801],[2.091,.54]]){
  const ray=(f,b=0)=>[x+r*(f*cos(a)-b*sin(a)),y+r*(f*sin(a)+b*cos(a)),z+1.42*d]
  beam(ray(-.18),ray(l),r*.014,r*.023,IRON)
  for(let s of [-1,1]){
   beam(ray(.07,.014*s),ray(l*.76,.024*s),r*.013,r*.017,IRON)
   beam(ray(l*.76,.024*s),ray(l),r*.014,r*.017,IRON)
  }
  disk(...ray(-.126),.034*r,.017*r,IRON,14)
 }
 disk(x,y,z+1.67*d,.067*r,0,COPPER,24)
 disk(x,y,z+1.72*d,.042*r,0,BRASS,24)
}
function clock(){
 place(574,0,662,half,()=>{
  block(0,-78,0,84,187,48)
  ridge(0,109,0,84,49.2,38.3)
  for(let s of [-1,1]){
   place(42*s,0,0,-half*s,()=>{
    for(let j=0;j<7;j++)for(let i=-2;i<=2;i++)slit(i*7.1,7+j*14,.11,1.94,5.65)
    for(let j=0;j<2;j++)windowAt(0,111+j*16,.09,3.58,9.22,1)
    for(let k of [-1,1])for(let j=0;j<12;j++){
     let x=k*(23.74-j*2.02),y=108+3.2*j
     block(x,y,.09,2.3,5,1.56,TRIM)
     block(x,y+4.84,.09,2.65,.49,1.96,CARVE)
    }
   })
   for(let i=-2;i<=2;i++)for(let j=0;j<3;j++)place(i*15,114+10*j,s*(21.86-j*6.19),s===1?0:PI,()=>dormer(0,0,0,3.2,5.33,4.27))
   turret(s*39,-69,22,5.6,177,27,{levels:10,top:11})
   block(s*29,-6,26,15.6,82,9)
   spire(s*29,76,26,16,10,17)
   for(let x of [20,39])buttress(s*x,-9,24,3.61,4.2,117,5)
   for(let j=0;j<22;j++)slit(s*13,j*4.33,34.32,1.3,2.6)
  }
  turret(0,136,0,3.45,17.71,27,{levels:1,n:8})
  block(0,-32,29,34,141,10.2)
  place(0,0,16,half,()=>ridge(0,106,0,37,34,38))
  face([-17,106,34.84],[17,106,34.84],[0,145,34.84],null,WALL)
  for(let s of [-1,1]){
   beam([s*18.12,106,35],[0,147,35],1.5,1.51,TRIM)
   buttress(s*15.68,-3,34.18,4.2,3.08,111,5)
   for(let j=0;j<5;j++)block(s*(7.38+.87*j),8,34.63,.42,72-j,1.18,TRIM)
  }
  windowAt(0,23,34.14,12.45,61,1,true,-2)
  for(let j=0;j<4;j++)arch(0,24,34.6+j*.14,13.5+1.5*j,61+j*.84,.55,CARVE,1,true,20)
  block(0,59.9,34.54,13,.92,1.12,TRIM)
  arch(0,23,34.65,11.6,38,1.24,TRIM)
  beam([0,74,34.61],[1.67,33,34.61],.64,.64,BRASS)
  bezel(1.67,33,34.92,[[3.72,0],[3.77,.53],[3.64,.75],[3.41,.93],[3.19,.84],[2.24,1.28],[.39,1.57]],BRASS,56)
  disk(1.67,33,36.53,.48,0,COPPER,24)
  disk(1.67,33,35.97,3.09,2.93,IRON,44)
  for(let j=0;j<24;j++){
   let t=j*PI/12
   disk(1.67+2.75*cos(t),33+2.75*sin(t),36.13,.094,0,BRASS,8)
  }
  lamp(-9,0,37,6.7,.73);lamp(9,0,37,6.7,.73)
  gate(0,0,34.4,10.45,22.44,5)
  for(let k of [-1,1])beam([k*10,14,36.05],[0,30,36.05],1.07,1.06,CARVE)
  clockFace(0,108,35.18,11.4)
  clockFace(0,123.5,36.4,4.09)
  finial(0,144,35,11,.81)
  place(0,0,-24,PI,()=>windowAt(0,40,.09,23,51,6,true,.37,true))
 })
 finish('Clock Tower · astronomical dial and pendulum')
 // Covered high-level passage linking the hospital to the clock.
 segment(594,662,683,662,l=>{
  opening(0,-24,0,47,96,20,l,99,WALL,1,false,1.1,20)
  block(0,75,0,l,24,23)
  ridge(0,99,0,l,24,16.24,7)
  for(let k of [-1,1])place(0,0,k*11.5,k===1?0:PI,()=>{
   rows(l-6,22,10,1,78,4.56,16,1,true)
   block(0,75.5,.11,l,1.29,1.96,CARVE)
   block(0,98,.04,l,1.04,1.6,CARVE)
  })
 })
 wing(733,661,0,95,64,81,36,10,true)
 for(let k of [-1,1]){
  place(734,0,661+k*32,k===1?0:PI,()=>{
   rows(84,23,9,1,57,6,17,2)
   for(let j=-3;j<=3;j++)dormer(12*j,98,-13.46,3.57,5.78,5.63)
  })
 }
 finish('Hospital Wing & high passage')
}
function fountain(){
 place(505,0,662,0,()=>{
  for(let i=0;i<3;i++)ring(0,.21+i*.51,0,8.68-i*.63,.53,8,TRIM)
  for(let k=0;k<4;k++)place(0,0,0,k*half,()=>{
   ring(4.54,1.74,4.54,1.22,10.6,10,TRIM)
   opening(0,1.84,4.54,7.83,10.52,1.26,9.11,12,TRIM,1,true,.64)
   face([-5.34,13.83,5.31],[5.34,13.83,5.31],[0,21.44,5.31],null,TRIM)
   for(let s of [-1,1]){
    beam([s*5.56,13.7,5.5],[0,21.55,5.5],.66,.67,CARVE)
    for(let j=1;j<6;j++)block(s*5.41*j/6,21.64-j*1.31,5.49,.74,.78,.93,CARVE)
   }
   pinnacle(4.6,13,4.6,5.49,1.29)
  })
  spire(0,13.7,0,10.6,10.6,8.3,TRIM)
  finial(0,22,0,5,.43,TRIM)
  ring(0,1.73,0,3.65,1.36,20,TRIM)
  ring(0,3.07,0,3.25,.04,20,GLASS)
 })
}
function clockYard(){
 block(507,-114,662,95,113.94,74)
 block(507,-.08,662,95,.12,74,PAVING)
 for(let s of [-1,1]){
  place(506,0,662+s*31.6,s>0?0:PI,()=>{
   cloister(92,0,0,10,16.5,9)
   for(let i=0;i<10;i++){
    let x=(i-4.5)*9.2
    for(let side of [-1,1]){
     arch(x+side*1.72,0,4.63,2.86,10.4,.46,CARVE)
     disk(x,10.84,4.66,1.33,1.01,CARVE,14)
    }
    block(x,0,4.41,.5,9.2,.71,TRIM)
    buttress(x+4.58,0,4.38,1.35,1.08,16,2)
   }
   block(0,16.94,4.42,92,1.55,1.35,TRIM)
  })
  place(466,0,662+s*19.8,half,()=>cloister(34,0,0,4,16.5,9))
  turret(461,-44,662+s*34,5.18,64,0,{levels:3,top:5.2})
  for(let j of [-1,1])lamp(505+j*27,0,662+s*25,5.72,.6)
  for(let k of [-1,1])block(505+k*14,.04,662+s*13,17,.08,15,GRASS)
 }
 fountain()
 finish('Clock Tower courtyard & fountain')
}
export function west(){seed(405);quad();clock();clockYard()}

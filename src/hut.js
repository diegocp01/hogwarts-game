import {site,hutName} from './hutSite.js'
import {WALL,SLATE,IRON,WOOD,BRASS,BLACK,PANE,GRANITE,LEAF,CLAY,FABRIC,PORCELAIN,PI,tau,
 sin,cos,seed,rnd,place,radial,block,plane,beam,turn,profile,face,vertex,quad,finish} from './mesh.js'
import {pool,embers,lamp} from './lanterns.js'

const bevel=Math.tan(PI/8)
export const flue=[9.75,31.8,-.36]
const pumpkinSkin=43
function windowFrame(width,height){
 const w=width/2
 block(0,0,0,width+.7,height,.52,WOOD,.8)
 for(const side of [-1,1])place(0,0,0,side<0?PI:0,()=>{
  plane(0,.14,.275,width,height-.28,PANE,.99)
  for(const x of [-w,0,w])block(x,0,.344,.19,height,.28,WOOD)
  for(const y of [0,height*.49,height-.2])block(0,y,.344,width+.36,.18,.26,WOOD)
  for(const sign of [-1,1])for(let j=-4;j<=4;j++){
   const mid=height/2+j*1.35
   const a=Math.max(-w,-mid/1.48),b=Math.min(w,(height-mid)/1.48)
   if(b>a)beam([a*sign,mid+a*1.48,.32],[b*sign,mid+b*1.48,.32],.052,.052,IRON)
  }
  block(0,-.27,.29,width+1.16,.34,1.11,GRANITE)
 })
}

// Span each wall between the mitres. The openings are cut into the actual
// collision mesh, including the door between the two octagonal rooms.
function walls(r,h,large){
 const width=2*r*bevel
 radial(8,r,side=>{
  const door=large&&side===0,link=side===(large?2:6)
  const pane=large?[1,3,5,7].includes(side):[0,2,4].includes(side)
  const gap=door?6.4:link?5.8:pane?3.92:0
  const sill=pane?3.61:.32,top=door?9.35:link?7.86:pane?8.27:.32
  block(0,-1.8,0,width+1.19,2.1,1.55,GRANITE,.82)
  if(!gap)block(0,.26,0,width+.34,h-.26,1.12,WALL,.78)
  else{
   for(const k of [-1,1]){
    block(k*(width+gap)/4,.26,0,(width-gap)/2+.24,h-.26,1.12,WALL,.8)
    block(k*(gap/2+.08),sill-.04,0,.37,top-sill+.17,1.42,WOOD)
   }
   if(pane){
    block(0,.26,0,gap,sill-.26,1.12,WALL,.76)
    place(0,sill,.07,0,()=>windowFrame(gap,top-sill))
    pool(0,sill+1.9,1.34,.47)
   }
   block(0,top,0,gap,h-top,1.12,WALL,.75)
   block(0,top-.1,0,gap+1.4,.6,1.63,WOOD,.88)
  }
  // Irregular lapped fieldstone corners with a battered foot.
  if(!link){
   for(let j=0;j<h-1;j++){
    const w=rnd(.73,1.12)+(j<3?.3:0)
    block(width/2-.11,j+.13,.12,w,.96,1.48,GRANITE,rnd(.66,1.15))
   }
   for(let k of [-1,1])beam([k*width*.31,h-1.65,.54],[k*width*.31,h+.04,2.15],.32,.29,WOOD,.79)
  }
  block(0,h-.65,0,width+.76,.74,1.51,WOOD,.7)
 })
 turn(0,-1,0,r*1.0824,r*1.0824,1.32,WOOD,8,.86,true,false,PI/8)
}

function roof(r,h,lift){
 const rings=[[r+2.35,h],[r+.49,h+1.28],[r*.53,h+lift*.49],[.81,h+lift]]
 radial(8,0,()=>{
  for(let j=1;j<rings.length;j++){
   const [a,y]=rings[j-1],[b,Y]=rings[j]
   const w=a*bevel,W=b*bevel
   const u=[-w,y,a],v=[w,y,a],s=[W,Y,b],t=[-W,Y,b]
   face(u,v,s,t,SLATE,.86,[-w,y,w,y,W,Y,-W,Y])
   beam(v,s,.235,.28,WOOD,.62)
   beam([w-.23,y-.35,a-.31],[W-.23,Y-.35,b-.31],.39,.42,WOOD)
   if(j===1)block(0,y-.48,a-.12,w*2+.24,.53,.39,WOOD,.65)
  }
 })
 const peak=h+lift
 profile(0,peak-.16,0,[[0,1.29],[.33,1.25],[.79,.51],[1,.43,BRASS],[1.48,.42],[1.81,.19],[2.55,.08]],IRON,8)
}

// A timber gable with a leaded window projects from the front slope.
function dormer(r,h){
 place(0,h,r,0,()=>{
  block(0,0,0,4.94,3.66,.5,WOOD)
  face([-2.47,3.65,.23],[2.47,3.65,.23],[0,6.33,.23],null,WOOD)
  place(0,.45,.17,0,()=>windowFrame(3.5,2.96))
  for(const k of [-1,1]){
   face([2.46*k,0,0],[2.46*k,3.6,0],[2.46*k,3.6,-4.3],[2.46*k,0,-4.3],WOOD)
   face([0,6.56,.91],[3*k,3.27,.91],[3*k,3.27,-4.2],[0,6.56,-6.15],SLATE,.91,[0,4,0,0,5,0,7,4])
   beam([0,6.54,.91],[k*3,3.26,.91],.31,.31,WOOD)
  }
  block(0,3.56,.32,.29,2.8,.34,WOOD)
  block(0,0,.36,5.28,.4,.81,WOOD)
 })
}
function porch(){
 place(0,0,12.2,0,()=>{
  block(0,-.86,2.92,9.9,1.19,6.58,GRANITE,.83)
  for(const k of [-1,1]){
   block(k*4.33,.32,5.13,.6,9.08,.65,WOOD)
   block(k*4.33,.25,5.13,.94,1.23,.99,GRANITE)
   beam([k*4.32,7.21,5.13],[k*2.72,9.23,5.13],.38,.47,WOOD)
   beam([k*4.32,7.21,5.13],[k*4.32,9.41,3],.38,.39,WOOD)
   block(k*4.33,9.2,2.94,.6,.52,6.2,WOOD)
   face([0,12.6,6.31],[k*5.58,9.17,6.31],[k*5.58,9.17,-.35],[0,12.6,-.35],SLATE,.84,[0,6.6,0,0,6.7,0,6.7,6.6])
   beam([0,12.6,6.31],[k*5.58,9.17,6.31],.44,.42,WOOD)
  }
  block(0,9.19,5.13,9.41,.53,.56,WOOD)
  block(0,9.34,5.13,.41,3.08,.49,WOOD)
  // Iron-strapped planks on one open leaf, clear of the rider's capsule.
  place(-3.17,.34,.61,1.63,()=>{
   for(let i=0;i<8;i++)block((i+.5)*.721,0,0,.707,8.54,.36,WOOD,rnd(.78,1.22))
   for(const y of [.85,4.1,7.7]){
    block(2.89,y,0,5.82,.36,.51,IRON)
    for(let i=0;i<8;i++)block((i+.5)*.721,y+.11,0,.12,.12,.61,BRASS)
   }
   block(5.24,3.7,0,.37,.89,.73,BRASS)
  })
  lamp(3.95,.38,1.05,4.98,.52)
 })
}
function hearth(){
 const [x,cap,z]=flue
 block(x,6,z,4.3,cap-7,4.08,GRANITE,.79)
 for(let j=0;j<16;j++){
  const split=rnd(-.62,.73)
  const y=12+j*1.07
  const stone=rnd(.75,1.07)
  block(x,y,z,4.39,1.035,4.21,GRANITE,stone)
  for(const k of [-1,1]){
   const length=2.31-k*split
   block(x+split+k*length*.5,y,z,length-.045,1.03,4.39,GRANITE,stone*(1+.14*k))
  }
 }
 block(x,29.11,z,4.81,.46,4.59,GRANITE)
 block(x,29.56,z,4.09,.72,4.05,WALL,.58)
 block(x,cap-2.09,z,4.92,1.21,4.62,GRANITE)
 turn(x,cap-.95,z,1.57,1.51,1.02,CLAY,12)
 turn(x,cap-.31,z,1.69,1.7,.45,IRON,12)
 place(x,.32,z,PI/2,()=>{
  block(0,0,0,8.45,.41,5.33,GRANITE)
  block(0,.3,-1.47,6.61,6.02,.6,BLACK)
  for(const k of [-1,1])block(k*3.32,.35,0,1.65,6.04,3.52,GRANITE,.85)
  block(0,5.58,0,8.24,1.36,3.71,GRANITE,.79)
  block(0,6.84,0,9.52,.7,4.77,WOOD)
  for(let i=-2;i<=2;i++)block(i*1.43,5.1,1.76,1.4,1.47,.38,GRANITE,rnd(.8,1.09))
  for(const k of [-1,0,1])embers(k*1.26,.53,.61,k===0?1.48:.99)
  pool(0,2.53,2.53,1.29)
  for(const k of [-1,1])crock(3.34*k,7.56,1.21,.69)
  // A copper rim catches firelight around the pot.
  turn(0,3.02,2.32,.966,.98,.11,BRASS,16)
  for(const k of [-1,1])beam([k*2.34,.53,2.32],[0,4.9,2.32],.12,.12,IRON)
  beam([0,4.9,2.32],[0,2.52,2.32],.09,.09,IRON)
  profile(0,1.54,2.32,[[0,.72],[.32,1.08],[.96,1.05],[1.38,.79],[1.51,.94],[1.63,.94],[1.66,.76]],IRON,16)
  turn(0,3.12,2.32,.81,.81,.03,BLACK)
 })
}
function crock(x,y,z,size){
 const s=size
 for(const [a,b,c,d] of [[0,.52,.31,1],[.31,1,.93,.91],[.93,.91,1.21,.55],[1.21,.55,1.33,.73]]){
  turn(x,y+a*s,z,b*s,d*s,(c-a)*s,CLAY,12,.92,false)
 }
 turn(x,y+1.29*s,z,.64*s,.67*s,.03*s,BLACK,12)
}
function furnishings(){
 // Wall shelves, jars, a scrubbed trestle table, mugs and a pair of stools.
 for(const [x,z,a] of [[0,-10.8,0],[-25.42,-4.82,-PI/4],[-25.42,4.82,-3*PI/4]]){
  place(x,.32,z,a,()=>{
   for(const k of [-1,1])block(k*2.96,0,0,.36,7.12,1.54,WOOD)
   for(const y of [.49,2.64,4.8,6.93]){
    block(0,y,0,6.35,.24,1.69,WOOD)
    for(let j=-2;j<=2;j++){
     const w=rnd(.31,.53)
     if(j===1&&y<3)continue
     if(w>.42)crock(j*1.07,y+.24,.19,w)
     else profile(j*1.07,y+.24,0,[[0,w],[.83,w],[1.13,w*.39],[1.57,w*.39],[1.68,w*.55]],LEAF,9,.54)
    }
   }
  })
 }
 place(-3.95,.32,-5.84,-.045,()=>{
  for(const k of [-1,1])for(const j of [-1,1])block(2.9*k,0,1.63*j,.49,3.14,.49,WOOD)
  for(let i=-2;i<=2;i++)block(0,3.05,i*.98,7.62,.43,.964,WOOD,rnd(.82,1.18))
  for(const x of [-2.64,1.24]){
   turn(x,3.48,1.33,.44,.52,1.01,PORCELAIN,12)
   turn(x,4.49,1.33,.45,.45,.012,WOOD,12)
   block(x+.57,3.73,1.33,.31,.46,.17,PORCELAIN)
  }
  crock(0,3.48,-1.21,.86)
  lamp(-2.61,3.48,-.91,1.14,.32)
  pool(0,5.23,1.3,.72)
  for(const x of [-2.73,1.4]){
   for(const k of [-1,1])block(x+.62*k,0,3.58,.3,1.98,.54,WOOD)
   turn(x,1.94,3.58,1.12,1.19,.33,WOOD,12)
  }
 })
 block(0,.33,2.2,6.6,.04,10.1,FABRIC,.23)
 for(let i=0;i<4;i++)block(0,.38,2.2+(i%2?1:-1)*(4.05+(i>>1)*.46),6.48,.02,.19,BRASS)
 lamp(-19,.32,4.8,3.5,.52)
 // Workbench in the smaller store room.
 block(-21,.32,0,3.2,2.76,5.08,WOOD)
 for(let i=0;i<3;i++)crock(-21,3.08,-1.6+i*1.59,rnd(.46,.78))
}

function pumpkin(x,z,r){
 const tone=rnd(.73,1.27),segments=r>1.25?40:24
 let previous=[]
 for(let j=0;j<=8;j++){
  const angle=PI*(j/8-.5),c=cos(angle),v=sin(angle),row=[]
  for(let i=0;i<=segments;i++){
   const a=tau*i/segments,lobe=cos(8*a),groove=.087*lobe
   const width=r*c*(1+groove)
   const b=a+.34*sin(8*a)*c
   row.push(vertex([x+sin(a)*width,r*(.74+.78*v-.114*v**9),z+cos(a)*width],
    [sin(b)*c,v,cos(b)*c],a,angle,pumpkinSkin,tone,.79+.15*v+.1*lobe))
   if(i&&j)quad(previous[i-1],previous[i],row[i],row[i-1])
  }
  previous=row
 }
 turn(x,1.39*r,z,.19*r,.111*r,.26*r,LEAF,7,.45)
 beam([x,1.61*r,z],[x-.22*r,r*1.78,z+.11*r],.17*r,.19*r,WOOD)
 for(let j=0;j<5;j++){
  const a=rnd(0,tau)
  place(x,.13,z,a,()=>{
   const v=rnd(.26,.58)*r
   face([0,.12,r*.74],[-v,.23,1.21*r],[0,v,1.55*r],[v,.31,1.12*r],LEAF,rnd(.54,.99))
  })
 }
}
function garden(){
 for(const k of [-1,1]){
  const offset=k>0?0:5
  for(let i=0;i<3;i++)for(let j=0;j<5;j++){
   const radius=rnd(.59,1.75)
   pumpkin((7+j*4.46+rnd(-.63,.63))*k,15+i*4.7+offset+rnd(-.86,.86),radius)
  }
  // Split chestnut rails and staggered stakes leave a wide track to the door.
  const post=(x,z)=>[k*x,0,z+offset]
  const posts=[post(4.79,29),post(11,29.45),post(18,29),post(24,28),post(29,25),post(29,18),post(30,11)]
  for(let i=0;i<posts.length;i++){
   const [x,,z]=posts[i],top=[x+rnd(-.38,.38),rnd(3.21,4.69),z+rnd(-.38,.38)]
   beam([x,-.48,z],top,.4,.47,WOOD,.69)
   if(!i)continue
   const [u,,v]=posts[i-1]
   for(const h of [1.12,2.54])beam([x,h,z],[u,h+rnd(-.31,.31),v],.28,.32,WOOD,.75)
   for(let j=1;j<5;j++){
    const t=(j+rnd(-.14,.14))/5
    const X=x+(u-x)*t,Z=z+(v-z)*t
    beam([X,-.22,Z],[X+rnd(-.48,.48),rnd(2.84,3.88),Z+rnd(-.48,.48)],.23,.39,WOOD,.9)
   }
  }
 }
 // Bucked logs with exposed end grain resting beside the porch.
 place(10,.09,11.87,-PI/4,()=>{
  for(let j=0;j<4;j++)for(let i=0;i<7-j;i++){
   const x=i-3+.5*j,y=.46+j*.83,d=rnd(.9,1.52)
   beam([x,y,-1.2],[x,y,d],.84,.83,WOOD,.63)
   beam([x,y,d],[x,y,d+.035],.76,.74,WOOD,1.64)
  }
 })
 lamp(4.73,0,28.83,4.2,.41)
}
export function hut(){
 seed(278431)
 place(site.x,site.y,site.z,site.angle,()=>{
  walls(12.2,12.6,true)
  roof(12.2,12.6,17.8)
  dormer(10.21,14.52)
  place(-20.6,0,0,0,()=>{
   walls(8.4,10.15,false)
   roof(8.4,10.15,12.2)
  })
  porch()
  hearth()
  furnishings()
  garden()
 })
 finish(hutName)
}

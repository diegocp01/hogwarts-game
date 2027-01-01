// Western field. The rulebook oval is 500 by 180 feet. Offsetting its
// normals, rather than scaling a second ellipse, keeps the terraces equally
// deep at the ends and sides. Everything rigid shares a single indexed mesh.
import * as T from '../vendor/three.module.js'
import {
 PI,tau,half,sin,cos,hypot,atan2,seed,rnd,place,point,face,plane,beam,block,turn,
 profile,vertex,quad,disk,finish,WOOD,IRON,BRASS,TRIM,PITCH_GOLD
} from './mesh.js'
import {foot} from './survey.js'

const TURF=39,CLOTH=40,CHALK=42
const A=250*foot,B=90*foot,side=[-1,1]
const spectators=[],streamers=[]
const colours=[[0,3],[1,6],[2,4],[3,5]]
const colourValues=[[.73,.068,.061],[.057,.324,.119],[.078,.21,.584],[.995,.674,.116],
 [.85,.796,.636],[.085,.071,.067],[.674,.736,.752]]

function grass(){
 // Split the playing surface into strips. A single fan across the centre
 // would put every long triangle in the collision cells under the goals.
 const n=144
 for(let i=0;i<n;i++){
  const pt=(j,k,y)=>[221*cos(PI*j/n),y,82*sin(PI*j/n)*k]
  const strip=[pt(i,-1,0),pt(i+1,-1,0),pt(i+1,1,0),pt(i,1,0)]
  face(...strip,TURF,1,strip.flatMap(p=>[p[0],p[2]]))
  for(const k of side)face(pt(i,k,0),pt(i+1,k,0),pt(i+1,k,-.66),pt(i,k,-.66),WOOD,.69)
 }
 const arc=(x,z,w,d,t,start=0,end=tau,n=96)=>{
  const pt=(i,r)=>[x+cos(start+(end-start)*i/n)*(w-r),.042,z+sin(start+(end-start)*i/n)*(d-r)]
  for(let j=0;j<n;j++)face(pt(j,0),pt(j+1,0),pt(j+1,t),pt(j,t),CHALK)
 }
 arc(0,0,A,B,.621,0,tau,192)
 arc(0,0,19,19,.63)
 arc(0,0,1.56,1.56,1.56,0,tau,24)
 for(const s of side){
  block(0,.009,s*(B+18)*.5,.541,.032,B-20,CHALK)
  const x=154,h=B*Math.sqrt(1-(x/A)**2)
  block(x*s,.009,0,.547,.032,h*2-.37,CHALK)
  arc(x*s,0,16,16,.53,s>0?half:-half,s>0?PI+half:half,46)
  for(let j=-2;j<=2;j++)block(107*s,.009,j*21,.52,.032,10,CHALK)
  for(let j=-1;j<=1;j++)arc(184*s,19*j,2.3,2.3,.34,0,tau,28)
 }
}

function goal(h){
 // Round, hollow-centred brasswork with two fluted collars at the foot.
 turn(0,0,0,1.63,1.43,.56,TRIM,16)
 profile(0,.46,0,[[0,1.02],[.34,1.05],[.48,.804],[1.17,.613],[1.39,.769],[1.53,.57],[3.71,.456],
  [4.02,.54],[4.26,.433],[h-9,.271],[h-8.84,.46],[h-8.5,.46],[h-8.21,.319],[h-7.44,.54],[h-6.73,.306]],PITCH_GOLD,14)
 for(const y of [1.49,3.97,6.1,h-8.42])turn(0,y,0,.531,.53,.23,IRON,12)
 const n=56,m=10
 let prev=[]
 for(let i=0;i<=n;i++){
  const a=i*tau/n,c=cos(a),s=sin(a),loop=[]
  for(let j=0;j<m;j++){
   const b=tau*j/m,r=6.15+.35*cos(b)
   loop.push(vertex([sin(b)*.35,h+r*c,r*s],[sin(b),c*cos(b),s*cos(b)],a,b,PITCH_GOLD))
  }
  if(i)for(let j=0;j<m;j++){
   const k=(j+1)%m
   quad(prev[j],loop[j],loop[k],prev[k])
  }
  prev=loop
 }
}
function edge(a,r,h){
 const c=cos(a),s=sin(a),k=r/hypot(c*81,s*220)
 return [c*(220+81*k),h,s*(81+220*k)]
}
function fan(x,y,z,angle,house){
 spectators.push([...point([x,y,z]),angle,house,rnd(),rnd(),rnd(),rnd()])
}
function ribbon(x,y,z,size,house){
 streamers.push([...point([x,y,z]),size,house,rnd(0,tau)])
}
function terrace(){
 const n=104
 for(let i=0;i<n;i++){
  const a=tau*i/n,b=tau*(i+1)/n,c=(a+b)*.5
  const P=(r,h,t=a)=>edge(t,r,h)
  const board=(r,h,R,H,m=WOOD,g=1)=>face(P(r,h),P(r,h,b),P(R,H,b),P(R,H),m,g)
  const rail=(r,h,w,d,m=WOOD,g=1)=>beam(P(r,h),P(r,h,b),w,d,m,g)
  const length=hypot(...P(0,0).map((v,k)=>v-P(0,0,b)[k]))
  const house=Math.floor(i/26)
  const [dye,trim]=colours[house]
  // Through-trestles below the bleachers, interlocked with the raking ties.
  for(const r of [0,11.38]){
   const h=r?18.31:12.16
   beam(P(r,-.79),P(r,h+2.14),.57,.59,WOOD)
   beam(P(r,1.21),P(r,h-.73,b),.331,.35,WOOD)
   beam(P(r,h-1.57),P(r,2.07,b),.27,.274,WOOD)
   beam(P(r,-.56),P(r,.79),.91,.96,TRIM)
   rail(r,h-1.12,.67,.67)
  }
  beam(P(-.51,11.25),P(11.83,17.17),.47,.57,WOOD)
  beam(P(.07,1.4),P(11.28,14.03),.3,.31,WOOD)
  for(let j=0;j<3;j++){
   const r=3.8*j,h=12.06+2.02*j
   board(r,h,r+3.8,h,WOOD,.759)
   board(r+3.8,h,r+3.8,h+2.02,WOOD,.85)
   rail(r+3.52,h+.06,.55,.27,WOOD,1.32)
   const seats=Math.max(1,Math.round(length/2.66))
   if(i%9!==0)for(let f=0;f<seats;f++){
    if(rnd()<.119)continue
    const t=a+(b-a)*(f+rnd(.37,.63))/seats
    const p=edge(t,r+1.81+rnd(-.21,.21),h)
    // +Z faces inward. The player's flight direction uses a different basis.
    fan(...p,atan2(81*cos(t),-220*sin(t))+tau/3,house)
   }
  }
  rail(11.38,20.69,.39,.347)
  rail(0,14.66,.39,.25)
  board(.1,11.34,.1,14.37,WOOD,.85)
  board(11.29,17.41,11.29,20.53,WOOD,.94)
  rail(0,11.44,.56,.33)
  rail(0,14.23,.51,.16,BRASS)
  rail(11.44,18.46,.44,.32)
  // Handsewn swags and alternating swallowtails fastened between posts.
  const at=(f,h,r=-.39)=>P(r,h,a+(b-a)*f)
  for(let j=0;j<8;j++){
   const u=j/8,v=u+.125
   const low=f=>10.64-2.16*sin(PI*f)
   face(at(u,13.878),at(v,13.878),at(v,low(v)),at(u,low(u)),CLOTH,dye)
   face(at(u,low(u)),at(v,low(v)),at(v,low(v)-.29),at(u,low(u)-.29),CLOTH,trim)
  }
  const w=.172
  face(at(.5-w,13.986,-.53),at(.5+w,13.986,-.53),at(.5+w,8.81,-.67),at(.5-w,8.81,-.67),CLOTH,trim)
  face(at(.5-w,8.81,-.67),at(.5+w,8.81,-.67),at(.5,7.14,-.8),null,CLOTH,trim)
  face(at(.5,13.16,-.6),at(.5+w*.74,11.21,-.65),at(.5,9.04,-.7),at(.5-w*.74,11.21,-.65),CLOTH,dye)
  if(i%3===1){
   const p=P(11.36,27.62)
   beam(P(11.36,19.08),p,.179,.179,WOOD)
   ribbon(...p,.47,house)
  }
 }
}

function canopy(w,h,house){
 const [dye,trim]=colours[house]
 const l=w*.594
 for(let j=0;j<4;j++)place(0,h,0,half*j,()=>{
  const p=(x,t)=>[x*(1-t),t*14.84-1.812*sin(t*PI),l*(1-t)]
  for(let i=0;i<9;i++){
   const x=l*(i*2/9-1),u=x+l*2/9
   for(let k=0;k<5;k++){
    const a=k/5,b=(k+1)/5
    face(p(x,a),p(u,a),p(u,b),p(x,b),CLOTH,i%2?trim:dye)
   }
   face(p(x,0),p(u,0),[(x+u)*.5,-1.47,l],null,CLOTH,i%2?trim:dye)
   beam([x,-.07,l],[(x+u)*.5,-1.47,l],.085,.081,BRASS)
   beam([u,-.07,l],[(x+u)*.5,-1.47,l],.085,.081,BRASS)
  }
  beam([-l,0,l],[l,0,l],.48,.35,WOOD)
  for(let k=0;k<5;k++)beam(p(-l,k/5),p(-l,(k+1)/5),.195,.21,BRASS)
 })
 turn(0,h+14.26,0,.47,.27,1.43,BRASS,8)
 turn(0,h+15.65,0,.17,.125,8.26,WOOD,8)
 profile(0,h+23.76,0,[[0,.06],[.48,.39],[1.39,.07]],PITCH_GOLD,9)
 ribbon(0,h+23.81,0,1.13,house)
}
function pavilion(angle,house,w,h){
 const [dye,trim]=colours[house]
 const d=w*.5
 for(let j=0;j<4;j++)place(0,0,0,half*j,()=>{
  // Raked corner legs, diagonals under the podium and tall fabric panels.
  beam([-d,-.9,d],[-d,h+9.15,d],.61,.61,WOOD)
  block(-d,-.71,d,1.41,1.29,1.41,TRIM)
  beam([-d,.48,d],[d,12.94,d],.51,.51,WOOD)
  beam([d,.48,d],[-d,12.94,d],.51,.51,WOOD)
  for(const y of [2.1,12.38,h-3.1,h-.84,h+8.61])block(0,y,d,w,.45,.49,WOOD)
  for(let j=-2;j<=2;j++)block(j*w*.159,0,d-.04,.31,12.43,.31,WOOD)
  const rows=Math.floor((h-12)*5/w),cols=5
  for(let i=0;i<cols;i++)for(let k=0;k<rows;k++){
   const t=13+(h-15.81)*k/rows,b=13+(h-15.81)*(k+1)/rows
   const x=w*(i/cols-.5),R=x+w/cols
   const at=(u,y)=>[u,y,d+.12+.089*sin(y*.52+u)+.128*cos(u*.63)]
   const m=(i+k)%2?dye:trim
   for(let n=0;n<3;n++){
    const l=x+n*(R-x)/3,r=l+(R-x)/3
    face(at(l,t),at(r,t),at(r,b),at(l,b),CLOTH,m)
   }
  }
  for(const y of [12.84,h-2.92])block(0,y,d+.28,w,.24,.31,BRASS)
  const at=(u,y)=>[u,y,d+.23]
  for(let i=0;i<8;i++){
   const x=w*(i/8-.5),X=x+w/8
   face(at(x,12.95),at(X,12.95),at((x+X)*.5,10.09),null,CLOTH,i%2?trim:dye)
  }
  block(0,h-.75,d,w,.78,1.07,WOOD)
  block(0,h+2.78,d,w,.311,.412,WOOD)
  block(0,h+1.78,d,w,.119,.209,BRASS)
  for(let k=0;k<13;k++)block(w*(k/13-.5),h,d,.129,2.83,.159,WOOD)
  for(const s of side){
   beam([s*d,h+5.25,d],[s*(d-3.5),h+8.86,d],.247,.34,WOOD)
   block(s*d,h-2.79,d,1.3,.96,1.3,WOOD)
   block(s*d,h+8.4,d,.96,.64,.96,BRASS)
  }
  // Fringed facing to the balcony.
  plane(0,h-2.88,d+.34,w-.67,2.18,CLOTH,dye)
  plane(0,h-2.72,d+.38,w-.67,.158,CLOTH,trim)
  for(let i=-3;i<=3;i++){
   const x=i*(w*.126)
   disk(x,h-1.615,d+.468,.371,.18,BRASS,9)
  }
 })
 block(0,h-.69,0,w,.69,w,WOOD)
 for(let j=0;j<3;j++)for(let i=-3;i<=3;i++){
  if(rnd()>.86&&j>0)continue
  fan(i*w*.119+rnd(-.212,.212),h+j*.9,d-1.44-j*3.98,angle+tau/3,house)
 }
 for(let j=1;j<=2;j++)block(0,h,d-1.51-j*3.98,w-.9,.9*j,3.88,WOOD)
 canopy(w,h+9.05,house)
}

export function stadium(){
 seed(451098)
 spectators.length=streamers.length=0
 place(-25,44.5,365,tau/3,()=>{
  grass()
  for(const s of side)for(const [h,z] of [[38,-19],[48,0],[43,19]])place(s*184,0,z,0,()=>goal(h))
  terrace()
  for(let i=0;i<16;i++){
   const a=(i+.5)*tau/16,angle=atan2(81*cos(a),-220*sin(a))
   const [x,,z]=edge(a,23,0),house=Math.floor(i/4)
   const high=i%4===1||i%4===2
   place(x,0,z,angle,()=>pavilion(angle,house,high?17.72:16.58,high?61:51.5))
  }
 })
 finish('Quidditch stadium · six hoops, grandstands and sixteen pavilions','pitch')
}


// One instanced draw for all spectators. Local +Z points to the field.
// Sleeve vertices rotate around the shoulder, with a travelling wave and
// an independent rhythm per spectator. The soles stay on their own row.
function supporters(){
 const position=[],material=[],index=[]
 function vert(p,dye,joint){
  position.push(...p);material.push(dye,joint)
  return position.length/3-1
 }
 function panel(a,b,c,d,dye,joint=0){
  const i=vert(a,dye,joint)
  vert(b,dye,joint);vert(c,dye,joint)
  index.push(i,i+1,i+2)
  if(d){vert(d,dye,joint);index.push(i,i+2,i+3)}
 }
 function shape(x,z,rings,n,dye,joint=0){
  let prev
  for(const [h,w,r] of rings){
   const row=[]
   for(let j=0;j<n;j++)row.push(vert([x+w*sin(tau*j/n),h,z+r*cos(tau*j/n)],dye,joint))
   if(prev)for(let j=0;j<n;j++){
    const k=(j+1)%n
    index.push(prev[j],prev[k],row[j],prev[k],row[k],row[j])
   }
   prev=row
  }
 }
 shape(0,0,[[.03,.682,.449],[2.28,.421,.32],[3.59,.627,.32]],5,0)
 shape(0,.022,[[3.572,.632,.342],[3.92,.277,.269]],5,1)
 shape(0,.047,[[3.87,.25,.212],[4.507,.35,.323]],6,2)
 shape(0,.018,[[4.429,.392,.394],[4.655,.378,.353],[4.788,.007,.007]],6,3)
 for(const k of side){
  const x=.578*k
  shape(x,.049,[[2.268,.123,.139],[3.34,.239,.222],[3.592,.058,.056]],4,0,k)
  shape(x,.042,[[1.952,.043,.052],[2.3,.139,.122]],4,2,k)
  const a=.119*k
  panel([a-.038,4.244,.33],[a+.033,4.244,.33],[a+.033,4.3,.33],[a-.038,4.3,.33],4)
 }
 // Narrow trailing scarf on the chest.
 panel([.14,3.71,.364],[.36,3.71,.336],[.32,2.68,.37],[.128,2.61,.375],1)
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(position,3))
 g.setAttribute('part',new T.Float32BufferAttribute(material,2))
 g.setIndex(index)
 g.computeVertexNormals()
 const base=[],jitter=[],shirt=[],trim=[]
 for(const [x,y,z,a,h,u,v,w,i] of spectators){
  base.push(x,y,z,a)
  jitter.push(u,v,w,i)
  shirt.push(...colourValues[colours[h][0]])
  trim.push(...colourValues[colours[h][1]])
 }
 for(const [key,arr,size] of [['anchor',base,4],['jitter',jitter,4],['team',shirt,3],['trim',trim,3]]){
  g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(arr),size))
 }
 g.instanceCount=spectators.length
 return g
}

function pennants(){
 const pos=[],index=[],tone=[],phase=[]
 for(const [x,y,z,s,h,t] of streamers){
  const [body,edge]=colours[h]
  for(let i=0;i<=19;i++){
   const u=i/19
   for(let j=0;j<4;j++){
    const v=[0,.095,.906,1][j],k=pos.length/3
    pos.push(x,y,z)
    phase.push(u,v,s,t)
    tone.push(...colourValues[j===0||j===3||i===2?edge:body])
    if(i&&j)index.push(k-5,k-4,k,k-5,k,k-1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('flag',new T.Float32BufferAttribute(phase,4))
 g.setAttribute('dye',new T.Float32BufferAttribute(tone,3))
 g.setIndex(index)
 return g
}
const air=/*glsl*/`
 uniform float clock;
 varying vec3 col,world,N;
`
const cheer=air+/*glsl*/`
 attribute vec4 anchor,jitter;
 attribute vec3 team,trim;
 attribute vec2 part;
 void main(){
  vec3 p=position;
  float time=clock*(2.74+jitter.x*1.08)+jitter.y*31.;
  float wave=sin(clock*2.8+anchor.x*.066+anchor.z*.043);
  float jubilation=smoothstep(-.1,.81,wave+.514*sin(time*.754));
  float nod=sin(time)*.071+jubilation*.117;
  if(part.x==3.){
   float locks=mix(.22,.82,step(.77,jitter.x));
   p.y-=locks*(1.-smoothstep(4.43,4.64,p.y))*smoothstep(.02,.19,-p.z+.14);
   p.x+=.22*(jitter.z-.5)*smoothstep(4.5,4.77,p.y);
  }
  p.y+=nod*smoothstep(.1,3.7,p.y);
  if(part.y!=0.){
   float a=(.142+.219*jitter.w+2.58*jubilation+.26*sin(time*1.872+part.y))*part.y;
   vec2 center=vec2(.538*part.y,3.505+nod);
   p.z+=(.165+sin(time)*.1)*(1.-smoothstep(2.25,3.56,p.y));
   p.xy=center+mat2(cos(a),sin(a),-sin(a),cos(a))*(p.xy-center);
  }
  p.x+=p.y*.029*cos(time*.72);
  float angle=anchor.w+(jitter.w-.5)*.37;
  mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  p.xz=turn*p.xz*(.88+.266*jitter.z);
  p.y*=.85+.208*jitter.x;
  N=normal;
  N.xz=turn*N.xz;
  world=anchor.xyz+p;
  vec3 robe=mix(vec3(.116,.114,.148),team,.14+.73*step(.53,jitter.y));
  vec3 scarf=mix(trim,team,step(.37,jitter.w));
  vec3 face=mix(vec3(.312,.142,.09),vec3(.908,.651,.474),jitter.z);
  vec3 hair=mix(vec3(.108,.076,.04),vec3(.562,.292,.112),jitter.w*jitter.w);
  col=part.x<.5?robe:part.x<1.5?scarf:part.x<2.5?face:part.x<3.5?hair:vec3(.032,.024,.029);
  col*=.67+.207*min(1.,p.y*.31);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }
`
const flutter=air+/*glsl*/`
 attribute vec4 flag;
 attribute vec3 dye;
 void main(){
  float t=flag.x,v=flag.y,s=flag.z,phase=.54*flag.w+clock*4.44;
  float y=(.87+4.2*v)*(1.-.95*t)+.17*t;
  float ripple=.67*sin(phase-11.*t)+.263*sin(2.*phase-19.*t)+.61*sin(.27*phase-t*3.);
  float d=15.35*t;
  world=position+s*vec3(-d,-y+.83*t*sin(phase*.76-5.3*t)-t*.82,d*.34+2.21*t*ripple);
  col=dye*.691;
  N=normalize(vec3(.34+.84*t*cos(phase-11.*t),.12*ripple,1.));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }
`
const lighting=air+/*glsl*/`
 uniform float night,dusk;
 uniform vec3 sun;
 void main(){
  vec3 n=normalize(N);
  float lambert=max(0.,dot(n,sun));
  vec3 sky=mix(vec3(.658,.698,.78),vec3(.41,.45,.597),dusk);
  vec3 lit=sky*(.94+.23*n.y)+vec3(1.1,.85,.61)*(.18+.71*lambert);
  lit=mix(lit,vec3(.226,.261,.45)+vec3(.19,.131,.052)*lambert,night);
  float dist=length(cameraPosition-world);
  vec3 fog=mix(vec3(.693,.676,.69),vec3(.126,.184,.283),night);
  gl_FragColor=vec4(mix(col*lit,fog,min(.35,max(dist-210.,0.)*.000122)),1.);
 }
`
export function crowd(scene,uniforms){
 const clock={value:0}
 function layer(g,vs,name){
  const material=new T.ShaderMaterial({uniforms:{...uniforms,clock},vertexShader:vs,fragmentShader:lighting,side:T.DoubleSide})
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  g.boundingSphere=new T.Sphere(new T.Vector3(-25,92,365),279)
  scene.add(mesh)
  return mesh
 }
 const fanSection=layer(supporters(),cheer,'Quidditch stands · supporters')
 const bunting=layer(pennants(),flutter,'Quidditch stands · streamers')
 return (t,camera)=>{
  clock.value=t
  const p=camera.position
  fanSection.visible=hypot(p.x+25,p.y-81,p.z-365)<781
  bunting.visible=hypot(p.x+25,p.y-105,p.z-365)<1650
 }
}

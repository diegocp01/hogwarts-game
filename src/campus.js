// Compact school clock. Lessons overlap meals so the whole hall never changes
// activity on the same frame. All distances use the castle survey grid.
import {locate,hallAxes,galleryFloor} from './survey.js'

const {abs,max,min,cos,sin,PI,hypot,atan2,exp}=Math
export const heading=(x,z)=>atan2(-x,-z)
export const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
const clamp=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
const offset=(x,y,z)=>{const [X,Z]=locate(x,z);return [X,y,Z]}
const court=(u,v)=>offset(u,.065+(abs(v)<19?galleryFloor:0)*clamp((102.5-u)/9.45),v)
const schoolWay=z=>[812+clamp((z-611)/108.7)*26,51.89,z]
const given='Kit Wren Theo Rafi Fern Lark Alix Nell Sian Micah Ori Tess Rue Jo Ellis Fran Luc Robin Briar Pip Asa Sol Jude Sasha Rae Rowan Dara Ty Ivo Nia Clem Mel Emery Finley Joss Tali Remi Jules Zia Brook Avery Sid Kai Ash Quinn Eden Casey Sam Rory Lee Noa'.split(' ')
const family='Vale Hale Birch Keene Bell Reed Heath Finch Park Lake Moss Hart Chen Ford Sen Gray Pike Shah Wells Wu Cole Khan Stone James Wade Chan Brooks Wood Lane Field Mercer'.split(' ')
const subjects=['runes','wards','star charts','charms','potions','herbs','broom drills']
const periods=['breakfast','lessons','study','supper']

// Linear paths are measured once. Each walker owns a distance and a direction
// instead of a precomputed lap time. Waiting, changing pace and stopping to
// talk all change where the pupil will be at the next bell.
function trail(points){
 const steps=[]
 let length=0
 for(let i=1;i<points.length;i++){
  const [x,y,z]=points[i-1],[X,Y,Z]=points[i]
  const d=hypot(X-x,Y-y,Z-z)
  steps.push({x,y,z,dx:(X-x)/d,dy:(Y-y)/d,dz:(Z-z)/d,start:length,end:length+d})
  length+=d
 }
 const [x,,z]=points[0],[X,,Z]=points.at(-1),d=hypot(X-x,Z-z)
 return {steps,length,x:-(Z-z)/d,z:(X-x)/d}
}

function place(w,dt){
 const {p,path}=w
 let step=path.steps[0]
 for(let j=1;step.end<w.distance&&j<path.steps.length;j++)step=path.steps[j]
 const u=w.distance-step.start
 const across=path.x*w.lane,along=path.z*w.lane
 p.x=step.x+u*step.dx+across
 p.z=step.z+u*step.dz+along
 p.y=step.y+u*step.dy
 p.seated=0
 let yaw=heading(step.dx*w.dir,step.dz*w.dir)
 if(w.seat&&w.sit>0){
  const [x,y,z,face]=w.seat
  // Cross the free aisle first. Bend the knees only at the edge of the bench.
  const aisle=max(0,abs(x-p.x)-2.45)
  const walk=aisle/4.4
  const seated=smooth(clamp(w.sit-walk))
  yaw=heading(x-p.x,z-p.z)+(w.rest>0?0:PI)
  yaw+=delta(yaw,face)*min(1,seated*3)
  p.x+=Math.sign(x-p.x)*min(aisle,w.sit*4.4)
  p.x+=(x-p.x)*seated;p.z+=(z-p.z)*seated;p.y+=(y-p.y)*seated
  p.seated=seated
 }else if(w.turn>0)yaw+=PI*(smooth(w.turn)-1)
 else if(w.rest>0)yaw-=w.glance
 if(!dt)p.yaw=yaw
 else p.yaw+=delta(p.yaw,yaw)*(1-exp(-dt*8))
}

// Students on the aisle can get to the gallery without crossing another
// place setting. They meet in pairs by the sconces and return before supper.
function benchRoute(p,i){
 const [u,v]=hallAxes(p.x,p.z),lane=1.05*Math.sign(v),end=[-50,-46.8,-34,-30.8][i]
 const path=trail([[p.x,p.y,p.z],offset(u,3.52,lane),offset(62.8,3.52,lane),
  offset(63.85,3.52,-7),offset(69.85,3.52,-14),offset(69.85,3.52,end+3),offset(67.4,3.52,end)])
 const seatedYaw=p.yaw
 return function commute(t,dt){
  const time=t%168,start=17+i*5+p.delay*2,back=85+(3-i)*5+p.delay*2
  const onWayBack=time>=back
  const speed=4.2+p.attention
  const atBench=path.steps[0].end
  const elapsed=onWayBack?1+(path.length-atBench)/speed-(time-back):time-start
  const distance=elapsed<1?atBench*smooth(clamp(elapsed)):min(path.length,atBench+(elapsed-1)*speed)
  const lastX=p.x,lastZ=p.z
  let step=path.steps[0]
  for(let j=1;step.end<distance;j++)step=path.steps[j]
  const u=distance-step.start
  p.x=step.x+step.dx*u;p.z=step.z+step.dz*u;p.y=step.y+step.dy*u
  const stride=hypot(p.x-lastX,p.z-lastZ)
  p.phase+=stride*1.76
  p.seated=1-smooth(clamp(distance/path.steps[0].end))
  let yaw=heading(step.dx,step.dz)+(onWayBack?PI:0)
  if(p.seated>0){
   p.pose='eat';p.room='hall'
   yaw+=delta(yaw,seatedYaw)*p.seated
  }else{
   p.room=step===path.steps[1]?'hall':'entrance'
   p.pose=stride>.12*dt?'walk':'talk'
   if(distance===path.length)yaw=i%2?.628:PI+.628
  }
  p.yaw+=delta(p.yaw,yaw)*(1-exp(-dt*8))
  return distance===path.length
 }
}

export function campus(){
 const people=[],walkers=[],pairs=[]
 let seed=47623
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function student(point,yaw,pose,room,house=Math.floor(4*random())){
  const [x,y,z]=point,id=people.length
  const person={id,x,y,z,yaw,pose,room,house,phase:random()*6.28,look:0,turn:0,attention:.42+random()*.58,delay:random()*.74,
   seated:+(pose==='eat'||pose==='sit'),name:given[id*11%given.length]+' '+family[id*7%family.length],subject:subjects[(id*5+house)%subjects.length],
   period:'',activity:'',partner:-1,speaking:false,listening:false,social:false,choice:0}
  people.push(person)
  return person
 }
 function pair(a,b){
  a.partner=b.id;b.partner=a.id
 }
 function talk(a,b,room,trip){
  const yaw=heading(b[0]-a[0],b[2]-a[2])
  const first=student(a,yaw-.16,'talk',room),second=student(b,yaw+PI+.12,'talk',room)
  pair(first,second)
  if(trip)pairs.push({first,second,a,b,trip,progress:0})
 }
 function walk(count,points,room,width,speed,seats=[]){
  const path=trail(points)
  const group=[]
  for(let i=0;i<count;i++){
   const p=student(points[0],0,'walk',room)
   const fraction=2*(i+random()*.31)/count,dir=fraction<1?1:-1
   const w={p,path,group,width,speed,dir,lane:width*dir,distance:(dir>0?fraction:2-fraction)*path.length,
    pace:speed,turn:0,rest:0,sit:0,seat:seats[i],glance:0}
   group.push(w);walkers.push(w)
   place(w,0)
  }
 }
 // Preserve the seat distribution and appearance IDs used by the joint atlas.
 for(let table=0;table<4;table++){
  const v=[-12.26,-5.19,5.19,12.26][table]
  for(const side of [-1,1]){
   for(let n=0;n<36;n++){
    if(random()>.54||((table===0||table===2)?side===1:side===-1)&&n%2===table%2)continue
    const u=9+(n-17.5)*2.87,[x,y,z]=offset(u,4.904,v+2.23*side),[a,,b]=offset(u,0,v)
    student([x,y,z],heading(a-x,b-z)+random()*.12-.06,'eat','hall',table)
   }
  }
 }
 for(let j=0;j<4;j++)for(const x of [801.3,805.7,818.3,822.7]){
  if(random()<.74)student([x,53.18,593.745+j*4.6],.02*(x-812),'sit','defence')
 }
 for(const side of [-1,1])for(const x of [705.5,731.5,757.5]){
  student([x,35.95,730-side*9.3],side>0?PI:0,'sit','library')
 }
 // At the first two empty places, pupils can slide onto the bench from
 // the centre aisle. Reserve one place per pupil to avoid double booking.
 walk(5,[schoolWay(714),schoolWay(664),schoolWay(611),schoolWay(593.745)],'defence',1.84,4.43,
  [[818.3,53.18,593.745,.12],[805.7,53.18,593.745,-.12]])
 walk(3,[[791,34.62,731.2],[778,34.62,730],[701,34.62,730]],'library',1.37,3.5)
 walk(5,[[793,69.17,734.25],[660,69.17,746.4]],'cloister',1.5,4.4)
 walk(6,[court(197,0),court(103,0),offset(94.32,3.18,0),offset(88.36,3.18,0),court(87.72,0),court(68,0)],'entrance',1.87,4.83)
 walk(9,[court(551,0),court(270,0)],'viaduct',2.55,4.96)
 for(const side of [-1,1]){
  walk(3,[court(105,side*33),court(216,side*33)],'court',1.57,4.67)
  for(const u of [125,162,204])talk(court(u,side*13),court(u+2.64,side*15),'court',side*12)
 }
 // Reuse two members of the roster on the sofa and chair by the chessboard.
 const sofa=student([636.81,70.8,753.76],-.33,'sit','common')
 const chair=student([642.12,70.8,751.98],1.16,'sit','common')
 sofa.house=chair.house=0
 pair(sofa,chair)
 talk(court(116,-23),court(118.4,-24.7),'court')
 talk([766,34.65,733.3],[763.3,34.65,733.51],'library')
 talk([800,52.63,583.4],[802,52.63,584.9],'defence')
 talk(offset(66,3.5,9),offset(63.4,3.5,10),'hall')

 // Find real neighbours, favouring the person sitting across the table.
 for(const a of people){
  if(!a.seated||a.partner>=0)continue
  let best=null,score=7.4
  for(const b of people){
   if(a===b||a.room!==b.room||!b.seated||b.partner>=0||a.room==='hall'&&a.house!==b.house)continue
   const d=hypot(a.x-b.x,a.z-b.z)+(abs(delta(a.yaw,b.yaw))<1?2.8:0)
   if(d<score){best=b;score=d}
  }
  if(best)pair(a,best)
 }
 const commuters=people.filter(p=>{
  if(p.partner>=0||p.room!=='hall'||!p.seated)return false
  const [u,v]=hallAxes(p.x,p.z)
  return abs(v)<3&&u>35
 }).reverse()
 const trips=commuters.map(benchRoute)

 let nextDecision=0
 function think(time,player){
  for(const p of people){
   const period=periods[Math.floor((time+p.house*4+p.delay*7)/42)%4]
   if(p.period===period&&time<p.choice)continue
   p.period=period
   p.choice=time+2.7+random()*6
   const studying=period==='lessons'||period==='study'
   // Talkative pupils take longer breaks. Quiet pupils listen, check
   // their notes or glance up at the board between bouts of writing.
   p.social=random()<p.attention*(studying?.42:.85)
   if(p.room==='hall')p.activity=studying||p.social?'listen':'eat'
   else if(p.room==='common')p.activity=p.social?'chat':'chess'
   else if(p.seated)p.activity=p.social||random()<.29?'listen':'write'
   else p.activity=p.social?'chat':'watch'
  }
  for(const w of walkers){
   const {p,path,dir}=w
   const dx=player.x-p.x,dz=player.z-p.z
   // A low rider in the lane is given room. Never step across the other
   // lane or drift off the surveyed walk into a desk or stone column.
   const close=abs(player.y-p.y-2.7)<3.7&&dx*dx+dz*dz<24
   w.yield=close&&abs(path.x*dx+path.z*dz)<1.65
   w.hurry=p.period==='lessons'&&dir===1
   if(w.rest<=0&&w.turn===0&&w.sit===0&&!w.hurry&&w.distance>9&&w.distance<path.length-9&&time>w.freeAt){
    if(w.yield||p.social&&random()<.016){
     w.rest=.65+random()*2.35;w.glance=w.yield?0:1.13;w.freeAt=time+10
    }
   }
  }
 }
 for(const w of walkers)w.freeAt=1+random()*9
 function advance(w,dt,time){
  const {p,path,dir}=w
  const prevX=p.x,prevZ=p.z
  if(w.turn>0){
   w.turn=min(1,w.turn+dt*.59)
   w.lane=dir*w.width*(2*smooth(w.turn)-1)
   if(w.turn===1)w.turn=0
  }else if(w.rest>0||w.sit>0){
   w.rest=max(0,w.rest-dt)
   if(w.seat&&w.distance===path.length){
    // Wait for traffic to clear before stepping out of the front bench.
    if(w.rest===0&&p.seated===1&&w.group.some(o=>o!==w&&o.p.seated<1&&o.distance>path.length-3))w.rest=.4
    const span=abs(w.seat[0]-path.steps.at(-1).x-path.x*w.lane)
    w.sit=max(0,min(1+max(0,span-2.45)/4.4,w.sit+(w.rest>0?dt:-dt)))
    if(w.sit===0){w.dir=-dir;w.turn=.001}
   }
  }else{
   let room=Infinity
   // Keep a gap to the next walker, even at the turn across both lanes.
   // A pupil rising from a bench reserves the same turning space.
   for(const other of w.group){
    if(other===w||other.p.seated===1&&other.rest>2)continue
    const gap=(other.distance-w.distance)*dir
    if(gap<=0)continue
    if(other.turn||other.distance===path.length||other.distance===0)room=min(room,gap-3.25)
    else if(other.dir===dir)room=min(room,gap-1.86)
   }
   const target=min(max(0,room*2),w.speed*(w.hurry?1.28:.84+p.attention*.24))
   w.pace+=(target-w.pace)*(1-exp(-dt*7))
   w.lane+=(dir*(w.width+(w.yield?.57:0))-w.lane)*(1-exp(-dt*6))
   w.distance+=dir*max(0,min(room,w.pace*dt))
   if(w.distance>=path.length||w.distance<=0){
    w.distance=dir>0?path.length:0
    w.rest=1.2+random()*3.7
    w.glance=PI*.36
    if(w.seat&&dir>0){
     const clock=(time+p.house*4+p.delay*7)%168
     w.rest+=clock<84?max(6,84-clock):16
     w.glance=0
    }else{w.dir=-dir;w.turn=.001}
   }
  }
  place(w,dt)
  const d=hypot(p.x-prevX,p.z-prevZ)
  p.pose=p.seated>.02?'sit':d>.15*dt?'walk':'talk'
  p.phase+=d*1.76
  if(p.pose==='sit'){
   if(p.activity!=='write'&&p.activity!=='listen')p.activity='write'
  }else p.activity=w.yield?'yield':p.pose==='talk'?'watch':w.hurry?'hurry':'walk'
 }

 // Friends leave the edge of the court together at the bell.
 function update(t,dt,player){
  if(t>=nextDecision){think(t,player);nextDecision=t+.12}
  for(const w of walkers)advance(w,dt,t)
  for(let i=0;i<trips.length;i+=2){
   const a=commuters[i],b=commuters[i+1]
   const arrived=trips[i](t,dt),together=trips[i+1]?.(t,dt)
   if(arrived&&together)pair(a,b)
   else if(b&&a.partner>=0){
    a.partner=b.partner=-1
    a.speaking=b.speaking=a.listening=b.listening=false
   }
  }
  for(const group of pairs){
   const {first,second,a,b,trip}=group
   const go=first.period==='lessons'||first.period==='supper'
   const prev=group.progress
   group.progress=clamp(prev+(go?1:-1)*dt*.21)
   const amount=smooth(group.progress)
   for(const p of [first,second]){
    const other=p===first?second:first,base=p===first?a:b
    const d=abs(smooth(prev)-amount)*abs(trip)
    const dx=sin(PI/5)*trip,dz=cos(PI/5)*trip
    p.x=base[0]+dx*amount;p.z=base[2]+dz*amount
    p.phase+=d*1.76
    p.pose=d>.12*dt?'walk':'talk'
    const yaw=p.pose==='walk'?heading(dx,dz)+(go?0:PI):heading(other.x-p.x,other.z-p.z)
    p.yaw+=delta(p.yaw,yaw)*(1-exp(-dt*5))
   }
  }
 }
 return {people,update}
}

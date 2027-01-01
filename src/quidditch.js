// The simulation uses axes along and across the pitch. A unit is 0.353 m.
// Nothing here depends on a renderer. Both the live game and tests step it.
import {seat,guard,give,gripPad,quaffleRadius} from './ballContact.js'
import {balance,riderRig} from './broom.js'
import {Vector3 as V,MathUtils as M} from '../vendor/three.module.js'
const {sin,cos,min,max,abs,hypot,atan2}=Math
export const hoops=[[82.5,-19],[92.5,0],[87.5,19]]
export const launch=[112,85,0]
export const names=['Ash','Wren','Pike','Avery','Rook','Poe','Gray','Vale','Moss','Flint','Reed','Swift','Vesper']
const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
const v=(...p)=>new V(...p)
const orientation=(p,d,dt,ax,az)=>{
 const angle=turn(p.yaw,atan2(-d.x,-d.z))
 const delta=M.clamp(angle,-4.6*dt,4.6*dt)
 if(hypot(d.x,d.z)>.1)p.yaw+=delta
 balance(p,dt,ax,az)
 p.pitch=M.damp(p.pitch,atan2(d.y,12+hypot(d.x,d.z)),8,dt)
}
export function fixture(seed=317,competitive=true){
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const players=[],score=[0,0],stats={passes:0,steals:0,shots:0,blocks:0,hits:0,deflections:0}
 function add(team,role,lane,x,y,z){
  const dir=team?1:-1,id=players.length
  players.push({name:names[id],role,id,dir,lane,team,p:v(x,y,z),v:v(),goal:v(x,y,z),
   yaw:-dir*Math.PI/2,pitch:0,bank:0,rollRate:0,tuck:0,tuckRate:0,sway:0,swayRate:0,reach:0,present:0,curl:0,shock:0,stun:0,phase:random()*6.28,pace:38+random()*6})
 }
 for(const side of [0,1]){
  const k=side?-1:1
  add(side,'keeper',0,k*170,89,0)
  for(let lane=-1;lane<=1;lane++)add(side,'chaser',lane,k*(lane?52:25),77+lane*6,lane*24*k)
  for(const lane of [-1,1])add(side,'beater',lane,k*(side?75:100),side?96:84+lane*1.5,k*lane*(side?33:8))
 }
 add(1,'seeker',0,93,85,-5)
 const rival=players[12]
 rival.yaw=Math.PI/2
 const snitch=v(68,87,2),velocity=v(-65,0,0),gate=v(-135,89,22)
 const quaffle=v(),throwFrom=v(),throwTo=v(),arrival=v(),contact=v(),normal=v(),previous=v(),incoming=v()
 // Team tactics use the passer's lane and planned parabola. Keep that
 // reference independent of the hand solution, or a bank feeds back into
 // steering and changes every subsequent decision in a seeded match.
 const lanePoint=v(),laneStart=v(),axis=v(0,1,0),released=v()
 function laneOf(p){lanePoint.set(p.p.x+p.dir*1.34,p.p.y+.84,p.p.z)}
 const solve=riderRig()
 let pickup=0,impactSpeed=0,passer=-1,spin=0
 function palm(p){
  const wrist=solve(p)[7]
  normal.set(0,1,0).transformDirection(wrist)
  seat(contact,wrist,quaffleRadius)
 }
 const iron=[-1,1].map(k=>({p:v(k*15,73,k*34),v:v(),team:+(k<0),time:0,target:k>0?8:2}))
 let owner=2,intended=0,side=0,carry=0,air=0,duration=0,shot=false,passCount=0,goalIndex=1
 let time=0,winner=-1,evade=0,escape=0,number=0,drift=random()*5,breakTime=0,breakSide=0,breakLift=0
 const juke=v(),d=v(),tmp=v(),force=v(),wish=v()
 function seek(dt,hero){
  // Fly for open space. A nearby Seeker changes both the side of the
  // break and its height. Recovery between bursts leaves a catch window.
  if(snitch.distanceTo(gate)<25||abs(snitch.x)>148&&snitch.x*gate.x>0){
   number++
   breakTime=1
   breakSide=snitch.z>0?-1:1
   breakLift=snitch.y>84?-1:1
   const sign=snitch.x>0?-1:1
   gate.set(sign*(111+random()*38),62+random()*39,(random()-.5)*72)
  }
  const hunter=competitive&&rival.p.distanceToSquared(snitch)<hero.distanceToSquared(snitch)?rival.p:hero
  evade-=dt;escape=max(0,escape-dt)
  if(evade<=0&&hunter.distanceTo(snitch)<39){
   const k=snitch.z>22?-1:snitch.z< -22?1:snitch.z>hunter.z?1:-1
   juke.set(0,snitch.y>85?-.45:.44,k*(.53+.46*random()))
   evade=2.6+random()*1.35;escape=.83
  }
  d.subVectors(gate,snitch).normalize()
  breakTime=max(0,breakTime-dt)
  d.z+=breakSide*breakTime*1.48
  d.y+=breakLift*breakTime*.66
  d.z+=.22*sin(time*2.74+drift)-max(0,abs(snitch.z)-33)*Math.sign(snitch.z)*.11
  d.y+=.14*cos(time*3.3)-max(0,abs(snitch.y-85)-20)*Math.sign(snitch.y-85)*.1
  const fatigue=M.smoothstep(time,7,27)
  // A climbing break at either end prevents a head-on return down the same lane.
  const speed=competitive?86+11*cos(time*2.2)-38*fatigue:34+5*sin(time*1.8)
  d.addScaledVector(juke,escape*1.67).setLength(speed+escape*(competitive?46:14)*(1-fatigue))
  velocity.lerp(d,1-Math.exp(-dt*6.4))
  snitch.addScaledVector(velocity,dt)
  snitch.z=M.clamp(snitch.z,-51,51)
  snitch.y=M.clamp(snitch.y,57,114)
 }
 function fly(p,cap,k,dt,hero){
  const {goal}=p
  goal.x=M.clamp(goal.x,-175,175)
  goal.z=M.clamp(goal.z,-47,47)
  goal.y=M.clamp(goal.y,56,114)
  wish.subVectors(goal,p.p).multiplyScalar(k).clampLength(0,cap)
  // Predict close passes before closing the final gap, including with Harry.
  for(let i=0;i<=players.length;i++){
   const other=players[i]
   if(other===p)continue
   force.subVectors(p.p,other?other.p:hero)
   const a=force.lengthSq()
   if(a<121&&a>.0001)wish.addScaledVector(force,(11-Math.sqrt(a))*4/Math.sqrt(a))
  }
  // A head-on defender has to clear the extended hand as well as the
  // broom. Anticipate the closest approach and slip past the carrier.
  if(owner>=0&&p.id!==owner&&p.role!=='beater'&&p!==rival&&p.reach<.2&&p.p.distanceToSquared(quaffle)<225){
   const relative=tmp.subVectors(p.v,players[owner].v)
   force.set(0,gripPad,0).applyMatrix4(solve(p)[7]).sub(quaffle)
   const until=M.clamp(-force.dot(relative)/max(1,relative.lengthSq()),0,.14)
   force.addScaledVector(relative,until)
   const miss=force.length()
   if(miss<1.41&&miss>.001)wish.addScaledVector(force,42*(1.41-miss)/miss)
  }
  p.stun=max(0,p.stun-dt)
  if(p.stun>0)wish.multiplyScalar(.17)
  const vx=p.v.x,vz=p.v.z
  p.v.lerp(wish,1-Math.exp(-dt*(p===rival?6.4:4.8)))
  p.p.addScaledVector(p.v,dt)
  p.p.x=M.clamp(p.p.x,-176,176)
  const width=68*Math.sqrt(1-(p.p.x/213)**2)
  p.p.z=M.clamp(p.p.z,-width,width)
  p.p.y=M.clamp(p.p.y,54,117)
  orientation(p,p.v,dt,(p.v.x-vx)/dt,(p.v.z-vz)/dt)
 }
 function play(dt,hero){
  const t=time
  for(const p of players){
   const {dir,lane,phase,goal,team,id}=p
   const attacking=team===side
   if(id!==owner){
    p.present=max(p.reach,p.present-dt*5)
    p.shock*=Math.exp(-dt*23)
    p.curl=max(0,p.curl-dt*24)
   }
   let cap=p.pace,k=2.9
   if(p===rival){
    const dist=snitch.distanceTo(p.p)
    goal.copy(snitch).addScaledVector(velocity,min(.24,.07+dist/260))
    const miss=(1-M.smoothstep(time,12,22))
    goal.z+=miss*(10*sin(phase+time*1.4)+15*breakSide*breakTime)
    goal.y+=miss*9*cos(time*1.58+phase)
    cap=44+min(38,time*1.24)
    k=2.5+min(4,time*.15)
    p.reach=M.damp(p.reach,1-M.smoothstep(dist,4,17),10,dt)
   }else if(p.role==='keeper'){
    const save=shot&&!attacking&&owner<0&&air>.24
    goal.set(-dir*171,save?throwTo.y:87+4*sin(t+phase),save?throwTo.z:M.clamp(lanePoint.z*.62+7*cos(t*1.7+phase),-20,20))
    cap=save?36:19;k=save?9:3
    p.reach=M.damp(p.reach,+save,8,dt)
   }else if(p.role==='chaser'){
    const receiver=owner<0&&intended===id&&!shot
    if(owner===id){
     goal.set(152*dir,85+4*sin(t*1.8),lane*16+7*cos(t*1.5))
    }else if(receiver){
     goal.copy(throwTo)
    }else if(attacking){
     goal.set(dir*M.clamp(lanePoint.x*dir+51+16*cos(phase+t),-109,148),84+9*cos(phase+t*1.81),lane*31+9*sin(phase+t))
    }else{
     const mark=players[(1-team)*6+2-lane]
     goal.copy(mark.p).lerp(lanePoint,lane===0?.82:.25)
     goal.x-=dir*(lane===0?8:20)
     goal.y+=4*cos(t*1.8+phase);goal.z+=lane*7
    }
    p.reach=M.damp(p.reach,+(owner===id||receiver),9,dt)
   }else{
    const ball=iron[+(lane>0)]
    goal.copy(ball.p).addScaledVector(ball.v,.14)
    if(ball.team===team)goal.lerp(lanePoint,.64)
    goal.z+=lane*6;goal.y+=3*sin(phase+t)
    p.reach=M.damp(p.reach,+(p.p.distanceToSquared(ball.p)<132),13,dt)
    cap+=9
   }
   fly(p,cap,k,dt,hero)
  }
 }
 function receive(id,opening=false){
  const p=players[id]
  if(p.team!==side){side=p.team;passCount=0}
  owner=id;carry=0;shot=false
  laneOf(p)
  if(opening){
   p.present=p.curl=1
   palm(p);axis.copy(normal);quaffle.copy(contact)
   return
  }
  // A deflection or a loose ball can end up yards from the next player.
  // Take the remaining flight from the point of contact, never from the
  // body origin. The receiver cushions it only once it reaches the glove.
  arrival.copy(quaffle)
  palm(p)
  pickup=max((1-p.reach)*.149,arrival.distanceTo(contact)/96)
  impactSpeed=incoming.sub(p.v).length()
 }
 function toss(id,isShot){
  shot=isShot;intended=id;throwFrom.copy(quaffle);laneStart.copy(lanePoint)
  if(shot){
   goalIndex=Math.floor(random()*3)
   const [y,z]=hoops[goalIndex]
   throwTo.set(players[owner].dir*184,y+random()*5-2.5,z+random()*5-2.5)
   stats.shots++
  }else{
   throwTo.copy(players[id].p).addScaledVector(players[id].v,.29)
   throwTo.x=M.clamp(throwTo.x,-152,152)
   passCount++;stats.passes++
  }
  duration=max(.23,laneStart.distanceTo(throwTo)/(shot?128:104))
  released.copy(axis)
  passer=owner
  owner=-1;air=0
 }
 function possession(dt){
  if(owner>=0){
   const p=players[owner]
   carry+=dt
   laneOf(p)
   const elapsed=carry-pickup
   p.present=max(p.reach,M.smoothstep(carry,0,max(.001,pickup)))
   p.shock=give(elapsed,impactSpeed)
   p.curl=impactSpeed?M.smoothstep(elapsed,0,.078):1
   palm(p)
   axis.lerp(normal,M.smoothstep(carry,0,pickup||.001)).normalize()
   if(elapsed<0){
    const u=carry/pickup
    quaffle.lerpVectors(arrival,contact,u)
    quaffle.y+=4*u*(1-u)*pickup*5
    guard(quaffle,contact,normal,quaffleRadius)
    spin+=dt*6*(1-u)
    return
   }
   quaffle.copy(contact)
   if(elapsed<.094)return
   if(p.role==='keeper'){
    if(carry>.64)toss(side*6+1+Math.floor(random()*3),false)
   }else if(p.dir*p.p.x>123&&carry>.16)toss((1-side)*6,true)
   else if((carry>1.13||p.stun>.24)&&passCount<3){
    let best=-Infinity,id
    for(const q of players)if(q.team===side&&q.role==='chaser'&&q!==p){
     let rating=q.p.x*p.dir+random()*17-q.stun*28
     for(const m of players)if(m.team!==side)rating-=max(0,21-q.p.distanceTo(m.p))
     if(rating>best){best=rating;id=q.id}
    }
    toss(id,false)
   }
   return
  }
  air+=dt
  const f=min(1,air/duration)
  lanePoint.lerpVectors(laneStart,throwTo,f)
  lanePoint.y+=4*f*(1-f)*duration*(shot?3:11)
  quaffle.lerpVectors(throwFrom,throwTo,f)
  quaffle.y+=4*f*(1-f)*duration*(shot?3:11)
  spin+=dt*(shot?12:7)
  if(air<.12){
   palm(players[passer]);guard(quaffle,contact,normal,quaffleRadius)
  }
  // The pass is aimed at the presented palm, moving with its owner's
  // bank and pitch. If the receiver is out of reach the ball stays loose.
  if(!shot&&f>.64){
   const p=players[intended]
   palm(p)
   const follow=M.smoothstep(f,.64,1)*(1-M.smoothstep(p.p.distanceTo(throwTo),5.8,10))
   quaffle.lerp(contact,follow)
   axis.lerpVectors(released,normal,follow).normalize()
   if(p.reach>.79)guard(quaffle,contact,normal,quaffleRadius)
  }
  incoming.subVectors(quaffle,previous).multiplyScalar(1/dt)
  for(const p of players){
   if(p.team===side||p.stun>0||p.role==='beater'||p===rival)continue
   if(p.p.distanceToSquared(lanePoint)<(p.role==='keeper'?20:5)){
    if(shot)stats.blocks++
    else stats.steals++
    receive(p.id);return
   }
  }
  if(f>=1){
   if(shot){
    const [y,z]=hoops[goalIndex]
    if(hypot(quaffle.y-y,quaffle.z-z)<5.1){score[side]+=10;api.goalTime=time;api.goalSide=side}
    receive(intended)
   }else if(players[intended].p.distanceTo(lanePoint)<5.8)receive(intended)
   else if(air>duration+.64){
    let nearest=null
    for(const p of players)if(p.role==='chaser'&&(!nearest||p.p.distanceTo(lanePoint)<nearest.p.distanceTo(lanePoint)))nearest=p
    receive(nearest.id)
   }
  }
 }
 function bludgers(dt){
  for(const ball of iron){
   ball.time+=dt
   const victim=players[ball.target]
   tmp.subVectors(victim.p,ball.p).addScaledVector(victim.v,.11).clampLength(0,18).multiplyScalar(3.7)
   ball.v.lerp(tmp,1-Math.exp(-5*dt))
   ball.p.addScaledVector(ball.v,dt)
   if(ball.time<.35)continue
   const deflected=players.some(p=>p.team!==ball.team&&p.role==='beater'&&p.p.distanceToSquared(ball.p)<67)
   const hit=victim.p.distanceToSquared(ball.p)<16
   if(hit||deflected||ball.time>4.5){
    if(deflected)stats.deflections++
    else if(hit){victim.stun=.74;victim.v.addScaledVector(ball.v,.67);stats.hits++}
    ball.team=1-ball.team
    ball.target=owner>=0&&players[owner].team!==ball.team?owner:(1-ball.team)*6+1+Math.floor(random()*3)
    ball.time=0;ball.v.multiplyScalar(-.67)
   }
  }
 }
 function step(dt,hero,canCatch){
  if(winner>=0)return
  time+=dt
  seek(dt,hero)
  if(competitive){previous.copy(quaffle);play(dt,hero);possession(dt);bludgers(dt)}
  const h=hero.distanceTo(snitch),r=competitive?rival.p.distanceTo(snitch):Infinity
  // Resolve simultaneous bids by distance, with the same reach for both.
  if(min(canCatch?h:Infinity,r)<5.35){
   winner=canCatch&&h<=r?0:1
   score[winner]+=150
  }
 }
 receive(2,true)
 const api={players,score,stats,iron,snitch,velocity,quaffle,axis,rival,step,goalTime:-10,goalSide:-1,
  get time(){return time},get winner(){return winner},get owner(){return owner},get carrier(){return owner>=0&&carry>=pickup?owner:-1},get spin(){return spin},get laps(){return number}}
 return api
}

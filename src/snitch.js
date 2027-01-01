import {snitch} from './matchBalls.js'
import {give,guard,snitchRadius} from './ballContact.js'
import {coast} from './broom.js'
import {fixture,launch} from './quidditch.js'
import {squad} from './squad.js'
import {record,snapshot,tape} from './replay.js'
import * as T from 'three'
import {field,pitchAxes} from './path.js'
const {sin,cos,PI,min,max,hypot}=Math
const tau=2*PI
export function chase(scene,flight,rider,hands,world,lights){
 const {root,wings,metal}=snitch()
 root.name='Golden Snitch'
 const marker=document.querySelector('#target'),label=document.querySelector('#match'),aim=document.querySelector('#aim')
 const trail=new Float32Array(90*3),g=new T.BufferGeometry()
 const points=new T.Points(g,new T.ShaderMaterial({
  vertexShader:`attribute float age;varying float A;void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);A=1.-age;
   gl_Position=projectionMatrix*p;gl_PointSize=clamp(450.*A/-p.z,2.,23.);}`,
  fragmentShader:`varying float A;void main(){float r=length(gl_PointCoord-.5);
   gl_FragColor=vec4(1.,.67,.12,exp(-r*7.)*A);}`,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }))
 g.setAttribute('position',new T.BufferAttribute(trail,3))
 g.setAttribute('age',new T.Float32BufferAttribute(Array.from({length:90},(_,i)=>i/90),1))
 points.frustumCulled=false;scene.add(root,points)
 const s=flight.state,crew=squad(scene,lights),film=tape(),live=snapshot(),replay=snapshot()
 const V=T.Vector3,smooth=T.MathUtils.smoothstep
 const screen=new V(),target=new V(),velocity=new V(),hero=new V(),start=new V(),sample=new V(),hand=new V()
 const gripRotation=new T.Quaternion()
 const palmNormal=new V(),focus=new V(),eye=new V(),right=new V(),forward=new V(),center=new V(-25,0,365)
 const $=id=>document.getElementById(id)
 const rivalTag=$('rival'),board=$('board'),status=$('comment'),startGame=$('join'),actions=$('result'),hud=$('hud')
 const seeds=[104,117,112,107,101,119,111,103,109,102]
 let carry=0,round=0,sim=fixture(317,false),competitive=false,inField=false,best=Infinity
 let phase='free',post=0,cursor=0,goal=-1,hit=false
 let lastTrail=-1,trailIndex=0
 const history=Array.from({length:90},()=>new V())
 try{best=Number(localStorage.getItem('hogwarts.flight.best'))||Infinity}catch{}
 const worldPoint=(p,out)=>out.set(...field(p.x,p.y,p.z))
 function refresh(){
  worldPoint(sim.snitch,target)
  worldPoint(sim.velocity,velocity).sub(center)
  s.target=target;s.targetVelocity=velocity
 }
 function reset(){
  carry=0;phase='free';competitive=false;inField=false;post=0;lastTrail=-1
  s.lock=false;s.braking=false;s.target=s.targetVelocity=null;s.reach=s.curl=s.shock=s.draw=0;s.playing=false
  sim=fixture(317,false);goal=-1
  film.clear()
 }
 function begin(){
  reset()
  flight.kickoff([field(...launch),field(69,85)])
  s.playing=competitive=inField=true
  phase='ready'
  sim=fixture(seeds[round++]??Math.floor(Math.random()*4294967295))
  refresh()
 }
 function leave(){
  if(phase==='replay')phase='result'
  else{
   reset();s.speed=0
   s.keys.clear()
  }
 }
 function watch(){
  if(phase==='replay'){phase='result';return}
  if(phase!=='result')return
  cursor=max(film.start,sim.time-6.5);phase='replay';lastTrail=-1
 }
 function advance(t,dt,aerial){
  hit=false
  const [a,b]=pitchAxes(s.p.x,s.p.z)
  const range=hypot(a/238,b/111,(s.p.y-83)/157)
  const pitch=aerial?0:1-smooth(range,.85,1.75)
  const eligible=!aerial&&range<(inField?1.31:1.02)&&!s.auto
  if(!eligible&&inField)reset()
  inField=eligible
  hero.set(a,s.p.y,b)
  if(!inField)return {pitch,range}
  if(phase==='ready'||phase==='free'){
   refresh()
   if((competitive?Math.abs(s.speed)>.1:s.speed>5)&&!s.walk){
    phase='running';film.clear();lastTrail=-1
   }
  }
  if(phase==='running'){
   // An extra fraction of a millisecond must not change the number of
   // random decisions per second. Sample the rider at each physics tick.
   const tick=1/120
   if(sim.time===0)start.copy(hero)
   carry+=dt
   while(carry>=tick-1e-9){
    carry-=tick
    sim.step(tick,sample.lerpVectors(start,hero,Math.min(1,1-carry/dt)),!s.walk)
    if(sim.winner>=0)break
   }
   start.copy(hero)
   refresh()
   const dist=target.distanceTo(s.p)
   s.reach=T.MathUtils.damp(s.reach,1-smooth(dist,4.5,19),12,dt)
   if(competitive)film.write(sim,t,rider.root,s,target)
   if(sim.winner>=0){
    phase='catch';post=0;s.lock=false;s.target=s.targetVelocity=null
    if(!competitive){
     s.braking=true
     best=min(best,sim.time)
     try{localStorage.setItem('hogwarts.flight.best',String(best))}catch{}
    }
   }
  }else if(phase==='catch'){
   hit=sim.winner===0&&post<.31&&post+dt>=.31
   post+=dt
   if(competitive&&post>1.34){phase='result';s.keys.clear()}
   if(!competitive&&post>4.75){reset();inField=true;refresh()}
  }else if(phase==='replay'){
   const age=cursor-sim.time
   cursor+=dt*(age<-.68?.94:age<0?.37:.75)
   if(age>1.67)phase='result'
  }
  return {pitch,range}
 }
 function cinema(frame,camera,age){
  // A wide tracking shot cuts to a side dolly on the final approach.
  const rival=sim.winner===1,p=frame.players[12]
  if(rival){
   worldPoint(p.p,focus)
   forward.set(-sin(p.yaw),0,-cos(p.yaw)).applyAxisAngle(sample.set(0,1,0),-tau/3)
  }else{
   focus.copy(frame.hero.p)
   forward.set(0,0,-1).applyQuaternion(frame.hero.q);forward.y=0;forward.normalize()
  }
  right.set(-forward.z,0,forward.x)
  const mobile=camera.aspect<.8,wide=age< -1.24
  const close=smooth(age,-1.25,.74)
  let distance=(mobile?(rival?max(1.36,.88/camera.aspect):1.43):1)*(wide?17:8-(rival?1.54:3.37)*close)
  const angle=wide?-.96:.07+(rival?.55:1.12)*close
  focus.addScaledVector(forward,wide?2.6:rival?.28:.7)
  focus.y+=rival?.47:.79
  if(!wide){
   // Fit both subjects in the narrower camera dimension until contact.
   // Ease back to the rider as the Snitch settles in the raised glove.
   const weight=1-smooth(age,0,.42)
   const separation=focus.distanceTo(frame.snitch)
   const padding=mobile?1.05/max(.35,camera.aspect):1.49
   distance+=max(0,separation*padding+1-distance)*weight
   focus.lerp(frame.snitch,.49*weight)
  }
  eye.copy(focus).addScaledVector(right,distance*cos(angle)).addScaledVector(forward,distance*sin(angle))
  eye.y+=wide?6.1:1.53-close*.39
  if(rival&&!wide){
   // Keep both ends of a pitching broom in frame as we turn alongside it.
   eye.y+=distance*sin(p.pitch)*sin(angle)*close
  }
  camera.position.lerpVectors(focus,eye,world.boom(focus,eye))
  camera.lookAt(focus);camera.fov=mobile?65:wide?54:49
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function update(t,dt,camera,aerial){
  const {pitch,range}=advance(t,dt,aerial)
  const showing=phase==='replay'||phase==='result'
  const replaying=phase==='replay',caught=sim.winner>=0
  const age=replaying?cursor-sim.time:caught?post:-10
  const ageNow=age>=0
  if(!inField){
   hands.update(t,s,!aerial)
   crew.update(live,false)
   root.visible=points.visible=false
   display(live,camera,range,age)
   return {pitch}
  }
  const frame=showing?film.sample(replay,replaying?cursor:sim.time):record(live,sim,t,rider.root,s,target)
  // The approach, impact, recoil and finger curl share the match clock.
  // Grip starts only after the rings make contact with the raised palm.
  const grab=smooth(age,0,.31),close=smooth(age,.31,.455)
  const lift=smooth(age,0,.235)
  // As soon as the fingers have closed, absorb the remaining momentum
  // by folding the elbow. Use the same elapsed time when replaying a catch.
  const draw=smooth(age,.425,.865)*(competitive?1:1-smooth(age,2.15,2.5))
  const shock=give(age-.31,sim.velocity.length())
  const winner=sim.winner
  const now=phase==='result'?t:showing?frame.clock+max(0,age):t
  frame.players[12].draw=winner===1?draw:0
  if(ageNow&&winner===1){
   const seeker=frame.players[12]
   const from=worldPoint(seeker.p,sample)
   coast(seeker,sim.rival,min(age,1.34))
   // Keep the hand-off in the coasting frame. The recorded positions
   // themselves are never altered, even on a second playback.
   frame.snitch.add(worldPoint(seeker.p,screen).sub(from))
   seeker.reach=T.MathUtils.lerp(seeker.reach,1,lift)
   seeker.shock=shock;seeker.curl=close
  }
  if(showing){
   rider.root.visible=true;rider.root.position.copy(frame.hero.p);rider.root.quaternion.copy(frame.hero.q)
   const reach=winner===0?T.MathUtils.lerp(frame.hero.reach,1,lift):frame.hero.reach
   rider.update(now,dt,{...frame.hero,reach,draw:winner===0?draw:0,curl:winner===0?close:0,shock:winner===0?shock:0})
   cinema(frame,camera,age)
  }else if(caught){
   s.reach=winner===0?max(s.reach,lift):0
   s.shock=winner===0?shock:0
   s.curl=winner===0?close:0
   s.draw=winner===0?draw:0
   if(!competitive)s.reach*=1-smooth(age,2.15,2.5)
   if(competitive)rider.update(now,dt,s)
  }
  hands.update(t,s,!aerial&&!showing)
  crew.update(frame,competitive)
  root.position.copy(frame.snitch)
  const tucked=ageNow&&(competitive||age<2.15)&&!s.heavy
  const fp=!showing&&s.first&&winner===0
  const distance=camera.position.distanceTo(root.position)
  const size=.29+.71*smooth(distance,2.9,24)
  let scale=size
  if(tucked){
   let ratio=1
   if(winner===1)crew.glove(hand,palmNormal,gripRotation)
   else if(fp)ratio=hands.ball(hand,palmNormal,gripRotation)
   else rider.glove(hand,palmNormal,gripRotation)
   scale=T.MathUtils.lerp(size,ratio*snitchRadius/.78,smooth(age,0,.255))
   // Guide the last part of the flight in from the open side. Keep the
   // moving centre tangent to the palm, even in camera-space first person.
   root.position.lerp(hand,grab)
   root.position.addScaledVector(palmNormal,.38*ratio*4*grab*(1-grab))
   if(lift>.79){
    // Allow for the last few frames of the visibility scale easing out.
    const extra=max(0,.78*scale-ratio*snitchRadius)
    hand.addScaledVector(palmNormal,extra)
    guard(root.position,hand,palmNormal,snitchRadius+extra/ratio,ratio)
   }
  }
  metal.uniforms.palm.value.copy(palmNormal)
  metal.uniforms.held.value=tucked?grab:0
  root.scale.setScalar(scale)
  // Stop spinning at the catch, and fold both fans clear of the fingers.
  const yaw=now*2.72,restYaw=Math.round(((now-max(0,age))*2.72-1.72)/tau)*tau+1.72
  // Tip the wingtips clear as the palm turns down. Do the half roll
  // explicitly so a shortest-arc interpolation can't switch directions
  // when the two orientations are nearly 180 degrees apart.
  root.rotation.set(0,T.MathUtils.lerp(yaw,restYaw,grab),PI*grab,'YXZ')
  if(tucked)root.quaternion.slerp(gripRotation,smooth(age,.20,.31))
  const fold=smooth(age,.13,.315)
  for(let i=0;i<2;i++){
   // Sweep the fans away from the face as the hand turns inward.
   wings[i].rotation.z=(i?1:-1)*(.13+.74*sin(now*52)*(1-fold)+.33*fold+.48*draw)
   wings[i].rotation.y=(i?1:-1)*(1.06*fold+.11*draw)
   wings[i].scale.setScalar(1-.47*fold)
  }
  root.visible=pitch>0&&(!ageNow||tucked)
  points.visible=pitch>0&&(phase==='running'||caught&&age<1.05)
  if(points.visible){
   if(lastTrail<0||now<lastTrail){
    for(const v of history)v.copy(frame.snitch)
    lastTrail=now
   }
   const steps=min(90,Math.floor((now-lastTrail)*120))
   if(steps>0){
    sample.copy(history[trailIndex])
    for(let i=1;i<=steps;i++){
     trailIndex=(trailIndex+1)%90
     history[trailIndex].lerpVectors(sample,frame.snitch,i/steps)
    }
    lastTrail+=steps/120
   }
   for(let j=0;j<90;j++){
    if(ageNow){
     const r=age*(8+j%21),theta=j*2.4
     screen.set(cos(theta)*r,sin(j*19)*r-9*age*age,sin(theta)*r).add(frame.snitch)
    }else{
     screen.copy(history[(trailIndex+90-j)%90])
     screen.y+=.27*sin(j*53)+.011*j*cos(j*17);screen.x+=.009*j*cos(j*21)
    }
    screen.toArray(trail,j*3)
   }
   g.attributes.position.needsUpdate=true
  }
  const goalScored=sim.goalTime!==goal&&sim.goalTime>=0
  goal=sim.goalTime
  display(frame,camera,range,age)
  return {pitch,catchSnitch:hit,goal:goalScored,playback:replaying?frame.hero.speed:caught&&competitive?0:null}
 }
 function set(el,text){if(el.textContent!==text)el.textContent=text}
 function display(frame,camera,range,age){
  const caught=sim.winner>=0,replaying=phase==='replay',result=phase==='result'
  hud.classList.toggle('fixture',competitive)
  hud.classList.toggle('final',competitive&&caught)
  hud.classList.toggle('replay',replaying)
  startGame.hidden=!inField||competitive||s.walk||s.heavy
  aim.hidden=marker.hidden=!inField||caught
  label.hidden=!inField||competitive
  board.hidden=!competitive;actions.hidden=!result
  $('skip').hidden=!replaying
  let tagX,tagY
  rivalTag.hidden=true
  if(!inField)return
  if(competitive&&!caught){
   worldPoint(sim.rival.p,screen)
   const gap=screen.distanceTo(camera.position)
   screen.y+=2.65;screen.project(camera)
   if(gap>4&&gap<102&&screen.z<1&&Math.abs(screen.x)<.8&&Math.abs(screen.y)<.54){
    tagX=screen.x;tagY=screen.y
    rivalTag.hidden=false
    rivalTag.style.left=(50+50*screen.x)+'%'
    rivalTag.style.top=(50-50*screen.y)+'%'
    rivalTag.style.opacity=1-smooth(gap,68,102)
   }
  }
  if(!caught){
   screen.copy(target).project(camera)
   const behind=screen.z>1,dx=(behind?-1:1)*screen.x,dy=(behind?-1:1)*screen.y
   if(!rivalTag.hidden&&Math.abs(tagX-dx)*innerWidth<130&&Math.abs(tagY-dy)*innerHeight<152)rivalTag.hidden=true
   const limit=max(behind?.001:1,Math.abs(dx)/.84,Math.abs(dy)/.53)
   marker.style.left=(50+50*dx/limit)+'%'
   marker.style.top=(50-50*dy/limit)+'%'
   marker.classList.toggle('edge',behind||limit>1)
   marker.style.setProperty('--turn',Math.atan2(-dy,dx*camera.aspect)+'rad')
   set(marker.firstElementChild,Math.round(target.distanceTo(s.p)*.353)+' m')
   aim.classList.toggle('active',!!s.lock)
   set(aim,s.lock?'Release':'Track')
  }
  if(!competitive){
   const elapsed=sim.time.toFixed(1)+' s'
   set(label,caught?'Snitch caught  ·  '+elapsed+'   /   Best '+best.toFixed(1)+' s':phase==='running'?'Golden Snitch  ·  '+elapsed:'Chase the Snitch  ·  Track to steer')
   return
  }
  const pending=age>=0&&age<.31
  set($('red'),String(frame.score[0]-(pending&&sim.winner===0?150:0)))
  set($('green'),String(frame.score[1]-(pending&&sim.winner===1?150:0)))
  set($('clock'),replaying?'Replay':Math.floor(frame.time/60)+':'+String(Math.floor(frame.time)%60).padStart(2,'0'))
  const rival=sim.winner===1,touch=matchMedia('(pointer:coarse), (max-width:700px)').matches
  let note=''
  if(phase==='ready')note=(touch?'Hold Fly':'Hold W')+' to chase the Snitch'+(s.lock?'  ·  Steering assist on':'')
  else if(replaying||pending)note=''
  else if(result)note=(sim.score[0]===sim.score[1]?'Draw':sim.score[0]>sim.score[1]?'Gryffindor wins':'Slytherin wins')+'  ·  '+(rival?'Vesper':'Potter')+' caught the Snitch'
  else if(caught)note=rival?'Vesper  +150':'Snitch caught  +150'
  else if(range>1)note='Return to the pitch to stay in play'
  else if(sim.time-sim.goalTime<1.5)note=(sim.goalSide?'Slytherin':'Gryffindor')+'  +10'
  else if(sim.snitch.distanceTo(sim.rival.p)<18)note='Vesper closing in'
  status.hidden=!note;set(status,note)
 }
 return {update,begin,leave,watch,reset,get sim(){return sim},get phase(){return phase},
  get running(){return phase==='running'},get elapsed(){return sim.time},get caught(){return sim.winner>=0},
  get frozen(){return competitive&&sim.winner>=0},get replaying(){return phase==='replay'},target}
}

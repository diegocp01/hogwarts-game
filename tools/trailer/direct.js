import * as T from 'three'
import {nave,eyrie,field,traverse} from './src/path.js'
import {rooms} from './src/rooms.js'
import {shots} from './src/roomViews.js'

const g=window.flight,f=g.flight,s=f.state,cam=g.camera,game=g.game
const v=(...q)=>new T.Vector3(...q)
const mix=T.MathUtils.lerp,smooth=T.MathUtils.smoothstep
const yAxis=v(0,1,0)
function aim(eye,look,fov,roll=0){
 cam.position.copy(eye);cam.lookAt(look);cam.rotateZ(roll)
 cam.fov=fov;cam.updateProjectionMatrix()
}
function follow(offset,focus,fov,roll=0){
 const local=p=>v(...p).applyAxisAngle(yAxis,s.yaw).add(s.p)
 aim(local(offset),local(focus),fov,roll)
}
function room(key,u,pan,dolly,tilt=0,fov=65){
 const base=v(...rooms.find(r=>r.key===key).origin)
 const [a,b]=shots[key][0]
 const eye=v(...a).add(base)
 const focus=v(...b).add(base)
 eye.lerp(focus,dolly*u)
 eye.y+=.45*u
 if(key==='stairs'){
  eye.y+=u*22
  focus.y+=u*28
 }
 const ray=focus.sub(eye).applyAxisAngle(yAxis,pan*(u-.5))
 ray.y+=tilt
 aim(eye,ray.add(eye),fov)
}
function hide(){g.rider.root.visible=g.mount.root.visible=false}
function fly(name,seconds,start,rate,route,shot){
 return {name,seconds,start,rate,route,shot}
}
// Match the distance between the rider and the spire in the reference.
// Shift the lens upward as the spire rises. Ease back to the unmodified
// chase camera just before frame 113. The title stays in screen space.
function lakeOpening(){
 const amount=1-smooth(local,0,3.65)
 if(!amount){
  if(cam.view?.enabled)cam.clearViewOffset()
  return
 }
 const zoom=1+.49*amount
 const dx=.079*amount,dy=(.079+.096*(1-Math.exp(-1.28*local)))*amount
 const w=out.width,h=out.height
 cam.setViewOffset(w*zoom,h*zoom,w*((zoom-1)*.5-dx),h*((zoom-1)*.5-dy),w,h)
}
const reel=[
 fly('lake',6.8,0,1.16,traverse,lakeOpening),
 fly('bridge',3.7,9.65,2.42,traverse,()=>{}),
 fly('hall',4.7,18.6,1.85,traverse,u=>{
  hide();aim(v(...nave(mix(85,-37,u),10.8+4.7*u)),v(...nave(mix(49,-72,u),14+5*u)),72)
 }),
 fly('stairs',2.6,0,1,'stairs',u=>room('stairs',u,.57,0,5,76)),
 fly('library',2.9,0,1,'library',u=>room('library',u,.17,.39,2,69)),
 fly('common',2,0,1,'common',u=>room('common',u,-.34,.26,1,71)),
 fly('office',2,0,1,'office',u=>room('office',u,.21,.29,1,74)),
 fly('wings',3.8,1.5,1,eyrie,u=>{
  // Allow a moment on the face before pulling out to the full span.
  const d=.28*u+.72*smooth(u,0,1)
  follow([mix(-7,-10,d),mix(1.36,4.7,d),mix(-8,-24,d)],[0,.25-1.23*d,-2.41+1.9*d],mix(36,52,d),s.bank*.22)
 }),
 fly('bank',4.5,5.3,1,eyrie,u=>follow([mix(-7,2,u),mix(7,4,u),mix(19,27,u)],[0,-1,-4],54,s.bank*.42)),
 fly('pitch',2.6,42.5,1.24,traverse,u=>{hide();aim(v(...field(219-84*u,178-26*u,71-25*u)),v(...field(12,73,-3)),53,-.065*(1-u))}),
 fly('teams',3.6,1.105,1,'match',u=>{
  // Track the receiving side of the glove. Follow the ball into the pass
  // before widening to the hoops, using the actual simulated centres.
  const p=game.sim.players[3].p,ball=game.sim.quaffle
  const orbit=smooth(u,.04,.4),d=smooth(u,.31,.72)
  const eye=v(...field(p.x-5.21+4.85*orbit+14*d,p.y+1.16+7.4*d,p.z-5.12-12*d))
  const lead=v(...field(p.x-1.44-12*d,p.y+1.09+1.7*d,p.z-.46-6*d))
  const target=v(...field(ball.x,ball.y,ball.z))
  lead.lerp(target,smooth(u,.085,.14)*(.15+.53*smooth(u,.355,.477))*(1-smooth(u,.5,.7)))
  aim(eye,lead,47+11*d,-.031+.094*u)
 }),
 fly('pursuit',3.6,8.7,1,'match',()=>{}),
 fly('chase',3.2,14.5,1,'match',()=>{}),
 fly('catch',4.1,0,1,'replay',u=>{
  // Continue the broadcast dolly through the last held pose of the replay.
  const blend=smooth(u,.51,1)
  const aimPoint=cam.getWorldDirection(v()).multiplyScalar(4.8).add(cam.position)
  const arm=cam.position.sub(aimPoint).applyAxisAngle(yAxis,-.32*blend)
  aim(arm.multiplyScalar(1-.12*blend).add(aimPoint),aimPoint,cam.fov)
 }),
 fly('skyline',3.9,0,1,'sky',u=>{
  hide()
  aim(v(1430+70*u,239+32*u,1430-130*u),v(742,98,724),49)
 })
]
const out=document.createElement('canvas')
out.width=innerWidth;out.height=innerHeight
const ctx=out.getContext('2d',{alpha:false,willReadFrequently:true})
const fps=30
const events=[]
let shot,local=0,index=0,frame=0,matchTime=0
function simulate(dt,skip){
 window.simOnly=skip
 g.frame(dt)
}
function runMatch(until){
 while(matchTime+1/60<=until+1e-6){
  simulate(1/60,true)
  matchTime+=1/60
 }
}
async function begin(i){
 index=i;shot=reel[i];local=0
 window.direct=undefined
 const {route,start,name}=shot
 if(route==='match'){
  if(!matchTime){game.begin();s.keys.add('KeyW')}
  s.first=name==='pursuit'
  runMatch(start)
 }else if(route==='replay'){
  runMatch(20)
  if(game.phase!=='result'||game.sim.winner!==0)throw Error('Missed catch '+game.phase+' '+game.sim.time)
  game.watch()
  for(let j=0;j<361;j++)simulate(1/60,true)
  console.log('Winning score',game.sim.score.join('–'),game.elapsed)
 }else{
  game.reset()
  if(typeof route==='string'){
   const entry=rooms.find(r=>r.key===route)
   const a=entry?v(...shots[route][0][0]).add(v(...entry.origin)):v(1350,200,1400)
   f.guide([[...a.toArray(),1],[a.x-1,a.y,a.z,1]])
   f.take();s.speed=0;s.first=true
   if(route==='sky')g.light()
  }else{
   f.guide(route)
   if(start){
    const lead=Math.min(2.2,start)
    s.clock=start-lead
    s.auto.at(s.clock,s.p)
    const d=s.auto.at(s.clock+.08).sub(s.p).normalize()
    s.yaw=Math.atan2(-d.x,-d.z);s.pitch=Math.asin(d.y)
    for(let j=0;j<Math.round(lead*60);j++)f.update(1/60,g.clock+j/60,false)
   }
  }
 }
 window.direct=()=>shot.shot(local/shot.seconds)
 simulate(.00001,true)
 for(let t=0;t<250&&Object.values(g.lighting).some(l=>l.status==='loading');t++)await new Promise(r=>setTimeout(r,20))
 for(const l of Object.values(g.lighting)){
  if(l.status==='failed'||l.status==='loading')throw Error('Lighting '+l.key+' '+l.status)
  if(l.status==='ready')l.material.uniforms.bakeMix.value=1
 }
}
function tick(render=true){
 const dt=shot.rate/fps
 const sub=shot.route==='match'?2:1
 for(let j=0;j<sub;j++){
  simulate(dt/sub,!render||j<sub-1)
  if(shot.route==='match')matchTime+=dt/sub
  if(s.heavy&&s.beat)events.push(['wing',frame/fps])
 }
 if(render){
  const [a,b]=g.pass.resolution
  if(a!==out.width||b!==out.height)throw Error('Internal resolution '+[a,b])
  ctx.drawImage(g.renderer.domElement,0,0)
  decorate(ctx,shot,local,frame/fps)
 }
 local+=1/fps;frame++
}
const gold='#eac381',white='#fff2d5'
function lettering(label,x,y,size,track,color){
 ctx.font='500 '+size+'px Cinzel'
 ctx.letterSpacing=track+'px'
 ctx.textAlign='center'
 ctx.fillStyle=color
 ctx.fillText(label,x+track*.5,y)
}
function rule(x,y,length){
 const ink=ctx.createLinearGradient(x-length,y,x+length,y)
 ink.addColorStop(0,'#d8a96900');ink.addColorStop(.5,white);ink.addColorStop(1,'#d8a96900')
 ctx.fillStyle=ink;ctx.fillRect(x-length,y-1,length*2,2)
}
function star(x,y,w){
 ctx.fillStyle=white;ctx.beginPath()
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,r=i%2?.2*w:w
  ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*1.23)
 }
 ctx.closePath();ctx.fill()
}
function mark(x,y,z,t){
 ctx.save()
 ctx.translate(x,y);ctx.scale(z,z)
 ctx.shadowColor='rgba(4,8,19,.85)';ctx.shadowBlur=out.height*.014;ctx.shadowOffsetY=out.height*.003
 const ink=ctx.createLinearGradient(0,-159,0,7)
 for(const [offset,c] of [[0,gold],[.34,'#fff8df'],[.65,'#f4d38f'],[1,'#cb9557']])ink.addColorStop(offset,c)
 lettering('HOGWARTS',0,0,174,12,ink)
 lettering('FIRST FLIGHT',0,114,57,17,white)
 rule(-473,91,142);rule(473,91,142)
 star(-468,91,13);star(468,91,13)
 rule(0,-213,280);star(0,-213,21+4*Math.sin(3*t))
 star(-51,-213,6);star(51,-213,6)
 ctx.restore()
}
function decorate(c,shot,t,now){
 const aspect=out.width/3840
 const fade=(a,b)=>smooth(t,a,b)
 const dark=(top,bottom,power)=>{
  const grad=c.createLinearGradient(0,top,0,bottom)
  grad.addColorStop(0,'rgba(4,9,18,'+power+')');grad.addColorStop(1,'rgba(4,9,18,0)')
  c.fillStyle=grad;c.fillRect(0,0,3840,2160)
 }
 c.save();c.scale(aspect,aspect)
 const n=shot.name
 if(n==='lake'){
  c.globalAlpha=fade(.12,.86)*(1-fade(2.75,3.65))
  dark(2160,1160,.62)
  mark(2980,1730,.84+.024*t,t)
 }
 if(n==='pitch'){
  c.globalAlpha=fade(.05,.4)*(1-fade(2.13,2.56))
  dark(2160,800,.76)
  c.shadowColor='#020a16';c.shadowBlur=24*aspect
  lettering('QUIDDITCH',1920,1660,155,15,white)
  lettering('GRYFFINDOR     V     SLYTHERIN',1920,1793,56,10,gold)
  rule(1920,1877,466);star(1920,1877,14)
 }
 if(shot.route==='match'||n==='catch'){
  const win=n==='catch'&&t>=2.43
  const [red,green]=win?game.sim.score:['red','green'].map(key=>document.getElementById(key).textContent)
  c.globalAlpha=smooth(now,35.6,35.94)*(1-smooth(now,49.76,50.1))
  c.save()
  c.translate(1920,143)
  const flash=win?Math.exp(-4*(t-2.43)):0
  const panel=c.createLinearGradient(-525,0,525,0)
  for(const [key,col] of [[0,'#20182100'],[.15,'#651b27e8'],[.44,'#431122ed'],[.56,'#0a322dec'],[.85,'#12473de8'],[1,'#0a232900']])panel.addColorStop(key,col)
  c.fillStyle=panel;c.fillRect(-525,-49,1050,98)
  rule(0,-49,505);rule(0,49,505)
  lettering('Gryffindor',-301,13,40,3,white);lettering('Slytherin',301,13,40,3,white)
  star(0,0,9+8*flash)
  c.shadowBlur=flash*42*aspect;c.shadowColor=gold
  lettering(String(red),-79,18,54+flash*11,0,gold);lettering(String(green),79,18,54,0,gold)
  c.restore()
 }
 if(n==='skyline'){
  dark(0,1750,.29)
  dark(2160,490,.62)
  c.globalAlpha=fade(.08,.74)
  mark(1920,1070,1.41+.033*t,t)
  c.globalAlpha=fade(3.18,3.86)
  c.fillStyle='#030711';c.fillRect(0,0,3840,2160)
 }
 c.restore()
}
await document.fonts.load('48px Cinzel')
window.reel={reel,begin,tick,fps,out,events,info(){return {time:frame/fps,phase:game.phase,age:game.elapsed,point:cam.position.toArray().map(Math.round),speed:Math.round(s.speed),fold:s.fold,score:game.sim.score}}}

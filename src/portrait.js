// Optional inspection camera. The live scene, pose, materials, light and
// postprocessing are the same as on the opening lake run.
import {Vector3, MathUtils} from 'three'
export function inspectRider(canvas,camera,rider,flight){
 document.querySelector('#hud').hidden=true
 const panel=document.createElement('div')
 panel.id='portrait'
 panel.innerHTML='<span>Drag to rotate</span><a href="./"><svg aria-hidden="true"><use href="#wings"/></svg>Start flight</a>'
 document.body.append(panel)
 const fingers=new Map()
 let az=2.36,alt=.177,zoom=.93,angle=az,elevation=alt,distance=zoom
 function orbit(dx,dy){
  const scale=4.2/Math.min(innerWidth,innerHeight)
  az+=dx*scale
  alt=MathUtils.clamp(alt+dy*scale,-.36,1.13)
 }
 function magnify(k){zoom=MathUtils.clamp(zoom*k,.76,5.4)}
 canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(e.deltaY*.0016))}
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,e)
 }
 canvas.onpointermove=e=>{
  const previous=fingers.get(e.pointerId)
  if(!previous)return
  if(fingers.size===1)orbit(e.clientX-previous.clientX,e.clientY-previous.clientY)
  if(fingers.size===2){
   const other=[...fingers.values()].find(p=>p.pointerId!==e.pointerId)
   const span=p=>Math.max(6,Math.hypot(other.clientX-p.clientX,other.clientY-p.clientY))
   magnify(span(previous)/span(e))
  }
  fingers.set(e.pointerId,e)
 }
 canvas.onlostpointercapture=e=>fingers.delete(e.pointerId)
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key.startsWith('Arrow'))orbit((e.key==='ArrowLeft'?-1:+(e.key==='ArrowRight'))*34,(e.key==='ArrowDown'?-1:+(e.key==='ArrowUp'))*20)
  if(e.key==='+'||e.key==='=')magnify(.91)
  if(e.key==='-')magnify(1.1)
  if(e.key==='Escape')panel.querySelector('a').click()
 })
 flight.update(.001,0,false)
 const aim=new Vector3()
 return function view(t,dt){
  angle=MathUtils.damp(angle,az,15,dt)
  elevation=MathUtils.damp(elevation,alt,15,dt)
  distance=MathUtils.damp(distance,zoom,11,dt)
  const away=MathUtils.smoothstep(distance,1,4)
  const glance=1-away
  const root=rider.root
  const delta=angle-2.136*glance+.073*Math.sin(t*1.028)
  const eyeTarget=.012*Math.tanh(2.7*Math.sin(delta))*MathUtils.smoothstep(Math.cos(delta),.36,.81)
  rider.update(t,dt,{glance,speed:85,eyeTarget})
  rider.focus(aim).lerp(root.position,away)
  const radius=2.68*distance
  camera.position.setFromSphericalCoords(radius,Math.PI*.5-elevation,Math.PI-angle).applyQuaternion(root.quaternion).add(aim)
  camera.lookAt(aim)
  camera.fov=2*Math.atan(.267*Math.max(1,.76/camera.aspect))*180/Math.PI
  camera.updateProjectionMatrix()
 }
}

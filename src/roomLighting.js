import {roomAir} from './roomAir.js'
import * as T from 'three'
import {interior} from './places.js'
import {rooms,walkMaps} from './rooms.js'
import {hallAxes} from './survey.js'
import {lite,mapsPath,useBake} from './quality.js'

// Distance to the volume of a room, independent of where the camera happens
// to be pointing. The Hall is rotated relative to the campus grid.
export function clearance(room,p){
 const [x,y,z]=room.origin,[w,h,d]=room.half
 const [a,b]=room.key==='hall'?hallAxes(p.x,p.z):[p.x-x,p.z-z]
 return Math.hypot(Math.max(0,Math.abs(a-(room.key==='hall'?5:0))-w),
  Math.max(0,Math.abs(p.y-y-(room.centerY??h))-h),Math.max(0,Math.abs(b)-d))
}

async function asset(url,signal){
 const res=await fetch(url,{signal})
 if(!res.ok)throw Error(url+' '+res.status)
 return res
}

async function coordinates(room,signal){
 if(room.key==='hall'||room.meshes[0].geometry.hasAttribute('uv1'))return
 const res=await asset('assets/rooms/'+room.key+'.bin',signal)
 const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const count=room.meshes.reduce((sum,mesh)=>sum+mesh.geometry.attributes.position.count,0)
 if(data.byteLength!==count*4)throw Error('Lightmap geometry mismatch')
 let offset=0
 for(const mesh of room.meshes){
  const n=mesh.geometry.attributes.position.count*2
  mesh.geometry.setAttribute('uv1',new T.BufferAttribute(new Uint16Array(data,offset,n),2,true))
  offset+=2*n
 }
}

async function load(room){
 const request=room.request=new AbortController()
 room.status='loading'
 try{
  const path=room.key==='hall'?mapsPath+'great-hall.webp':'assets/rooms/'+room.key+'-'+(lite?'lite':'flight')+'.webp'
  const [blob]=await Promise.all([asset(path,request.signal).then(r=>r.blob()),coordinates(room,request.signal)])
  const bitmap=await createImageBitmap(blob,{colorSpaceConversion:'none'})
  if(request.signal.aborted){bitmap.close();return}
  const tex=new T.Texture(bitmap)
  tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  room.material.uniforms.roomBake.value=tex
  room.status='ready'
 }catch(error){
  if(request.signal.aborted)return
  room.status='failed'
  console.warn('Keeping live lighting in '+room.key,error)
 }
}

function unload(room){
 room.request?.abort()
 const u=room.material.uniforms
 const tex=u.roomBake.value
 if(tex){tex.dispose();tex.image.close()}
 u.roomBake.value=null;u.bakeMix.value=0
 room.status='idle'
}

export function roomLighting(scene,lights){
 const entries={},gains={stairs:1.85,library:4.1,common:2.2,classroom:1.95,office:3.25}
 const hall={key:'hall',origin:[831,3.45,834.5],half:[72,26,17]}
 for(const spec of [hall,...rooms,...walkMaps]){
  const entry=entries[spec.key]={...spec,status:'skipped',away:0}
  if(!useBake||spec.skip)continue
  const main=spec.key==='hall',path=walkMaps.includes(spec)
  if(path)entry.passage=spec.parts[0].toLowerCase()
  const meshes=main?scene.children.filter(m=>m.material===lights.hall):
   spec.parts.map(prefix=>scene.children.find(m=>m.name.startsWith(prefix)))
  const material=main?lights.hall:spec.key==='hut'?lights.hall.clone():lights.bakedInterior()
  // The program is warmed with a constant UV. The real charts and light
  // texture arrive asynchronously and fade in together, without a shader swap.
  material.defaultAttributeValues.uv1=[0,0]
  material.uniforms={...lights.uniforms,roomBake:{value:null},bakeMix:{value:0},exposure:{value:gains[spec.key]??(path?2.7:1)},roomId:{value:path?6:rooms.indexOf(spec)+1}}
  for(const mesh of meshes)mesh.material=material
  Object.assign(entry,{meshes,material,status:'idle'})
  if(!main&&!path)entry.air=roomAir(scene,entry)
 }
 const list=Object.values(entries).filter(e=>e.status!=='skipped')
 function update(p,dt,quality){
  const beam=lights.uniforms.beam.value
  beam.set(0,0)
  const here=interior(p),label=here.toLowerCase()
  const crossing=!here||here==='Grand Staircase'||here==='Headmaster’s Lantern'||here==='Entrance Gallery'
  for(const room of list){
   const distance=clearance(room,p)
   // Request the corridor underfoot or about to open onto the stairwell.
   // Keep an adjacent chamber's bitmap out of a direct room visit.
   const near=room.key==='hall'?52:room.key==='hut'?26:room.passage?(crossing?7:0):32
   if(room.air)room.air.visible=room.status==='ready'&&distance<near&&quality<2
   if(room.status==='idle'&&(distance<near||room.passage===label))load(room)
   room.away=distance>near+42?room.away+dt:0
   if(room.away>10&&room.status!=='idle'){unload(room);continue}
   if(room.status==='ready'){
    const mix=room.material.uniforms.bakeMix
    mix.value=Math.min(1,mix.value+dt*2.4)
    if(room.air&&distance<3){
     beam.set(room.material.uniforms.roomId.value,mix.value*(1-T.MathUtils.smoothstep(distance,0,3)))
    }
   }
  }
 }
 return {entries,update}
}

import {exteriorLayer as exterior} from './shadows.js'
import {movingStair} from './movingStair.js'
import {chimney} from './chimney.js'
import {eyrie,hutApproach,impactRuns} from './path.js'
import {hutPoint} from './hutSite.js'
import {frameBudget,renderBudget} from './frameBudget.js'
import {roomLighting} from './roomLighting.js'
import {hallUV} from './hallUV.js'
import {lite} from './quality.js'
import {gauntlets} from './gauntlets.js'
import {loadHippogriff} from './plumage.js'
import {makeHippogriff} from './hippogriff.js'
import {crowd} from './pitch.js'
import {chase} from './snitch.js'
import {school} from './school.js'
import {boards} from './signs.js'
import {candles,shadows} from './atmospherics.js'
import {zone,interior} from './places.js'
import * as T from 'three'
import {assemble} from './assembly.js'
import {takeParts} from './mesh.js'
import {lakeLevel,hallAxes} from './survey.js'
import {lightField,windowField,startSky} from './lanterns.js'
import {lighting,lake} from './light.js'
import {flamePass} from './fire.js'
import {finishPass} from './finish.js'
import {woods} from './forest.js'
import {heath} from './moor.js'
import {roofMap} from './clearance.js'
import {collision} from './solid.js'
import {pilot} from './flight.js'
import {impactEffects} from './impactEffects.js'
import {makeRider} from './rider.js'
import {loadPortrait} from './riderHead.js'
import {controls} from './controls.js'
import {createSound} from './sound.js'

const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,innerWidth/innerHeight,.18,18000)
const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false})
renderer.info.autoReset=false
const canvas=renderer.domElement
document.querySelector('#stage').appendChild(canvas)
canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
canvas.addEventListener('webglcontextrestored',()=>location.reload())
let budgets
function size(){
 const targets=[0,1,2].map(level=>renderBudget(innerWidth,innerHeight,devicePixelRatio,lite,level))
 budgets=targets.map(r=>r.scene)
 renderer.setPixelRatio(targets[0].output)
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
size();addEventListener('resize',size)
// Overlap downloads with deterministic geometry and collision indexing.
const worker=startSky()
const resources=Promise.all([lighting(scene,renderer),loadPortrait(),loadHippogriff()])
assemble()
const model=takeParts(),windows=windowField(model,worker)
const roofs=roofMap(),torches=lightField()
const [lights,portrait,plumage]=await resources
const u=lights.uniforms
u.torches={value:torches}
let total=0
const chambers=[],inside=[],stairwell=[],outdoor=[]
for(const {buffer,index,name,category} of model){
 if(category==='framing')continue
 roofs.add(buffer,index,category)
 const geo=new T.BufferGeometry(),b=new T.InterleavedBuffer(buffer,12)
 for(const [k,n,o] of [['position',3,0],['normal',3,3],['uv',2,6],['surface',4,8]])geo.setAttribute(k,new T.InterleavedBufferAttribute(b,n,o))
 geo.setIndex(new T.BufferAttribute(index,1));geo.computeBoundingSphere()
 const stair=category.startsWith('stair')||category==='chamber'
 const mesh=new T.Mesh(geo,stair?lights.stairs:category==='glass'?lights.glass:category==='land'?lights.travelling:lights.material)
 if(lights.hall&&name.startsWith('Great Hall ·')&&mesh.material===lights.material){
  const chart=hallUV(buffer)
  if(chart.some(v=>v>0)){
   geo.setAttribute('uv1',new T.BufferAttribute(chart,2))
   mesh.material=lights.hall
  }
 }
 mesh.name=name;mesh.userData.category=category
 // Test the entrance and hall against depth before drawing the castle
 // behind them. This is where stone and window shading cover the screen.
 if(name.startsWith('Great Hall ·'))mesh.renderOrder=category==='interior'?-2:-1
 scene.add(mesh);total+=index.length/3
 if(category==='land')mesh.renderOrder=name==='Highlands'?4:1
 if(category==='chamber')chambers.push(mesh)
 else if(category==='interior')inside.push(mesh)
 else if(stair)stairwell.push(mesh)
 else outdoor.push(mesh)
}
const forest=woods(scene,lights),shrubs=heath(scene,lights,model,roofs)
const solid=collision(model,scene.children)
for(const mesh of scene.children)if(mesh.isInstancedMesh)outdoor.push(mesh)
// The upper rooms and their enclosed passages have no exterior sightlines.
// Keep these objects in the shadow and warm-up passes even when they would
// be hidden behind intervening walls in the main colour pass.
// The drum also forms the inner wall of the upper office landing.
for(const mesh of [...outdoor,...inside]){
 if(!mesh.name.startsWith('Grand Staircase Tower'))mesh.layers.set(exterior)
}
camera.layers.enable(exterior)
lights.bake()
const water=lake(scene,renderer,lights,lakeLevel),fire=flamePass(renderer,camera,lights)
const smoke=chimney(scene,lights),hutAnchor=new T.Vector3(...hutPoint(0,25,0)),pin=new T.Vector3()
const pass=finishPass(renderer,camera,scene,lights,fire,true)
const mount=makeHippogriff(u,plumage)
solid.ground=roofs.height
const rider=makeRider(u,portrait),flight=pilot(camera,rider,solid,mount),s=flight.state
const debris=impactEffects(scene,u.night)
rider.root.renderOrder=-3
scene.add(rider.root,mount.root)
const students=school(scene,u,solid)
const hands=gauntlets(scene,camera,u)
const game=chase(scene,flight,rider,hands,solid,u),fans=crowd(scene,u)
const signs=boards(scene),glow=candles(scene,u),shade=shadows(scene,solid)
// Use a short rolling sample, excluding startup and long pauses. Step back
// only on sustained slow frames. Restore detail after a longer stable spell.
let quality=0
const tune=frameBudget()
let day=0,aerial=false,clock=0,previous=0
function light(){
 day=(day+1)%3
 u.dusk.value=[.61,1,0][day];u.night.value=day===1?1:0
 u.sun.value.set(...(day===2?[1,1.23,.267]:[.206,.426,1])).normalize()
 for(const m of outdoor)m.visible=true
 if(day!==1)lights.bake()
}
u.dusk.value=.61;u.motion.value=1
const sound=createSound()
const params=new URLSearchParams(location.search)
const inspect=params.has('portrait')
 ?(await import('./portrait.js')).inspectRider(canvas,camera,rider,flight):null
if(!inspect)sound.prepare()
Object.assign(u,await windows)
const indoor=roomLighting(scene,lights)
const ui=inspect?null:controls(flight,sound,light,yes=>aerial=yes,game)
const landing=inspect?null:movingStair(scene,flight,solid)
const runBenchmark=params.has('benchmark')&&!inspect&&!params.has('room')&&!params.has('quidditch')
 ?(await import('./benchmark.js')).benchmark:null
if(!inspect&&params.has('quidditch'))game.begin()
else if(!inspect&&params.get('room')==='hut')flight.guide(hutApproach)
else if(!inspect&&params.has('room'))(await import('./roomViews.js')).startView(flight,params)
else if(!inspect&&impactRuns.has(params.get('impact'))){
 flight.guide(impactRuns.get(params.get('impact')))
 flight.take()
 s.speed=s.airspeed=0
}else if(!inspect&&!runBenchmark&&params.has('hippogriff'))flight.guide(eyrie)
function frame(dt){
 clock+=dt
 if(inspect)inspect(clock,dt)
 else if(!aerial&&!game.frozen)flight.update(dt,clock,!!interior(s.p)||zone(s.p)==='Entrance Court'&&s.p.y<23)
 else if(aerial){
  const distance=Math.max(1,1.21/camera.aspect)
  camera.position.set(686,1180*distance,510+765*distance);camera.lookAt(635,0,515);camera.fov=58
  camera.updateProjectionMatrix();rider.root.visible=false;mount.root.visible=false
 }
 landing?.update(dt,aerial||game.frozen)
 camera.updateMatrixWorld()
 const match=game.update(clock,dt,camera,aerial||!!inspect)
 const impact=aerial||game.frozen||inspect?null:s.impact
 debris(impact)
 const p=camera.position,here=zone(s.p)
 indoor.update(p,dt,quality)
 smoke(camera)
 const location=interior(p)
 const enclosed=!!location&&location!=='Great Hall'&&location!=='Entrance Gallery'
 // At the foot of the stairs the entrance gallery is visible through the arch.
 if(enclosed&&p.y>21&&!inspect)camera.layers.disable(exterior)
 else camera.layers.enable(exterior)
 for(const m of inside)m.visible=Math.hypot(p.x-831,p.z-834)<230&&p.y<130
 for(const m of chambers)m.visible=m.geometry.boundingSphere.distanceToPoint(p)<154
 for(const m of stairwell)m.visible=(enclosed||Math.hypot(p.x-838,p.z-733)<85)&&p.y<257
 signs.visible=inside[0].visible||enclosed
 glow.visible=inside[0].visible
 shade(s,students.people,clock)
 camera.updateMatrixWorld()
 students.update(clock,dt,camera,s,quality)
 fans(clock,camera)
 forest.detail(camera,true)
 camera.updateMatrixWorld()
 renderer.info.reset()
 u.flicker.value=clock;water.setTime(clock);fire.setTime(clock)
 u.liveFire.value=false
 // A sliver of water is visible beyond the stands and through the Hall
 // doors. Keep the surface, skipping the costly mirrored scene there.
 if(enclosed)water.surface.visible=false
 else{
  rider.reflect(true)
  try{water.prepare(camera,true,!!interior(p)||match.pitch===1&&p.y<110,quality)}finally{rider.reflect(false)}
 }
 fire.prepare(true)
 u.under.value=water.surface.visible?lakeLevel-.05:-9999
 pass.draw(1,!inspect||quality>0,budgets[quality])
 ui?.update(clock,here,aerial,aerial?pin.copy(hutAnchor).project(camera):null)
 const [a,b]=hallAxes(p.x,p.z),hallMix=1-T.MathUtils.smoothstep(Math.hypot(Math.max(0,Math.abs(a-5)-72),Math.max(0,Math.abs(b)-13),Math.max(0,p.y-30,-p.y)),0,23)
 sound.update(dt,{speed:aerial?0:match.playback??s.airspeed,hall:hallMix,...match,walk:s.walk,heavy:s.heavy,beat:!aerial&&s.beat,wingGain:s.wingGain,impact})
}
const samples=[]
let frozen=false
function loop(now){
 const dt=previous?Math.min(.06,(now-previous)*.001):1/60
 if(!frozen&&!document.hidden&&!ui?.paused&&dt>0){
  if(previous&&clock>.5)quality=tune((now-previous)*.001)
  frame(dt)
  const {calls,triangles}=renderer.info.render
  samples.push([Math.round(now),calls,triangles,s.clock,+s.speed.toFixed(1)])
  if(samples.length>1200)samples.shift()
 }
 previous=now
 requestAnimationFrame(loop)
}
// Populate the GPU caches for the interior materials, characters, pennants
// and fire now, before the opening shot. Even an 8px render links the shader
// programs and submits vertex and index buffers on the real rendering path.
function warmup(){
 const target=new T.WebGLRenderTarget(8,8,{depthTexture:new T.DepthTexture(8,8)})
 const cam=new T.PerspectiveCamera(82,1,.2,18000)
 cam.layers.enable(exterior)
 cam.position.set(899,13,786);cam.lookAt(825,8,835);cam.updateMatrixWorld()
 students.update(0,.016,cam,s)
 const hidden=[],clipped=[]
 scene.traverse(o=>{
  if(!o.visible){hidden.push(o);o.visible=true}
  if(o.frustumCulled){clipped.push(o);o.frustumCulled=false}
 })
 renderer.setRenderTarget(target)
 renderer.render(scene,cam)
 renderer.setRenderTarget(null)
 u.liveFire.value=true;fire.draw(target.depthTexture);u.liveFire.value=false
 for(const o of hidden)o.visible=false
 for(const o of clipped)o.frustumCulled=true
 target.dispose()
}
warmup()
if(!inspect)sound.open()
frame(.001)
document.querySelector('#loading').remove()
window.flight={lighting:indoor.entries,get quality(){return quality},rider,mount,game,students,scene,camera,renderer,flight,solid,samples,total,forest,shrubs,pass,zone,frame,freeze(value=true){frozen=value},overview(value=true){aerial=value},get clock(){return clock}}
console.log('Ready',total,performance.now())
requestAnimationFrame(loop)
runBenchmark?.(window.flight)

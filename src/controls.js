import {captionToggle} from './school.js'
import {hutRoute} from './path.js'
import {lite} from './quality.js'
import {routes} from './places.js'
const $=s=>document.querySelector(s)
export function controls(flight,sound,light,overview,game){
 const {keys,stick}=flight.state
 const hud=$('#hud'),dialog=$('dialog'),sheet=$('#sheet')
 const touch=getComputedStyle($('#touch')).display!=='none'
 let note=0,started=false,activity=0,drag=null,steer=null
 const intro=touch?'<b>Hold Fly</b> to take over · Left thumb steers':'Hold <kbd>W</kbd> to take over &nbsp; <kbd>A</kbd><kbd>D</kbd> Turn &nbsp; <kbd>↑</kbd><kbd>↓</kbd> Climb / dive'
 const hint=touch?'Slide up to climb · Down to dive · Release Fly to coast':'<kbd>W</kbd> Fly &nbsp; <kbd>S</kbd> Brake &nbsp; <kbd>Space</kbd> Rise &nbsp; <kbd>Shift</kbd> Descend'
 let currentHint=intro
 $('#hint').innerHTML=intro
 function interact(){
  started=true;sound.start()
  flight.take();activity=performance.now();overview(false)
 }
 function flash(message){note=performance.now()+2350;$('#hint').textContent=message}
 function walk(){if(flight.state.playing||flight.state.landing?.moving)return;flash(flight.walk()?(flight.state.walk?(touch?'Hold Walk to move · Tap Take off to fly':'W to walk · X to take off'):'Broomstick'):flight.state.walk?'Step clear of walls and furniture to take off':'Come closer to solid ground to land')}
 function lock(){if(flight.state.target)flight.state.lock=!flight.state.lock}
 function ride(){if(flight.state.playing||flight.state.landing?.moving)return;flash(flight.ride()?(flight.state.heavy?'Hippogriff':'Broomstick'):'Fly higher into open air to summon the Hippogriff')}
 function first(){if(game.frozen)return;flight.state.first=!flight.state.first}
 function reset(){keys.clear();drag=steer=null;stick.x=stick.y=0;$('#stick i').style.transform=''}
 function play(){
  reset();note=0;hud.hidden=false;game.begin()
 }
 function leave(){reset();game.leave()}
 function restart(route){
  game.reset()
  reset()
  note=0;activity=-10000
  $('#hint').style.opacity=0
  $('#hint').innerHTML=currentHint=intro
  flight.guide(route)
 }
 const pin=$('#hutPin')
 pin.onclick=()=>{interact();restart(hutRoute)}
 function guide(){
  reset()
  sheet.innerHTML='<small>Hogwarts</small><h2>Flight guide</h2><p>Ride along a route, or land at the Grand Staircase to travel on foot. Touch the scene or press any key to take over.</p><div class="routes"><button id="playmatch">House match<span>7 v 7  ·  Play as Seeker</span></button>'+routes.map(([name,desc],i)=>'<button data-route="'+i+'">'+name+'<span>'+desc+'</span></button>').join('')+'<button id="overview">Aerial view<span>See the entire castle</span></button></div>'
  sheet.querySelectorAll('[data-route]').forEach(el=>el.onclick=()=>{
   dialog.close();restart(routes[el.dataset.route][2])
  })
  $('#playmatch').onclick=()=>{dialog.close();play()}
  $('#overview').onclick=()=>{dialog.close();overview(true);flash('Touch or press any key to return')}
  dialog.showModal()
 }
 function help(){
  reset()
  sheet.innerHTML='<small>First Flight</small><h2>Controls</h2><p>Drag to steer and pitch. Release to level out. Point down while flying to gain speed.</p><p>In a match, catch the Snitch before Vesper. Track steers while you fly. Get within reach to grab it. A goal earns 10 points. The catch earns 150 and ends play.</p>'+
   (touch?'<p>Hold Fly with your right thumb and use the left stick to turn, climb or dive. Tap the arrows to change height while hovering. Hold Brake to reverse. Tap Hippogriff while in open air to change mounts. Use Track on the pitch to assist with steering.</p>':'<dl>'+
   [['W / S','Fly / brake, then reverse'],['A / D','Turn left / right'],['↑ / ↓','Climb / dive'],['Space / Shift','Rise / descend'],['X','Land nearby / take off'],['V','Hippogriff / broom in open air'],['C','First person / chase'],['T','Track Snitch at the pitch'],['J / Esc','House match / exit'],['P','Replay or skip after a match'],['B','Boost while flying'],['Scroll','Chase distance'],['G / R','Guide / restart flight'],['M / L','Sound / light'],['H','Hide controls'],['F','Fullscreen']].map(([a,b])=>'<dt><kbd>'+a+'</kbd></dt><dd>'+b+'</dd>').join('')+'</dl>')+'<div class="settings"><button id="resume">Resume</button><button id="subtitles"></button><button id="quality">Switch to '+(lite?'full':'lite')+' graphics ↻</button></div><p class="reload">Changing graphics restarts the flight.</p>'
  captionToggle($('#subtitles'))
  $('#quality').onclick=()=>{
   const next=new URL(location.href)
   next.searchParams.set('quality',lite?'full':'lite')
   location.assign(next)
  }
  $('#resume').onclick=()=>dialog.close();dialog.showModal()
 }
 // Hearing the opening score should never cancel the opening flight.
 const speaker=$('#sound')
 function volume(){sound.toggle()}
 sound.onChange(active=>{
  const label=active?'Mute sound':'Enable sound'
  speaker.querySelector('use').setAttribute('href',active?'#volume':'#mute')
  speaker.setAttribute('aria-label',label)
  speaker.setAttribute('aria-pressed',String(active))
  speaker.title=label+' (M)'
  speaker.classList.toggle('unlock',sound.locked)
 })
 const actions={KeyJ:play,KeyP:game.watch,Escape:()=>{if(flight.state.playing)leave()},KeyV:ride,KeyT:lock,KeyX:walk,KeyC:first,KeyR:()=>restart(),KeyG:guide,Slash:help,KeyL:light,KeyM:volume,KeyH:()=>hud.hidden=!hud.hidden,KeyF:()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}
 $('#close').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 for(const [id,fn] of [['join',play],['quit',leave],['watch',game.watch],['skip',game.watch],['again',play],['leave',leave],['ride',ride],['aim',lock],['walk',walk],['view',first],['map',guide],['helpkey',help],['light',light],['sound',volume]])$('#'+id).onclick=()=>{if(fn!==volume)interact();fn()}
 addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||dialog.open)return
  if(e.code==='Escape')hud.hidden=false
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault()
  if(e.repeat)return
  if(e.code!=='KeyM')interact()
  keys.add(e.code);actions[e.code]?.()
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',reset)
 const canvas=$('canvas')
 canvas.onwheel=e=>{e.preventDefault();interact();flight.wheel(e.deltaY)}
 canvas.oncontextmenu=e=>e.preventDefault()
 for(const el of [canvas,$('#stick'),...document.querySelectorAll('[data-key]')]){
  el.onpointerdown=e=>{
   e.preventDefault();el.setPointerCapture(e.pointerId);interact()
   if(el.dataset.key){keys.add(el.dataset.key);return}
   steer=e.pointerId
   const box=el.getBoundingClientRect()
   drag=el===canvas?[e.clientX,e.clientY,Math.min(innerHeight*.19,142)]:[box.left+box.width/2,box.top+box.height/2,box.width*.33]
   el.onpointermove(e)
  }
  el.onpointermove=e=>{
   if(!drag||steer!==e.pointerId)return
   const x=e.clientX-drag[0],y=e.clientY-drag[1],r=Math.max(drag[2],Math.hypot(x,y))
   const gain=Math.max(0,1-3/Math.max(1,Math.hypot(x,y)))/(1-3/drag[2])
   stick.x=x/r*gain;stick.y=y/r*gain
   const length=Math.max(1,Math.hypot(stick.x,stick.y))
   stick.x/=length;stick.y/=length
   $('#stick i').style.transform='translate('+stick.x*32+'px,'+stick.y*32+'px)'
  }
  el.onlostpointercapture=e=>{
   if(el.dataset.key)keys.delete(el.dataset.key)
   if(steer===e.pointerId){drag=steer=null;stick.x=stick.y=0;$('#stick i').style.transform=''}
  }
 }
 const speed=$('#speed span'),loc=$('#location'),msg=$('#hint'),mode=$('#mode')
 function show(el,str){if(el.textContent!==str)el.textContent=str}
 function update(t,zone,aerial,point){
  pin.hidden=!aerial
  if(aerial){
   pin.style.left=((1+point.x)*50)+'%'
   pin.style.top=((1-point.y)*50)+'%'
  }
  const {airspeed:v,auto,walk,heavy}=flight.state
  hud.classList.toggle('aerial',aerial)
  hud.classList.toggle('walking',walk)
  show(loc,flight.state.playing?'House match':aerial?'Hogwarts':zone)
  show(mode,flight.state.playing?'Gryffindor  ·  Seeker':aerial?'Aerial view':heavy?'Hippogriff':auto?'First flight':walk?'On foot':'Broomstick')
  show(speed,''+Math.round(Math.abs(v)*1.271))
  speed.parentNode.style.setProperty('--v',Math.min(100,Math.abs(v)*.78)+'%')
  const active=performance.now()<note
  const nextHint=auto&&flight.state.clock<5?intro:hint
  if(!active&&(note||currentHint!==nextHint)){note=0;msg.innerHTML=currentHint=nextHint}
  hud.classList.toggle('notice',active)
  msg.style.opacity=active?1:flight.state.target||walk?0:!started&&t<10||started&&t<10&&!auto||performance.now()-activity<1700&&!keys.size&&!auto?1:0
  show($('#walk'),walk?'Take off':'Land')
  show($('[data-key=Fwd]'),walk?'Walk':'Fly')
  show($('[data-key=Back]'),walk?'Back':'Brake')
  show($('#ride'),heavy?'Broom':'Hippogriff')
  show($('#view'),flight.state.first?'Chase':'Look')
 }
 return {update,get paused(){return dialog.open}}
}

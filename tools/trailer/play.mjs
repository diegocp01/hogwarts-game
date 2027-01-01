// Run from the staged build. Capture the *whole tab* so CSS, controls,
// assistance, live score and the game timer all come from the game.
import {mkdir,writeFile} from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const preview=process.argv.includes('--preview'),dpr=preview?1:3
const folder=preview?'proof':'takes',names=['hall','mount','match']
const host=spawn(process.execPath,['serve.mjs'],{env:{...process.env,PORT:process.env.PORT||'4697'},stdio:['ignore','pipe','inherit']})
const address=String((await once(host.stdout,'data'))[0]).trim()
const errors=[]
let browser
try{
 browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--force-color-profile=srgb']})
 for(const name of names){
  if(process.env.TAKE&&name!==process.env.TAKE)continue
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:dpr})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(address)
  await page.waitForFunction(()=>window.flight,null,{timeout:60000})
  const cdp=await page.context().newCDPSession(page)
  await page.addStyleTag({content:'#hint{transition:none}#hint kbd.on{background:#f4d99a;color:#181413;border-color:#fff2c4;text-shadow:none}'})
  const info=await page.evaluate(async name=>{
   const {flight:f,game,renderer,pass,frame}=flight,s=f.state
   const {nave,eyrie,field}=await import('/src/path.js')
   const paths={
    hall:[nave(124,10,0,16),nave(43,10,0,16)],
    mount:eyrie.slice(),
    // Aim through the opening with room for the entire chase camera.
    match:[field(213,92,3.5,86),field(120,92,-7.72,86)]
   }
   f.guide(paths[name])
   f.take()
   window.shotTime=0
   // Web screenshots omit the OS cursor. Draw a pointer at each DOM event,
   // with a short ring at the exact down position, never at a planned target.
   const pointer=document.createElement('div'),ring=document.createElement('div')
   pointer.style.cssText='position:fixed;left:0;top:0;width:24px;height:28px;z-index:51;pointer-events:none;filter:drop-shadow(0px 2px 2px #0009)'
   pointer.innerHTML='<svg viewBox="0 0 24 28" style="width:100%;height:100%;fill:white;stroke:#111820;stroke-width:1.5;stroke-linejoin:round"><path d="M1 1 L20 15 L12 16 L16 24 L12 26 L8 17 L2 23Z"/></svg>'
   ring.style.cssText='position:fixed;left:-23px;top:-23px;width:46px;height:46px;border:1.7px solid #fff3c0;border-radius:100%;pointer-events:none;z-index:50;box-shadow:0 0 2px #241700, inset 0 0 3px #422300;opacity:0'
   document.body.append(ring,pointer)
   let down=-1000,held=false,x=0,y=0
   const events=window.cues=[]
   addEventListener('pointermove',e=>{x=e.clientX;y=e.clientY},true)
   addEventListener('pointerdown',e=>{
    x=e.clientX;y=e.clientY;down=window.shotTime;held=true
    ring.style.left=x-23+'px';ring.style.top=y-23+'px'
    events.push(['down',window.index,e.target.id||e.target.nodeName,x,y])
   },true)
   addEventListener('pointerup',()=>{held=false},true)
   addEventListener('click',e=>events.push(['click',window.index,e.target.id||e.target.nodeName]),true)
   window.step=draw=>{
    for(let k=0;k<2;k++){
     window.simOnly=!draw||!k
     frame(1/60)
     if(s.beat&&s.heavy)events.push(['wing',window.index])
    }
    if(!draw)return
    const t=Math.min(1,(window.shotTime-down)/390)
    ring.style.opacity=.95*(1-t*t)
    ring.style.transform='scale('+(.48+t*.95)+')'
    pointer.style.transformOrigin='0 0'
    pointer.style.transform='translate('+x+'px,'+y+'px) scale('+(held?.8:1)+')'
    document.querySelectorAll('#hint kbd').forEach(key=>{
     const code={Space:'Space',Shift:'ShiftLeft'}[key.innerText]||'Key'+key.innerText
     key.classList.toggle('on',s.keys.has(code))
    })
    return [game.phase,s.heavy,s.first,s.contacts,game.sim.score.join('-'),game.elapsed.toFixed(2),document.querySelector('#location').textContent,document.querySelector('#comment').textContent]
   }
   frame(.0001)
   for(let n=0;n<300&&Object.values(flight.lighting).some(l=>l.status==='loading');n++)await new Promise(r=>setTimeout(r,20))
   for(const l of Object.values(flight.lighting)){
    if(l.status==='failed'||l.status==='loading')throw Error(l.key+' lighting')
    if(l.status==='ready')l.material.uniforms.bakeMix.value=1
   }
   await document.fonts.ready
   const gl=renderer.getContext()
   return [pass.resolution,gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)]
  },name)
  console.log(name,info)
  assert.deepEqual(info[0],[1280*dpr,720*dpr])
  assert(!/swiftshader/i.test(info[1]))
  await mkdir(folder+'/'+name,{recursive:true})
  let x=790,y=464,move=null,frames=0
  await page.mouse.move(x,y)
  const flyTo=async(to,duration,arc=0)=>{
   if(typeof to==='string'){
    const b=await page.locator(to).boundingBox()
    assert(b,'Missing '+to)
    to=[b.x+b.width*.48,b.y+b.height*.52]
   }
   move={to,from:[x,y],duration,arc,n:0}
  }
  const start=Date.now()
  for(let i=0;i<({hall:111,mount:129,match:705})[name];i++){
   await page.evaluate(i=>{window.index=i;window.shotTime=i*1000/30},i)
   if(name==='hall'){
    if(!i)await page.keyboard.down('w')
    if(i===8)await page.mouse.down()
    if(i===9)await flyTo([791,449],19)
    if(i===31)await page.mouse.up()
   }
   if(name==='mount'){
    if(!i)await page.keyboard.down('w')
    if(i===4)await flyTo('#ride',22,18)
    if(i===30)await page.mouse.down()
    if(i===34)await page.mouse.up()
    if(i===42)await flyTo([807,391],18,-29)
    if(i===63)await page.mouse.down()
    if(i===64)await flyTo([788,364],16)
    if(i===85)await flyTo([827,392],21)
    if(i===112)await page.mouse.up()
   }
   if(name==='match'){
    if(i===3)await flyTo('#join',22,14)
    if(i===30)await page.mouse.down()
    if(i===34)await page.mouse.up()
    if(i===41)await flyTo([885,463],16,-24)
    if(i===65)await page.keyboard.down('w')
    if(i===65+11*30)await flyTo('#view',21,18)
    if(i===65+358)await page.mouse.down()
    if(i===65+361)await page.mouse.up()
    if(i===65+369)await flyTo([875,476],18,-22)
    if(i===660)await flyTo('#watch',23,21)
    if(i===692)await page.mouse.down()
    if(i===696)await page.mouse.up()
   }
   if(move){
    const {to,from,arc,duration}=move,u=++move.n/duration,a=u*u*(3-2*u)
    x=from[0]+(to[0]-from[0])*a;y=from[1]+(to[1]-from[1])*a+Math.sin(u*Math.PI)*arc
    await page.mouse.move(x,y)
    if(move.n===duration)move=null
   }
   const need=name!=='match'||i<105||i>=65+255
   const draw=need&&(!preview||i%12===0||[31,36,64,425,694,697,704].includes(i))
   const status=await page.evaluate(draw=>window.step(draw),draw)
   if(name==='match'&&i===33){
    assert.equal(status[3],0,'The approach hit the goal')
    const passed=await page.evaluate(async()=>{
     const {pitchAxes}=await import('/src/path.js')
     const {flight:f,camera}=flight
     return [f.state.p,camera.position].every(p=>pitchAxes(p.x,p.z)[0]<184)
    })
    assert(passed,'The rider and camera must clear the hoop before the cut')
   }
   if(!draw)continue
   const capture=()=>cdp.send('Page.captureScreenshot',{format:'jpeg',quality:preview?88:98,
    fromSurface:true,captureBeyondViewport:true,clip:{x:0,y:0,width:1280,height:720,scale:dpr}})
   let bytes=Buffer.from((await capture()).data,'base64')
   // During viewport changes Chrome can return a full-sized HUD over a
   // clear canvas. Such frames are much smaller than any of these scenes.
   // Redraw the same WebGL state without advancing the simulation.
   if(!preview&&bytes.length<550000){
    await page.evaluate(()=>flight.pass.draw(1,false))
    bytes=Buffer.from((await capture()).data,'base64')
    assert(bytes.length>=550000,'Empty game canvas at '+name+' '+i)
   }
   const sof=bytes.indexOf(Buffer.from([0xff,0xc0]))
   assert(sof>0&&bytes.readUInt16BE(sof+5)===720*dpr&&bytes.readUInt16BE(sof+7)===1280*dpr,'Chrome dropped capture resolution')
   await writeFile(folder+'/'+name+'/'+String(i).padStart(4,'0')+'.jpg',bytes)
   if(preview||frames%45===0)console.log(name,i,status.join(' '),frames,((Date.now()-start)/1000).toFixed(1))
   frames++
   if(errors.length)throw Error(errors[0])
  }
  const data=await page.evaluate(()=>({events:cues,winner:flight.game.sim.winner,phase:flight.game.phase,heavy:flight.flight.state.heavy,contacts:flight.flight.state.contacts}))
  console.log(name,frames,JSON.stringify(data))
  if(name==='mount')assert(data.heavy)
  if(name==='match')assert(data.winner===0&&data.phase==='replay')
  await writeFile(folder+'/'+name+'.json',JSON.stringify(data))
  await page.close()
 }
}finally{await browser?.close();host.kill()}

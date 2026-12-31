// Only QA needs Playwright. Pass PLAYWRIGHT_MODULE to use an existing installation.
import {writeFile,mkdir} from 'node:fs/promises'
import {round,metrics} from './frame-stats.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const base=process.env.GAME_URL||'http://127.0.0.1:4638/'
const out=process.argv[2]
const slowdown=Number(process.env.CPU||1)
if(!out)throw Error('Specify a results directory')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
async function test(mobile,match){
 const name=(mobile?'phone':'desktop')+(match?'-match':'-flight'),errors=[]
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:Number(process.env.DPR)||(mobile?2:1)})
 if(slowdown>1){
  const client=await page.context().newCDPSession(page)
  await client.send('Emulation.setCPUThrottlingRate',{rate:slowdown})
 }
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,450))})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.addInitScript(()=>{
  performance.setResourceTimingBufferSize(500)
  const frames=window.historySamples=[]
  function tick(now){
   const f=window.flight
   if(f&&f.samples.length){
    if(!window.interactive)window.interactive=performance.now()
    if(window.profiling){
     const a=f.samples.at(-1),s=f.flight.state
     frames.push([now,a[1],a[2],s.clock,f.zone(s.p),f.game.phase,f.quality??null])
    }
   }
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 })
 await page.goto(base+(match?'?quidditch':''),{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.interactive,{},{timeout:60000})
 const start=await page.evaluate(()=>{
  const f=window.flight,gl=f.renderer.getContext()
  return {ms:Math.round(window.interactive),browser:navigator.userAgent,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),resolution:f.pass.resolution,dpr:devicePixelRatio,canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
 })
 await page.waitForTimeout(500)
 await page.evaluate(()=>window.profiling=true)
 if(match){
  if(mobile){
   const c=await page.context().newCDPSession(page),b=await page.locator('[data-key=Fwd]').boundingBox()
   await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]})
  }else await page.keyboard.down('w')
  await page.waitForFunction(()=>flight.game.phase==='result',undefined,{timeout:95000})
 }else{
  await page.keyboard.press('r')
  await page.waitForFunction(()=>!flight.flight.state.auto,undefined,{timeout:105000})
 }
 const r=await page.evaluate(()=>{
  window.profiling=false
  const resources=['navigation','resource'].flatMap(kind=>performance.getEntriesByType(kind)).filter(r=>r.name.startsWith(location.origin)).map(r=>[new URL(r.name).pathname,r.encodedBodySize,Math.round(r.responseEnd),r.transferSize])
  const f=window.flight
  return {resources,frames:window.historySamples,contacts:f.flight.state.contacts,score:f.game.sim.score,time:f.game.elapsed}
 })
 await page.close()
 const frames=r.frames.filter(v=>match?v[5]==='running'||v[5]==='catch':v[3]>0)
 const startIndex=match?0:frames.findIndex((v,i)=>i>0&&frames[i-1][3]>v[3])
 const list=frames.slice(Math.max(0,startIndex)),summary={...start,slowdown,qualityLevels:[...new Set(list.map(row=>row[6]))],
  readyBytes:r.resources.reduce((t,v)=>t+(v[2]<=start.ms?v[1]:0),0),bytes:r.resources.reduce((t,v)=>t+v[1],0),transfer:r.resources.reduce((t,v)=>t+v[3],0),
  contacts:r.contacts,errors,overall:metrics(list)}
 if(match){summary.score=r.score;summary.playTime=round(r.time)}
 else{
  if(list.at(-1)[3]<47)throw Error('Flight interrupted')
  summary.opening=metrics(list.filter(v=>v[3]<=10))
  summary.hall=metrics(list.filter(v=>v[4]==='Great Hall'))
 }
 await writeFile(out+'/'+name+'.json',JSON.stringify({summary,...r}))
 console.log(name,JSON.stringify(summary))
 if(errors.length)process.exitCode=1
}
try{
 for(const mobile of [false,true])for(const match of [false,true]){
  if(process.env.ONLY&&!(mobile?'phone':'desktop').concat(match?'-match':'-flight').includes(process.env.ONLY))continue
  await test(mobile,match)
 }
}finally{await browser.close()}

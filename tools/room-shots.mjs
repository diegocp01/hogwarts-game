// Same renderer, clock and poses on every build. Inspect two views per room.
// The second view puts the camera low enough to see grounded furniture.
import {mkdir,writeFile} from 'node:fs/promises'
import {rooms} from '../src/rooms.js'
import {shots} from '../src/roomViews.js'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const out=process.argv[2],base=process.env.GAME_URL||'http://127.0.0.1:4640/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const phone=!!process.env.MOBILE
 const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:phone?2:1,hasTouch:phone,isMobile:phone})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(['error','warning'].includes(e.type()))errors.push(e.text().slice(-1250))})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.addInitScript(()=>{
  const request=window.requestAnimationFrame
  window.requestAnimationFrame=cb=>cb.name==='loop'?0:request(cb)
 })
 await page.goto(base)
 await page.waitForFunction(()=>!!window.flight)
 // Isolate the GPU maps from the new live window beams, fire and dust.
 if(process.env.NO_IRRADIANCE)await page.evaluate(()=>{
  for(const r of Object.values(flight.lighting)){
   if(r.key==='hall'||r.status==='skipped')continue
   r.material.defines.OMIT_ROOM_IRRADIANCE=1
   r.material.needsUpdate=true
  }
 })
 const log=[]
 for(const {key,origin,title} of rooms){
  for(const [i,view] of shots[key].entries()){
   await page.evaluate(({view,origin})=>{
    const f=window.flight
    document.getElementById('hud').hidden=true
    f.flight.guide(view.map(p=>[...p.map((v,j)=>v+origin[j]),.01]))
    f.flight.state.first=true
    f.frame(.016)
   },{view,origin})
   if(await page.evaluate(()=>!!window.flight.lighting)){
    await page.waitForFunction(k=>['ready','failed','skipped'].includes(flight.lighting[k]?.status),key,{timeout:20000})
   }
   const state=await page.evaluate(({key})=>{
    const f=window.flight
    for(let j=0;j<24;j++)f.frame(.04)
    return {room:f.zone(f.flight.state.p),p:f.camera.position.toArray(),status:f.lighting?.[key]?.status,requested:performance.getEntriesByType('resource').filter(r=>/rooms\/|great-hall/.test(r.name)).map(r=>r.name.split('/').pop())}
   },{key})
   log.push({key,title,...state})
   await page.waitForTimeout(90)
   await page.screenshot({path:out+'/'+key+(i?'-detail':'')+'.jpg',quality:95})
  }
 }
 console.log(log.map(f=>[f.key,f.room,f.status,f.p.map(x=>x.toFixed(1)).join(' ')]))
 await writeFile(out+'/views.json',JSON.stringify({log,errors},null,2))
 if(errors.length){console.error(errors.slice(0,3));process.exitCode=1}
}finally{await browser.close()}

// Exercise late responses, travel, re-entry, and the live lighting fallback.
import assert from 'node:assert/strict'
import {rooms} from '../src/rooms.js'
import {shots} from '../src/roomViews.js'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const base=process.env.GAME_URL||'http://127.0.0.1:4640/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message))
 let resume
 const gate=new Promise(resolve=>resume=resolve)
 await page.route(/(assets\/rooms\/|great-hall\.webp)/,async route=>{
  const name=route.request().url().split('/').pop()
  requests.push(name)
  if(name.startsWith('library-'))await gate
  if(name==='office.bin')return route.fulfill({body:'bad chart'})
  return route.continue()
 })
 const open=async suffix=>{
  await page.goto(base+suffix)
  await page.waitForFunction(()=>window.flight?.samples.length>3)
 }
 async function visit(key){
  const {origin}=rooms.find(r=>r.key===key)
  await page.evaluate(({origin,view})=>{
   const f=window.flight
   f.flight.guide(view.map(p=>[...p.map((v,j)=>v+origin[j]),.01]))
   f.flight.state.first=true
  },{origin,view:shots[key][0]})
 }
 await open('')
 assert.deepEqual(requests,[])
 await visit('library')
 await page.waitForFunction(()=>flight.lighting.library.status==='loading')
 const stamp=await page.evaluate(()=>flight.clock)
 await page.waitForTimeout(850)
 assert(await page.evaluate(t=>flight.clock>t+.2&&flight.lighting.library.material.uniforms.bakeMix.value===0,stamp))
 assert.deepEqual(requests.sort(),['library-flight.webp','library.bin'])
 resume()
 await page.waitForFunction(()=>flight.lighting.library.material.uniforms.bakeMix.value===1)
 await page.evaluate(()=>{flight.freeze();flight.flight.guide();for(let i=0;i<42;i++)flight.frame(.25)})
 assert(await page.evaluate(()=>flight.lighting.library.status==='idle'&&!flight.lighting.library.material.uniforms.roomBake.value))
 await page.evaluate(()=>flight.freeze(false))
 await visit('library')
 await page.waitForFunction(()=>flight.lighting.library.status==='ready')
 assert.equal(requests.filter(s=>s==='library.bin').length,1)
 assert.equal(requests.filter(s=>s==='library-flight.webp').length,2)
 await visit('office')
 await page.waitForFunction(()=>flight.lighting.office.status==='failed')
 assert(await page.evaluate(()=>flight.lighting.office.material.uniforms.bakeMix.value===0))
 const prior=requests.length
 await open('?bake=off')
 await visit('classroom')
 await page.waitForTimeout(200)
 assert.equal(requests.length,prior)
 assert(await page.evaluate(()=>Object.values(flight.lighting).every(v=>v.status==='skipped')))
 console.log('Passed cold start, blocked fetch, fade, texture disposal, UV reuse, corrupt chart, bake=off')
 await page.unrouteAll({behavior:'wait'})
 // Hold each room's WebP until the warm-up and several hundred milliseconds
 // of live rendering have completed. A blocked map must not block flight.
 let unblock,hold
 await page.route('**/assets/rooms/*.webp',async route=>{
  await hold
  return route.continue()
 })
 for(const {key} of rooms){
  hold=new Promise(resolve=>unblock=resolve)
  await open('?room='+key+'&detail')
  const start=await page.evaluate(()=>flight.clock)
  await page.waitForTimeout(400)
  const active=await page.evaluate(k=>{
   const info=flight.lighting[k]
   return {status:info.status,mix:info.material.uniforms.bakeMix.value,clock:flight.clock,
    nearby:Object.values(flight.lighting).filter(r=>r.status!=='idle').map(r=>r.key)}
  },key)
  unblock()
  assert.deepEqual(active.nearby,[key])
  assert.equal(active.status,'loading')
  assert.equal(active.mix,0)
  assert(active.clock>start+.15)
  await page.waitForFunction(k=>flight.lighting[k].material.uniforms.bakeMix.value===1,key)
  const total=await page.evaluate(()=>['resource','navigation'].flatMap(t=>performance.getEntriesByType(t)).reduce((n,r)=>n+r.transferSize,0))
  assert(total<15e6,key+' exceeds the desktop budget')
  if(process.argv[2])await page.screenshot({path:process.argv[2]+'/link-'+key+'.jpg',quality:94})
  const origin=await page.evaluate(()=>flight.flight.state.p.toArray())
  await page.keyboard.down('w')
  await page.waitForTimeout(270)
  await page.keyboard.up('w')
  const delta=await page.evaluate(p=>flight.flight.state.p.distanceTo(flight.flight.state.p.clone().fromArray(p)),origin)
  assert(delta>.1,key+' could not move')
  console.log(key,total,'bytes, live while delayed, faded in, moved',delta.toFixed(2))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

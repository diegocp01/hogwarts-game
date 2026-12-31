// Capture both lighting states without moving the camera between exposures.
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {locate} from '../src/survey.js'
import {hutPoint} from '../src/hutSite.js'
import {links} from '../src/apertures.js'
import {walkMaps} from '../src/rooms.js'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const base=process.env.GAME_URL||'http://127.0.0.1:4640/'
const out=process.argv[2]||'bake/walk-check'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
const hall=v=>{const [x,z]=locate(69.85,v);return [x,8.1,z]}
const poses={
 entrance:[hall(-23),hall(-54)],
 lantern:[[837,190,735],[839,228,725]],
 hut:[hutPoint(-4,3.9,5),hutPoint(8,3.4,-3)]
}
links.forEach(([x,z,X,Z,,y],i)=>{
 const at=t=>[x+t*(X-x),y+4.41,z+t*(Z-z)]
 poses[['reading','cloister','passage','landing'][i]]=[at(i===3?.32:.17),at(.91)]
})
try{
 await mkdir(out,{recursive:true})
 const errors=[]
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 page.on('pageerror',e=>{console.log('Error',e.message);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-470));errors.push(m.text())}})
 await page.goto(base)
 await page.waitForFunction(()=>window.flight)
 await page.evaluate(()=>{flight.freeze();document.querySelector('#hud').hidden=true})
 for(const {key,skip} of walkMaps){
  if(skip)continue
  await page.evaluate(points=>{
   const f=flight.flight
   f.guide(points.map(p=>[...p,.1]))
   f.state.first=true
   f.take()
   f.state.speed=0
   flight.frame(.001)
  },poses[key])
  await page.waitForFunction(k=>flight.lighting[k].status==='ready',key,{timeout:6000})
  for(const mode of ['before','after']){
   const view=await page.evaluate(({key,mode})=>{
    const f=window.flight
    f.lighting[key].material.uniforms.bakeMix.value=mode==='before'?-.01:1
    f.frame(.00001)
    return [f.camera.position.toArray().map(n=>+n.toFixed(2)),f.renderer.info.render.calls,f.renderer.info.render.triangles]
   },{key,mode})
   if(mode==='after')console.log(key,view)
   await page.screenshot({path:out+'/'+key+'-'+mode+'.jpg',quality:93})
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

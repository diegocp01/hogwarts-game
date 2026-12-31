// Reproduce the lake approach at exact simulation times on a high-DPI screen.
// Capture the original device pixels, including the game's final resolve.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const out=process.argv[2],base=process.env.GAME_URL||'http://127.0.0.1:4640/'
if(!out)throw Error('Pass a capture folder')
const dpr=Number(process.env.DPR||2)
const crops={lake:[152,463],flight:[471,487],bridge:[483,503],court:[504,467]}
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const errors=[],shots=[]
 const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:dpr})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(-600));console.log(errors.at(-1))}})
 await page.addInitScript(()=>{
  const request=window.requestAnimationFrame
  window.requestAnimationFrame=cb=>cb.name==='loop'?0:request(cb)
 })
 await page.goto(base)
 await page.waitForFunction(()=>window.flight)
 await page.evaluate(()=>{document.querySelector('#hud').hidden=true})
 for(const [name,ticks,zoom] of [['lake',12,0],['flight',86,0],['bridge',166,0],['court',268,-415]]){
  const frame=await page.evaluate(({ticks,zoom})=>{
   const f=window.flight,s=f.flight.state
   if(zoom)f.flight.wheel(zoom)
   for(let i=0;i<ticks&&s.auto&&s.clock+.025<ticks*.05;i++)f.frame(.05)
   const canvas=f.renderer.domElement
   const r=f.rider.root.position.clone().project(f.camera)
   return {screen:[canvas.width,canvas.height],image:f.pass.resolution,pixelRatio:devicePixelRatio,
    rider:[(r.x+1)*720,(1-r.y)*450].map(Math.round),time:s.clock,contacts:s.contacts}
  },{ticks,zoom})
  await page.waitForTimeout(150)
  assert.ok(Math.abs(frame.time-ticks*.05)<.005,'Flight interrupted before '+name)
  assert.equal(frame.contacts,0)
  shots.push({name,...frame})
  console.log(name,frame.screen,frame.image,frame.rider)
  if(process.env.CROPS){
   const capture=([x,y],key)=>page.screenshot({path:out+'/'+key+'.png',clip:{x,y,width:432,height:312}})
   await capture(crops[name],name)
   if(name==='flight')await capture([475,173],'towers')
  }else await page.screenshot({path:out+'/'+name+'.png'})
 }
 assert.deepEqual(errors,[])
 await writeFile(out+'/frames.json',JSON.stringify(shots,null,2))
}finally{await browser.close()}

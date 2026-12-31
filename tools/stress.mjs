// Keep startup separate. Increase actual CPU cost with Chrome DevTools,
// then restore the normal CPU rate and watch the render targets recover.
import {writeFile,mkdir} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const out=process.argv[2],rate=Number(process.env.STRESS||24)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const client=await page.context().newCDPSession(page)
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4640/')
 await page.waitForFunction(()=>window.flight)
 await page.evaluate(()=>{
  const history=window.frameRates=[]
  let start,frames=0
  function sample(now){
   if(!start)start=now
   if(now-start>=1000){
    history.push([Math.round(now),Math.round(1000*frames/(now-start)*10)/10,...flight.pass.resolution,flight.quality??null])
    start=now;frames=0
   }
   frames++
   requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
 })
 await page.waitForTimeout(1400)
 await client.send('Emulation.setCPUThrottlingRate',{rate})
 await page.waitForTimeout(9050)
 await client.send('Emulation.setCPUThrottlingRate',{rate:1})
 await page.waitForTimeout(23500)
 const history=await page.evaluate(()=>window.frameRates)
 console.log(rate,history.slice(0,11),history.at(-1))
 await writeFile(out+'/stress.json',JSON.stringify({rate,history}))
}finally{await browser.close()}

// Chrome captures at matched camera poses. Use BAKE_OFF=1 to isolate lighting.
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
import {mkdir} from 'node:fs/promises'
const out=process.argv[2],base=process.env.GAME_URL||'http://127.0.0.1:4640/'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
await mkdir(out,{recursive:true})
try{
for(const mode of ['desktop','phone']){
 const phone=mode==='phone'
 const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:phone?2:1,hasTouch:phone,isMobile:phone})
 page.on('pageerror',e=>{console.error(e);process.exitCode=1})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(-500));process.exitCode=1}})
 await page.addInitScript(()=>{const request=window.requestAnimationFrame;window.requestAnimationFrame=cb=>cb.name==='loop'?0:request(cb)})
 await page.goto(base+(process.env.BAKE_OFF?'?bake=off':''))
 await page.waitForFunction(()=>!!window.flight)
 async function shoot(name){
  if(process.env.BAKE_OFF&&!['hall','tables'].includes(name))return
  await page.waitForTimeout(350)
  await page.screenshot({path:out+'/'+mode+'-'+name+'.jpg',quality:94})
 }
 await page.evaluate(()=>{for(let i=0;i<18;i++)flight.frame(.05)})
 await shoot('flight')
 await page.evaluate(async()=>{
   const {nave}=await import('./src/path.js')
   flight.flight.guide([nave(46,7,0,.2),nave(-33,6,0,.2)])
   flight.flight.state.first=true
   flight.frame(.05)
  })
  await page.waitForFunction(()=>!flight.lighting||['ready','skipped'].includes(flight.lighting.hall.status))
  await page.evaluate(()=>{
   for(let i=1;i<24;i++)flight.frame(.05)
 })
 await shoot('hall')
 await page.evaluate(async()=>{
   const {nave}=await import('./src/path.js')
   flight.flight.guide([nave(33,10,0,.2),nave(18,5,10,.2)])
   flight.flight.state.first=true
   for(let i=0;i<24;i++)flight.frame(.05)
 })
 await shoot('tables')
 await page.keyboard.press('j')
 await page.evaluate(()=>{for(let i=0;i<10;i++)flight.frame(.05)})
 await shoot('match')
 await page.close()
}
}finally{await browser.close()}

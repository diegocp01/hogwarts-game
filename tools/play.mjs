// Exercise the shipped input handlers in Chrome. No score, seed or time overrides.
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const out=process.argv[2],base=process.env.GAME_URL||'http://127.0.0.1:4640/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling']})
const report={version:browser.version(),games:[],errors:[]}
try{
 for(const phone of [false,true]){
  const mode=phone?'phone':'desktop'
  if(process.env.ONLY&&process.env.ONLY!==mode)continue
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:900},hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?2:1})
  const session=await page.context().newCDPSession(page)
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(-300))})
  page.on('response',r=>{if(!r.ok())report.errors.push(r.url())})
  const shot=what=>page.screenshot({path:out+'/'+mode+'-'+what+'.jpg',quality:94})
  async function point(selector,id,dx=0,dy=0){
   await page.locator(selector).waitFor({state:'visible'})
   const {x,y,width,height}=await page.locator(selector).boundingBox()
   return {id,x:x+width/2+dx,y:y+height/2+dy}
  }
  const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const click=selector=>phone?page.tap(selector):page.click(selector)
  async function thrust(hold){
   if(phone){
    if(hold)await touch('touchStart',await point('[data-key=Fwd]',1))
    else await touch('touchEnd')
   }else await page.keyboard[hold?'down':'up']('w')
  }
  await page.goto(base)
  await page.waitForFunction(()=>window.flight)
  await page.waitForTimeout(700)
  await thrust(true)
  if(phone)await touch('touchStart',await point('[data-key=Fwd]',1),await point('#stick',2,29,-10))
  else await page.keyboard.down('d')
  await page.waitForTimeout(270)
  const bank=await page.evaluate(()=>{const s=flight.flight.state;return s.auto?0:s.bank})
  assert(bank<-.12,'take over and bank right')
  await thrust(false)
  if(!phone)await page.keyboard.up('d')
  await page.waitForTimeout(300)
  assert(await page.evaluate(()=>!flight.flight.state.keys.size&&flight.flight.state.stick.x===0))
  await click('#helpkey')
  assert.match(await page.innerText('#quality'),phone?/full/:/lite/)
  await click('#resume')
  if(phone){
   await page.setViewportSize({width:844,height:390})
   await page.waitForTimeout(500);await shot('landscape')
   await page.setViewportSize({width:390,height:844})
  }else{
   await page.keyboard.press('g');await page.click('#overview')
   report.overview=await page.evaluate(async()=>{
    const samples=[]
    for(let i=0;i<270;i++){
     await new Promise(requestAnimationFrame)
     if(i>=30)samples.push(flight.samples.at(-1))
    }
    const calls=samples.map(a=>a[1])
    return {calls:[Math.min(...calls),Math.max(...calls)],fps:Math.round(239000/(samples.at(-1)[0]-samples[0][0])*100)/100}
   })
  }
  await click('#map');await click('#playmatch')
  for(let i=0;i<4;i++){
   if(i>0)await click('#again')
   await page.waitForFunction(()=>flight.game.phase==='ready')
   await thrust(true)
   if(i===0){await page.waitForTimeout(260);await thrust(false)}
   await page.waitForFunction(()=>flight.game.phase==='result',undefined,{timeout:80000})
   if(i>0)await thrust(false)
   const result=await page.evaluate(()=>({score:flight.game.sim.score,seconds:flight.game.elapsed,winner:flight.game.sim.winner,caption:document.querySelector('#comment').innerText}))
   report.games.push({mode,attempt:i,...result})
   console.log(mode,i,result)
   await page.waitForTimeout(240)
   await shot(result.winner===0?'win':'loss')
   if(i===0)assert.equal(result.winner,1)
   if(result.winner===0)break
  }
  assert.equal(report.games.at(-1).winner,0)
  await click('#watch')
  await page.waitForFunction(()=>flight.game.replaying)
  await click('#skip')
  await click('#leave')
  await page.waitForFunction(()=>!flight.flight.state.playing)
  await page.close()
 }
 assert.deepEqual(report.errors,[])
}finally{
 await writeFile(out+'/play.json',JSON.stringify(report,null,2))
 await browser.close()
}

// Exercise the installed browser with and without site autoplay permission.
// Instrument the real Web Audio graph, including the signal after master gain.
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const base=process.env.GAME_URL||'http://127.0.0.1:4640/'
for(const allow of [false,true]){
 const policy=allow?'no-user-gesture-required':'document-user-activation-required'
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy='+policy]})
 try{
  const page=await browser.newPage({viewport:{width:1180,height:760}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   const start=AudioBufferSourceNode.prototype.start
   window.impacts=[]
   const ring=OscillatorNode.prototype.start
   window.tones=[]
   OscillatorNode.prototype.start=function(...args){
    tones.push(this.frequency.value)
    return ring.apply(this,args)
   }
   AudioBufferSourceNode.prototype.start=function(...args){
    if(args.length===3)impacts.push({offset:args[1],duration:args[2],length:this.buffer.duration})
    return start.apply(this,args)
   }
   const create=AudioContext.prototype.createGain
   AudioContext.prototype.createGain=function(){
    const node=create.call(this)
    if(!window.audioProbe){
     const meter=this.createAnalyser(),data=new Float32Array(2048)
     meter.fftSize=data.length
     node.connect(meter)
     window.audioProbe=()=>{
      meter.getFloatTimeDomainData(data)
      return Math.sqrt(data.reduce((a,x)=>a+x*x,0)/data.length)
     }
    }
    return node
   }
  })
  await page.goto(base)
  await page.waitForFunction(()=>window.flight)
  const audible=()=>page.waitForFunction(()=>audioProbe()>.001&&document.querySelector('#sound').getAttribute('aria-pressed')==='true')
  const silent=()=>page.waitForFunction(()=>(!window.audioProbe||audioProbe()<.0001)&&document.querySelector('#sound').getAttribute('aria-pressed')==='false')
  if(!allow){
   await page.waitForTimeout(850)
   await silent()
   await page.click('#sound')
  }
  await audible()
  assert(await page.evaluate(()=>!!flight.flight.state.auto),'Sound interrupted the opening')
  await page.keyboard.press('m')
  await silent()
  await page.reload()
  await page.waitForFunction(()=>window.flight)
  await page.keyboard.press('w')
  await page.waitForTimeout(350)
  await silent()
  assert(await page.evaluate(()=>!flight.flight.state.auto))
  await page.keyboard.press('m')
  await audible()
  if(allow){
   for(const [route,offsets] of [['wall',[.75,1.5]],['glance',[.75,1.5,3]],['hoop',[.75]]]){
    await page.goto(new URL('?impact='+route,base).href)
    await page.waitForFunction(()=>window.flight)
    await audible()
    await page.keyboard.down('w')
    await page.waitForFunction(()=>window.impacts.length>0)
    await page.keyboard.up('w')
    await page.waitForTimeout(350)
    const hits=await page.evaluate(()=>window.impacts)
    assert.deepEqual(hits.map(h=>h.offset),offsets,route+' impact layers')
    assert.deepEqual(await page.evaluate(()=>tones),route==='hoop'?[439,1143,1937]:[])
    assert(hits.every(h=>h.duration<.75&&h.length>=4.45),'Missing impact audio or overlapping takes')
   }
   console.log('Head-on knock, sliding scrape and hoop strike passed')
  }
  assert.deepEqual(errors,[])
  console.log(policy,'Mix, opening, mute, reload and re-enable passed')
 }finally{await browser.close()}
}

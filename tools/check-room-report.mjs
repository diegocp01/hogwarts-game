import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const dir=process.argv[2],browser=await chromium.launch({channel:'chrome'})
await mkdir(dir,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1440,height:910}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push([m.location().url,m.text().slice(-300)])})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.goto(process.env.REVIEW_URL||'http://127.0.0.1:4638/review/rooms.html')
 await page.waitForFunction(()=>document.querySelectorAll('table').length===6,undefined,{timeout:5000})
 const check=async()=>{
  const sizes=await page.evaluate(async()=>{
   const pair=Array.from(document.querySelectorAll('#compare img'))
   await Promise.all(pair.map(p=>p.decode()))
   return pair.map(p=>[p.naturalWidth,p.naturalHeight])
  })
  assert.deepEqual(sizes[0],sizes[1])
  assert(sizes[0][0]>0)
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 for(const view of ['desktop','phone']){
  if(view==='phone')await page.setViewportSize({width:390,height:844})
  await page.selectOption('#device',view)
  await page.click('button[data-key="classroom"]')
  await page.evaluate(()=>window.scrollTo(0,0))
  await check()
  await page.screenshot({path:dir+'/review-'+view+'.jpg',quality:93})
  for(const button of await page.locator('#tabs button').all()){
   await button.click()
   assert((await page.getAttribute('#visit','href')).includes(await button.getAttribute('data-key')))
   for(const choice of view==='phone'?['base']:['base','live']){
    await page.selectOption('#comparison',choice)
    for(const angle of ['wide','detail']){
     await page.selectOption('#angle',angle)
     await check()
    }
   }
  }
  const split=page.locator('#compare input')
  const value=Number(await split.inputValue())
  await split.press('ArrowRight')
  assert.equal(Number(await split.inputValue()),value+1)
  await page.locator('footer').scrollIntoViewIfNeeded()
  await page.waitForFunction(()=>[...document.images].every(p=>p.complete&&p.naturalWidth>0))
  console.log(view,'all views, links, slider and page width passed')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}

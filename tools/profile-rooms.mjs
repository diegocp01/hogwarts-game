// Run both builds at the same views under Chrome CPU throttling.
// The first second includes the texture upload and fade. Log it separately.
import {mkdir,writeFile} from 'node:fs/promises'
import {rooms} from '../src/rooms.js'
import {shots} from '../src/roomViews.js'
import {metrics} from './frame-stats.mjs'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const out=process.argv[2],base=process.env.GAME_URL||'http://127.0.0.1:4640/'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const client=await page.context().newCDPSession(page)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-200))})
 const rate=Number(process.env.CPU||4)
 await client.send('Emulation.setCPUThrottlingRate',{rate})
 await page.goto(base)
 await page.waitForFunction(()=>window.flight?.samples.length>60)
 const stats={}
 for(const {key,origin} of rooms){
  const result=await page.evaluate(({key,origin,view})=>new Promise(resolve=>{
   const f=window.flight
   const frames=[]
   f.flight.guide(view.map(p=>[...p.map((v,j)=>v+origin[j]),.01]))
   f.flight.state.first=true
   function tick(now){
    const a=f.samples.at(-1)
    frames.push([now,a[1],a[2],f.quality])
    if(now-frames[0][0]<4100)return requestAnimationFrame(tick)
    resolve({frames,zone:f.zone(f.flight.state.p),status:f.lighting?.[key]?.status})
   }
   requestAnimationFrame(tick)
  }),{key,origin,view:shots[key][key==='common'?1:0]})
  if(result.status&&result.status!=='ready')throw Error('Failed to load '+key)
  const frames=result.frames,start=frames[0][0]
  stats[key]={zone:result.zone,arrival:metrics(frames.filter(f=>f[0]-start<1000)),steady:metrics(frames.filter(f=>f[0]-start>=1000)),tiers:[...new Set(frames.map(f=>f[3]))]}
  console.log(key,stats[key].zone,stats[key].steady.fps,stats[key].arrival.max,stats[key].steady.max)
 }
 await writeFile(out+'/indoor.json',JSON.stringify({rate,stats,errors}))
 if(errors.length)throw Error(errors.join('\n'))
}finally{await browser.close()}

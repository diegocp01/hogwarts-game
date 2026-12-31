// Draw each frozen view with and without the exterior layer. A few
// antialiased edge pixels can differ. A missing wall must fail this check.
import assert from 'node:assert/strict'
import {rooms} from '../src/rooms.js'
import {shots} from '../src/roomViews.js'
import {links} from '../src/apertures.js'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:720,height:450}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(-500))})
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4640/')
 await page.waitForFunction(()=>window.flight)
 await page.evaluate(()=>flight.freeze())
 const poses=rooms.flatMap(r=>shots[r.key].map(([a])=>a.map((v,i)=>v+r.origin[i])))
 for(const [x,z,X,Z,,y] of links)poses.push([(x+X)/2,y+4.1,(z+Z)/2])
 poses.push([838,6.4,733],[838,11,733],[838,128,733],[838,169,733],[838,191,733],[838,244,733],[838,243,729])
 let c=0,sum=[0,0,0,0,0]
 for(const from of poses){
  const metrics=await page.evaluate(from=>{
   const f=flight,cam=f.camera,r=f.renderer,gl=r.getContext()
   const shot=visible=>{
    if(visible)cam.layers.enable(4)
    else cam.layers.disable(4)
    r.info.reset()
    f.pass.draw(1,true,1060000)
    const arr=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,arr)
    return [r.info.render.calls,r.info.render.triangles,arr]
   }
   const log=[]
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    const to=[from[0]+Math.cos(a)*3,from[1]+(i%2?.6:-.7),from[2]+Math.sin(a)*3]
    f.flight.guide([from,to].map(p=>[...p,.1]))
    f.flight.state.first=true;f.flight.take();f.flight.state.speed=0
    f.frame(.001)
    if(cam.layers.isEnabled(4))continue
    const [x,y,before]=shot(true),[u,v,after]=shot(false)
    let changed=0
    for(let n=0;n<after.length;n+=4){
     if(Math.abs(after[n]-before[n])+Math.abs(after[n+1]-before[n+1])+Math.abs(after[n+2]-before[n+2])>4)changed++
    }
    log.push([x,y,u,v,changed,i])
   }
   return log
  },from)
  for(const row of metrics)assert(row[4]<324,'Culling changed ≥0.1% of the frame at '+from+' / yaw '+row[5])
  for(const row of metrics){c++;for(let i=0;i<5;i++)sum[i]+=row[i]}
 }
 assert.deepEqual(errors,[])
 assert(c>=144&&sum[2]<sum[0]&&sum[3]<sum[1])
 console.log('samples',c,'averages',sum.map(n=>Math.round(n/c)))
}finally{await browser.close()}

import {createServer} from 'node:http'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {extname} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const preview=process.argv.includes('preview')
const local=process.platform==='darwin'
const openingCut=process.argv.includes('--opening-cut')
const first=Number(process.env.FIRST||0),last=Number(process.env.LAST||(openingCut?0:14))
// Render only the section of the cinematic that the gameplay edit uses.
// Still advance the game clock through every omitted tick.
const mountCut=process.argv.includes('--mount-cut')
if(mountCut&&(first!==7||last!==8||preview))throw Error('Use FIRST=7 LAST=8 for --mount-cut')
const movie='part-'+first+'.mp4'
const width=Number(process.env.WIDTH)||(preview?864:3840),height=width*9/16
const matchCut=process.argv.includes('--match-cut')
if(matchCut&&(first!==10||last!==13||preview||mountCut))throw Error('Use FIRST=10 LAST=13 for --match-cut')
const kitCut=process.argv.includes('--kit-cut')
if(kitCut&&(first!==0||last!==13||preview||mountCut||matchCut))throw Error('Use FIRST=0 LAST=13 for --kit-cut')
if(openingCut&&(first!==0||last!==0||preview||mountCut||matchCut||kitCut))throw Error('Use --opening-cut alone')
// Half-open shot-local ranges in the 71-second master. Advance every
// intervening tick so the title, camera paths and winning play stay in sync.
const matchShots={teams:[2,79],catch:[18,123]}
const openingShots={lake:[0,113]}
const cuts=openingCut?openingShots:kitCut?{...openingShots,wings:[4,114],bank:[0,47],pitch:[0,78],...matchShots}:matchCut?matchShots:null
const dir=openingCut?'opening':kitCut?'kit':matchCut?'match':preview?'preview':'out'
await mkdir(dir,{recursive:true})
const mime={'.mp3':'audio/mpeg','.html':'text/html','.js':'text/javascript','.webp':'image/webp','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.bin':'application/octet-stream'}
let ff,frames=0
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname.slice(1)||'index.html'
  if(path.includes('..'))throw Error('Bad path')
  if(req.method==='POST'){
   const chunks=[]
   for await(const chunk of req)chunks.push(chunk)
   const buf=Buffer.concat(chunks)
   if(preview||cuts)await writeFile(dir+'/'+path+'.jpg',buf)
   else if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
   frames++
   res.writeHead(204);res.end()
  }else{
   const data=await readFile(path)
   res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'})
   res.end(data)
  }
 }catch(e){console.error(e.message);res.writeHead(404);res.end('Missing')}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const browser=await chromium.launch({channel:local?'chrome':undefined,args:[
 '--enable-gpu','--js-flags=--expose-gc','--ignore-gpu-blocklist','--disable-background-timer-throttling',
 ...local?[]:['--use-gl=angle','--use-angle=gl-egl','--no-sandbox','--disable-dev-shm-usage']
]})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width,height}})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()!=='warning')console.log(m.text().slice(0,350))})
 await page.goto('http://127.0.0.1:'+server.address().port+'/')
 const card=await page.evaluate(()=>{
  const gl=document.createElement('canvas').getContext('webgl2')
  return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 })
 console.log('DEVICE',card,width,height)
 if(!local&&!/NVIDIA/i.test(card))throw Error('Hardware rendering unavailable')
 await page.waitForFunction(()=>window.flight,null,{timeout:90000})
 await page.evaluate(async()=>{await import('/direct.js')})
 const fps=await page.evaluate(()=>reel.fps)
 if(!preview&&!cuts){
  ff=spawn(process.env.FF||'ffmpeg',('-y -hide_banner -loglevel error -f image2pipe -c:v mjpeg -framerate '+fps+' -i - -vf scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p -colorspace bt709 -color_trc bt709 -color_primaries bt709 '+(local?'-c:v h264_videotoolbox -b:v 60M':'-c:v h264_nvenc -preset p6 -rc vbr -cq 16 -b:v 48M -maxrate 85M -bufsize 110M -spatial-aq 1 -temporal-aq 1')+' -movflags +faststart '+movie).split(' '),{stdio:['pipe','inherit','inherit']})
  ff.stdin.on('error',e=>console.error(e.message))
 }
 const start=Date.now()
 const data=await page.evaluate(async ({preview,first,last,mountCut,cuts})=>{
  const {reel:shots,out,fps,begin,tick,events,info}=window.reel
  let sent=Promise.resolve(),n=0,expected=0
  for(const [i,shot] of shots.entries()){
   if(i>last)break
   await begin(i)
   const count=Math.round(shot.seconds*fps)
   if(i<first){for(let k=0;k<count;k++)tick(false);continue}
   let from=mountCut&&i===7?4:0,to=mountCut&&i===8?47:count
   if(cuts)[from,to]=cuts[shot.name]||[0,0]
   expected+=preview?4:to-from
   const snaps=[.04,.34,.66,.95].map(t=>Math.floor(count*t))
   for(let j=0;j<count;j++){
    const take=j>=from&&j<to&&(!preview||snaps.includes(j))
    tick(take)
    if(!take)continue
    if(j%24===0)window.gc?.()
    const image=new Promise(resolve=>out.toBlob(resolve,'image/jpeg',preview?.91:.985))
    await sent
    const body=await image
    if(!body)throw Error('Empty buffer')
    const path=cuts?shot.name+'-'+String(j-from).padStart(4,'0'):String(i).padStart(2,'0')+'-'+shot.name+'-'+snaps.indexOf(j)
    sent=fetch('/'+path,{method:'POST',body}).then(r=>{if(!r.ok)throw Error('Upload failed')})
    n++
   }
   console.log(shot.name,JSON.stringify(info()),n,Math.round(performance.now()/1000))
  }
  await sent
  return {n,expected,events,length:info().time}
 },{preview,first,last,mountCut,cuts})
 console.log('FRAMES',frames,'SECONDS',(Date.now()-start)/1000)
 if(ff){
  const closed=once(ff,'close')
  ff.stdin.end()
  if((await closed)[0])throw Error('Encoder failed')
 }
 if(errors.length||frames!==data.n||data.n!==data.expected)throw Error('Capture errors '+errors.slice(0,2))
 if(last===14)await writeFile(dir+'/timeline.json',JSON.stringify(data))
}finally{
 if(ff&&ff.exitCode===null)ff.kill()
 await browser.close()
 server.close()
}

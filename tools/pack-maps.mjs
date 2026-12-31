// Offline transcode of the existing textures and the Cycles data map.
// Requires Playwright and Chrome only when rebuilding the checked-in WebPs.
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage()
 const maps=(await readdir('assets')).filter(name=>name.endsWith('.jpg'))
 if(process.argv[2])maps.push(process.argv[2])
 for(const mode of ['flight','lite']){
  await mkdir('assets/'+mode,{recursive:true})
  for(const file of maps){
   const bake=file.endsWith('.png'),lite=mode==='lite'
   const name=bake?'great-hall':file.slice(0,-4)
   const base64=(await readFile(bake?file:'assets/'+file)).toString('base64')
   const encoded=await page.evaluate(async({base64,bake,lite,name})=>{
    const img=new Image()
    img.src='data:image/'+(bake?'png':'jpeg')+';base64,'+base64
    await img.decode()
    const c=document.createElement('canvas'),ctx=c.getContext('2d')
    const limit=bake?(lite?1024:2048):/puresky|gallery/.test(name)?(lite?1536:2048):(lite?1024:1536)
    const scale=Math.min(1,limit/Math.max(img.width,img.height))
    c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale)
    ctx.imageSmoothingQuality='high'
    if(bake)ctx.filter='blur(0.65px)'
    ctx.drawImage(img,0,0,c.width,c.height)
    return c.toDataURL('image/webp',bake?.97:lite?.83:.91).split(',')[1]
   },{base64,bake,lite,name})
   await writeFile('assets/'+mode+'/'+name+'.webp',Buffer.from(encoded,'base64'))
  }
 }
}finally{await browser.close()}

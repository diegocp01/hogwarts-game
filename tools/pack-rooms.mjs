// Transcode the linear Cycles data maps. Keep the UV streams compressed
// separately so Full and Lite can share one set of mesh coordinates.
import {copyFile,readFile,writeFile,mkdir} from 'node:fs/promises'
import {rooms,walkMaps} from '../src/rooms.js'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:'chrome'})
const [input='bake/maps',atlas='bake/rooms',out='assets/rooms']=process.argv.slice(2)
try{
 const page=await browser.newPage()
 await mkdir(out,{recursive:true})
 for(const {key} of process.argv.includes('--walk')?walkMaps:rooms){
  if(process.env.ONLY&&process.env.ONLY!==key)continue
  const data=(await readFile(input+'/'+key+'.png')).toString('base64')
  await copyFile(atlas+'/'+key+'.uv.gz',out+'/'+key+'.bin')
  for(const mode of ['flight','lite']){
   const side={hut:2048,lantern:1536,entrance:1152,cloister:2048,reading:768,landing:640,passage:1536}[key]
   const size=side?side/(mode==='lite'?2:1):mode==='lite'?(key==='stairs'?1536:1024):(key==='stairs'?2304:2048)
   const webp=await page.evaluate(async({size,data})=>{
    const bitmap=await createImageBitmap(await (await fetch('data:image/png;base64,'+data)).blob(),{colorSpaceConversion:'none'})
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d')
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(bitmap,0,0,size,size)
    bitmap.close()
    return canvas.toDataURL('image/webp',.968).split(',')[1]
   },{size,data})
   console.log(key,mode,size,Math.round(webp.length*.75/1024)+' KiB')
   await writeFile(out+'/'+key+'-'+mode+'.webp',Buffer.from(webp,'base64'))
  }
 }
}finally{await browser.close()}

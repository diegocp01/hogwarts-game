// One-off local build tool. Usage in art/README.md. No model fitting runs in the game.
import {resolve,sep,extname} from 'node:path'
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
const [checkout,out,source]=process.argv.slice(2)
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const root=resolve(checkout)
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true,channel:'chrome'})
try{
 const page=await browser.newPage({serviceWorkers:'block'})
 page.on('console',msg=>console.log(msg.text().slice(0,300)))
 page.on('pageerror',error=>console.error(error))
 const origin='http://localhost:45967'
 // Fulfil model and JS requests from the pinned checkout. No server or upload.
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url())
  if(u.origin!==origin||route.request().method()!=='GET')return route.abort()
  if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Local fit</title>'})
  const file=resolve(root,'.'+u.pathname)
  if(!file.startsWith(root+sep)||!/^\/(?:src|vendor|assets)\//.test(u.pathname))return route.abort()
  return route.fulfill({path:file,contentType:({'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json'})[extname(file)]||'application/octet-stream'})
 })
 await page.goto(origin)
 await page.exposeFunction('storeBytes',(name,bytes)=>{
  if(!/^(base|posed|albedo|relief|push|landmarks)$/.test(name))throw Error('Unexpected output')
  writeFileSync(resolve(out,name+'.bin'),Buffer.from(bytes,'base64'))
 })
 const info=await page.evaluate(async encoded=>{
  const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
  const image=await createImageBitmap(new Blob([raw]))
  const {width,height}=image
  const ctx=new OffscreenCanvas(width,height).getContext('2d')
  ctx.drawImage(image,0,0)
  const photo={width,height,data:ctx.getImageData(0,0,width,height).data,scale:1}
  const base=location.origin+'/assets/'
  const {findFaces,release}=await import('/src/photo/detect.js')
  const {fitFace}=await import('/src/photo/fit.js')
  const {bakeSkin}=await import('/src/photo/texture.js')
  const {segment}=await import('/src/photo/segment.js')
  async function save(name,a){
    const array=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
    let s=''
    for(let i=0;i<array.length;i+=16000)s+=String.fromCharCode(...array.subarray(i,i+16000))
    await window.storeBytes(name,btoa(s))
  }
  try{
   const faces=await findFaces(photo,{base})
   if(!faces.length)throw Error('No fit')
   const face=faces[0]
   console.log('Detection',JSON.stringify([face.box,face.score]))
   const fit=await fitFace(photo,face,{base})
   release()
   const {errorPx,faceSize,yaw,pitch,K,eyes}=fit
   console.log('Landmark fit',JSON.stringify({errorPx,faceSize,yaw,pitch,K,eyes}))
   await save('base',fit.base);await save('posed',fit.posed);await save('landmarks',fit.lm2d)
   const masks=await segment(photo,face,{base})
   const skin=await bakeSkin(photo,fit,masks,{base,size:1024})
   console.log('Skin',JSON.stringify({quality:skin.quality,notes:skin.notes,brows:skin.brows}))
   await save('albedo',skin.albedo);await save('relief',skin.relief)
   if(skin.push)await save('push',skin.push)
   return {width,height,errorPx,faceSize,yaw,pitch,K,eyes,skin:skin.size,quality:skin.quality}
  }catch(e){console.error(e.code,e.message,e.cause?.stack);throw e}
 },readFileSync(source).toString('base64'))
 writeFileSync(resolve(out,'fit.json'),JSON.stringify(info,null,2))
}finally{await browser.close()}


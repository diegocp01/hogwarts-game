// Run after npm run build. Render hooks belong only in the isolated copy.
import {cp,readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'
if(!process.argv[2])throw Error('Supply an empty staging directory')
const dest=resolve(process.argv[2])
const gameplay=process.argv.includes('--hud')
await mkdir(dest,{recursive:true})
if((await readdir(dest)).length)throw Error('Choose a new, empty staging directory')
for(const file of ['src','vendor','index.html','assets/audio','assets/flight','assets/rooms','assets/hippogriff.bin','assets/harry-head.bin','assets/Cinzel.woff2'])
 await cp('dist/'+file,dest+'/'+file,{recursive:true})
for(const file of ['direct.js','record.mjs','mix.py','render.sh'])await cp('tools/trailer/'+file,dest+'/'+file)
async function patch(name,changes){
 const path=dest+'/src/'+name
 let source=await readFile(path,'utf8')
 for(const [from,to] of changes){
  if(!source.includes(from))throw Error('Source changed: '+from)
  source=source.replace(from,to)
 }
 await writeFile(path,source)
}
await patch('main.js',[
 ['renderer.setPixelRatio(targets[0].output)',gameplay?'renderer.setPixelRatio(devicePixelRatio)':'renderer.setPixelRatio(1)'],
 ['const pass=finishPass(renderer,camera,scene,lights,fire,true)','const pass=finishPass(renderer,camera,scene,lights,fire,false)'],
 ['if(!inspect)sound.prepare()',''],
 ['const p=camera.position,here=zone(s.p)','window.direct?.();camera.updateMatrixWorld();const p=camera.position,here=zone(s.p)'],
 ['renderer.info.reset()','if(window.simOnly)return;renderer.info.reset()'],
 ['let frozen=false','let frozen=true'],
 ['window.flight={lighting','window.flight={light,lighting']
])
if(gameplay){
 await cp('tools/trailer/play.mjs',dest+'/play.mjs')
 await cp('serve.mjs',dest+'/serve.mjs')
 await patch('controls.js',[['const $=','const performance={now:()=>window.shotTime||0}\nconst $=']])
}
await patch('finish.js',[['const limit=reduce?budget:6800000','const limit=v.x*v.y']])
await patch('riderHead.js',[["const full=new URLSearchParams(location.search).has('portrait')",'const full=true']])
await patch('roomLighting.js',[["room.away>10","false"]])

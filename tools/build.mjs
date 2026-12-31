// Dependency-free static build. Stage runtime files only, including optional
// portrait mode and both texture tiers. No development tools or source art.
import {cp,writeFile,readFile,mkdir,rm,readdir,stat} from 'node:fs/promises'
import {rooms,walkMaps} from '../src/rooms.js'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const paths=['index.html','src','vendor','Gallery.md','art/NOTICE.txt','art/GNM.txt','art/Photohuman.txt','assets/Cinzel.woff2','assets/audio',
 'assets/flight','assets/lite','assets/rooms','assets/hippogriff.bin','assets/harry-head.bin','assets/harry-flight.bin']
for(const mode of ['flight','lite']){
 const maps=await readdir('assets/'+mode)
 if(!maps.includes('great-hall.webp')||maps.filter(n=>n.endsWith('.webp')).length!==18)
  throw Error('Incomplete '+mode+' maps')
}
for(const {key,skip} of [...rooms,...walkMaps]){
 if(skip)continue
 for(const suffix of ['.bin','-flight.webp','-lite.webp']){
  if(!(await stat('assets/rooms/'+key+suffix)).size)throw Error('Empty lighting asset for '+key)
 }
}
for(const p of paths)await stat(p)
await rm('dist',{recursive:true,force:true})
await mkdir('dist/assets',{recursive:true})
for(const path of paths)await cp(path,'dist/'+path,{recursive:true,filter:file=>!file.split('/').at(-1).startsWith('.')})
const credits=(await readFile('README.md','utf8')).split('## Image and software credits').at(-1)
await writeFile('dist/CREDITS.md',credits.trim()+'\n')
console.log('Static build ready in dist/')

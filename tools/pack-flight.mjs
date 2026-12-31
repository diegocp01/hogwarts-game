// Compact the existing reflection topology without changing the groom,
// eyelids, vertex colours or lenses. The full portrait stays in the gallery.
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync,gzipSync} from 'node:zlib'
import {decodePortrait} from '../src/riderHead.js'
const plain=gunzipSync(await readFile('assets/harry-head.bin'))
const {geo,lake}=decodePortrait(plain.buffer.slice(plain.byteOffset,plain.byteOffset+plain.length))
const glass=geo.index.array.subarray(geo.groups[1].start)
const ids=new Map(),order=[]
function compact(i){
 if(!ids.has(i)){ids.set(i,order.length);order.push(i)}
 return ids.get(i)
}
const indices=lake.index.array.map(compact),lenses=glass.map(compact)
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
const header=new Uint32Array([0x34305048,ids.size,(indices.length+lenses.length)/3,lenses.length/3,0])
const packed=[header,indices,lenses]
for(const attr of Object.values(geo.attributes)){
 const n=attr.itemSize,data=attr.array
 const next=new data.constructor(order.length*n)
 for(let j=0;j<order.length;j++)for(let k=0;k<n;k++)next[j*n+k]=data[order[j]*n+k]
 packed.push(next)
}
await writeFile('assets/harry-flight.bin',gzipSync(Buffer.concat(packed.map(bytes)),{level:9}))

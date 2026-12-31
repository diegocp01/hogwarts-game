// Packed by tools/build_hippogriff.py. Each channel is planar on disk so
// repeated feather UVs, indices and colours share the same gzip dictionary.
import * as T from '../vendor/three.module.js'

export async function loadHippogriff(){
 const response=await fetch(new URL('../assets/hippogriff.bin',import.meta.url))
 if(!response.ok)throw Error('Missing Hippogriff mesh')
 const body=response.body.pipeThrough(new DecompressionStream('gzip'))
 return decodeHippogriff(await new Response(body).arrayBuffer())
}

export function decodeHippogriff(buf){
 const [magic,count,tris]=new Uint32Array(buf,0,3)
 if(magic!==0x31465247||!count||!tris||buf.byteLength!==12+6*tris+16*count)
  throw Error('Invalid Hippogriff mesh')
 const geometry=new T.BufferGeometry()
 const steps=new Int16Array(buf,12,3*tris),indices=new Uint32Array(3*tris)
 for(let i=0,index=0;i<steps.length;i++){
  index+=steps[i]
  if(index<0||index>=count)throw Error('Invalid Hippogriff triangle')
  indices[i]=index
 }
 geometry.setIndex(new T.BufferAttribute(indices,1))
 let offset=12+steps.byteLength
 function unpack(name,Type,width,normalized=true){
  const channels=new Type(buf,offset,count*width)
  const position=name==='position'
  const out=position?new Float32Array(channels.length):new Type(channels.length)
  for(let a=0;a<width;a++){
   for(let i=0,x=0;i<count;i++){
    const value=channels[a*count+i]
    out[i*width+a]=position?(x+=value)/2048:value
   }
  }
  geometry.setAttribute(name,new T.BufferAttribute(out,width,normalized))
  offset+=channels.byteLength
 }
 unpack('position',Int16Array,3,false)
 unpack('normal',Int8Array,3)
 unpack('uv',Int8Array,2)
 unpack('pigment',Uint8Array,3)
 unpack('surface',Uint8Array,2,false)
 // Enclose the entire swept volume of both wingtips, even in a hard turn.
 geometry.boundingSphere=new T.Sphere(new T.Vector3(),15.8)
 return geometry
}

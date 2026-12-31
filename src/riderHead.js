// Packed by tools/build_head.py. Keep Blender's indexed surfaces, painted
// colour and 3D blink shapes in a single opaque draw plus clear lenses.
import * as T from '../vendor/three.module.js'

export async function loadPortrait(){
 const full=new URLSearchParams(location.search).has('portrait')
 const response=await fetch(new URL(full?'../assets/harry-head.bin':'../assets/harry-flight.bin',import.meta.url))
 if(!response.ok)throw new Error('Missing Harry portrait')
 const body=response.body.pipeThrough(new DecompressionStream('gzip'))
 return decodePortrait(await new Response(body).arrayBuffer())
}
export function decodePortrait(buf){
 const [magic,count,triangles,lenses,reflected]=new Uint32Array(buf,0,5)
 if(magic!==0x34305048||!count||!lenses||lenses>=triangles||
    reflected>=triangles||buf.byteLength!==20+(triangles+reflected)*12+count*25)
  throw new Error('Invalid portrait mesh')
 const geo=new T.BufferGeometry()
 geo.setIndex(new T.BufferAttribute(new Uint32Array(buf,20,triangles*3),1))
 geo.addGroup(0,(triangles-lenses)*3,0)
 geo.addGroup((triangles-lenses)*3,lenses*3,1)
 // The lake shares vertex attributes, with its own shorter index buffer.
 const lake=new T.BufferGeometry()
 lake.setIndex(new T.BufferAttribute(reflected?new Uint32Array(buf,20+triangles*12,reflected*3):geo.index.array.subarray(0,(triangles-lenses)*3),1))
 lake.addGroup(0,lake.index.count,0)
 let offset=20+(triangles+reflected)*12
 function read(key,ArrayType,size,normalized=true){
  const values=new ArrayType(buf,offset,size*count)
  geo.setAttribute(key,new T.BufferAttribute(values,size,normalized))
  lake.setAttribute(key,geo.getAttribute(key))
  offset+=values.byteLength
 }
 read('position',Int16Array,3)
 read('uv',Int16Array,2)
 read('shut',Int16Array,3)
 read('normal',Int8Array,3)
 read('dye',Uint8Array,3)
 read('part',Uint8Array,2,false)
 read('lift',Int8Array,1,false)
 geo.boundingSphere=new T.Sphere(new T.Vector3(),4)
 lake.boundingSphere=geo.boundingSphere
 return {geo,lake}
}

export function clearGlass(mat){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:mat.uniforms,
  vertexShader:mat.vertexShader,
  fragmentShader:`
    uniform float night, dusk;
    uniform vec3 sun;
    varying vec3 P, N;
    varying vec2 st;
    void main(){
      vec3 n=normalize(N),v=normalize(cameraPosition-P),r=reflect(-v,n);
      float edge=pow(1.-abs(dot(n,v)),3.);
      float sky=smoothstep(-.14,.18,r.y);
      float glint=pow(max(0.,dot(r,sun)),110.);
      float rim=smoothstep(.82,.992,length(st));
      vec3 tint=mix(vec3(.29,.34,.39),vec3(.79,.874,.97),sky);
      tint=mix(tint,vec3(.99,.707,.524),glint*dusk);
      gl_FragColor=vec4(tint*(1.-.5*night),.013+.045*sky+.088*rim+.22*edge+.39*glint);
    }`
 })
}

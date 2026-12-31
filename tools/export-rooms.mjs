import {fixturePlan} from './path-lights.mjs'
// Chart the existing flat-shaded surfaces offline. Keep the source buffers
// in place, including tiny props that cast shadows but do not need a chart.
import {writeFile,mkdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {assemble} from '../src/assembly.js'
import {takeParts,unit,sub,cross} from '../src/mesh.js'
import {rooms,walkMaps} from '../src/rooms.js'
import assert from 'node:assert/strict'

const out=process.argv[2]||'bake/rooms'
await mkdir(out,{recursive:true})
assemble()
const parts=takeParts()
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const tint={0:[.52,.43,.35],1:[.6,.54,.45],4:[.24,.102,.05],5:[.39,.373,.348],
 6:[.085,.067,.063],7:[.49,.235,.062],8:[.025,.022,.02],11:[.54,.47,.38],22:[.36,.047,.022],23:[.74,.69,.59],
 28:[.19,.127,.091],29:[.7,.674,.638],30:[.53,.42,.31],31:[.58,.31,.086],35:[.164,.077,.041]}
const castOnly=new Set([6,7,19,23,25,26,31,35])
const skip=new Set([9,10,20,21,24,34,36])
const pad=7
const size=4096
for(const spec of process.argv.includes('--walk')?walkMaps:rooms){
 const {key,origin}=spec
 const path=walkMaps.includes(spec)
 if(path)await writeFile(out+'/'+key+'.json',JSON.stringify(fixturePlan(spec)))
 const pieces=spec.parts.map(prefix=>parts.find(m=>m.name.startsWith(prefix)))
 const charts=[],caps=new Map(),uvs=[]
 for(const part of pieces){
  const {buffer:b,index:f}=part
  const uv=new Uint16Array(b.length/6)
  uvs.push(uv)
  const point=i=>origin.map((v,q)=>b[i*12+q]-v)
  // Face vertices in the builder are contiguous. Skip connected curved
  // strips rather than collapsing them onto a single plane.
  for(let j=0;j<f.length;){
   const a=j,lo=f[j],id=b[lo*12+8]
   let hi=lo
   do{hi=Math.max(hi,f[j],f[j+1],f[j+2]);j+=3}while(j<f.length&&f[j]<=hi)
   if(j-a>6||skip.has(id)||castOnly.has(id))continue
   const points=Array.from({length:hi-lo+1},(_,i)=>point(lo+i))
   if(points.length>4||points.length<3)continue
   const n=Array.from(b.subarray(lo*12+3,lo*12+6)),p=points[0]
   let area=0
   for(let i=a;i<j;i+=3){
    const [A,B,C]=[f[i],f[i+1],f[i+2]].map(point)
    area+=Math.hypot(...cross(sub(B,A),sub(C,A)))/2
   }
   const round=(key==='common'||key==='office'||key==='hut')&&points.length===3&&Math.abs(n[1])>.999&&[4,5,22].includes(id)&&Math.hypot(p[0],p[2])>5&&p[1]<(key==='hut'?.34:.14)
   if(!round&&area<({stairs:1.4,library:.47,common:.13,office:.095,classroom:.19}[key]??(key==='hut'?.115:.36)))continue
   const center=points.reduce((v,p)=>v.map((a,i)=>a+p[i]/points.length),[0,0,0])
   if(key==='hut'){
    // Keep the exterior, porch and garden on the changing sun shader.
    const [X,Y,Z]=center,x=-.6*X-.8*Z,z=.8*X-.6*Z
    const oct=(u,r)=>Math.max(Math.abs(u),Math.abs(z),.707107*(Math.abs(u)+Math.abs(z)))<=r
    if(Y<.26||!(oct(x,12.46)||oct(x+20.6,8.58)))continue
    if(id===2&&n[1]>0)continue
   }
   const local=sub(center,[0,spec.centerY??spec.half[1],0])
   if(local.some((x,i)=>Math.abs(x)>spec.half[i]-.05&&x*n[i]>0))continue
   if(round&&n[1]<0)continue
   // Project onto an orthonormal basis aligned with a long edge. Combine
   // coplanar triangles on circular floors and rugs into one continuous disk.
   const edges=points.map((p,i)=>sub(points[(i+1)%points.length],p)).sort((a,b)=>dot(b,b)-dot(a,a))
   const u=round?[1,0,0]:unit(edges[0]),v=round?[0,0,1]:unit(cross(n,u))
   const cap=round&&[id,p[1].toFixed(4)].join('/')
   let chart=cap&&caps.get(cap)
   if(!chart){
    chart={uv,vertices:[],x:Infinity,y:Infinity,X:-Infinity,Y:-Infinity}
    if(cap)caps.set(cap,chart)
    charts.push(chart)
   }
   points.forEach((q,i)=>{
    const x=dot(q,u),y=dot(q,v)
    chart.vertices.push([lo+i,x,y])
    chart.x=Math.min(chart.x,x);chart.X=Math.max(chart.X,x)
    chart.y=Math.min(chart.y,y);chart.Y=Math.max(chart.Y,y)
   })
  }
 }
 for(const c of charts){
  c.flip=c.X-c.x<c.Y-c.y
  c.width=Math.max(c.X-c.x,c.Y-c.y)
  c.height=Math.min(c.X-c.x,c.Y-c.y)
 }
 charts.sort((a,b)=>b.height-a.height||b.width-a.width)
 function pack(scale,commit=false){
  let x=0,y=0,row=0
  for(const c of charts){
   const w=Math.max(3,Math.ceil(c.width*scale)),h=Math.max(3,Math.ceil(c.height*scale))
   if(w+2*pad>size)return false
   if(x+w+2*pad>size){y+=row;row=0;x=0}
   if(y+h+2*pad>size)return false
   if(commit)for(const [i,s,t] of c.vertices){
    const a=(s-c.x)/(c.X-c.x||1),b=(t-c.y)/(c.Y-c.y||1)
    c.uv[2*i]=Math.round((x+pad+w*(c.flip?b:a))*65535/size)
    c.uv[2*i+1]=Math.round((y+pad+h*(c.flip?a:b))*65535/size)
   }
   x+=w+2*pad;row=Math.max(row,h+2*pad)
  }
  return true
 }
 let low=0,high=160
 for(let i=0;i<18;i++){
  const trial=(low+high)/2
  if(pack(trial))low=trial
  else high=trial
 }
 assert(low>1&&pack(low,true))
 console.log(key,charts.length,'charts',low.toFixed(1),'px/unit')
 const sets=['Light receivers','Shadow casters'].map(name=>({name,pos:[],uv:[],uv1:[],color:[],indices:[]}))
 for(const [i,{buffer:b,index:f}] of pieces.entries()){
  const uv=uvs[i],remap=new Int32Array(uv.length/2).fill(-1)
  for(let j=0;j<f.length;j+=3){
   const id=b[f[j]*12+8]
   if(skip.has(id))continue
   const receiver=uv[f[j]*2]>0,group=sets[receiver?0:1]
   for(let k=j;k<j+3;k++){
    const a=f[k],t=a*12
    assert.equal(uv[2*a]>0,receiver,'partial chart')
    if(remap[a]<0){
     remap[a]=group.pos.length/3
     group.pos.push(...origin.map((v,d)=>b[t+d]-v))
     group.color.push(...(tint[id]||tint[0]))
     group.uv.push(b[t+6],b[t+7])
     if(receiver)group.uv1.push(uv[2*a]/65535,uv[2*a+1]/65535)
    }
    group.indices.push(remap[a])
   }
  }
 }
 await writeFile(out+'/'+key+'.uv.gz',gzipSync(Buffer.concat(uvs.map(a=>Buffer.from(a.buffer))),{level:9}))
 await writeGLB(out+'/'+key+'.glb',sets)
}
async function writeGLB(path,sets){
 const doc={asset:{version:'2.0',generator:'First Flight / Rooms'},scene:0,scenes:[{nodes:[0,1]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[]}
 const chunks=[]
 let bytes=0
 function accessor(a,n,position=false){
  const index=a instanceof Uint32Array
  const data={bufferView:chunks.length,componentType:index?5125:5126,count:a.length/n,type:['','SCALAR','VEC2','VEC3'][n]}
  if(position){
   data.min=[Infinity,Infinity,Infinity];data.max=data.min.map(x=>-x)
   a.forEach((v,i)=>{data.min[i%3]=Math.min(data.min[i%3],v);data.max[i%3]=Math.max(data.max[i%3],v)})
  }
  doc.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:a.byteLength,target:index?34963:34962})
  chunks.push(Buffer.from(a.buffer));bytes+=a.byteLength
  return doc.accessors.push(data)-1
 }
 for(const g of sets){
  const attributes={POSITION:accessor(new Float32Array(g.pos),3,true),COLOR_0:accessor(new Float32Array(g.color),3),TEXCOORD_0:accessor(new Float32Array(g.uv),2)}
  if(g.uv1.length)attributes.TEXCOORD_1=accessor(new Float32Array(g.uv1),2)
  const indices=accessor(new Uint32Array(g.indices),1)
  doc.nodes.push({mesh:doc.meshes.length,name:g.name})
  doc.meshes.push({name:g.name,primitives:[{attributes,indices}]})
  console.log(g.name,g.pos.length/3,'vertices',g.indices.length/3,'triangles',g.uv1.length/2,'atlas coordinates')
 }
 doc.buffers.push({byteLength:bytes})
 const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((4-json.length%4)%4,32)
 const size=json.length+pad.length
 const words=(...v)=>Buffer.from(new Uint32Array(v).buffer)
 await writeFile(path,Buffer.concat([words(0x46546c67,2,28+size+bytes,size,0x4e4f534a),json,pad,words(bytes,0x004e4942),...chunks]))
}

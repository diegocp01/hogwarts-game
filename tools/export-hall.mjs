// Export actual post-carve game triangles. The receiving mesh has the same
// second UVs as Three.js. Small objects still cast shadows and bounce light.
import {writeFile} from 'node:fs/promises'
import {assemble} from '../src/assembly.js'
import {takeParts} from '../src/mesh.js'
import {hallAxes,galleryFloor} from '../src/survey.js'
import {hallUV} from '../src/hallUV.js'
import assert from 'node:assert/strict'
assemble()
const parts=takeParts().filter(p=>p.name.startsWith('Great Hall ·'))
assert.equal(parts.length,3)
const doc={asset:{version:'2.0',generator:'First Flight / Great Hall'},scene:0,scenes:[{nodes:[0,1]}],nodes:[],meshes:[],accessors:[],bufferViews:[],buffers:[]}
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
const material={0:[.52,.433,.345],1:[.62,.54,.436],4:[.235,.094,.044],5:[.34,.321,.301],6:[.086,.069,.067],7:[.39,.218,.054],11:[.58,.49,.39],22:[.25,.038,.019],23:[.75,.705,.57]}
const sets=['Light receivers','Shadow casters'].map(name=>({name,pos:[],uv:[],uv1:[],color:[],indices:[]}))
for(const {name,buffer:b,index} of parts){
 const chart=hallUV(b),local=new Float32Array(b.length/4),remap=new Int32Array(local.length/3).fill(-1)
 for(let i=0;i<b.length;i+=12){
  const [x,z]=hallAxes(b[i],b[i+2])
  local.set([x,b[i+1]-galleryFloor,z],i/4)
 }
 for(let i=0;i<index.length;i+=3){
  const j=index[i],id=b[j*12+8]
  if([9,10,20,21,24,34].includes(id))continue
  const receiver=chart[j*2]>0
  const group=sets[receiver?0:1]
  if(!receiver&&(!material[id]||Math.abs(local[j*3+2])>22.2||local[j*3+1]<-5.1))continue
  for(let k=i;k<i+3;k++){
   const a=index[k],t=a*12
   assert.equal(chart[a*2]>0,receiver,'Mixed chart triangle in '+name)
   if(remap[a]<0){
    remap[a]=group.pos.length/3
    group.pos.push(local[3*a],local[3*a+1],local[3*a+2])
    group.color.push(...material[id])
    group.uv.push(b[t+6],b[t+7])
    if(receiver){
     const u=chart[a*2],v=chart[a*2+1]
     assert.ok(u>0&&v>0&&u<1&&v<1,'Island outside atlas')
     group.uv1.push(u,v)
    }
   }
   group.indices.push(remap[a])
  }
 }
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
await writeFile(process.argv[2]||'hall.glb',Buffer.concat([words(0x46546c67,2,28+size+bytes,size,0x4e4f534a),json,pad,words(bytes,0x004e4942),...chunks]))

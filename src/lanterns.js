import {skyField,traceSky} from './skylight.js'
import * as T from '../vendor/three.module.js'
import {point,turn,profile,face,beam,vertex,quad,tau,sin,cos,IRON,BRASS,PANE,EMBER} from './mesh.js'
export const braziers=[]
const sites=[],windows=[]
export function resetLights(){sites.length=0;windows.length=0;braziers.length=0}
export function pool(x,y,z,power=1){sites.push([...point([x,y,z]),power])}
// Loft asymmetric tongues of fire around a bed of coals. The height and
// radial coordinate are carried into the material for the gold-to-red falloff.
export function embers(x,y,z,r){
 braziers.push([...point([x,y,z]),r])
 const [u,,v]=point([x,y,z]),seed=u*.831+v*.174
 turn(x,y-.066,z,r*.89,r*.858,.098,IRON,16,.7)
 for(let j=0;j<11;j++){
  const a=j*2.399+seed,k=Math.sqrt(j/11)
  const w=r*(.46-.26*k),h=r*(1.67-k*.92)*(.92+.19*sin(seed*7.13+j*13.27))
  const X=x+k*r*cos(a)*.75,Z=z+k*r*sin(a)*.75
  const phase=a*3.53,lean=sin(phase)*.21
  let prev=[]
  for(let [t,q] of [[0,.74],[.16,1],[.41,.68],[.59,.43],[.83,.166],[1,.015]]){
   let row=[]
   const cx=X+h*t*(.175+sin(phase+8.2*t)*.145),cz=Z+h*t*(lean+.123*cos(phase+9*t))
   for(let l=0;l<6;l++){
    const f=tau*l/6+a+t*1.52,rad=w*q*(1+.28*sin(l*7.12+a))
    const p=[cx+cos(f)*rad,y+t*h,cz+sin(f)*rad]
    row.push(vertex(p,[cos(f),.21,sin(f)],t,k,EMBER,1,1,h/r))
   }
   if(prev.length)for(let l=0;l<6;l++)quad(prev[(l+1)%6],prev[l],row[l],row[(l+1)%6])
   prev=row
  }
 }
}
export function lamp(x,y,z,h=5.8,w=.68){
 const Y=y+h
 profile(x,y,z,[[0,w*.83],[.33*w,w*.83],[.43*w,w*.64],[h*.142,w*.478],[h*.158,w*.536,BRASS],
  [h*.179,w*.496],[h*.206,w*.351],[h*.84,w*.239],[h*.869,w*.352,BRASS],[h*.885,w*.365],[h*.9,w*.27],[h,w*.96]],IRON,12)
 // Sloping glass in an octagonal cage. The bars, canopy ribs and cross
 // braces meet at the same arrises, even on the small boat lanterns.
 const p=(i,t,r=1)=>[x+w*(1+.069*t)*r*sin(tau*i/8),Y+w*t*2.04,z+w*(1+.069*t)*r*cos(tau*i/8)]
 for(let i=0;i<8;i++){
  face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),PANE,1.23,[0,0,1,0,1,1,0,1],1,2)
  beam(p(i,0),p(i,1),w*.088,w*.088,IRON)
  for(let end of [0,1]){
   const a=p(i,end?.71:.25,1.012),b=p(i+1,end?.71:.25,1.012)
   const c=p(i,end?.962:.042),d=p(i+1,end?.962:.042)
   const mid=c.map((v,k)=>(v+d[k])*.5)
   beam(a,mid,w*.046,w*.035,IRON);beam(b,mid,w*.046,w*.035,IRON)
  }
  const u=p(i,1.048,1.23),v=p(i,1.44,.352)
  beam(u,v,w*.061,w*.063,BRASS,.57)
 }
 const sections=rows=>profile(x,Y,z,rows.map(([a,r,m])=>[w*a,w*r,m]),IRON,8)
 sections([[-.56,.31],[-.37,.48,BRASS],[-.23,.88],[-.17,1.12],[-.088,1.15,BRASS],[.055,1.15],[.117,1.042]])
 sections([[1.93,1.08],[1.99,1.18,BRASS],[2.08,1.386],[2.17,1.38],[2.6,.632],[2.93,.401],
  [3.03,.47,BRASS],[3.18,.458],[3.241,.552,BRASS],[3.459,.213],[3.57,.11],[3.72,.201,BRASS],[4.22,.014,BRASS]])
 pool(x,y+h+w,z,1.16)
}
// Store two independent local lights in the upper and lower halves. Blending
// both sides of an entrance avoids a hard shadow line down the centre.
export function lightField(){
 const span=1536,size=768,side=size*size
 const cells=new Float32Array(side*8),weights=new Float32Array(side*2)
 for(let [x,y,z,p] of sites){
  let X=(x+32)*size/span,Z=(z+48)*size/span
  let reach=19*p*size/span
  for(let j=Math.max(0,Math.floor(Z-reach));j<=Math.min(size-1,Z+reach);j++){
   for(let i=Math.max(0,Math.floor(X-reach));i<=Math.min(size-1,X+reach);i++){
    let d=Math.hypot(i-X+.5,j-Z+.5),influence=1-d/reach,idx=i+j*size
    if(influence>weights[idx]){
     weights[idx+side]=weights[idx]
     cells.copyWithin(4*(idx+side),idx*4,idx*4+4)
    }else{
     if(influence<=weights[idx+side])continue
     idx+=side
    }
    weights[idx]=influence
    cells[idx*4]=x;cells[idx*4+1]=y;cells[idx*4+2]=z;cells[idx*4+3]=19*p
   }
  }
 }
 const data=new T.DataTexture(cells,size,size*2,T.RGBAFormat,T.FloatType)
 data.needsUpdate=true
 return data
}

// Both the moving kit and the stonework pick up the same pair of lights.
export const lampGLSL=/*glsl*/`
uniform sampler2D torches;
void lightFromLamps(vec3 pos,vec3 N,vec3 baseN,vec3 V,float spec,float gloss,
                    inout vec3 shade,inout vec3 emission){
 if(pos.y<270.&&dusk>0.){
  vec2 loc=(pos.xz+vec2(32.,48.))/vec2(1536.,3072.);
  for(int ix=0;ix<2;ix++){
   vec4 lamp=texture2D(torches,loc+vec2(0.,float(ix)*.5));
   vec3 delta=lamp.xyz-pos;
   float dist=length(delta);
   if(dist<lamp.w){
    vec3 L=delta/max(.01,dist);
    float att=sat(1.-dist/lamp.w);
    float energy=att*att*(.23+.92*sat(dot(N,L)))*(1.+.52*exp(-.32*dist));
    float top=1.-.27*smoothstep(.31,.88,baseN.y);
    vec3 fire=vec3(1.,.555,.214)*(dusk*1.14+night*.58)*top;
    shade+=fire*energy;
    float specular=pow(sat(dot(normalize(L+V),N)),gloss);
    emission+=fire*spec*specular*att*att*1.44;
   }
  }
 }
}
`

// Soft light reflected by the splayed window reveals. A two-channel volume
// stores sunset and night separately. Geometry and the light field use the
// same pane positions and the same deterministic schedule of lit windows.
export function lightFromPane(x,y,z,w,h,gain){
 if(gain<.26||gain>1)return
 windows.push([...point([x,y+h*.46,z]),w,h,gain])
}
export function startSky(){
 try{return new Worker(new URL('./skyWorker.js',import.meta.url),{type:'module'})}
 catch{return null}
}
async function illuminate(worker,sky,data,cols,rows,layers){
 try{
  return await new Promise((resolve,reject)=>{
   worker.onmessage=({data})=>resolve(data)
   worker.onerror=worker.onmessageerror=reject
   worker.postMessage([sky.solid,data,cols,rows,layers],[sky.solid.buffer,data.buffer])
  })
 }finally{worker?.terminate()}
}
export async function windowField(parts,worker){
 const cols=224,rows=120,layers=240,spacing=3.25
 const data=new Uint8Array(cols*rows*layers*4)
 const [ox,oy,oz]=[436,-33,161]
 const size=new T.Vector3(cols*spacing,rows*spacing,layers*spacing)
 for(const [x,y,z,w,h,level] of windows){
  const a=(x-ox)/spacing-.5,b=(y-oy)/spacing-.5,c=(z-oz)/spacing-.5
  const r=(5.3+Math.min(12,w)*.79)/spacing,v=(5+Math.min(35,h)*.66)/spacing
  const gain=Math.min(1,.46+w*.099)
  const sunset=T.MathUtils.smoothstep(level,.6982,.7682),night=T.MathUtils.smoothstep(level,.26,.33)
  for(let k=Math.max(0,Math.ceil(c-r));k<=Math.min(layers-1,c+r);k++){
   for(let j=Math.max(0,Math.ceil(b-v));j<=Math.min(rows-1,b+v);j++){
    for(let i=Math.max(0,Math.ceil(a-r));i<=Math.min(cols-1,a+r);i++){
     const ds=((i-a)**2+(k-c)**2)/(r*r)+(j-b)**2/(v*v)
     if(ds>=1)continue
     const weight=(1-ds)**2*gain*233,idx=4*(i+cols*(j+k*rows))
     data[idx]=Math.min(255,data[idx]+weight*sunset)
     data[idx+1]=Math.min(255,data[idx+1]+weight*night)
    }
   }
  }
 }
 const sky=skyField(parts,cols,rows,layers)
 let lit
 if(worker){
  try{lit=await illuminate(worker,sky,data,cols,rows,layers)}
  catch{
   // A host may forbid workers. Both buffers could already be detached.
   return windowField(parts)
  }
 }else lit=traceSky(sky.solid,data,cols,rows,layers)
 const volume=new T.Data3DTexture(lit,cols,rows,layers)
 volume.format=T.RGBAFormat;volume.minFilter=volume.magFilter=T.LinearFilter
 volume.needsUpdate=true
 return {probeOrigin:{value:new T.Vector3(...sky.origin)},probeSize:{value:new T.Vector3(...sky.size)},windowGrid:{value:volume},gridSize:{value:size},gridOrigin:{value:new T.Vector3(ox,oy,oz)}}
}

// The brazier cores, candle tips and lamps already exist in the mesh.
// Collect one halo per flame and depth-test it against the finished room.
import * as T from 'three'
import {windowBeam} from './sunbeams.js'

function wicks(meshes,key){
 const groups=new Map()
 for(const mesh of meshes){
  const b=mesh.geometry.attributes.position.data.array
  for(let i=0;i<b.length;i+=12){
   if(b[i+8]!==20&&b[i+8]!==36)continue
   const x=b[i],y=b[i+1],z=b[i+2]
   if(key==='common'&&x<630&&y<75)continue
   const step=key==='stairs'?3:1.25
   const id=[x,y,z].map(p=>Math.round(p/step)).join('/')
   const g=groups.get(id)??[0,0,0,0]
   g[0]+=x;g[1]+=y;g[2]+=z;g[3]++
   groups.set(id,g)
  }
 }
 return [...groups.values()].filter(g=>g[3]>=7).map(([x,y,z,n])=>[x/n,y/n,z/n])
}

export function roomAir(scene,entry){
 const {key,meshes,material:{uniforms},origin,half}=entry
 const pts=wicks(meshes,key).flatMap(p=>[...p,key==='stairs'?1.74:1])
 // Volume samples are fixed in room space. Only lit airborne particles
 // scatter light. The scale and drift are independent of camera motion.
 const rand=i=>(i*.61803398875)%1
 const count=key==='stairs'?4100:1650
 for(let i=1;i<=count;i++){
  pts.push(origin[0]+(rand(i)*2-1)*half[0],origin[1]+(entry.centerY??half[1])+(rand(i*181)*2-1)*half[1],
   origin[2]+(rand(i*31)*2-1)*half[2],0)
 }
 const geo=new T.BufferGeometry()
 const data=new T.InterleavedBuffer(new Float32Array(pts),4)
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geo.setAttribute('power',new T.InterleavedBufferAttribute(data,1,3))
 const glow=new T.Points(geo,new T.ShaderMaterial({uniforms,
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
  ${windowBeam}
  attribute float power;
  uniform float flicker,bakeMix,roomId,night;
  varying vec4 light;
  void main(){
   vec3 p=position;
   float t=flicker,phase=dot(p,vec3(8.75,1.37,6.949));
   if(power<.1)p+=vec3(.39*sin(.41*t+phase),.59*sin(.32*t+phase*2.),.51*cos(.24*t+phase));
   vec4 eye=modelViewMatrix*vec4(p,1.);
   float d=length(eye.xyz);
   if(power>.1)eye.xyz*=1.-min(.4,.28/d)*power;
   gl_Position=projectionMatrix*eye;
   if(power>.1){
    float flick=.92+.052*sin(phase+7.3*t)+.06*sin(phase*3.+13.2*t);
    light=vec4(1.,.38,.066,.64*flick);
    gl_PointSize=clamp(2260.*power*flick/max(.1,d),4.,206.);
   }else{
    float beam=lancet(p,roomId,.14);
    float visibility=smoothstep(1.5,5.,d)*(1.-smoothstep(17.,37.,d));
    float flash=.52+.35*sin(t*1.42+phase);
    light=vec4(1.,.862,.58,flash*beam*visibility*(1.-night)*.79);
    gl_PointSize=clamp(23./max(.1,d),1.3,3.4);
   }
   light.a*=bakeMix;
  }`,
  fragmentShader:`
   varying vec4 light;
   void main(){
    float r=length(gl_PointCoord-.5);
    float glow=light.g>.6?1.-smoothstep(.08,.5,r):exp(-9.2*r)+.82*exp(-43.*r);
    gl_FragColor=vec4(light.rgb,light.a*glow);
   }`
 }))
 glow.name=entry.title+' · candlelight and dust'
 glow.visible=false
 glow.renderOrder=10
 scene.add(glow)
 return glow
}

import {mistVolume,scatterGLSL} from './atmosphere.js'
import * as T from 'three'

// Horizon sampling and edge-preserving resolve. Depth distances are in plan units.
const vtx=`varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const head=`
 varying vec2 v;
 uniform sampler2D beauty,depthMap,aoMap,lightsMap;
 uniform vec2 size;
 uniform vec2 nearFar;
 uniform float fov,night,dusk;
 float depth(vec2 u){
   float d=texture2D(depthMap,u).x;
   return nearFar.x*nearFar.y/(nearFar.y-(nearFar.y-nearFar.x)*d);
 }
 vec3 point(vec2 u){
  return vec3((u*2.-1.)*vec2(size.x/size.y,1.)/fov,-1.)*depth(u);
 }
 float interleaved(vec2 p){return fract(52.982*fract(.06711056*p.x+.00583715*p.y));}
`
const ao=head+`
void main(){
 vec2 texel=1./size;
 vec2 uv=(floor(v*size)+.5)*texel;
 vec3 p=point(uv);
 if(p.z < -3100.){gl_FragColor=vec4(1.);return;}
 vec3 a=point(uv+vec2(texel.x,0.))-p,b=p-point(uv-vec2(texel.x,0.));
 vec3 c=point(uv+vec2(0.,texel.y))-p,d=p-point(uv-vec2(0.,texel.y));
 vec3 norm=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float spin=interleaved(gl_FragCoord.xy)*6.283;
 float rad=clamp(.5*fov*size.y*38./(-p.z),17.,130.);
 float fall=clamp(-p.z*.055,9.,85.);
 // At portrait distance, sample local creases rather than distant geometry
 // across the silhouette. A castle-sized kernel stipples moving faces.
 float close=1.-smoothstep(3.5,9.,-p.z);
 rad=mix(rad,34.,close);
 fall=mix(fall,.22,close);
 float occ=0.;
 vec2 dir=vec2(cos(spin),sin(spin));
 for(int j=0;j<22;j++){
  float t=(float(j)+.71)/22.;
  vec2 offset=round(dir*(1.26+rad*t*t));
  vec3 delta=point(uv+offset*texel)-p;
  float len=length(delta);
  float cosine=dot(norm,delta)/max(.001,len);
  float o=max(0.,cosine-.081)*max(0.,1.-len/fall);
  occ+=o;
  dir=mat2(-.737369,.67549,-.67549,-.737369)*dir;
 }
 float vis=clamp(exp(-occ*mix(.12,.029,close)),.33,1.);
 gl_FragColor=vec4(vis,0.,0.,1.);
}
`
const extract=head+`
void main(){
 vec3 c=vec3(0.);
 for(int i=0;i<4;i++){
  vec3 s=texture2D(beauty,v+(vec2(i%2,i/2)-.5)*1.6/size).rgb;
  float shine=smoothstep(.52,.98,s.r)*max(0.,s.r-s.b)*1.9;
  c+=s*(shine+.13*smoothstep(.62,1.,dot(s,vec3(.3,.6,.1))))*.25;
 }
 gl_FragColor=vec4(c,1.);
}
`
const grade=head+scatterGLSL+`
uniform bool animateLake;
uniform float motion;
uniform sampler2D waves;
void main(){
 float z=depth(v);
 vec4 surface=texture2D(beauty,v);
 vec3 c=surface.rgb;
 vec2 delta=vec2(.768)/size;
 vec3 subpx=.25*(texture2D(beauty,v+delta).rgb+texture2D(beauty,v-delta).rgb+texture2D(beauty,v+vec2(delta.x,-delta.y)).rgb+texture2D(beauty,v+vec2(-delta.x,delta.y)).rgb);
 if(motion>.5){
  // Blend across hard silhouettes without smearing the grain inside a wall.
  vec3 diff=abs(c-subpx);
  float edge=smoothstep(.041,.194,max(max(diff.r,diff.g),diff.b));
  c+=clamp((c-subpx)*.223,vec3(-.021),vec3(.021))*(1.-edge);
  c=mix(c,subpx,edge*.34);
 }
 else{
  float edge=1.-smoothstep(.003,.063,fwidth(z)/max(4.,z));
  c+=clamp((c-subpx)*.32,vec3(-.028),vec3(.028))*edge;
 }
 // The water writes zero to alpha. MSAA resolves the coverage of slivers
 // between the pilings. Keep the static samples at the dry side of the edge.
 if(animateLake&&surface.a<.995){
  c=mix(c,texture2D(waves,v).rgb,smoothstep(.18,.99,1.-surface.a));
 }
 if(z<3100.){
  float wsum=0.,sum=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 u=v+vec2(i,j)*1.53/size;
   float w=1./(1.+abs(depth(u)-z)*49./max(13.,z));
   sum+=texture2D(aoMap,u).x*w;wsum+=w;
  }
  float f=mix(sum/wsum,1.,smoothstep(1600.,3100.,z));
  c*=mix(vec3(f*f,f*f,f),vec3(1.),.24);
 }
 c=inscatter(c,z);
 vec3 glow=vec3(0.);
 for(int j=1;j<6;j++)glow+=textureLod(lightsMap,v,float(j)).rgb;
 c+=glow*(.181+night*.287)*mix(.32,1.,smoothstep(23.,161.,z));
 c=max(vec3(0.),c-vec3(.031,.027,.017)*(1.-night*.82));
 c=pow(c,vec3(.974,1.,1.008))*vec3(1.114,1.099,1.068);
 c=mix(c,vec3(1.)-exp(-c*1.62),smoothstep(.66,1.32,max(c.r,max(c.g,c.b)))*.65);
 vec3 x=clamp(c,0.,1.);
 c+=(x-.442)*x*(1.-x)*(.247-.18*night);
 float value=dot(c,vec3(.259,.636,.105));
 c=mix(vec3(value),c,1.052-.061*night);
 c+=vec3(.002,.009,.016)*(1.-smoothstep(.065,.41,value))*(1.-.52*night);
 float fall=pow(dot(v-.5,v-.5)*1.77,1.39);
 c*=1.-.259*fall;
 c+=(interleaved(gl_FragCoord.xy)-.5)*.009;
 gl_FragColor=vec4(c,1.);
}
`
export function finishPass(renderer,camera,scene,lighting,fire,quick=false){
 const plane=new T.Mesh(new T.PlaneGeometry(2,2))
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const main=new T.WebGLRenderTarget(2,2,{samples:quick?0:4,depthTexture:new T.DepthTexture(2,2),minFilter:T.LinearFilter})
 const ambient=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 const bright=new T.WebGLRenderTarget(2,2,{minFilter:T.LinearMipMapLinearFilter,generateMipmaps:true,depthBuffer:false})
 const uniforms={...lighting.uniforms,beauty:{value:main.texture},depthMap:{value:main.depthTexture},aoMap:{value:ambient.texture},lightsMap:{value:bright.texture},size:{value:new T.Vector2()},nearFar:{value:new T.Vector2()},fov:{value:0}}
 const waveTarget=new T.WebGLRenderTarget(2,2,{depthBuffer:false,minFilter:T.LinearFilter})
 uniforms.waves={value:waveTarget.texture};uniforms.animateLake={value:false}
 const make=fragmentShader=>new T.ShaderMaterial({uniforms,vertexShader:vtx,fragmentShader,depthTest:false,depthWrite:false})
 const atmosphere=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 uniforms.airMap={value:atmosphere.texture};uniforms.airGain={value:1}
 uniforms.eyeToWorld={value:camera.matrixWorld}
 const air=make('#define STEPS '+(quick?10:32)+'\n'+head+mistVolume)
 const ssao=make(ao),bloom=make(extract),color=make(grade)
 const pass=(target,material)=>{
  renderer.setRenderTarget(target);plane.material=material;renderer.render(plane,cam)
 }
 // The Fast setting can upscale a smaller image during motion. The same
 // target also caches a full-resolution background for the fire pass.
 const smaller=new T.WebGLRenderTarget(2,2,{minFilter:T.LinearFilter,depthBuffer:false})
 uniforms.resolved={value:smaller.texture}
 const present=make('varying vec2 v; uniform sampler2D resolved; void main(){gl_FragColor=texture2D(resolved,v);}')
 // Sections use the same moving camera as the full model. Dissolve only
 // their visibility so the building's edges stay registered throughout.
 const outside=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 uniforms.outside={value:outside.texture}
 uniforms.reveal={value:1}
 const combine=make(`varying vec2 v;
  uniform sampler2D outside,resolved;
  uniform float reveal;
  void main(){gl_FragColor=mix(texture2D(outside,v),texture2D(resolved,v),reveal);}`)
 const pixel=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const packed=new Uint8Array(4)
 uniforms.pointer={value:new T.Vector2()}
 const sampleDepth=make(head+`
  uniform vec2 pointer;
  void main(){
   float d=floor(clamp(depth(pointer)*256.,0.,16777215.));
   gl_FragColor=vec4(mod(d,256.),mod(floor(d/256.),256.),floor(d/65536.),255.)/255.;
  }
 `)
 function depthAt(cursor){
  uniforms.pointer.value.copy(cursor)
  pass(pixel,sampleDepth)
  renderer.readRenderTargetPixels(pixel,0,0,1,1,packed)
  renderer.setRenderTarget(null)
  return (packed[0]+256*packed[1]+65536*packed[2])/256
 }
 function lake(surface,withFire){
  if(!surface){
   pass(null,present)
   if(withFire)fire.draw(main.depthTexture)
   return
  }
  const v=uniforms.size.value
  const scale=Math.min(1,Math.sqrt(3300000/(v.x*v.y)))
  waveTarget.setSize(Math.ceil(v.x*scale),Math.ceil(v.y*scale))
  renderer.setRenderTarget(waveTarget)
  renderer.render(surface,camera)
  uniforms.animateLake.value=true
  pass(null,color)
  uniforms.animateLake.value=false
  if(withFire)fire.draw(main.depthTexture)
 }
 return {depthAt,lake,get resolution(){return [main.width,main.height]},draw(reveal=1,fast=false,budget=1060000){
  const v=renderer.getDrawingBufferSize(uniforms.size.value)
  const reduce=quick&&fast
  const limit=reduce?budget:6800000
  const ratio=Math.min(Math.sqrt(limit/(v.x*v.y)),reduce?1:Math.max(1,1.55/renderer.getPixelRatio()))
  v.multiplyScalar(ratio).floor()
  uniforms.nearFar.value.set(camera.near,camera.far);uniforms.fov.value=camera.projectionMatrix.elements[5]
  const scale=quick?(reduce?.5:.32):.8
  main.setSize(v.x,v.y);ambient.setSize(Math.ceil(v.x*scale),Math.ceil(v.y*scale));bright.setSize(Math.ceil(v.x/3),Math.ceil(v.y/3))
  renderer.setRenderTarget(main);renderer.render(scene,camera)
  pass(ambient,ssao);pass(bright,bloom)
  uniforms.airGain.value=uniforms.section.value.x>0||camera.layers.mask===2?0:1
  if(uniforms.airGain.value){
   const coverage=quick?(reduce?.169:.118):.265
   atmosphere.setSize(Math.ceil(v.x*coverage),Math.ceil(v.y*coverage))
   pass(atmosphere,air)
  }
  if(reveal===0){
   outside.setSize(v.x,v.y);pass(outside,color)
  }else if(reveal<1){
   uniforms.reveal.value=reveal
   smaller.setSize(v.x,v.y);pass(smaller,color);pass(null,combine)
  }else if(reduce&&ratio<.89){
   smaller.setSize(v.x,v.y);pass(smaller,color);pass(null,present)
  }else if(!quick&&fire.active){
   const display=renderer.getDrawingBufferSize(new T.Vector2())
   smaller.setSize(display.x,display.y);pass(smaller,color);pass(null,present)
  }else pass(null,color)
  fire.draw(main.depthTexture)
 }}
}

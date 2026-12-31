import {lite} from './quality.js'
import * as T from 'three'
import {bakeShore} from './shore.js'

// Two independent, seamless fields of wave slopes packed into RG and BA.
// Integer Fourier modes give each crest a wavelength, phase and direction.
// Build once on the CPU, then let anisotropic mipmapping attenuate subpixel
// waves at grazing angles instead of aliasing them into the distant shore.
function windTexture(){
 const size=256,pixels=new Uint8Array(size*size*4)
 let seed=983
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const offset of [0,2]){
  const dx=new Float32Array(size*size),dz=new Float32Array(size*size)
  for(let i=0;i<32;i++){
   const kx=5+Math.floor(random()*19),kz=Math.round((random()+random()-1)*kx*1.11)
   const angle=Math.PI*2/size,phase=random()*Math.PI*2
   const c=Math.cos(kx*angle),s=Math.sin(kx*angle),a=(.62+random()*.74)/Math.hypot(kx,kz)
   for(let j=0,p=0;j<size;j++){
    let x=Math.cos(j*kz*angle+phase),y=Math.sin(j*kz*angle+phase)
    for(let k=0;k<size;k++,p++){
     dx[p]+=x*a*kx;dz[p]+=x*a*kz
     const next=c*x-s*y;y=c*y+s*x;x=next
    }
   }
  }
  for(let i=0;i<dx.length;i++){
   pixels[4*i+offset]=Math.min(255,Math.max(0,128+dx[i]*11))
   pixels[4*i+offset+1]=Math.min(255,Math.max(0,128+dz[i]*11))
  }
 }
 const tex=new T.DataTexture(pixels,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=2
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

const lakeShader=/*glsl*/`
 varying vec3 pos;
 uniform sampler2D reflection,windMap,coast,slip;
 uniform highp sampler2D mirrorDepth;
 uniform mat4 mirror;
 uniform vec4 coastMap,slipMap;
 uniform vec2 invRange;
 uniform float lakeTime;
 uniform bool distant;

 // Slopes are fixed to survey coordinates, so camera motion never drags
 // the wave texture across the water. Long waves outrun short wavelets.
 vec2 slopes(vec2 p,float shelter){
  mat2 wind=mat2(.60,.80,-.80,.60);
  vec2 u=p*wind;
  float t=lakeTime;
  float gust=noise((u-vec2(t*1.7,0.))/vec2(76.,118.));
  vec2 roll=texture2D(windMap,(u-vec2(4.91,.48)*t)/229.).rg-.5;
  vec2 chop=texture2D(windMap,(u-vec2(3.13,-.31)*t+roll*1.52)/104.).ba-.5;
  vec2 ripple=texture2D(windMap,(u-vec2(1.79,.34)*t+roll*1.44)/39.7).rg-.5;
  vec2 fine=texture2D(windMap,(u-vec2(1.02,-.24)*t+chop*.46)/13.75).ba-.5;
  vec2 crosswind=texture2D(windMap,(u.yx-vec2(-.63,.22)*t+ripple*.11)/5.1).gr-.5;
  vec2 slope=roll*.060+chop*.095+ripple*.103+fine*.093+crosswind*.048;
  return wind*slope*(.62+.72*gust)*shelter;
 }

 vec3 reflected(vec3 V,vec3 R,float dist){
  vec4 q=mirror*vec4(pos,1.);
  vec2 uv=q.xy/q.w*.5+.5;
  // Recover the fraction of the ray beyond the lake from the mirror's
  // depth buffer. Reflections stay pinned to piers and hulls at contact.
  float depth=texture2D(mirrorDepth,uv).r;
  float beyond=sat(1.-q.w*mix(invRange.x,invRange.y,depth));
  // Near-horizontal rays are occluded by intervening wavelets. Preserve
  // the vertical structure of reflections across the wide lake, especially
  // the narrow rhythm of the viaduct piers.
  vec3 delta=(R-vec3(-V.x,V.y,-V.z))*.62;
  vec2 side=vec2(V.z,-V.x);
  delta.xz-=side*dot(delta.xz,side)*.68;
  delta.y=max(delta.y,-.68*V.y);
  vec4 bent=q+mirror*vec4(delta*(dist*beyond),0.);
  vec2 sampleUV=clamp(bent.xy/bent.w*.5+.5,.002,.998);
  vec2 spread=vec2(.00041,.0031)*beyond;
  vec3 ref=texture2D(reflection,sampleUV).rgb*.54;
  ref+=(texture2D(reflection,sampleUV+spread).rgb+texture2D(reflection,sampleUV-spread).rgb)*.23;
  ref*=1.+(.29+.72*night)*smoothstep(.08,.42,ref.r-ref.b);
  return ref;
 }

 void main(){
  vec3 V=normalize(cameraPosition-pos);
  float dist=length(cameraPosition-pos);
  vec2 p=pos.xz;
  vec2 uv=(p-coastMap.xy)*coastMap.z,uv2=(p-slipMap.xy)*slipMap.z;
  vec2 terrain=texture2D(coast,uv).rg*vec2(coastMap.w,20.);
  vec2 landing=texture2D(slip,uv2).rg*vec2(slipMap.w,20.);
  float quay=1.-smoothstep(.39,.5,max(abs(uv2.x-.5),abs(uv2.y-.5)));
  vec2 bed=mix(terrain,landing,quay);
  float edge=bed.x,depth=bed.y;
  float shelter=.5+.5*smoothstep(.2,mix(14.,5.8,quay),edge);
  vec2 slope=slopes(p,shelter);
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  vec3 R=reflect(-V,N);
  vec3 ref=distant?sky(R)*vec3(.59,.67,.73):reflected(V,R,dist);
  float direct=motion>.5?sunVisibility(pos):shadow(pos,N);
  float cosV=sat(dot(V,N));
  float fres=.199+.735*pow(1.-cosV,2.88);
  float current=noise(p*.18+slope*1.7);
  float transmittance=exp(-depth*(.17+.091*(1.-cosV)));
  vec3 deep=mix(vec3(.042,.146,.196),vec3(.032,.076,.124),night);
  vec3 shallow=mix(vec3(.193,.338,.307),vec3(.047,.123,.157),night);
  vec3 body=mix(deep,shallow*(.70+.48*current),transmittance);
  body*=.67+.39*direct+.65*slope.y;
  vec3 color=mix(body,ref*vec3(.91,.986,1.01),fres);

  // Broken, shallow run-up where the water meets scree. Calm water in
  // the covered slip stays dark, with only a trace of a moving contact.
  float grains=noise(p*2.83+slope*3.);
  float lap=.44+.29*sin(edge*3.3+lakeTime*1.86+current*8.)+.23*grains;
  float wash=(1.-smoothstep(.07,1.95,edge))*smoothstep(.29,.85,lap);
  color*=.78+.22*smoothstep(.0,1.73,edge);
  color+=vec3(.20,.234,.225)*wash*(1.-.7*quay)*(.42+.58*direct)*(1.-night*.72);

  // The mirror supplies broad sky colour. Add the small, high-radiance
  // source on the facets that actually face the sun or the moon.
  vec3 source=normalize(mix(sun,normalize(vec3(-.918,.145,-.515)),night));
  float shine=sat(dot(R,source));
  vec3 light=mix(vec3(1.,.755,.431),vec3(.48,.69,1.),night);
  float sourceVisibility=mix(direct,smoothstep(.17,.32,ref.b),night);
  color+=light*(pow(shine,425.)*.31+pow(shine,2950.)*.85)*sourceVisibility;
  // Opaque pass. Alpha=0 marks visible water for the idle coverage mask.
  gl_FragColor=vec4(mix(color,mist(color,pos),.59),0.);
 }`

export function createLake(scene,renderer,lights,level,shared){
 const cam=new T.PerspectiveCamera()
 const target=()=>new T.WebGLRenderTarget(2,2,{minFilter:T.LinearFilter,depthTexture:new T.DepthTexture(2,2)})
 const idleRT=target(),orbitRT=target()
 const uniforms={...lights.uniforms,...bakeShore(scene,level),distant:{value:false},lakeTime:{value:0},windMap:{value:windTexture()},
  reflection:{value:idleRT.texture},mirrorDepth:{value:idleRT.depthTexture},mirror:{value:new T.Matrix4()},
  invRange:{value:new T.Vector2()}}
 const surface=new T.Mesh(new T.PlaneGeometry(23000,23000),new T.ShaderMaterial({
  uniforms,
  vertexShader:`varying vec3 pos;void main(){
   pos=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
  }`,
  fragmentShader:shared+lakeShader
 }))
 surface.rotation.x=-Math.PI/2;surface.position.set(763,level,540);surface.renderOrder=2
 scene.add(surface)
 const vec=new T.Vector3(),lastEye=new T.Vector3(),lastDirection=new T.Quaternion()
 const lastProjection=new T.Matrix4(),lastSun=new T.Vector3(),lastPassage=new T.Vector3()
 let skipped=2,lastFov=0,lastLight=-1,lastRatio=0,lastTarget=null,lastLayer=-1
 function setTime(seconds){uniforms.lakeTime.value=seconds}
 function prepare(camera,moving,distant=false,quality=0){
  uniforms.distant.value=distant
  const view=camera.getWorldDirection(vec)
  if(view.y>Math.sin(camera.fov*Math.PI/360)+.03||camera.position.y<level){surface.visible=false;return}
  surface.visible=true
  if(distant)return
  const rt=moving?orbitRT:idleRT
  const ratio=camera.aspect
  const max=Math.min(moving?(lite?512:690)*[1,.81,.65][quality]:1720,Math.max(innerWidth,innerHeight)*1.12)
  const width=Math.max(2,Math.round(Math.min(1,ratio)*max)),height=Math.max(2,Math.round(Math.min(1,1/ratio)*max))
  // Wave time affects only the final shading. Keep the high-resolution
  // mirror until the eye, projection, scene state or light actually changes.
  const light=uniforms.dusk.value+uniforms.night.value
  if(lastTarget===rt&&width===rt.width&&height===rt.height&&lastLight===light&&
     lastSun.equals(uniforms.sun.value)&&lastLayer===camera.layers.mask&&lastPassage.equals(uniforms.passage.value)){
   if(!moving&&lastProjection.equals(camera.projectionMatrix)&&lastDirection.angleTo(camera.quaternion)<1e-6&&lastEye.distanceToSquared(camera.position)<1e-10)return
   if(moving&&skipped<2+quality&&ratio===lastRatio&&Math.abs(lastFov-camera.fov)<2.6&&
      lastDirection.angleTo(camera.quaternion)<.066&&lastEye.distanceTo(camera.position)<(camera.position.y-level+210)*.094){
    skipped++;return
   }
  }
  rt.setSize(width,height)
  uniforms.reflection.value=rt.texture;uniforms.mirrorDepth.value=rt.depthTexture
  lastEye.copy(camera.position);lastDirection.copy(camera.quaternion);lastProjection.copy(camera.projectionMatrix)
  lastSun.copy(uniforms.sun.value);lastPassage.copy(uniforms.passage.value)
  skipped=moving?0:2;lastFov=camera.fov;lastLight=light;lastRatio=ratio;lastTarget=rt;lastLayer=camera.layers.mask
  cam.copy(camera)
  cam.layers.disable(5) // camera-space broom and gauntlets
  cam.zoom*=moving?.85:.93;cam.updateProjectionMatrix()
  cam.position.y=2*level-camera.position.y
  camera.getWorldDirection(vec);vec.y*=-1
  cam.up.set(0,1,0).applyQuaternion(camera.quaternion);cam.up.y*=-1
  cam.lookAt(vec.add(cam.position));cam.updateMatrixWorld()
  uniforms.mirror.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  uniforms.invRange.value.set(1/cam.near,1/cam.far)
  surface.visible=false;lights.uniforms.under.value=level
  renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(null)
  lights.uniforms.under.value=-9999;surface.visible=true
 }
 return {prepare,surface,setTime}
}

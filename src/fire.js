import * as T from 'three'
import {braziers} from './lanterns.js'

// Render only the small volumes over the iron bowls. The fire is integrated
// up to the depth of the scene, so a prong, arch or mullion can hide part of
// a flame. The original solid tongues are retained on the model for export.
function turbulence(){
 const width=36,data=new Uint8Array(width**3*4)
 let s=3779
 for(let i=0;i<data.length;i++)data[i]=(s=Math.imul(s,1664525)+1013904223>>>0)>>>24
 const tex=new T.Data3DTexture(data,width,width,width)
 tex.format=T.RGBAFormat
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}

const vertex=/*glsl*/`
varying vec3 centre,outer;
varying float radius;
void main(){
 centre=instanceMatrix[3].xyz;
 radius=instanceMatrix[0].x;
 outer=centre+(position*vec3(3.16,3.21,3.16)+vec3(0.,1.37,0.))*radius;
 gl_Position=projectionMatrix*viewMatrix*vec4(outer,1.);
 if(distance(centre,cameraPosition)>265.)gl_Position=vec4(2.,2.,2.,1.);
}
`
const fragment=/*glsl*/`
uniform sampler2D sceneDepth;
uniform highp sampler3D flow;
uniform vec2 screen,clipZ;
uniform float clockTime,dusk,night,motion;
varying vec3 centre,outer;
varying float radius;
float sat(float x){return clamp(x,0.,1.);}
float rand(vec2 p){return fract(52.982*fract(.06711056*p.x+.00583715*p.y));}
void main(){
 vec3 origin=(cameraPosition-centre)/radius;
 vec3 ray=normalize(outer-cameraPosition);
 vec3 inv=1./(ray+vec3(1.e-7));
 vec3 a=(vec3(-1.58,-.235,-1.58)-origin)*inv;
 vec3 b=(vec3(1.58,2.975,1.58)-origin)*inv;
 vec3 nearT=min(a,b),farT=max(a,b);
 float begin=max(0.,max(max(nearT.x,nearT.y),nearT.z));
 float end=min(min(farT.x,farT.y),farT.z);
 float depth=texture2D(sceneDepth,gl_FragCoord.xy/screen).x;
 float z=clipZ.x*clipZ.y/(clipZ.y-(clipZ.y-clipZ.x)*depth);
 float cosine=-(viewMatrix*vec4(ray,0.)).z;
 end=min(end,z/(radius*max(.001,cosine)));
 if(end<=begin)discard;
 float seed=fract(dot(centre.xz,vec2(.6713,.4139)));
 float t=clockTime*(.97+.166*seed)+seed*164.;
 float sway=sin(.75*t)*.058+sin(2.91*t)*.032;
 float energy=0.,halo=0.,heart=0.;
 float distanceToEye=length(origin);
 int steps=(motion>.5||distanceToEye>105.)?8:distanceToEye>48.?15:26;
 bool fireplace=abs(centre.x-628.3)<.2&&abs(centre.z-747.)<2.;
 if(fireplace)steps=distanceToEye<25.?26:13;
 float delta=(end-begin)/float(steps);
 float start=begin+delta*(.28+.44*rand(gl_FragCoord.xy));
 for(int i=0;i<26;i++){
  if(i>=steps)break;
  vec3 p=origin+(start+float(i)*delta)*ray;
  float y=p.y;
  p.x-=y*(.102+sway);
  p.z-=y*.037;
  float radial=length(p.xz);
  halo+=max(0.,exp(-2.4*dot(p.xz,p.xz)-1.39*abs(y-.43))-.016)*delta;
  if(y<-.065||radial>1.241||y>2.69)continue;
  vec3 q=vec3(p.x*2.85,y*1.47-3.62*t,p.z*2.85);
  vec3 wind=texture(flow,q/36.).xyz-.5;
  vec3 f=vec3(p.x*4.13,y*1.88-t*5.08,p.z*4.13)+.86*wind;
  vec3 plume=texture(flow,f/36.).rgb-.5;
  float flick=texture(flow,(2.19*f+wind*.87)/36.).a-.5;
  float r=length(p.xz+(wind.xy*.575+plume.xy*.216)*(.53+.54*y));
  float heat=.78-.397*y-r+.731*plume.z+.51*wind.z+.327*flick;
  if(fireplace){
   float tongues=texture(flow,(f*1.75+vec3(0.,t*1.8,0.))/36.).g;
   heat+=.34*(tongues-.42)+.096*y;
  }
  float fuel=smoothstep(-.087,.235,heat)*smoothstep(-.065,.096,y)*(1.-smoothstep(.65,.985,radial));
  energy+=fuel*delta*(1.13+.58*plume.z);
  heart+=delta*fuel*max(0.,heat+.13-.239*y);
 }
 if(energy+halo<.002)discard;
 // A hot thin flame transmits the background. Where several tongues cross,
 // the bright amber core becomes nearly opaque.
 float aFire=1.-exp(-energy*4.07);
 vec3 c=vec3(1.226,.123,.014)*(1.-exp(-energy*5.1));
 c+=vec3(.116,.756,.166)*(1.-exp(-energy*2.66));
 c+=vec3(.018,.152,.598)*(1.-exp(-heart*2.24));
 c+=vec3(.232,.077,.013)*halo*(.86+.24*dusk);
 float air=1.-smoothstep(27.,265.,distanceToEye)*.21;
 c*=air*(.845+.17*dusk+.076*night);
 gl_FragColor=vec4(c,aFire*.925);
}
`

export function flamePass(renderer,camera,lights){
 const uniforms={...lights.uniforms,flow:{value:turbulence()},clockTime:{value:0},
  sceneDepth:{value:null},screen:{value:new T.Vector2()},clipZ:{value:new T.Vector2()}}
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
  transparent:true,premultipliedAlpha:true,side:T.BackSide,depthTest:false,depthWrite:false})
 // The common-room grate has three adjacent seats of combustion. Reuse
 // the volume pass so the iron bars occlude individual moving flames.
 const hearth=[[628.28,70.16,745.67,1.12],[628.32,70.13,747,1.56],[628.25,70.12,748.34,1.21]]
 const sources=[...braziers,...hearth]
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,sources.length)
 const matrix=new T.Matrix4(),view=new T.Matrix4(),frustum=new T.Frustum()
 const sites=sources.map(([x,y,z,r],i)=>{
  matrix.makeScale(r,r,r).setPosition(x,y,z)
  mesh.setMatrixAt(i,matrix)
  return new T.Sphere(new T.Vector3(x,y+r,z),r*2.25)
 })
 mesh.frustumCulled=false
 function prepare(allowed){
  view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(view)
  lights.uniforms.liveFire.value=!!allowed&&sites.some(s=>camera.position.distanceToSquared(s.center)<268*268&&frustum.intersectsSphere(s))
 }
 function draw(depthTexture){
  if(!lights.uniforms.liveFire.value)return
  renderer.getDrawingBufferSize(uniforms.screen.value)
  uniforms.clipZ.value.set(camera.near,camera.far)
  uniforms.sceneDepth.value=depthTexture
  const auto=renderer.autoClear
  renderer.autoClear=false
  try{renderer.render(mesh,camera)}finally{renderer.autoClear=auto}
 }
 return {mesh,prepare,draw,setTime(t){uniforms.clockTime.value=t},get active(){return lights.uniforms.liveFire.value}}
}

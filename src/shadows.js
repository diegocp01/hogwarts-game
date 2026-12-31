import {lite} from './quality.js'
import * as T from 'three'

export const exteriorLayer=4

// Three nested orthographic views of the same sun. They remain anchored in
// plan space during a move, so a roof edge never chases the moving camera.
// Large inset: campus, lower right: landscape, upper right: entrance details.
export const shadowGLSL=/*glsl*/`
uniform mat4 sunView;
uniform vec2 shadowPixel,smallCentre;
uniform highp sampler2DShadow depthSun;
float sunVisibility(vec3 p){
 vec3 q=(sunView*vec4(p,1.)).xyz;
 if(max(abs(q.x),abs(q.y))>1336.)return 1.;
 return texture(depthSun,vec3(vec2(.833333,.25)+q.xy*vec2(1./3.,.5)/2680.,(-q.z-10.4)/3790.));
}
float shadow(vec3 p,vec3 norm){
 vec3 sn=mat3(sunView)*norm;
 vec3 v=(sunView*vec4(p,1.)).xyz;
 vec2 d=abs(v.xy-smallCentre);
 vec2 coord;
 float footprint;
 if(max(d.x,d.y)<144.){
  coord=vec2(.83333333,.75)+(v.xy-smallCentre)*vec2(1./3.,.5)/292.;
  footprint=584.*shadowPixel.y;
 }else if(max(abs(v.x),abs(v.y))<553.){
  coord=vec2(.33333333,.5)+v.xy*vec2(2./3.,1.)/1116.;
  footprint=1116.*shadowPixel.y;
 }else{
  float dist=max(abs(v.x),abs(v.y));
  if(dist>1329.)return 1.;
  coord=vec2(.83333333,.25)+v.xy*vec2(1./3.,.5)/2680.;
  footprint=5360.*shadowPixel.y;
 }
 float slope=max(sn.z,.18);
 vec2 tilt=sn.xy/slope;
 // Receiver-plane bias follows the actual wall slope across the filter.
 // This preserves the contact line under trim less than a texel deep.
 float z=(-v.z-10.-footprint*(.25+.4/slope))/3790.;
 vec2 dz=tilt*(footprint/3790.);
 vec3 l=vec3(coord,z);
 if(motion>.5){
  vec3 dx=vec3(shadowPixel.x*.73,0.,dz.x*.73);
  vec3 dy=vec3(0.,shadowPixel.y*.73,dz.y*.73);
  return .25*(texture(depthSun,l+dx)+texture(depthSun,l-dx)+texture(depthSun,l+dy)+texture(depthSun,l-dy));
 }
 // Resolve the wider penumbra only for cast shadows several metres away.
 float spread=1.28+.99*(1.-texture(depthSun,l-vec3(0.,0.,.0039)));
 float shade=0.;
 vec2 axis=vec2(.945,.327);
 for(int i=0;i<8;i++){
  vec2 q=axis*sqrt((float(i)+.5)*.125)*spread;
  shade+=texture(depthSun,l+vec3(q*shadowPixel,dot(q,dz)));
  axis=mat2(-.737369,.67549,-.67549,-.737369)*axis;
 }
 return shade*.125;
}
`

export function shadowAtlas(scene,renderer,uniforms,glass){
 const limit=Math.min(renderer.capabilities.maxTextureSize,renderer.getContext().getParameter(renderer.getContext().MAX_RENDERBUFFER_SIZE))
 // Keep the depth and colour atlas under 32 MiB on touch hardware.
 const size=Math.min(lite?2048:4096,2*Math.floor(limit/3))
 const camera=new T.OrthographicCamera(-1,1,1,-1,10,3800)
 camera.layers.enable(exteriorLayer)
 const focus=new T.Vector3(808,52,573)
 const detail=new T.Vector3(923,44,749),anchor=new T.Vector3()
 const depth=new T.DepthTexture(size*1.5,size,T.UnsignedIntType)
 depth.compareFunction=T.LessEqualCompare;depth.minFilter=depth.magFilter=T.LinearFilter
 const atlas=new T.WebGLRenderTarget(size*1.5,size,{depthTexture:depth,format:T.RedFormat,generateMipmaps:false})
 atlas.scissorTest=true
 const solid=new T.ShaderMaterial({
  side:T.DoubleSide,colorWrite:false,uniforms:{boughs:{value:null}},
  vertexShader:`varying vec2 uvLeaf;
   void main(){
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
     uvLeaf=uv;p=instanceMatrix*p;
    #else
     uvLeaf=vec2(-1.);
    #endif
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`uniform sampler2D boughs;varying vec2 uvLeaf;
   void main(){
    if(uvLeaf.x>=0.&&texture2D(boughs,uvLeaf).a<.31)discard;
    gl_FragColor=vec4(1.);
   }`
 })
 Object.assign(uniforms,{sunView:{value:new T.Matrix4()},shadowPixel:{value:new T.Vector2(1/(1.5*size),1/size)},depthSun:{value:depth},smallCentre:{value:new T.Vector2()}})
 function tile(x,y,width,span,cx=0,cy=0){
  const half=span*.5
  camera.left=cx-half;camera.right=cx+half;camera.bottom=cy-half;camera.top=cy+half
  camera.updateProjectionMatrix()
  atlas.scissor.set(x,y,width,width);atlas.viewport.copy(atlas.scissor)
  renderer.setRenderTarget(atlas);renderer.render(scene,camera)
 }
 return function bake(){
  camera.position.copy(focus).addScaledVector(uniforms.sun.value,1800)
  camera.lookAt(focus);camera.updateMatrixWorld()
  uniforms.sunView.value.copy(camera.matrixWorldInverse)
  anchor.copy(detail).applyMatrix4(camera.matrixWorldInverse)
  uniforms.smallCentre.value.set(anchor.x,anchor.y)
  solid.uniforms.boughs.value=scene.children.find(o=>o.userData.forest)?.material.uniforms.needles.value??null
  const hide=scene.children.filter(o=>o.visible&&(o.material===glass||(!o.userData.category&&!o.userData.forest)))
  const previous=renderer.getRenderTarget(),material=scene.overrideMaterial
  try{
   for(const o of hide)o.visible=false
   scene.overrideMaterial=solid
   tile(0,0,size,1116)
   tile(size,0,size/2,2680)
   tile(size,size/2,size/2,292,anchor.x,anchor.y)
  }finally{
   renderer.setRenderTarget(previous);scene.overrideMaterial=material
   for(const o of hide)o.visible=true
  }
 }
}

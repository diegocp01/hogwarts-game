import * as T from 'three'
import {flue} from './hut.js'
import {hutPoint} from './hutSite.js'

// Overlapping wisps advect in the prevailing breeze. The depth buffer
// masks them behind the chimney, roof or rider when seen from below.
export function chimney(scene,lights){
 const source=new T.Vector3(...hutPoint(...flue))
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(24*3),3))
 const plume=new T.Points(geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:lights.uniforms,
  vertexShader:`
   uniform float flicker,night;
   varying vec3 mist;
   void main(){
    float index=float(gl_VertexID);
    float t=fract(index/24.+flicker*.139);
    float phase=index*8.538+flicker*1.26;
    vec3 p=position+vec3(15.*t*t+.96*t*sin(phase),t*21.,-6.*t*t+1.45*t*cos(phase));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=clamp((3.2+14.*t)*879./max(.1,gl_Position.w),1.,223.);
    mist=vec3(phase,smoothstep(0.,.101,t)*(1.-smoothstep(.26,1.,t))*.32,night);
   }`,
  fragmentShader:`
   varying vec3 mist;
   void main(){
    vec2 d=gl_PointCoord-.5;
    d+=.068*sin(d.yx*11.+mist.x)+.024*cos(d*27.-mist.x);
    float alpha=mist.y*(1.-smoothstep(.06,.45,length(d)));
    gl_FragColor=vec4(mix(vec3(.66,.626,.585),vec3(.39,.42,.51),mist.z),alpha);
   }`
 }))
 plume.position.copy(source)
 plume.frustumCulled=false
 plume.name='Chimney smoke'
 scene.add(plume)
 return camera=>{plume.visible=camera.position.distanceToSquared(source)<360**2}
}

import * as T from 'three'

// One burst at the actual world-space contact. The light dust loses speed
// quickly, while the larger pieces fall under gravity (2.83 units/metre).
const tint={brass:0xffd36b,stone:0xc1ad94,wood:0x97613b,earth:0x806744,water:0xb0bfcc}
export function impactEffects(scene,night){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(160*3),3))
 const u={night,age:{value:0},force:{value:0},wet:{value:0},metal:{value:0},height:{value:0},
  tint:{value:new T.Color()},axis:{value:new T.Vector3()},slide:{value:new T.Vector3()}}
 const spray=new T.Points(g,new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`
   uniform vec3 axis,slide,tint;
   uniform float age,force,wet,metal,height,night;
   varying vec4 shade;
   varying float cloud;
   void main(){
    float i=float(gl_VertexID);
    vec3 r=fract(sin((i+1.)*vec3(23.37,47.24,90.17))*12683.);
    cloud=step(.6+.19*wet,r.x)*(1.-metal);
    vec3 right=normalize(cross(axis,abs(axis.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
    vec3 radial=cos(i*2.4)*right+sin(i*2.4)*cross(axis,right);
    float t=age+.007;
    float travel=mix(t,(1.-exp(-5.*t))*.2,cloud);
    vec3 v=(radial*(7.+r.y*22.)+axis*(2.+r.z*(8.+wet*22.)))*(.32+.74*force)+slide*(.32+.68*r.x);
    vec3 p=axis*.03+travel*v;
    p.y-=13.89*travel*travel;
    float size=mix(.058+.13*r.z,.79+9.4*travel,cloud)*(.46+.65*force)*(1.-.37*wet);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(size*.5*height*projectionMatrix[1][1]/max(.1,-eye.z),1.,224.);
    float fade=1.-smoothstep(.12,(.34+.36*r.y)*(1.-.46*metal),t);
    shade=vec4(tint*(.38+1.62*r.y+.36*wet)*(1.-.63*night),
      fade*mix(.96,.4-.18*wet,cloud)*step(0.,dot(axis,p))*smoothstep(.5,3.,-eye.z));
   }`,
  fragmentShader:`
   varying vec4 shade;
   varying float cloud;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float d=length(uv);
    float chip=abs(uv.x+.39*uv.y)+abs(uv.y-.12*uv.x);
    float opacity=mix(1.-smoothstep(.63,.98,chip),exp(-4.*d*d),cloud);
    gl_FragColor=vec4(shade.rgb,shade.a*opacity);
   }`
 }))
 spray.name='Contact dust and spray'
 spray.visible=spray.frustumCulled=false
 spray.onBeforeRender=renderer=>{u.height.value=renderer.getRenderTarget()?.height??renderer.domElement.height}
 scene.add(spray)
 return hit=>{
  spray.visible=!!hit&&hit.age<.7
  if(!spray.visible)return
  spray.position.copy(hit.point)
  u.age.value=hit.age
  u.axis.value.copy(hit.normal)
  u.slide.value.copy(hit.direction).multiplyScalar(Math.min(hit.slip*(hit.surface==='water'?.93:.61),103))
  u.tint.value.setHex(tint[hit.surface])
  u.metal.value=+(hit.surface==='brass')
  u.wet.value=+(hit.surface==='water')
  u.force.value=Math.sqrt(hit.strength)
  g.setDrawRange(0,Math.ceil(14+146*u.force.value))
 }
}

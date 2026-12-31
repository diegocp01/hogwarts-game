import * as T from 'three'
import {lakeLevel} from './survey.js'
import {flames} from './table.js'

// The core is geometry. One soft additive point per flame extends the glow a
// little past its silhouette and makes the floating candles readable in motion.
export function candles(scene,uniforms){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(flames.flat(),3))
 const glow=new T.Points(g,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float flicker;
   varying float heat;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    heat=.9+.11*sin(flicker*6.+position.x*.951)+.084*sin(flicker*13.+position.z*.5);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(heat*1650./gl_Position.w,4.,132.);
   }`,
  fragmentShader:`varying float heat;
   void main(){
    float r=length(gl_PointCoord-.5);
    float a=exp(-r*11.)+.52*exp(-r*49.);
    gl_FragColor=vec4(heat*vec3(1.,.407,.071),a*.57);
   }`
 }))
 glow.renderOrder=10;scene.add(glow)
 return glow
}

export function shadows(scene,world){
 const g=new T.PlaneGeometry(1,1)
 g.rotateX(-Math.PI/2)
 const shade=new T.ShaderMaterial({
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  uniforms:{opacity:{value:.35}},
  vertexShader:`varying vec2 U;
   void main(){
    U=uv;
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
     p=instanceMatrix*p;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
  fragmentShader:`varying vec2 U;uniform float opacity;
   void main(){vec2 v=U-.5;gl_FragColor=vec4(.01,.006,.015,opacity*exp(-dot(v,v)*18.));}`
 })
 const drop=new T.Mesh(g,shade)
 scene.add(drop)
 const m=shade.clone();m.uniforms.opacity.value=.52
 const blob=new T.InstancedMesh(g,m,240)
 blob.frustumCulled=false
 scene.add(blob)
 const temp=new T.Matrix4(),q=new T.Vector3(),last=new T.Vector3(0,1000,0)
 let previous=-100,ground=0
 return (state,people,now)=>{
  const {p,yaw,walk}=state
  let n=0
  for(const a of people){
   if((a.pose==='walk'||a.pose==='talk')&&p.distanceToSquared(a)<180*180){
    temp.makeScale(3.4,1,3.4).setPosition(a.x,a.y+.08,a.z)
    blob.setMatrixAt(n++,temp)
   }
  }
  blob.count=n;blob.instanceMatrix.needsUpdate=!!n
  if(now-previous>.07||p.distanceToSquared(last)>1){
   previous=now;last.copy(p)
   ground=-1000
   for(let h=1.8;h<16;h+=.69){
    q.copy(p);q.y-=h
    if(q.y<=lakeLevel+.4||world.check(q,.42,0,0,true)){
     let l=q.y,r=l+.72
     for(let j=0;j<5;j++){
      q.y=(l+r)/2
      if(q.y<=lakeLevel+.4||world.check(q,.42,0,0,true))l=q.y
      else r=q.y
     }
     ground=r-.365;break
    }
   }
  }
  const d=p.y-ground
  drop.visible=d<15
  drop.position.set(p.x,ground,p.z)
  drop.rotation.y=yaw
  shade.uniforms.opacity.value=(1-T.MathUtils.smoothstep(d,1,15))*.57
  drop.scale.set(2.93+d*.32,1,walk?4.3:11)
 }
}

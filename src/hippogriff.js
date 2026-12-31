// Silver dapple Hippogriff. The saddle is at the origin, breast along -Z.
import * as T from 'three'
import {shadowGLSL} from './shadows.js'

const {sin,cos,max}=Math
const V=(...a)=>new T.Vector3(...a)
function plumage(sceneLights,frame,wing){
 const uniforms={...sceneLights,frame:{value:frame},wing:{value:wing},
  sun:sceneLights.sun||{value:V(.21,.45,1).normalize()},night:sceneLights.night||{value:0},dusk:sceneLights.dusk||{value:.67},
  beat:{value:new T.Vector4()},time:{value:0},pressure:{value:0}}
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms,
  vertexShader:`
    uniform mat4 frame[7],wing[6];
    uniform vec4 beat;
    uniform float time,fold,pressure;
    attribute vec3 pigment;
    attribute vec2 surface;
    varying vec3 P,N,C,rest;
    varying vec2 st;
    varying float kind;
    void main(){
     vec3 p=position,n=normal;rest=position;
     int part=int(surface.x);
     if(part==7){
      float s=sign(p.x);p.x=abs(p.x);n.x*=s;
      // The inner vanes clear the saddle and the rider's boots.
      float root=1.-smoothstep(1.,2.954,p.x);
      p.z-=root*(.196+.29*max(0.,p.z+1.2));
      p.z=mix(p.z,-.985+(p.z+.985)*.31,fold);
      p.x=mix(.818,p.x,1.-.301*fold);
      // Blend neighbouring joints along the spar, with passive torsion at
      // the tips. Both dorsal and ventral ranks are carried by this surface.
      float u=clamp((p.x-.835)*.45,0.,4.999);
      int k=int(u);
      float v=fract(u);
      mat4 M=wing[k]*(1.-v)+wing[k+1]*v;
      float flex=clamp((p.z+2.11)*.217,0.,1.);
      p.y+=flex*flex*(beat.y*.33*sin(beat.x-.23*u)+.041*sin(time*7.-p.x));
      // The airfoil carries the load. Only the unsupported ends of the
      // vanes flex in the slipstream, with the longest fingers lagging most.
      if(surface.y==1.){
       float outer=smoothstep(4.,11.6,p.x);
       float gust=time*15.-p.z*1.9-p.x*.78+s*.46;
       float stroke=beat.y*sin(beat.x-.24*u-.54*uv.y);
       float tip=uv.y*uv.y*(.15+.85*outer)*(1.-fold);
       float bend=tip*(.18*stroke+pressure*(.074+.087*sin(gust)+.039*sin(1.73*gust+.37*p.x)));
       p.y+=bend;
       p.z+=pressure*tip*(.147+.061*sin(gust-.62));
       n.xz-=n.y*vec2(.29*bend,.33*bend+.074*pressure*tip*uv.x);
      }
      p=(M*vec4(p,1.)).xyz;n=mat3(M)*n;
      // When tucked, the primaries slide down the flanks under the reins.
      float folded=fold*smoothstep(-1.7,1.25,p.z);
      p.x+=.381*folded;
      p.y-=1.162*folded;
      p.x*=s;n.x*=s;
     }else{
      if(part==6){
       float u=smoothstep(2.24,5.97,p.z);
       p.x+=u*(.43*sin(time*3.23-p.z+.73*p.x)+beat.w);
       p.y+=u*(.17*sin(time*4.38-2.1*p.z)+.21*beat.z);
      }
      p=(frame[part]*vec4(p,1.)).xyz;n=mat3(frame[part])*n;
     }
     P=(modelMatrix*vec4(p,1.)).xyz;N=mat3(modelMatrix)*n;
     C=pigment;kind=surface.y;st=uv;
     gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
  fragmentShader:(sceneLights.depthSun?'uniform float motion;\n'+shadowGLSL:'float sunVisibility(vec3 p){return 1.;}')+`
    uniform vec3 sun;
    uniform float dusk,night;
    varying vec3 P,N,C,rest;
    varying float kind;
    varying vec2 st;
    float sat(float a){return clamp(a,0.,1.);}
    // Sample in rest space so the markings travel with individual vanes.
    float hash31(vec3 p){
     p=fract(p*vec3(.1031,.1030,.0973));
     p+=dot(p,p.yzx+33.33);
     return fract((p.x+p.y)*p.z);
    }
    float marbling(vec3 p){
     vec3 cell=floor(p),u=fract(p);
     u=u*u*(3.-2.*u);
     vec3 d=vec3(0.,1.,0.);
     vec4 h=mix(vec4(hash31(cell),hash31(cell+d.yxx),hash31(cell+d.xyx),hash31(cell+d.yyx)),
                vec4(hash31(cell+d.xxy),hash31(cell+d.yxy),hash31(cell+d.xyy),hash31(cell+1.)),u.z);
     vec2 pair=mix(h.xy,h.zw,u.y);
     return mix(pair.x,pair.y,u.x)-.5;
    }
    void main(){
     vec3 v=normalize(cameraPosition-P),n=normalize(N);
     if(dot(v,n)<0.)n=-n;
     float rim=pow(1.-sat(dot(n,v)),2.76);
     float gloss=27.,spec=.046,velvet=.081;
     vec3 c=C;
     int id=int(kind+.5);
     if(id==0||id==1||id==5||id==7){
      // A nearly neutral pearl ground under the cooler fill from the sky.
      c=mix(c,vec3(dot(c,vec3(.24,.63,.13))),.55)*vec3(1.025,1.009,.97);
     }
     float patchiness=marbling(rest*vec3(5.,3.,4.));
     float fine=marbling(rest*vec3(25.,11.,23.));
     float footprint=length(fwidth(rest));
     fine*=1.-smoothstep(.02,.085,footprint);
     if(id==1||id==7){
      float x=abs(st.x),y=st.y;
      float vane=y-.225*x+.023*x*x*sin(13.*y)+.013*patchiness;
      float spacing=id==1?441.:114.;
      float filaments=sin(vane*spacing)*.081+sin(vane*spacing*1.857)*.044;
      float fibers=filaments*(1.-smoothstep(.7,3.3,fwidth(vane)*spacing));
      float midrib=1.-smoothstep(.009,.021+.6*fwidth(x),x);
      float ridge=midrib*(1.-smoothstep(.032,.24,fwidth(x)))*(1.-.83*y);
      c*=.854+.18*smoothstep(.04,.61,y)+fibers-.083*x*x;
      if(id==1){
       float charcoal=1.-smoothstep(.22,.63,C.r);
       float mottling=.116*patchiness+.163*fine;
       // Broken, soft-edged cross markings on the underside of the fan.
       float fleck=sin(22.*vane+4.*patchiness+2.2*fine);
       c*=1.+mottling+.163*charcoal*fleck*(1.-smoothstep(.63,.99,y));
       c+=vec3(.16,.15,.128)*ridge;
       c*=1.-.089*smoothstep(.932,.992,y);
      }else{
       float throat=(1.-smoothstep(.56,1.35,abs(rest.x)))*(1.-smoothstep(.29,1.63,abs(rest.y)));
       c*=1.+(.16+.292*throat)*patchiness+.249*fine;
       float dash=smoothstep(.31,.83,y)*(1.-smoothstep(.13,.54,x));
       c*=1.-.49*throat*dash*smoothstep(-.163,.187,patchiness+.12*fine);
       c+=vec3(.078)*ridge;
      }
      spec=.052;velvet=.115;
     }else if(id==6||id==9){
      gloss=112.;spec=.73;velvet=.018;
      c+=.49*pow(sat(dot(n,normalize(v+vec3(.35,.54,0.)))),94.);
      if(id==9)c*=1.178+.2*fine;
     }else if(id==0||id==5){
      vec3 grain=rest*vec3(58.,48.,19.);
      c*=1.+.19*patchiness+.148*fine+.246*marbling(grain)*(1.-smoothstep(.011,.038,footprint));
      if(id==5){gloss=48.;spec=.154;}
     }else{
      c*=1.+.17*fine;
      if(id==4||id==2){spec=.143;gloss=44.;}
     }
     float lit=sunVisibility(P);
     vec3 direct=mix(vec3(.91,.869,.813),vec3(1.09,.778,.535),dusk);
     vec3 sky=mix(vec3(.633,.664,.704),vec3(.63,.652,.69),dusk);
     direct=mix(direct,vec3(.288,.39,.59),night);
     sky=mix(sky,vec3(.278,.374,.517),night);
     vec3 hemi=sky*(.91+.282*n.y)+vec3(.132,.11,.089)*(.74-.54*n.y);
     vec3 glow=vec3(.117,.093,.091)*(1.-lit)*(1.-night);
     float ndl=sat((dot(n,sun)+.093)/1.093);
     vec3 highlight=direct*pow(sat(dot(n,normalize(sun+v))),gloss)*spec*lit;
     c=c*(hemi+direct*lit*ndl+glow)+highlight+rim*velvet*(sky+direct*ndl*lit);
     float peak=max(c.r,max(c.g,c.b));
     if(peak>.69)c*=(1.-.31*exp(-3.22*(peak-.69)))/peak;
     gl_FragColor=vec4(c,1.);
    }`
 })
}

export function makeHippogriff(uniforms,geometry){
 const root=new T.Group(),frame=Array.from({length:7},()=>new T.Matrix4()),wing=Array.from({length:6},()=>new T.Matrix4())
 const mat=plumage(uniforms,frame,wing)
 mat.uniforms.fold={value:0}
 const body=new T.Mesh(geometry,mat)
 root.name='Kestrel · silver hippogriff';body.name='Kestrel · articulated flight plumage';root.add(body)
 const angles=new T.Euler(),offset=V(),a=V(),b=V()
 function pivot(matrix,x,y,z,rx,ry,rz){
  matrix.makeRotationFromEuler(angles.set(rx,ry,rz,'YXZ'))
  a.set(x,y,z)
  offset.copy(a).applyMatrix4(matrix).negate().add(a)
  matrix.setPosition(offset)
 }
 function update(t,dt,state){
  const {phase=0,fold=0,glide=0,bank=0,pitch=0,speed=0}=state
  const beat=(1-glide)*(1-fold)
  const pulse=cos(phase-.19)*beat
  mat.uniforms.beat.value.set(phase,beat,pulse,bank)
  mat.uniforms.time.value=t
  const load=Math.min(1.3,((state.airspeed??Math.abs(speed))/68)**2)
  mat.uniforms.pressure.value=T.MathUtils.damp(mat.uniforms.pressure.value,load,7,dt)
  mat.uniforms.fold.value=fold
  pivot(frame[1],0,.604,-3.114,-.27*pitch+.036*pulse+.013*sin(t*2.1),.164*bank+.026*sin(t*1.91),-.21*bank)
  for(let k=0;k<2;k++){
   const tuck=Math.min(1,Math.abs(speed)*.013),bounce=.031*sin(t*3.116+k*1.74)+.044*pulse
   pivot(frame[2+k],0,-1.51,1.64,-.088*tuck+bounce,0,-bank*.104)
   pivot(frame[4+k],0,-1.39,-1.854,-.345*tuck+bounce,0,-bank*.217)
  }
  // Solve each spar station from the previous one. The shoulder leads the
  // wrist into the downstroke, then the fingers curl on the recovery stroke.
  for(let j=0;j<6;j++){
   const u=j/5,lag=phase-u*1.096
   const flex=beat*(.57*cos(lag)+.34*u*cos(lag-.437))
   const roll=.094+.134*glide-.282*u+flex+fold*(.478-1.32*u)
   const sweep=.062*u+fold*(1.277+.218*u)+beat*u*.143*max(0,-sin(lag))
   const x=.835+j/.45
   wing[j].makeRotationFromEuler(angles.set(.156*beat*sin(lag-.116)+fold*.309,-sweep,roll,'YXZ'))
   a.set(x,-.662,-.985)
   b.copy(a)
   if(j)b.applyMatrix4(wing[j-1])
   offset.copy(a).applyMatrix4(wing[j]).negate().add(b)
   wing[j].setPosition(offset)
  }
 }
 update(0,0,{})
 return {root,update}
}

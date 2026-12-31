import {windowBeam} from './sunbeams.js'
// Integrate the air between camera and visible surface. The survey's
// outer shadow tile also covers the lake, so a ridge screens the vapour
// behind it while the sky beyond can still receive direct sunlight.
export const mistVolume=/*glsl*/`
${windowBeam}
uniform vec2 beam;
uniform mat4 eyeToWorld,sunView;
uniform highp sampler2DShadow depthSun;
uniform vec3 sun;
float h(vec2 v){
 vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
float weather(vec2 p){
 vec2 u=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(u),h(u+vec2(1,0)),f.x),mix(h(u+vec2(0,1)),h(u+1.),f.x),f.y);
}
void main(){
 vec3 ray=mat3(eyeToWorld)*vec3((v*2.-1.)*vec2(size.x/size.y,1.)/fov,-1.);
 float farZ=depth(v);
 float dist=min(2450.,farZ*length(ray));
 ray=normalize(ray);
 float span=dist/float(STEPS);
 vec3 cam=eyeToWorld[3].xyz;
 float offset=interleaved(gl_FragCoord.xy);
 float density=0.,lit=0.;
 if(beam.y>.001){
  // The depth buffer stops integration at the actual furniture, people
  // and railings. Keep the light anchored to the window while banking.
  float lengthInRoom=min(dist,beam.x<1.5?53.:39.);
  float ds=lengthInRoom/28.;
  float sum=0.;
  for(int j=0;j<28;j++){
   vec3 samplePos=cam+ray*ds*(float(j)+offset);
   sum+=lancet(samplePos,beam.x,.19);
  }
  gl_FragColor=vec4(min(1.,sum*ds*.064),0.,0.,sqrt(min(1.,farZ/2400.)));
  return;
 }
 vec3 delta=ray*span;
 vec3 p=cam+delta*offset;
 vec3 sh=(sunView*vec4(p,1.)).xyz;
 vec3 stepLight=mat3(sunView)*delta;
 // The mist is deepest in the trough of the loch. Keep the upper towers
 // clear and stop the integration as soon as the ray rises out of the bank.
 for(int i=0;i<STEPS;i++){
  float y=max(0.,p.y+153.);
  float m=.086+.314*exp(-y*.0075)+1.23*exp(-y*.044);
  if(p.y>493.)m=0.;
  if(p.y<48.){
   float ridge=weather(p.xz*vec2(.0042,.0079)+p.y*.0096);
   m*=.28+1.49*ridge;
  }
  float visibility=1.;
  if(max(abs(sh.x),abs(sh.y))<1335.){
   vec2 atlas=vec2(.83333333,.25)+sh.xy*vec2(1./3.,.5)/2680.;
   visibility=texture(depthSun,vec3(atlas,(-sh.z-10.6)/3790.));
  }
  density+=m;lit+=m*visibility;
  p+=delta;sh+=stepLight;
 }
 float forward=pow(max(0.,dot(ray,sun)),8.);
 float factor=span*.00048;
 gl_FragColor=vec4(vec2(density,lit)*factor,forward,sqrt(min(1.,farZ/2400.)));
}
`

export const scatterGLSL=/*glsl*/`
uniform sampler2D airMap;
uniform vec2 beam;
uniform float airGain;
vec3 inscatter(vec3 c,float z){
 if(airGain<.001||z<(beam.y>.001?1.1:11.))return c;
 vec4 air=texture2D(airMap,v);
 float limit=sqrt(min(1.,z/2400.));
 // Reject background light extrapolated onto nearby silhouettes.
 float valid=1.-smoothstep(.025,.25,abs(air.a-limit));
 if(beam.y>.001){
  vec3 dust=mix(vec3(.94,.93,.91),vec3(1.,.737,.446),dusk);
  float light=beam.y*(1.-night)*valid*air.x;
  return c+light*(dust*.34-c*.22);
 }
 float trans=(1.-exp(-.393*air.x))*valid*airGain;
 vec3 fog=mix(vec3(.442,.549,.652),vec3(.432,.465,.537),dusk);
 vec3 warm=mix(vec3(.323,.323,.28),vec3(.518,.354,.207),dusk);
 float lit=air.y/max(air.x,.002);
 vec3 scatter=fog+warm*lit*(.716+.93*air.z);
 scatter=mix(scatter,vec3(.133,.211,.323)*(.74+.51*lit),night);
 return mix(c,scatter,trans);
}
`


import * as T from '../vendor/three.module.js'
import {batch} from './loft.js'
import {quaffleRadius} from './ballContact.js'
const {sin,cos,PI}=Math
// Material coordinates stay fixed to the spinning shells. Both materials
// use the same display-space lighting convention as the team's embroidery.
const vertexShader=`
 varying vec3 N,P,D;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  N=mat3(modelMatrix)*normal;P=p.xyz;D=position;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`
const surface=`
 varying vec3 N,P,D;
 uniform vec3 palm;
 uniform float held;
 float grain(vec3 p){
  vec3 q=fract(p*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise3(vec3 p){
  vec3 a=floor(p),t=smoothstep(0.,1.,fract(p));
  return mix(mix(mix(grain(a),grain(a+vec3(1,0,0)),t.x),
                 mix(grain(a+vec3(0,1,0)),grain(a+vec3(1,1,0)),t.x),t.y),
             mix(mix(grain(a+vec3(0,0,1)),grain(a+vec3(1,0,1)),t.x),
                 mix(grain(a+vec3(0,1,1)),grain(a+1.),t.x),t.y),t.z);
 }
 float ink(float x,float width,float aa){
  return (1.-smoothstep(max(0.,width-aa),width+aa,abs(x)))*min(1.,width/aa);
 }
 float shadow(vec3 n){
  return 1.-.62*held*(1.-smoothstep(-.95,.15,dot(n,palm)));
 }`
const uniforms=()=>({palm:{value:new T.Vector3()},held:{value:0}})

// The grip wells are cut into the leather, with their lips just inside
// the collision envelope. The uncut pole rests against the heel of the hand.
export function quaffle(){
 const shell=new T.SphereGeometry(quaffleRadius,144,96)
 const dirs=[new T.Vector3(0,1,0)]
 for(let i=0;i<3;i++){
  const a=i*2*PI/3
  dirs.push(new T.Vector3(Math.sqrt(8)*sin(a)/3,-1/3,-Math.sqrt(8)*cos(a)/3))
 }
 const pos=shell.attributes.position,d=new T.Vector3()
 for(let i=0;i<pos.count;i++){
  d.fromBufferAttribute(pos,i).normalize()
  const x=T.MathUtils.clamp((Math.max(...dirs.map(v=>v.dot(d)))-.854)/.146,0,1)
  const r=quaffleRadius*(1-.197*x*(2-x))
  pos.setXYZ(i,d.x*r,d.y*r,d.z*r)
 }
 shell.computeVertexNormals()
 const leather=new T.ShaderMaterial({vertexShader,uniforms:{...uniforms(),axes:{value:dirs}},
  fragmentShader:surface+`
  uniform vec3 axes[4];
  void main(){
   vec3 n=normalize(N),v=normalize(cameraPosition-P),d=normalize(D);
   vec4 k=vec4(dot(d,axes[0]),dot(d,axes[1]),dot(d,axes[2]),dot(d,axes[3]));
   vec2 lo=min(k.xy,k.zw),hi=max(k.xy,k.zw);
   float well=max(hi.x,hi.y)-.854;
   float seam=min(max(lo.x,lo.y),min(hi.x,hi.y))-min(lo.x,lo.y);
   float px=max(.002,length(fwidth(d))*.52);
   float groove=max(ink(well,.008,px*.55),ink(seam,.018,1.63*px)*step(well,0.));
   float edge=ink(well+.018,.009,px*.55);
   float mottling=noise3(d*8.)-.5, fleck=noise3(d*59.);
   float pebble=(noise3(d*156.)-.5)*(1.-smoothstep(.012,.065,px));
   float wear=smoothstep(.63,.9,fleck+.41*mottling+.43*pebble+.27*edge);
   float scratch=ink(d.x*.33+d.y*.86-.38+.06*d.z*d.z,.002,px)*smoothstep(.2,.65,fleck);
   vec3 c=mix(vec3(.51,.192,.105),vec3(.135,.074,.049),wear*.59);
   c+=vec3(.21,.145,.092)*(mottling+.4*(fleck-.5)+.48*pebble+.62*scratch+.6*edge);
   c*=1.-.22*smoothstep(-.01,.06,well);
   c=mix(c,vec3(.12,.049,.029),groove*.92);
   vec3 light=normalize(vec3(-.61,.79,.34));
   vec3 r=reflect(-v,n);
   float fres=pow(1.-max(0.,dot(n,v)),3.);
   float gloss=.38*pow(max(0.,dot(r,light)),13.)+.24*pow(max(0.,dot(r,light)),68.);
   c*=.71+.52*max(0.,dot(n,light))+.19*n.y;
   c+=vec3(1.,.84,.68)*(gloss+.22*fres)*(.86+.38*pebble+.21*fleck)*(1.-groove*.94);
   gl_FragColor=vec4(c*shadow(n),1.);
  }`})
 const obj=new T.Mesh(shell,leather)
 obj.name='Quaffle • worn saddle leather'
 return obj
}

// Alternating raised ribs and dark engraved channels. The contours use
// the shell normal, so the two mirror-image leaves join across the poles.
export function snitch(){
 const root=new T.Group(),metal=new T.ShaderMaterial({vertexShader,uniforms:uniforms(),
  fragmentShader:surface+`
   void main(){
    vec3 n=normalize(N),v=normalize(cameraPosition-P),d=normalize(D);
    float px=max(.002,.48*length(fwidth(d)));
    float x=abs(d.x),y=d.y;
    float stem=x-.092-.32*y*y;
    float arc=y-.23+.56*x*x+.12*x;
    float lines=abs(fract(arc/.176+.5)-.5)*.176;
    float leaf=smoothstep(-.015,.045,stem)*(1.-smoothstep(-.01,.1,arc))*smoothstep(-.84,-.71,arc);
    float border=min(abs(stem),abs(x-.09-1.36*pow(max(0.,.95-y),1.4)));
    float groove=max(ink(border,.016,px),leaf*ink(lines,.015,px));
    float ridge=max(ink(border-.031,.011,px),leaf*ink(lines-.03,.012,px));
    vec3 r=reflect(-v,n);
    float grainy=(noise3(d*142.)-.5)*(1.-smoothstep(.01,.046,px));
    float sky=smoothstep(-.24,.72,r.y);
    float strip=exp(-11.*abs(r.y+.35+.17*r.x));
    float bright=pow(max(0.,dot(r,normalize(vec3(-.58,.72,-.4)))),9.);
    float edge=pow(1.-max(0.,dot(n,v)),3.);
    float lum=.28+.42*sky+.22*(.5+.5*n.y)+.21*strip+.17*edge+.082*grainy;
    vec3 c=mix(vec3(.27,.111,.033),vec3(1.,.766,.37),lum);
    c+=vec3(1.,.94,.72)*(.32*bright+.17*strip+.25*ridge);
    c*=1.-.52*groove;
    gl_FragColor=vec4(c*shadow(n),1.);
   }`})
 root.add(new T.Mesh(new T.SphereGeometry(.78,76,48),metal))
 const wings=[]
 const foil=new T.ShaderMaterial({side:T.DoubleSide,
  vertexShader:'attribute vec3 dye;varying vec3 C;'+vertexShader.replace('D=position;','D=position;C=dye;'),
  fragmentShader:`varying vec3 N,P,C;
   void main(){
    vec3 n=normalize(N),v=normalize(cameraPosition-P);
    vec3 r=reflect(-v,n);
    float h=.5+.5*sin(6.*r.y+1.4*r.x);
    gl_FragColor=vec4(C*(.74+.26*h+.12*r.y)+vec3(.28,.24,.19)*pow(h,6.),1.);
   }`})
 for(const s of [-1,1]){
  const b=batch(),silver=0xf4ecda
  b.oval(0,0,0,.117,.1,.112,0xbd802f,1,16,10)
  b.tube([[0,0,0,.055],[s*.26,.02,0,.046],[s*2.1,.105,.035,.029],[s*3.14,.21,.08,.01]],silver,1,10)
  // Separate tapered metal vanes with rolled edges below a silver spar.
  for(let i=0;i<23;i++){
   const u=(i+.5)/23,x=.27+u*2.86,y=.02+.185*u
   const len=Math.min(.28+u*2.04,.99-.89*u*u)
   const path=[]
   for(let j=0;j<=6;j++){
    const t=j/6
    path.push([s*(x-.125*t*t),y-len*t,.07*u+.16*t+.092*sin(PI*t),
               (.049+.006*sin(PI*t))*(j===6?.81:1),.016])
   }
   b.tube(path,i%3?0xe4b76b:0xf3cd86,1,8)
  }
  const wing=b.mesh(foil)
  root.add(wing);wings.push(wing)
  wing.position.set(.601*s,.477,0)
  wing.rotation.order='ZXY'
 }
 return {root,wings,metal}
}

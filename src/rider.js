// Harry in the Quidditch kit from the supplied photographs.
// Rigid parts share a palette of joint matrices. A separate surface carries
// the robe from the rider’s shoulders over the broom or the saddle.
import {shaft,gripAngle,saddle} from './broom.js'
import {robeClearance} from './flightClearance.js'
import {shirtMark,twill} from './quidditchKit.js'
import {clearGlass} from './riderHead.js'
import * as T from 'three'
import {shadowGLSL} from './shadows.js'
import {lampGLSL} from './lanterns.js'

const {sin,cos,PI,min,max,sqrt,exp,abs}=Math, tau=2*PI
const V=(x,y,z)=>new T.Vector3(x,y,z)
const lerp=(a,b,u)=>a+(b-a)*u
const pleating=(phi,t)=>.73*sin(7*phi+t*2)+.32*cos(4*phi-t*3.1)
const cloth=0,gilt=1,leather=2,skin=3,ash=5,mantle=7
const robe=0x731920,red=0x8a1e22,wine=0x4c101a,ochre=0xe1a049,light=0xfad594,gold=0xe7a846,hide=0x361b16,breeches=0xb19b79

export function embroidery(lights,pose){
 const sun=lights.sun||{value:V(.2,.42,1).normalize()}
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{...lights,sun,shirt:{value:shirtMark()},weave:{value:twill()},blink:{value:0},gaze:{value:0},lookBack:{value:0},pose:{value:pose},night:lights.night||{value:0},dusk:lights.dusk||{value:.65}},
  vertexShader:`
   attribute vec3 dye;
   attribute vec3 shut;
   attribute float lift;
   attribute vec2 part;
   #ifdef SQUAD
    uniform highp sampler2D joints;
    uniform float tempo;
    varying float shirtNumber;
    mat4 transformAt(int i){
     return mat4(texelFetch(joints,ivec2(0,i),0),texelFetch(joints,ivec2(1,i),0),
                 texelFetch(joints,ivec2(2,i),0),texelFetch(joints,ivec2(3,i),0));
    }
   #else
    uniform mat4 pose[16];
   #endif
   uniform float blink,lookBack;
   varying vec3 P,N,C;
   varying vec2 st;
   varying float kind;
   void main(){
    int joint=int(part.x+.5);
    vec3 rest=position+shut*blink;
    #ifdef SQUAD
     mat4 m=modelMatrix*transformAt(joint);
     float player=mod(part.x,16.);
     shirtNumber=1.+mod(player,6.)+6.*step(11.9,player);
     if(part.y==12.){
      float phase=tempo*9.+player*1.38-uv.y*5.;
      rest.y+=uv.y*(.19*sin(phase+uv.x*3.)+.065*cos(phase*1.64));
      rest.x+=uv.y*.142*cos(phase);
     }
    #else
     mat4 m=modelMatrix*pose[joint];
    #endif
    rest.y+=lookBack*lift/8192.;
    if(part.y==10.){
     float dist=length(cameraPosition-m[3].xyz);
     rest+=normal*.0033*smoothstep(3.,11.,dist);
    }
    vec4 p=m*vec4(rest,1.);
    P=p.xyz;N=mat3(m)*normal;C=dye;st=uv;kind=part.y;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:(lights.depthSun?'uniform float motion;\n'+shadowGLSL:'float shadow(vec3 p,vec3 n){return 1.;}')+`
   #ifdef SQUAD
    varying float shirtNumber;
   #endif
   uniform vec3 sun;
   uniform float night,dusk;
   uniform sampler2D shirt,weave;
   uniform float gaze,blink;
   varying vec3 P,N,C;
   varying vec2 st;
   varying float kind;
   float sat(float x){ return clamp(x,0.,1.); }
   ${lights.torches?lampGLSL:''}
   float hash(vec2 x){
    vec3 p=fract(x.xyx*vec3(.1031,.1030,.0973));
    return fract((p.x+p.y)*p.z+dot(p,p.yzx+33.33));
   }
   float stitch(float x,float width){
    float aa=max(.0001,.59*fwidth(x));
    return 1.-smoothstep(width-aa,width+aa,abs(x));
   }
   void main(){
    vec3 v=normalize(cameraPosition-P),n=normalize(N);
    if(dot(n,v)<0.) n=-n;
    vec3 c=C;
    float shine=.056,gloss=23.,wrap=.15,sheen=.14;
    float rim=1.-sat(dot(n,v));
    vec2 cell=st*vec2(148.,327.);
    float grain=(hash(floor(cell))-.5)*(1.-smoothstep(.35,1.4,length(fwidth(cell))));
    int id=int(kind+.5);
    if(id==1){
     shine=1.;gloss=52.;sheen=.3;
     float band=reflect(-v,n).y;
     c*=.77+.26*smoothstep(-.18,.1,band)+.37*exp(-18.*abs(band-.06));
    }else if(id==2){
     shine=.23;gloss=39.;sheen=.11;c*=1.+.105*grain;
    }else if(id==8){
     // Iris, limbal ring, pupil and a small sky reflection. Retain the
     // lid shadow at shallow angles, including the opening look back.
     vec2 uv=(st-vec2(gaze,.0013))/.0187;
     float r=length(uv),aa=min(.49,max(.03,fwidth(r)*.64));
     float a=atan(uv.y,uv.x);
     float fibre=.033*cos(32.*a+r*4.)+.018*sin(53.*a-3.*r);
     vec3 iris=mix(vec3(.12,.118,.13),vec3(.448,.447,.445),.5-.49*uv.y)+fibre;
     iris=mix(iris,vec3(.092,.075,.07),smoothstep(.716,.995,r));
     iris=mix(vec3(.034,.021,.021),iris,smoothstep(.51-aa,.51+aa,r));
     c=mix(iris,vec3(.67,.576,.512),smoothstep(.965-aa,.965+aa,r));
     c*=.925-.44*smoothstep(.001,.014,st.y)-.16*smoothstep(.022,.044,abs(st.x));
     c+=vec3(1.18,1.16,1.08)*(1.-smoothstep(.07,.227,length(uv-vec2(-.148,.249))));
     c=mix(c,vec3(.31,.167,.13),smoothstep(.66,.95,blink));
     shine=.14;gloss=88.;sheen=.028;
    }else if(id==10){
     shine=.35;gloss=120.;sheen=.035;
     c*=.77+.46*smoothstep(-.22,.65,reflect(-v,n).y);
    }else if(id==3||id==9){
     shine=.038;gloss=26.;wrap=.34;sheen=.037;
    }else if(id==4||id==5){
     float w=st.x*106.+3.*sin(st.y*6.+st.x*27.);
     float fiber=(.14*sin(w)+.07*sin(w*3.8))*(1.-smoothstep(.3,4.,fwidth(w)));
     c*=.97+fiber+.11*grain;
     shine=id==4?.044:.115;gloss=id==4?18.:35.;sheen=id==4?.061:.17;
    }else{
     vec2 repeatUV=st*(id==7?vec2(1.86,4.78):vec2(1.44,1.18));
     vec2 yarn=texture2D(weave,repeatUV).rg-.5;
     c*=1.+.29*yarn.r;
     // Wool has a broad, coloured sheen. Keep the warm glint for trim.
     shine=.024;gloss=11.;sheen=.085;
     #ifdef SQUAD
      if(id==12){
       vec2 h=(st-vec2(.5,.34))*vec2(6.,8.);
       int num=int(shirtNumber+.5);
       int segments[7]=int[7](6,91,79,102,109,125,7);
       int bit=abs(h.x)<.72?(h.y<-.5?1:h.y>.5?8:64):(h.x<0.?(h.y<0.?32:16):(h.y<0.?2:4));
       float ink=abs(h.x)<.72?abs(h.y-round(h.y)):abs(abs(h.x)-.78);
       if(abs(h.y)<1.13&&abs(h.x)<.96&&ink<.16&&(segments[num-1]&bit)!=0)c=vec3(1.,.82,.48);
      }
     #endif
     if(id==7){
      float side=min(st.x,1.-st.x),bottom=1.77*(1.-st.y);
      float hem=min(side,bottom);
      float piping=max(stitch(hem-.023,.006),stitch(hem-.042,.004));
      // Turned hem, running stitches and a recessed seam down the back.
      float along=side<bottom?st.y*92.:st.x*42.;
      float stitches=.55+.45*cos(along*6.283)*(1.-smoothstep(.23,.55,fwidth(along)));
      float seam=stitch(st.x-.5,.004)*smoothstep(.41,.5,st.y);
      c*=.87+.13*smoothstep(.09,.38,st.y);
      c*=1.-.22*seam-.24*stitch(hem-.052,.004);
      c*=.72+.28*smoothstep(.014,.019,hem);
      c+=vec3(.13,.054,.026)*stitch(hem-.061,.0028)*stitches;
      c=mix(c,vec3(.76,.448,.148)*(1.+.39*yarn.g),piping);
      shine+=.115*piping;
      // Compensate for the changing width where the pleats begin to open.
      vec2 printUV=vec2(.5+(st.x-.5)*(1.+smoothstep(.30,.365,st.y)*.37),(st.y-.106)/.302);
      vec2 bevel=vec2(.005,.004);
      float ink=texture2D(shirt,printUV,-.38).a;
      float above=texture2D(shirt,printUV-bevel).a;
      float below=texture2D(shirt,printUV+bevel).a;
      c*=1.-.48*above;
      float threadLight=.96+.23*yarn.g+.21*(below-above);
      c=mix(c,vec3(.96,.698,.293)*threadLight,smoothstep(.065,.935,ink));
      shine+=.14*ink;
     }
    }
    // The rider receives the same three levels of sun shadow as nearby
    // stone. The moving mesh is absent from the atlas, so no slope bias.
    float lit=shadow(P,sun), facing=dot(n,sun);
    vec3 direct=mix(vec3(1.05,.99,.86),vec3(1.29,.827,.54),dusk);
    vec3 sky=mix(vec3(.61,.704,.868),vec3(.49,.55,.695),dusk);
    sky=mix(sky,vec3(.33,.395,.554),night);
    direct=mix(direct,vec3(.39,.49,.66),night);
    vec3 fire=vec3(.31,.187,.106)*(1.-lit);
    vec3 airy=sky*(.86+.27*n.y)+fire+vec3(.162,.11,.078)*(.8-.69*n.y);
    float sparkle=pow(sat(dot(n,normalize(sun+v))),gloss)*shine;
    vec3 light=airy+direct*lit*sat((facing+wrap)/(1.+wrap));
    if(id==3||id==9){
     // A broader warm response around the terminator on exposed skin.
     light+=direct*lit*vec3(.067,.025,.016)*(1.-smoothstep(.01,.66,abs(facing)));
     light=mix(light,airy+direct*lit*.32,.105);
    }
    vec3 glint=lit*direct*sparkle;
    ${lights.torches?'lightFromLamps(P,n,n,v,shine,gloss,light,glint);':''}
    vec3 color=c*light+glint;
    color+=pow(rim,2.85)*sheen*(sky+direct*lit*sat(.32+facing));
    float peak=max(color.r,max(color.g,color.b));
    if(peak>.7)color*=(1.-.3*exp(-3.33*(peak-.7)))/peak;
    gl_FragColor=vec4(color,1.);
   }`
 })
}

// Make continuous lofts rather than stacking primitives at seams. 'path' is
// a series of [x,y,z,radius,depth?] sections, with optional pleats.
export function batch(){
 const p=[],c=[],uv=[],part=[],idx=[]
 let joint=0
 function point(x,y,z,col,id,u,v,lightness=1){
  p.push(x,y,z);uv.push(u,v);part.push(joint,id)
  c.push((col>>16)*lightness/255,((col>>8)&255)*lightness/255,(col&255)*lightness/255)
 }
 function quad(a,b,d,e){idx.push(a,b,d,b,e,d)}
 function tube(path,col,id=cloth,n=12,pleat=0,open=false){
  const start=p.length/3,points=path.map(a=>V(...a))
  const tangent=V(),u=V(1,0,0),v=V(),q=V()
  for(let i=0;i<points.length;i++){
   tangent.subVectors(points[min(i+1,points.length-1)],points[max(0,i-1)]).normalize()
   if(Math.abs(tangent.dot(u))>.999)u.set(0,0,1)
   v.crossVectors(tangent,u).normalize()
   u.crossVectors(v,tangent)
   const t=i/(points.length-1),a=path[i]
   for(let j=0;j<n;j++){
    const phi=tau*j/n
    const f=pleat*pleating(phi,a[6]??t)
    q.copy(points[i]).addScaledVector(u,a[3]*cos(phi)*(1+f)).addScaledVector(v,(a[4]??a[3])*sin(phi)*(1+f))
    point(q.x,q.y,q.z,col,id,j/n,t,(a[5]??1)*(.965+f*1.8))
    if(i){
     const k=start+(i-1)*n, m=(j+1)%n
     quad(k+j,k+m,k+n+j,k+n+m)
    }
   }
  }
  if(open)return
  const end=start+(path.length-1)*n
  for(let j=2;j<n;j++)idx.push(start,start+j,start+j-1,end,end+j-1,end+j)
 }
 function oval(x,y,z,w,h,d,col,id=cloth,n=12,m=8){
  const path=[]
  for(let i=0;i<=m;i++){
   const a=(i/m-.5)*3.132
   path.push([x,y+h*sin(a),z,w*cos(a),d*cos(a)])
  }
  tube(path,col,id,n)
 }
 function mesh(mat,dynamic=false){
  const g=new T.BufferGeometry()
  for(const [name,a,k] of [['position',p,3],['dye',c,3],['uv',uv,2],['part',part,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,k))
  g.setIndex(idx);g.computeVertexNormals()
  if(dynamic)for(const key of ['position','normal'])g.attributes[key].setUsage(T.DynamicDrawUsage)
  const obj=new T.Mesh(g,mat)
  // Skinning changes the rest bounds. Use one conservative rider sphere.
  g.boundingSphere=new T.Sphere(V(),5.6)
  return obj
 }
 return {tube,oval,point,quad,mesh,bone(n){joint=n},count:()=>p.length/3}
}

function makeBroom(mat,random){
 const {tube,oval,mesh}=batch()
 // Bent ash shaft, ferrules and spiral leather grip.
 const height=shaft
 const line=(z,r)=>[0,height(z),z,r]
 const handle=[]
 for(let i=0;i<=38;i++)handle.push(line(lerp(-3.21,1.3,i/38),.069+.01*cos(i*.23)))
 tube(handle,0x8b4822,ash,16)
 for(let i=0;i<22;i++){
  const z=-2.12+.057*i
  tube([line(z,.079),line(z+.013,.088),line(z+.056,.081)],i%2?0x4c281f:hide,leather)
 }
 for(const z of [-3.18,-3.02,-2.14,-.87,.65,.76]){
  tube([line(z,.073),line(z+.015,.096),line(z+.053,.096),line(z+.066,.075)],gold,gilt,16)
 }
 oval(0,height(-3.21),-3.21,.092,.096,.127,gold,gilt)
 // Saddle, bound hazel twigs and a raised brass spine.
 saddle(tube,oval,true)
 tube([[0,-.46,.72,.07],[0,-.471,.95,.145],[0,-.486,1.29,.173],[0,-.519,1.7,.219],[0,-.565,2.24,.271],[0,-.647,2.69,.214],[0,-.734,3.17,.02]],0x653416,ash,23,.047)
 const woods=[0x724422,0x632f1b,0x86451c,0x995228,0x442012,0xb07736,0x4e2c1b]
 for(let i=0;i<157;i++){
  const a=2.39996*i,r=sqrt((i+.4)/157)
  const length=3.56-.412*r*r+.42*(random()-.5)
  const sway=random()*.3,wander=(random()-.5)*.19
  const twig=[]
  for(let j=0;j<8;j++){
   const t=j/7,z=lerp(.88,length,t),s=r*(.115+.263*sin(2.19*t)+.036*t-.151*t*t*t*t)
   const a1=a+t*.49+.14*sin(j*.83+sway)
   twig.push([cos(a1)*s+wander*t**4,-.489+sin(a1)*s*.88-.053*(z-.85)**2+.13*t*t*sway,z,.04*(1-.93*t*t),undefined,1.17-.297*t])
  }
  tube(twig,woods[Math.floor(random()*woods.length)],ash,4)
 }
 for(const [z,r,d,k] of [[.86,.15,.076,light],[1.01,.216,.186,gold],[1.25,.275,.036,light],[1.42,.308,.174,gold],[1.64,.354,.027,light]]){
  const band=(s,f)=>[0,-.49-.053*(z-.85)**2,s,r*f,r*f*.925]
  tube([band(z,.87),band(z+.008,1),band(z+d,1.024),band(z+d+.009,.87)],k,gilt,24,0,true)
 }
 return mesh(mat)
}

function makeUniform(mat){
 const {bone,tube,oval,mesh}=batch()
 bone(13)
 oval(0,.12,0,.437,.287,.317,breeches)
 tube([[0,.365,0,.42,.34],[0,.20,0,.50,.36],[0,.066,0,.53,.362]],robe,cloth,28,.039)
 bone(1)
 // A loose, high-waisted over-robe. The underlayer appears in the
 // triangular opening above the belt and under the wide elbow cuffs.
 tube([[0,.006,0,.525,.343],[0,.27,0,.486,.358],[0,.40,0,.417,.32],[0,.51,0,.41,.32],[0,.555,0,.458,.338],[0,.63,0,.458,.335],[0,.8,0,.457,.302],[0,1.12,0,.506,.314],[0,1.29,0,.552,.291],[0,1.421,0,.58,.248],[0,1.502,0,.483,.213],[0,1.574,0,.246,.171]],robe,cloth,40,.045)
 tube([[0,1.38,0,.18],[0,1.54,0,.165],[0,1.61,.006,.147],[0,1.676,.009,.144],[0,1.734,.008,.15],[0,1.79,.002,.164]],0xc5896e,skin,36)
 tube([[0,.397,0,.434,.349],[0,.483,0,.428,.346]],0x532825,leather,32)
 oval(0,.435,-.351,.088,.051,.018,0xb37934,gilt,12)
 tube([[0,1.22,-.192,.041,.16],[0,1.462,-.183,.207,.152],[0,1.548,-.14,.206,.119]],wine,cloth,22)
 for(const s of [-1,1]){
  const edge=[[0,1.154,-.334,.018],[s*.083,1.244,-.328,.029],[s*.217,1.412,-.261,.049],[s*.288,1.512,-.134,.062],[s*.34,1.531,.05,.04]]
  tube(edge,ochre,cloth,10)
  tube(edge.map(([x,y,z,r])=>[x+s*.053,y-.026,z+.01,r*.69]),red,cloth,10)
 }
 for(const j of [0,1,2]){
  const r=.218+.013*(2-j)
  tube([[0,1.475+j*.042,0,r,.246],[0,1.515+j*.042,0,r+.007,.243]],j===1?ochre:wine,cloth,28,.019)
 }
 // Embroidered breast badge with a crimped edge and a small raised motif.
 for(const i of [0,1]){
  const z=-.296-i*.008
  tube([[.316,.952+i*.02,z,.006,.009],[.316,1.016+i*.01,z,.074-.012*i,.011],[.316,1.146-i*.012,z,.09-.014*i,.016],[.316,1.166-i*.013,z,.082-.013*i,.012]],i?wine:ochre,cloth,16)
 }
 tube([[.302,1.017,-.317,.011],[.323,1.066,-.324,.019],[.303,1.101,-.328,.023],[.285,1.098,-.328,.009]],ochre,cloth,7)
 tube([[.317,1.062,-.324,.009],[.354,1.082,-.318,.008],[.348,1.126,-.315,.006]],ochre,cloth,7)
 // Rolled, double-sided hood gathered against the back of the neck.
 // The curved lip surrounds an inset, darker lining between the shoulders.
 tube([[0,1.066,.39,.065,.048],[0,1.095,.382,.206,.092],[0,1.216,.361,.351,.137],[0,1.375,.351,.399,.149],[0,1.478,.291,.385,.172],[0,1.519,.248,.346,.162]],0x5d1310,cloth,34,.063)
 for(let j=0;j<3;j++){
  const rim=[]
  for(let i=0;i<=26;i++){
   const t=i/26*PI,x=.345*cos(t),a=sin(t)
   rim.push([x*(1+.16*a),1.515-.202*a*a-.072*j*a+.024*sin(t*6)*a, .02+(.533-.033*j)*a,.021+.029*a])
  }
  tube(rim,j===0?0x98231c:robe,cloth,11,.058)
  if(j===0)tube(rim.map(([x,y,z])=>[x,y+.036,z+.023,.009]),ochre,cloth,7)
 }
 for(const side of [-1,1]){
  const x=.018*side
  tube([[x,1.07,.446,.008],[x,1.104,.498,.008],[x,1.165,.56,.009],[x,1.226,.578,.009],[x,1.302,.59,.008],[x,1.346,.554,.009]],ochre,cloth,7)
 }
 for(let i=0;i<2;i++){
  const base=3+5*i,s=2*i-1
  bone(base)
  const sleeve=[[.169,.054],[.145,.126],[.068,.191],[-.064,.224],[-.182,.21],[-.262,.198],[-.378,.203],[-.494,.222],[-.536,.205],[-.622,.232],[-.686,.237],[-.709,.236],[-.726,.219]]
  tube(sleeve.map(([y,r])=>[0,y,0,r]),robe,cloth,28,.044)
  // Follow the sleeve radius at each pleat. Straight strips disappear
  // under the ridges, leaving broken gold lines when seen from behind.
  for(const side of [-1,1]){
   tube(sleeve.slice(1,-1).map(([y,r],j)=>{
    const z=side*.026+.014*sin(j*.6),angle=Math.atan2(z,s*r)
    const radius=r*(1+.044*pleating(angle,(j+1)/12))
    return [s*(sqrt(radius*radius-z*z)+.001),y,z,.011]
   }),ochre,cloth,8)
  }
  for(const [y,r,w,c,t] of [[-.669,.241,.017,ochre,9.7],[-.7,.241,.015,ochre,10.6],[-.716,.234,.012,wine,11.4]]){
   tube([[0,y,0,r,r,1,t/12],[0,y-w,0,r-.001,r-.001,1,(t+.4)/12]],c,cloth,28,.044,true)
  }
  tube([[0,-.539,0,.173],[0,-.74,0,.161],[0,-.828,0,.158],[0,-.89,0,.115]],wine,cloth,18,.041)
  bone(base+1)
  tube([[0,.112,0,.071],[0,.035,0,.156],[0,-.063,0,.162],[0,-.164,0,.165],[0,-.219,0,.154],[0,-.349,0,.142],[0,-.613,0,.106],[0,-.749,0,.101]],wine,cloth,18,.048)
  // Fluted hide bracers, rolled binding and riveted straps.
  tube([[0,-.063,0,.169],[0,-.115,0,.199],[0,-.22,0,.192],[0,-.55,0,.143],[0,-.713,0,.131],[0,-.756,0,.119]],hide,leather,22,.015)
  for(let j=0;j<11;j++){
   const a=j*tau/11
   tube([[0,-.142,0,.191],[0,-.222,0,.188],[0,-.615,0,.134],[0,-.695,0,.128]].map(([,y,,r])=>[r*cos(a),y,r*sin(a),.017]),0x4e2920,leather,8)
  }
  for(const [y,r] of [[-.097,.205],[-.235,.204],[-.61,.153],[-.697,.148]]){
   tube([[0,y,0,r],[0,y-.037,0,r-.003]],0x321c18,leather,18)
   oval(s*r,y-.018,0,.012,.014,.014,0xb78248,gilt,7,4)
  }
  bone(base+2)
  oval(0,.058,0,.114,.133,.105,hide,leather)
  for(let j=-1;j<=2;j++){
   const z=(j-.5)*.057
   tube([[-.011,.07,z,.032],[.086,.071,z,.037],[.114,-.024,z,.034],[.063,-.087,z,.032],[-.002,-.098,z,.028]],0x452319,leather,7)
  }
  tube([[-.042,.138,-.06,.055],[-.097,.067,-.079,.051],[-.096,-.034,-.069,.047],[-.066,-.066,-.046,.039]],hide,leather,9)
  bone(base+3)
  tube([[0,.16,0,.122],[0,.029,0,.232],[0,-.274,0,.236],[0,-.53,0,.214],[0,-.8,0,.183],[0,-1.03,0,.155],[0,-1.13,0,.157],[0,-1.228,0,.146],[0,-1.323,0,.079]],breeches,cloth,20,.035)
  bone(base+4)
  tube([[0,.079,0,.087],[0,0,0,.148],[0,-.213,0,.142],[0,-.355,0,.148],[0,-.689,0,.11]],0xb2a284)
  tube([[0,-.196,0,.173],[0,-.253,0,.177],[0,-.318,0,.159],[0,-.491,0,.166],[0,-.803,0,.128],[0,-.954,0,.114],[0,-.989,0,.128],[0,-1.055,0,.111],[0,-1.169,0,.138],[0,-1.276,0,.149]],0x351c16,leather,16,.021)
  for(const [y,r] of [[-.221,.18],[-.333,.176],[-1.062,.145]]){
   tube([[0,y,0,r],[0,y-.048,0,r]],0x522c1d,leather,16)
   oval(i?.98*r:-.98*r,y-.021,0,.014,.038,.052,gold,gilt,8,6)
  }
  bone(14+i)
  for(let j=0;j<2;j++){
   const y=-1.27-j*.097
   tube([[0,y,.173,.105,.082-j*.048],[0,y,.113,.142,.114-j*.068],[0,y,-.103,.15,.121-j*.084],[0,y-.022,-.309,.159,.099-j*.063],[0,y-.032,-.481,.117,.076-j*.042],[0,y-.032,-.534,.051,.037-j*.018]],j?0x251d24:0x502a1f,leather,16)
  }
 }
 return mesh(mat)
}

function makeRobe(mat){
 const {point,quad,count,mesh}=batch()
 const w=80,h=48,drape=robeClearance(w,h)
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const s=i/w,t=j/h,f=2*s-1,k=count()
  point(s,t,0,robe,mantle,s,t,.78+.22*t-.12*f*f)
  if(j&&i)quad(k-w-2,k-w-1,k-1,k)
 }
 const veil=mesh(mat,true),g=veil.geometry,attr=g.attributes.position
 const q=V(),waist=V(),anchored=V()
 function update(gust,torso,wind,bend,walk,step,twist,heavy,world,root,dt,brace,sway){
  // The free hem continues forward after the saddle stops, gathering
  // fabric above the broom before the slipstream pulls it straight.
  const foldUp=.71*max(0,brace)
  const lift=walk?.262:1.13+wind*1.244-.56*foldUp
  const sink=walk?2.51:1.67-wind*1.239-.79*foldUp
  let k=0
  for(let j=0;j<=h;j++){
   const t=j/h,a=min(1,t/.3125),b=max(0,(t-.3125)/.6875)
   const phase=gust-8.4*b,shift=sin(phase+.69)
   const width=.56-.102*a+b*(.34+.45*wind+.48*foldUp)+.108*sin(b*PI)
   const drift=b*b*(bend*.92+.074*shift+.083*walk*sin(step)-.51*sway)
   for(let i=0;i<=w;i++){
    const f=i/w*2-1,edge=f*f,d=abs(f)
    const ripple=.053*sin(f*14.17+a+shift*.42)+.024*cos(f*21.3-t*3.1)+.052*cos(f*7.71-a)
    const patch=(1-min(1,b*3))*(1-edge)
    // Keep the side pleats outside the raised belt as the cloth wraps
    // around the hips. Fade the allowance below the waist.
    const belt=a*a*max(0,1-b*4)*edge
    // Small tension folds radiate from the shoulder seams, with a line of
    // deeper creases opening below the waist as the loose fabric fills.
    const pull=.014*sin(24*a+9*d+shift*.45)*edge*sin(a*PI)
    const creases=.014*sin(f*26+phase*.48+sin(f*9+a))*sin(b*PI)
    const fold=(.164+.836*a*a+.72*b)*ripple*(1-.69*patch)+.037*patch+.123*belt+pull+creases
    const facing=twist*edge*min(1,a*3)*max(0,1-b*5)
    // Gather from both shoulders into a central fan of pleats. The
    // waist stays square to the saddle when the head turns back.
    q.set(f*width,1.454-1.039*a,.308+.104*a+fold-.202*edge+.094*facing).applyMatrix4(torso)
    waist.set(f*width,.292,.452+fold-.226*edge).applyMatrix4(torso)
    anchored.set(f*(width+.065*facing),.373,.473+fold-.25*edge+.083*facing)
    waist.lerp(anchored,twist)
    q.lerp(waist,min(1,b*5+twist*a**3))
    const billow=wind*(.135*sin(phase+f*2.74)+.064*cos(phase*1.3-f*6.1))
    const front=.14*sin(b*PI)*wind
    q.y+=-b*sink+b*(wind*fold+billow-(walk?.055:.55)*edge)+front
    q.z+=b*(lift+.086*cos(f*5.83+phase)-.226*edge)+sin(b*PI)*(.143-.29*edge)
    if(!walk&&q.z>.24){
     // Sweep the robe over the bound twigs without pulling the outside
     // corners through the rider's legs or the saddle.
     const ease=min(1,(q.z-.24)*1.65)
     q.y+=ease*max(0,.246-q.y)*max(0,1-(d*1.89)**3)
    }
    // Wrap the free sides around the rider rather than leaving a flat
    // cape behind the waist. The saddle raises the central folds.
    const wrap=edge*edge*min(1,a*a)*(.691+.42*sin(PI*b))
    q.z-=wrap*(walk?.734:heavy?.294:.575)
    q.y-=wrap*(walk?.012:heavy?.081:.36)
    if(heavy)q.y+=b*(.54-.17*edge)+.126*sin(b*PI)
    if(walk){
     // On foot the side gores hang down either side of the legs, with
     // room for a swinging knee and a vent along the front seam.
     const spread=.5+.27*b+.035*shift
     const u=f*2.57
     const s=min(1,b*5)
     q.x=lerp(q.x,spread*sin(u)+fold*.51*sin(u),s)
     q.z=lerp(q.z,.012+(.394+.52*b)*cos(u)+fold,s)
    }
    q.x+=drift+f*(wrap*(walk?0:.113)+.088*belt)
    // As the rider coasts, the skirt can settle against the hips. Guide
    // the pleats around the breeches before checking external obstacles.
    if(!walk&&!heavy&&q.y<.52&&q.y>-.31){
     const r=sqrt((q.x/.602)**2+(q.z/.409)**2)
     if(r<1.08){
      const weight=T.MathUtils.smoothstep(q.y,-.31,.02)*(1-T.MathUtils.smoothstep(q.y,.27,.52))
      const push=r<.92?1-r:(1.08-r)**2/.32
      const scale=1+weight*push/max(.1,r)
      q.x*=scale;q.z*=scale
     }
    }
    attr.setXYZ(k++,q.x,q.y,q.z)
   }
  }
  drape(world,root,attr,dt)
  attr.needsUpdate=true;g.computeVertexNormals()
 }
 return {veil,update}
}

export function makeRider(lights,portrait){
 const root=new T.Group(),pose=Array.from({length:16},()=>new T.Matrix4())
 const mat=embroidery(lights,pose)
 mat.defaultAttributeValues.shut=[0,0,0]
 mat.defaultAttributeValues.lift=[0]
 let seed=1951
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const broom=makeBroom(mat,random),rider=makeUniform(mat),tails=makeRobe(mat)
 const head=new T.Mesh(portrait.geo,[mat,clearGlass(mat)])
 head.name='Harry • Blender portrait'
 root.name='Harry Potter'
 broom.name='Nimbus 2000';rider.name='Gryffindor Quidditch robes';tails.veil.name='Windward folds'
 root.add(broom,rider,tails.veil,head)
 const down=V(0,-1,0),direction=V(),bend=V(),joint=V(),tmp=V(),origin=V(),end=V()
 const spine=new T.Matrix4(),quat=new T.Quaternion(),euler=new T.Euler()
 function rotate(index,x,y,z,pos){
  pose[index].makeRotationFromEuler(euler.set(x,y,z,'YXZ')).setPosition(pos)
 }
 function segment(index,a,b){
  quat.setFromUnitVectors(down,tmp.subVectors(b,a).normalize())
  pose[index].makeRotationFromQuaternion(quat).setPosition(a)
 }
 // Analytic two-link IK. Elbows track the grips even during a tuck.
 function limb(index,a,b,L,M,x,y,z){
  direction.subVectors(b,a)
  const reach=direction.length()
  const d=min(reach,L+M-.0001)
  direction.normalize()
  bend.set(x,y,z).addScaledVector(direction,-bend.dot(direction)).normalize()
  const m=(L*L-M*M+d*d)/(2*d)
  joint.copy(a).addScaledVector(direction,m).addScaledVector(bend,sqrt(max(0,L*L-m*m)))
  segment(index,a,joint);segment(index+1,joint,b)
  // At the extremes of the gait keep the gauntlet attached to the hand.
  if(reach>L+M)pose[index+1].scale(tmp.set(1,(reach-L)/M,1))
 }
 let wind=-1,bankLag=0,stride=0,flutter=0
 function update(t,dt,{speed=0,bank=0,pitch=0,walk=false,heavy=false,glance=0,reach=0,eyeTarget,brace=0,sway=0}={},world){
  const pace=Math.abs(speed),gait=walk?min(1,pace/4):0
  const target=walk?.025:min(1,.18+pace/83)
  wind=wind<0?target:lerp(wind,target,1-exp(-dt*5.8))
  bankLag=lerp(bankLag,bank,1-exp(-dt*5.3))
  stride+=min(15,pace*2.15)*dt
  flutter+=dt*(1.8+wind*3.5)
  broom.visible=!walk&&!heavy
  const bob=walk?-.121-.106*gait*cos(stride)**2:heavy?.01*sin(t*2.2):0
  const turn=walk||heavy?0:glance
  const blink=(t+1.238)%4.076
  mat.uniforms.blink.value=max(exp(-(((blink-.16)/.052)**2)),min(1,1.3*(brace*brace+sway*sway)))
  mat.uniforms.lookBack.value=turn
  mat.uniforms.gaze.value=(eyeTarget??.0115*turn)-.002*bank+.0013*sin(1.84*t)
  const lean=walk?-.056-gait*.071:(heavy?-.233:-.347-.373*wind+.016*sin(t*2.45)+turn*.355*wind)-.37*brace
  const leanSide=walk?.043*gait*sin(stride):.175*bankLag+.2*sway
  origin.set(0,bob,0)
  rotate(13,0,0,0,origin)
  rotate(1,lean,walk?.109*gait*cos(stride):.043*bank,leanSide,origin)
  // The body twists above the hips as Harry checks over his shoulder.
  if(turn)pose[1].multiply(spine.makeRotationY(-.823*turn))
  origin.set(0,1.548,-.073).applyMatrix4(pose[1])
  rotate(2,-.083-.058*wind-.29*pitch+.017*sin(t*3.36)+.095*turn-.39*brace,.59*bank+.073*sin(t*1.028)-2.136*turn,-.22*bankLag+.049*turn+.28*sway,origin)
  for(let i=0;i<2;i++){
   const base=3+i*5,s=i*2-1
   origin.set(.524*s,1.368,.001).applyMatrix4(pose[1])
   if(walk){
    const sway=s*gait*cos(stride)
    end.set(s*.652,-.183+bob+.134*sway*sway,.53*sway-.116)
    rotate(base+2,.18,s*1.4,0,end)
   }else{
    const z=heavy?-.973:-1.48+.15*s+.154*turn
    end.set(heavy?s*.273:0,(heavy?.36:shaft(z))+.022,z)
    if(s===1&&turn){
     const free=turn*(2-turn)
     end.lerp(tmp.set(.767,.11,-.694),free)
     end.x+=.158*sin(PI*free)
    }
    if(s===1&&reach)end.lerp(tmp.set(.87,.91,-2.19),reach)
    rotate(base+2,heavy?-.249:gripAngle(z)*(s===1?1-reach:1),0,s*.57+(s===1?1.48*reach:0),end)
   }
   limb(base,origin,end,.81,.816,s*.91,-.253,1)
   origin.set(s*(walk||heavy?.251:.302),.113+bob,0)
   if(walk){
    const reach=gait*s*cos(stride)
    end.set(s*.251,-2.414+.294*gait*max(0,-s*sin(stride)),-reach*.73)
   }else if(heavy)end.set(s*1.061,-1.763,.246)
   else end.set(s*.62,-1.195,.46)
   limb(base+3,origin,end,1.215,1.215,s*(heavy?1.24:.18),0,-1)
   const ankle=walk?-.36*gait*max(0,-s*sin(stride)):-.071
   tmp.set(0,1.215*cos(ankle),1.215*sin(ankle)).add(end)
   rotate(14+i,ankle,-s*.075,0,tmp)
  }
  tails.update(flutter,pose[1],wind,bankLag,Number(walk),stride,turn,heavy,world,root,dt,brace,sway)
 }
 update(0,0,{speed:85})
 function focus(out){
  return out.set(0,.333,0).applyMatrix4(pose[2]).applyQuaternion(root.quaternion).add(root.position)
 }
 function reflect(inLake){head.geometry=inLake?portrait.lake:portrait.geo}
 function glove(out){return out.set(-.036,-.055,-.054).applyMatrix4(pose[10]).applyQuaternion(root.quaternion).add(root.position)}
 return {root,update,focus,reflect,glove}
}

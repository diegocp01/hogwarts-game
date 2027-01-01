import {wrapGrip} from './gloves.js'
// Harry in the Quidditch kit from the supplied photographs.
// Rigid parts share a palette of joint matrices. A separate surface carries
// the robe from the rider’s shoulders over the broom or the saddle.
import {batch,pleating} from './loft.js'
import {armReach,openAmount,supportGlove,followWrist,handHeel,orientPalm,gloveSurface,seat,snitchRadius} from './ballContact.js'
import {shaft,gripAngle,gripZ,saddle} from './broom.js'
import {robeClearance} from './flightClearance.js'
import {shirtMark,twill,grainMap,bracer,kit} from './quidditchKit.js'
import {clearGlass} from './riderHead.js'
import * as T from 'three'
import {shadowGLSL} from './shadows.js'
import {lampGLSL} from './lanterns.js'

const {sin,cos,PI,min,max,sqrt,exp,abs}=Math, tau=2*PI
const V=(x,y,z)=>new T.Vector3(x,y,z)
const lerp=(a,b,u)=>a+(b-a)*u
const cloth=0,gilt=1,leather=2,skin=3,ash=5,mantle=7
const {robe,red,wine,trim:ochre,brass:gold,hide,trousers:breeches}=kit


export function embroidery(lights,pose){
 const sun=lights.sun||{value:V(.2,.42,1).normalize()}
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{...lights,sun,shirt:{value:shirtMark()},weave:{value:twill()},hideGrain:{value:grainMap()},blink:{value:0},gaze:{value:0},lookBack:{value:0},pose:{value:pose},night:lights.night||{value:0},dusk:lights.dusk||{value:.65}},
  vertexShader:`
   attribute vec3 dye;
   attribute vec3 shut;
   attribute float lift;
   attribute vec2 part;
   #ifdef SQUAD
    uniform highp sampler2D joints;
    uniform float tempo;
    varying float shirtIndex;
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
     shirtIndex=player;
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
    varying float shirtIndex;
   #endif
   uniform vec3 sun;
   uniform float night,dusk;
   uniform sampler2D shirt,weave,hideGrain;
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
    }else if(id==15||id==16){
     // Oiled walnut leather. The hide wears lighter along the folded
     // edges, with paler pores in the parts that catch the light.
     vec2 leatherUV=st*(id==16?vec2(2.,1.3):vec2(.94,.77));
     vec3 nap=texture2D(hideGrain,leatherUV).rgb;
     float across=abs(sin(6.283*st.x));
     float seam=stitch(across-.47,.034)*smoothstep(.04,.15,st.y)*(1.-smoothstep(.73,.9,st.y));
     float edging=1.-smoothstep(.0,.11,min(st.y,1.-st.y));
     float pale=id==15?seam*.54:edging*.36;
     c*=.91+.43*(nap.r-.5)+.35*(nap.g-.5);
     if(id==15)c*=.66+.34*across;
     c+=vec3(.105,.075,.041)*(nap.b*(.55+pale)+pale);
     shine=.105+.092*nap.g;gloss=19.+16.*nap.r;sheen=.114;
    }else if(id==14){
     float lap=st.y*14.+st.x;
     float edge=fract(lap);
     float aa=max(.002,fwidth(lap));
     float level=1.-smoothstep(.16,.51,aa);
     c*=1.+.125*grain+level*(.14*sin(6.283*edge)-.49*stitch(edge-.1,.044)+.19*stitch(edge-.18,.026));
     shine=.15;gloss=29.;sheen=.1;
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
    }else if(id==3||id==9||id==13){
     shine=.038;gloss=26.;wrap=.34;sheen=.037;
     #ifdef SQUAD
      if(id==13){
       vec2 cell=st*vec2(154.,80.);
       cell=mat2(.8,.6,-.6,.8)*cell;
       vec2 grid=floor(cell);
       float spotChance=hash(grid);
       float aa=length(fwidth(cell));
       float spots=1.-smoothstep(.11,.24+.36*aa,length(fract(cell)-.18-.64*vec2(hash(grid+9.),hash(grid+7.))));
       float cheek=1.-smoothstep(.025,.12,abs(st.y-.34));
       float pores=hash(floor(cell*5.))-.5;
       c*=1.+(.086*pores-.208*cheek*spots*step(.83,spotChance))*(1.-smoothstep(.2,1.,aa));
      }
     #endif
    }else if(id==4||id==5){
     float w=st.x*106.+3.*sin(st.y*6.+st.x*27.);
     float fiber=(.14*sin(w)+.07*sin(w*3.8))*(1.-smoothstep(.3,4.,fwidth(w)));
     c*=.97+fiber+.11*grain;
     shine=id==4?.044:.115;gloss=id==4?18.:35.;sheen=id==4?.061:.17;
    }else{
     vec2 repeatUV=st*(id==7?vec2(1.86,4.78):vec2(1.44,1.18));
     vec2 yarn=texture2D(weave,repeatUV).rg-.5;
     c*=1.+.38*yarn.r;
     if(id==0||id==7||id==12){
      vec3 thread=texture2D(hideGrain,repeatUV*vec2(1.1,.74)).rgb;
      c*=1.+.16*(thread.r-.5)+.18*(thread.g-.5);
     }
     // Wool has a broad, coloured sheen. Keep the warm glint for trim.
     shine=.024;gloss=11.;sheen=.085;
     #ifdef SQUAD
      if(id==12){
       vec2 cell=vec2(mod(shirtIndex,4.),floor(shirtIndex*.25));
       vec2 local=vec2(.5+(st.x-.5)*(1.39+.47*st.y),(st.y-.126)/.416);
       vec2 printUV=.25*(cell+clamp(local,.016,.984));
       float ink=texture2D(shirt,printUV,-.38).a;
       float hem=min(min(st.x,1.-st.x),1.77*(1.-st.y));
       float braid=stitch(hem-.04,.0035);
       vec3 dye=shirtIndex<5.5?vec3(.855,.63,.337):vec3(.75,.83,.78);
       c=mix(c,dye*(1.+.29*yarn.g),max(smoothstep(.08,.92,ink),braid));
       shine+=.14*ink+.1*braid;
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
      c=mix(c,vec3(.59,.401,.184)*(1.+.39*yarn.g),piping);
      shine+=.115*piping;
      // Compensate for the changing width where the pleats begin to open.
      vec2 printUV=vec2(.5+(st.x-.5)*(1.+smoothstep(.30,.365,st.y)*.37),(st.y-.106)/.302);
      vec2 bevel=vec2(.005,.004);
      float ink=texture2D(shirt,printUV,-.38).a;
      float above=texture2D(shirt,printUV-bevel).a;
      float below=texture2D(shirt,printUV+bevel).a;
      c*=1.-.48*above;
      float threadLight=.96+.23*yarn.g+.21*(below-above);
      c=mix(c,vec3(.855,.63,.337)*threadLight,smoothstep(.065,.935,ink));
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
    if(id==3||id==9||id==13){
     // A broader warm response around the terminator on exposed skin.
     light+=direct*lit*vec3(.067,.025,.016)*(1.-smoothstep(.01,.66,abs(facing)));
     light=mix(light,airy+direct*lit*.32,.105);
    }
    bool worn=id==14||id==15||id==16;
    if(worn)light=mix(light,vec3(dot(light,vec3(.3,.55,.15))),.52);
    vec3 glint=lit*(worn?mix(direct,vec3(.79,.825,.9),.67):direct)*sparkle;
    ${lights.torches?'lightFromLamps(P,n,n,v,shine,gloss,light,glint);':''}
    vec3 color=c*light+glint;
    color+=pow(rim,2.85)*sheen*(sky+direct*lit*sat(.32+facing));
    float peak=max(color.r,max(color.g,color.b));
    if(peak>.7)color*=(1.-.3*exp(-3.33*(peak-.7)))/peak;
    gl_FragColor=vec4(color,1.);
   }`
 })
}

function makeBroom(mat,random){
 const parts=batch(),{tube,oval,mesh}=parts
 // Straight ash shaft, ferrules and spiral leather grip.
 const height=shaft
 const line=(z,r)=>[0,height(z),z,r]
 const handle=[]
 for(let i=0;i<=38;i++)handle.push(line(lerp(-3.21,1.3,i/38),.063+.007*cos(i*.23)))
 tube(handle,0x895836,ash,16)
 wrapGrip(parts,line,-2.115,-.84,24,20)
 for(const z of [-3.18,-3.02,-2.14,-.87,.65,.76]){
  tube([line(z,.073),line(z+.015,.096),line(z+.053,.096),line(z+.066,.075)],gold,gilt,16)
 }
 oval(0,height(-3.21),-3.21,.092,.096,.127,gold,gilt)
 // Saddle, bound hazel twigs and a raised brass spine.
 saddle(tube,oval,true)
 tube([[.72,.07],[.95,.145],[1.29,.173],[1.7,.219],[2.24,.271],[2.69,.214],[3.17,.02]].map(([z,r])=>line(z,r)),0x653416,ash,23,.047)
 const woods=[0x724422,0x632f1b,0x86451c,0x995228,0x442012,0xb07736,0x4e2c1b]
 for(let i=0;i<157;i++){
  const a=2.39996*i,r=sqrt((i+.4)/157)
  const length=3.56-.412*r*r+.42*(random()-.5)
  const sway=random()*.3,wander=(random()-.5)*.19
  const twig=[]
  for(let j=0;j<8;j++){
   const t=j/7,z=lerp(.88,length,t),s=r*(.115+.263*sin(2.19*t)+.036*t-.151*t*t*t*t)
   const a1=a+t*.49+.14*sin(j*.83+sway)
   twig.push([cos(a1)*s+wander*t**4,height(z)+sin(a1)*s*.88+.13*t*t*sway,z,.04*(1-.93*t*t),undefined,1.17-.297*t])
  }
  tube(twig,woods[Math.floor(random()*woods.length)],ash,4)
 }
 for(const [z,r,d,k] of [[.86,.15,.076,light],[1.01,.216,.186,gold],[1.25,.275,.036,light],[1.42,.308,.174,gold],[1.64,.354,.027,light]]){
  const band=(s,f)=>[0,height(s),s,r*f,r*f*.925]
  tube([band(z,.87),band(z+.008,1),band(z+d,1.024),band(z+d+.009,.87)],k,gilt,24,0,true)
 }
 return mesh(mat)
}

function makeUniform(mat){
 const parts=batch(),{bone,tube,oval,mesh}=parts
 let grasp
 bone(13)
 oval(0,.12,0,.437,.287,.317,breeches)
 tube([[0,.365,0,.42,.34],[0,.20,0,.50,.36],[0,.066,0,.53,.362]],robe,cloth,28,.039)
 bone(1)
 // A loose, high-waisted over-robe. The underlayer appears in the
 // triangular opening above the belt and under the wide elbow cuffs.
 tube([[0,.006,0,.525,.343],[0,.27,0,.486,.358],[0,.40,0,.417,.32],[0,.51,0,.41,.32],[0,.555,0,.458,.338],[0,.63,0,.458,.335],[0,.8,0,.457,.302],[0,1.12,0,.506,.314],[0,1.29,0,.552,.291],[0,1.421,0,.58,.248],[0,1.502,0,.483,.213],[0,1.574,0,.246,.171]],robe,cloth,40,.045)
 tube([[0,1.38,0,.18],[0,1.54,0,.165],[0,1.61,.006,.147],[0,1.676,.009,.144],[0,1.734,.008,.15],[0,1.79,.002,.164]],0xc5896e,skin,36)
 tube([[0,.397,0,.434,.349],[0,.483,0,.428,.346]],0x302422,leather,32)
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
 tube([[0,1.066,.39,.065,.048],[0,1.095,.382,.206,.092],[0,1.216,.361,.351,.137],[0,1.375,.351,.399,.149],[0,1.478,.291,.385,.172],[0,1.519,.248,.346,.162]],wine,cloth,34,.063)
 for(let j=0;j<3;j++){
  const rim=[]
  for(let i=0;i<=26;i++){
   const t=i/26*PI,x=.345*cos(t),a=sin(t)
   rim.push([x*(1+.16*a),1.515-.202*a*a-.072*j*a+.024*sin(t*6)*a, .02+(.533-.033*j)*a,.021+.029*a])
  }
  tube(rim,j===0?red:robe,cloth,11,.058)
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
  bracer(parts,s)
  bone(base+2)
  if(s>0)grasp=gloveSurface(parts,snitchRadius)
  else supportGlove(parts)
  bone(base+3)
  tube([[0,.16,0,.122],[0,.029,0,.232],[0,-.274,0,.236],[0,-.53,0,.214],[0,-.8,0,.183],[0,-1.03,0,.155],[0,-1.13,0,.157],[0,-1.228,0,.146],[0,-1.323,0,.079]],breeches,cloth,20,.035)
  bone(base+4)
  tube([[0,.079,0,.087],[0,0,0,.148],[0,-.213,0,.142],[0,-.355,0,.148],[0,-.689,0,.11]],0xb2a284)
  tube([[0,-.196,0,.173],[0,-.253,0,.177],[0,-.318,0,.159],[0,-.491,0,.166],[0,-.803,0,.128],[0,-.954,0,.114],[0,-.989,0,.128],[0,-1.055,0,.111],[0,-1.169,0,.138],[0,-1.276,0,.149]],0x351c16,leather,16,.021)
  for(const [y,r] of [[-.221,.18],[-.333,.176],[-1.062,.145]]){
   tube([[0,y,0,r],[0,y-.048,0,r]],0x342a25,leather,16)
   oval(i?.98*r:-.98*r,y-.021,0,.014,.038,.052,gold,gilt,8,6)
  }
  bone(14+i)
  for(let j=0;j<2;j++){
   const y=-1.27-j*.097
   tube([[0,y,.173,.105,.082-j*.048],[0,y,.113,.142,.114-j*.068],[0,y,-.103,.15,.121-j*.084],[0,y-.022,-.309,.159,.099-j*.063],[0,y-.032,-.481,.117,.076-j*.042],[0,y-.032,-.534,.051,.037-j*.018]],j?0x251d24:0x2b2121,leather,16)
  }
 }
 return {body:mesh(mat),grasp}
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
 const broom=makeBroom(mat,random),{body:rider,grasp}=makeUniform(mat),tails=makeRobe(mat)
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
 function update(t,dt,{speed=0,bank=0,pitch=0,walk=false,heavy=false,glance=0,reach=0,curl=0,shock=0,draw=0,eyeTarget,brace=0,sway=0}={},world){
  grasp(rider,walk||heavy?0:reach,curl)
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
  // Keep the rear shoulder within arm's reach when looking behind.
  // The head can turn farther than the torso without losing the grip.
  const lean=walk?-.056-gait*.071:(heavy?-.233:lerp(-.347-.373*wind,-.4,turn)+.016*sin(t*2.45))-.37*brace
  const leanSide=walk?.043*gait*sin(stride):.175*bankLag+.2*sway
  origin.set(0,bob,0)
  rotate(13,0,0,0,origin)
  rotate(1,lean,walk?.109*gait*cos(stride):.043*bank,leanSide,origin)
  // The body twists above the hips as Harry checks over his shoulder.
  if(turn)pose[1].multiply(spine.makeRotationY(-.823*turn))
  origin.set(0,1.548,-.073).applyMatrix4(pose[1])
  rotate(2,-.083-.058*wind-.29*pitch+.017*sin(t*3.36)+.063*turn-.39*brace,.59*bank+.073*sin(t*1.028)-2.136*turn,-.22*bankLag+.049*turn+.28*sway,origin)
  for(let i=0;i<2;i++){
   const base=3+i*5,s=i*2-1
   origin.set(.524*s,1.368,.001).applyMatrix4(pose[1])
   // Drop the near shoulder as the head turns over it.
   if(s>0){origin.y-=.126*turn;origin.z-=.121*turn}
   if(walk){
    const sway=s*gait*cos(stride)
    end.set(s*.652,-.183+bob+.134*sway*sway,.53*sway-.116)
    orientPalm(pose[base+2],end,0,0,snitchRadius,s)
   }else{
    const z=heavy?-.973:gripZ(s)+.196*turn
    end.set(heavy?s*.273:0,heavy?.36:shaft(z),z)
    if(s===1&&reach)end.lerp(tmp.set(.87-.03*draw,1.28-.49*shock-.04*draw,-2.19+shock+.38*draw),armReach(reach))
    orientPalm(pose[base+2],end,heavy?-.249:gripAngle,heavy||s<0?0:reach,snitchRadius,s)
    // Local X is the shaft. Roll the fist until the cuff lines up with
    // the incoming forearm, then solve the elbow from that wrist.
    if(!heavy){
     const roll=s<0?.85:(1+.2*turn)*(1-openAmount(reach))
     pose[base+2].multiply(spine.makeRotationX(roll))
    }
   }
   handHeel(end,pose[base+2],walk||heavy||s<0?0:reach,s)
   const fold=s>0&&!walk&&!heavy?draw:0
   // Drop the elbow as the Snitch comes in. The forearm carries the
   // glove uphill without bending the wrist to present the catch.
   limb(base,origin,end,.81,.816,s*.91,-.253-.327*fold,1-.54*fold)
   if(s>0&&reach&&!walk&&!heavy)followWrist(pose[base+2],joint,end,reach,fold)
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
 function glove(out,normal,orientation){
  orientation?.setFromRotationMatrix(pose[10]).premultiply(root.quaternion)
  normal?.set(0,1,0).transformDirection(pose[10]).applyQuaternion(root.quaternion)
  return seat(out,pose[10],snitchRadius).applyQuaternion(root.quaternion).add(root.position)
 }
 return {root,update,focus,reflect,glove}
}

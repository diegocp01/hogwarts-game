import {lampGLSL} from './lanterns.js'
import {windowBeam} from './sunbeams.js'
import {mapsPath,useBake} from './quality.js'
import {craftGLSL,metalSurfaces,panes} from './craft.js'
import {shadowGLSL,shadowAtlas} from './shadows.js'
import * as T from 'three'
import {createLake} from './water.js'
import {masonryGLSL,masonrySurfaces} from './masonry.js'
import {geologyGLSL,geologySurfaces,movingRock} from './geology.js'
export const shared=/*glsl*/`
uniform float dusk,night,under,motion;
uniform bool liveFire;
uniform vec2 section;
uniform vec3 passage;
uniform vec3 sun;
#ifdef LUNAR
uniform sampler2D lunar;
#endif
uniform sampler2D cloudy,evening;
${shadowGLSL}
float sat(float f){return clamp(f,0.,1.);}
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 uv){
 vec2 a=floor(uv),b=fract(uv);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}
vec3 sky(vec3 dir){
 vec2 uv=vec2(atan(dir.x,dir.z)*.159155+.098,asin(clamp(dir.y,-1.,1.))*.269+.551);
 // Derivatives of longitude must wrap at the equirectangular seam.
 vec2 du=dFdx(uv),dv=dFdy(uv);
 du.x-=round(du.x);dv.x-=round(dv.x);
 vec3 c=textureGrad(cloudy,uv,du*.616,dv*.616).rgb;
 vec3 b=textureGrad(evening,uv+vec2(.019,.0),du,dv).rgb;
 c=mix(c*vec3(.92,1.,1.05),b*vec3(1.21,1.06,.935),dusk);
 float band=exp(-abs(dir.y-.067)*6.8);
 c=mix(vec3(.83,.814,.789),c,smoothstep(-.122,.236,dir.y));
 c*=mix(vec3(.94,.997,1.06),vec3(1.094,1.,.896),dusk*band);
 c+=vec3(.075,.027,.008)*dusk*band;
 float glow=sat(dot(dir,normalize(vec3(sun.x,sun.y*.49,sun.z))));
 c+=vec3(.43,.27,.12)*pow(glow,12.)*(.35+dusk*.65);
 c=mix(c,vec3(.078,.14,.23)+vec3(.155,.205,.27)*c,night);
 vec2 coords=uv*vec2(1590.,2080.);
 float pixel=clamp(length(fwidth(coords)),.025,1.);
 float starFade=smoothstep(.994,1.,hash(floor(coords)));
 float rStar=length(fract(coords)-.5);
 float stars=starFade*(1.-smoothstep(.015,.079+pixel*.52,rStar))*smoothstep(.012,.39,dir.y);
 c+=night*stars*min(1.,.24/pixel);
 float sunArc=length(dir-sun);
 c+=vec3(.61,.431,.174)*(.75*exp(-sunArc*49.)+.38*exp(-sunArc*12.))*(1.-night);
 #ifdef LUNAR
 if(night>.1){
  vec3 centre=normalize(vec3(-.918,.145,-.515));
  vec3 right=normalize(cross(centre,vec3(0.,1.,0.)));
  vec3 up=cross(right,centre);
  float r=.0198;
  vec2 q=vec2(dot(dir,right),dot(dir,up))/r;
  float l=length(dir-centre)/r;
  float edge=max(.009,fwidth(l));
  float glow=exp(-l*.21)*.146+.22*exp(-l*1.12)+.052*exp(-.037*l);
  c+=vec3(.781,.884,1.)*glow;
  if(l<1.+edge){
   vec3 n=normalize(vec3(q,sqrt(max(.0,1.-dot(q,q)))));
   vec2 uvL=vec2(.5+atan(n.x,n.z)*.159155,.5+asin(n.y)*.31831);
   vec3 albedo=texture2D(lunar,uvL).rgb;
   float face=sat(dot(n,normalize(vec3(-.17,.21,1.))));
   vec3 disc=pow(albedo,vec3(1.34))*vec3(1.17,1.208,1.237)*(.66+.42*sqrt(face))+.19;
   c=mix(c,disc,1.-smoothstep(1.-edge,1.+edge,l));
  }
 }
 #endif
 return c;
}
vec3 mist(vec3 color,vec3 p){
 vec3 eye=p-cameraPosition;
 float d=length(eye);
 float fog=1.-exp(-max(0.,d-255.)*(.000069+.000022*dusk)*exp(-clamp(p.y,-240.,400.)*.0012));
 fog=mix(fog,.91,smoothstep(1530.,6760.,d)*.92);
 vec3 haze=mix(vec3(.705,.772,.827),vec3(.695,.674,.684),dusk);
 haze+=pow(sat(dot(eye/d,sun)),5.)*vec3(.36,.216,.122);
 haze=mix(haze,vec3(.111,.18,.283),night);
 return mix(color,haze,fog);
}
`
// The instanced woodland has one material, so it can skip the building and
// terrain texture stack. Use the same light direction, shadows and valley haze.
export function pineMaterial(lights,needles){
 return new T.ShaderMaterial({
  side:T.DoubleSide,alphaToCoverage:true,
  uniforms:{...lights.uniforms,needles:{value:needles}},
  vertexShader:/*glsl*/`
   attribute vec4 surface;
   varying vec2 tex,tint;
   varying vec3 pos,norm;
   void main(){
    pos=(instanceMatrix*vec4(position,1.)).xyz;
    norm=normalize(mat3(instanceMatrix)*normal);
    tex=uv;
    tint=vec2(surface.y*instanceColor.g,surface.w+instanceColor.r);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }
  `,
  fragmentShader:shared+/*glsl*/`
   uniform sampler2D needles;
   varying vec2 tex,tint;
   varying vec3 pos,norm;
   void main(){
    vec4 pine=texture2D(needles,tex);
    bool wood=tex.x<0.;
    float mip=smoothstep(.018,.12,max(fwidth(tex.x),fwidth(tex.y)));
    if(pos.y<under||(!wood&&pine.a<mix(.308,.171,mip)))discard;
    vec3 V=normalize(cameraPosition-pos);
    vec3 N=normalize(norm);
    vec3 direct=mix(vec3(1.01,1.,.858),vec3(1.312,.865,.47),dusk);
    direct=mix(direct,vec3(.209,.269,.365),night);
    vec3 ambient=mix(vec3(.495,.596,.709),vec3(.366,.454,.587),dusk);
    ambient=mix(ambient,vec3(.129,.208,.284),night);
    float visibility=sunVisibility(pos+vec3(0.,.32,0.));
    float through=pow(sat(dot(-V,sun)),4.)*(1.-night);
    float lit=sat(.37+.59*dot(N,sun))*(.19+.81*visibility);
    vec3 light=ambient*(.811+.31*N.y)+direct*(lit+.43*through*visibility);
    float pigment=pine.r/max(.107,pine.a);
    float gain=tint.x*(wood?1.:.46+.946*pigment);
    vec3 albedo=mix(vec3(.121,.184,.143),vec3(.259,.287,.162),sat(tint.y));
    if(wood)albedo=vec3(.259,.176,.105)*(.84+.46*noise(pos.xz*4.+pos.y*.51));
    albedo*=gain*(.74+noise(pos.xz*.034)*.46);
    gl_FragColor=vec4(mist(albedo*light,pos),1.);
   }
  `
 })
}
const vertexShader=/*glsl*/`
uniform float flicker;
attribute vec4 surface;
#ifdef BAKED
 attribute vec2 uv1;
 varying vec2 lightUV;
#endif
varying vec4 attrib;
varying vec3 pos,norm;
varying vec2 tex;
void main(){
 #ifdef BAKED
  lightUV=uv1;
 #endif
 attrib=surface;
 pos=position;
 norm=normal;
 tex=uv;
 if(surface.x==36.){
  float t=flicker*11.+position.z*3.;
  pos.zy+=vec2(.13*sin(t),.18*sin(1.37*t))*uv.y;
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
`
const fragmentShader=shared+/*glsl*/`
uniform float flicker;
#ifdef BAKED
 uniform sampler2D roomBake;
 uniform float bakeMix,exposure,roomId;
 #ifdef ROOM_BAKED
 ${windowBeam}
 #endif
 varying vec2 lightUV;
#endif
${lampGLSL}
uniform sampler2D stone,stoneN,slate,slateN,timber,timberN,floorTex,floorTexN,rock,rockN,crag,cragN,turf;
#ifdef STAIRCASE
uniform sampler2D galleryArt;
#elif defined(WINDOW_FIELD)
uniform highp sampler3D windowGrid;
uniform vec3 gridSize,gridOrigin,probeOrigin,probeSize;
#endif
varying vec3 pos,norm;
varying vec4 attrib;
varying vec2 tex;
vec3 mapped(vec3 N,vec3 detail,vec2 tx, float strength){
 vec3 d1=dFdx(pos),d2=dFdy(pos);
 vec2 a=dFdx(tx),b=dFdy(tx);
 vec3 t1=cross(d2,N),t2=cross(N,d1);
 vec3 T=t1*a.x+t2*b.x,B=t1*a.y+t2*b.y;
 float inv=inversesqrt(max(1.e-13,max(dot(T,T),dot(B,B))));
 return normalize(N+strength*inv*(T*detail.x+B*detail.y));
}
float lum(vec3 c){return dot(c,vec3(.26,.62,.12));}
#ifdef LAND
${geologyGLSL}
#else
${masonryGLSL}
${craftGLSL}
#endif
void main(){
 if(pos.y<under)discard;
 float distanceToCut=2.;
 if(section.x>1.5){
  float offset=section.x<2.5?dot(pos.xz-vec2(831.,834.5),vec2(.587785,.809017)):pos.z-733.;
  distanceToCut=section.y-offset;
  if(distanceToCut<0.||pos.y< -10.01)discard;
 }
 vec3 V=normalize(cameraPosition-pos),N=normalize(norm);
 if(dot(N,V)<0.)N=-N;
 vec3 baseN=N;
 int id=int(attrib.x+.5);
 float gain=attrib.y,occ=attrib.z;
 vec3 color=vec3(.5),emission=vec3(0.);
 float spec=.035;
 vec2 warp=pos.xz+vec2(pos.y*.29,-pos.y*.87);
 float patina=noise(warp*.047)*.5+noise(warp*.14)*.22+noise(warp*.0085)*.28;
 #ifdef LAND
 {
#ifdef FLYING
${movingRock}
#else
${geologySurfaces}
#endif
 }
 #else
 if(id==0||id==1||id==11){
${masonrySurfaces}
 }else if(id==4){
  vec2 grain=tex/vec2(9.37,11.6);
  vec3 wood=texture2D(timber,grain).rgb;
  vec3 grainN=texture2D(timberN,grain).rgb*2.-1.;
  N=mapped(N,grainN,grain,.84);
  float exposed=smoothstep(.323,.73,lum(wood)+.125*patina);
  color=wood*mix(vec3(.701,.503,.367),vec3(.994,.852,.744),exposed);
  color*=.92+.19*noise(warp*.031);
  spec=.044+.046*exposed;
  if(attrib.w>.5){
   // Rubbed oak keeps the long fibres but has a much smoother finish.
   N=normalize(mix(baseN,N,.18));
   color=(wood*.52+.211)*vec3(.824,.526,.317)*(.94+.17*patina);
   spec=.202;
  }
  if(pos.y< -154.){
   float level=pos.y+159.316-.28*noise(warp*3.1)-.36*patina;
   float soaked=1.-smoothstep(.069,.78,level);
   float algae=smoothstep(.37,.85,patina+.21*(exposed-.5))*soaked;
   color=mix(color,color*vec3(.467,.551,.629),soaked);
   color=mix(color,vec3(.094,.117,.057),algae*.74);
   spec+=.22*soaked;
   emission+=vec3(.073,.104,.119)*soaked*(1.-.74*night)*(.46+.49*abs(dot(V,N)));
  }
 }else if(id==32){
  vec2 st=tex/vec2(.864,.432);
  float detail=1.-smoothstep(.15,1.12,max(fwidth(st.x),fwidth(st.y)));
  st.x+=mod(floor(st.y),2.)*.5;
  vec2 edge=(fract(st)-.5)*vec2(2.,1.);
  vec2 gap=abs(edge)-vec2(.873,.38);
  float curb=max(gap.x,gap.y)+.052*noise(tex*7.9);
  float tone=hash(floor(st));
  vec3 flag=texture2D(stone,tex*.14).rgb;
  float bevel=smoothstep(-.061,.105,curb);
  color=vec3(.48,.443,.405)*(.68+.63*lum(flag)+.23*patina);
  color*=mix(.882,(.81+.278*tone)*(1.-bevel*.309),detail);
  N=mapped(N,vec3(edge*bevel,1.),tex,.38*detail);
  spec=.084;
 }else if(id==33){
  vec2 st=tex*.38;
  vec3 chips=texture2D(rock,st).rgb;
  color=vec3(.451,.411,.375)*(.39+lum(chips)*.94+.3*patina);
  N=mapped(N,texture2D(rockN,st).rgb*2.-1.,st,1.08);
  spec=.039;
 }else if(id==5||id==16){
  vec2 road=tex/12.53;
  vec2 offset=mat2(.8,-.6,.6,.8)*road*.617;
  float exposed=noise(warp*.092)*.62+noise(warp*.026)*.38;
  vec3 tileN=texture2D(floorTexN,road).rgb*2.-1.;
  vec3 tile=texture2D(floorTex,road).rgb;
  float worn=lum(texture2D(rock,offset).rgb);
  float stoneTone=lum(tile)*2.48;
  float wet=smoothstep(.472,.72,exposed+.36*(worn-.35));
  color=mix(vec3(stoneTone),tile*2.51,.195)*(.79+.39*patina+.26*(worn-.35));
  N=mapped(N,tileN,road,.94-.32*wet);
  color*=mix(vec3(1.04,1.01,.989),vec3(.831,.866,.91),wet);
  spec=.052+.163*wet;
 }else if(id==6||id==7){
${metalSurfaces}
 }else if(id==8){color=vec3(.052,.054,.061);spec=0.;
 }else if(id==9){
${panes}
 }else if(id==10){
  color=vec3(.29,.426,.418)*(.6+.55*patina);
  color+=.19*sky(reflect(-V,N));
  spec=.78;
 }else if(id==19){
  color=vec3(.55,.767,.795);emission=vec3(.31,.48,.53)*(.35+night*.53);
  color+=.21*sky(reflect(-V,N));spec=.49;
 }else if(id==34){
  if(liveFire&&distance(cameraPosition,pos)<263.)discard;
  float t=tex.x,heat=sat(.98-t*.73-tex.y*.25+.12*patina+.13*abs(dot(N,V)));
  emission=mix(vec3(1.,.169,.029),vec3(1.21,.776,.208),smoothstep(.1,.84,heat));
  emission+=vec3(.1,.129,.336)*smoothstep(.65,.89,heat);
  emission*=.61+.43*heat+.16*dusk;
  color=vec3(.16,.062,.012);spec=0.;
 }else if(id==20){
  color=vec3(.18,.064,.012);emission=vec3(1.22,.62,.125);gain=1.;
  if(attrib.w>.5){
   vec3 core=mix(vec3(.36,.368,.859),vec3(1.21,.969,.58),smoothstep(.032,.295,tex.x));
   emission=mix(core,vec3(1.09,.354,.045),smoothstep(.41,.98,tex.x));
  }
 }else if(id==21){
  vec2 u=tex*vec2(2.04,1.62);
  vec2 tile=vec2(u.x+u.y,u.x-u.y);
  vec2 f=abs(fract(tile)-.5);
  float visible=1.-smoothstep(.19,1.28,fwidth(tile.x));
  float lead=mix(.73,smoothstep(.013,.068,min(f.x,f.y)),visible);
  float a=hash(floor(tile));
  vec3 jewel=mix(vec3(.241,.451,.651),vec3(.919,.598,.217),smoothstep(.18,.96,a));
  if(a<.095)jewel=vec3(.64,.105,.072);
  float medallion=abs(length(vec2(sin(tex.x*1.257),sin(tex.y*.714)))-.62);
  jewel=mix(jewel,vec3(.884,.554,.158),1.-smoothstep(.041,.081,medallion));
  vec3 cloud=mix(vec3(.682,.812,.961),vec3(.941,.769,.56),dusk);
  float rate=noise(tex*.25);
  emission=mix(cloud,jewel,.29+.39*smoothstep(2.1,2.45,gain))*lead*(.64+rate*.54)*mix(1.,.34,night);
  color=vec3(.098,.125,.159);gain=1.;spec=.08;
 // No turf on the Hall meshes. Leave a texture unit for the bake on WebGL2.
 #ifndef BAKED
 }else if(id==39||id==15){
  // Lawns and pitch share the same mix of fresh, dry and trampled grass.
  // Separate the scale of the irregular patches from the small blade tips.
  vec2 field=pos.xz+vec2(patina,noise(pos.xz*.079))*1.62;
  vec2 slant=mat2(.8,.6,-.6,.8)*field;
  float sod=clamp(lum(texture2D(turf,slant*.038).rgb)-.29,-.095,.156);
  float clumps=noise(field*.76+patina);
  float straw=smoothstep(.12,.88,.66*patina+.34*clumps+sod*1.17);
  color=mix(vec3(.483,.566,.336),vec3(.633,.656,.425),straw);
  float grain=clamp(lum(texture2D(turf,field*.171).rgb)-.29,-.128,.19);
  vec2 blades=slant*vec2(21.,8.);
  float close=1.-smoothstep(.43,1.72,length(fwidth(blades)));
  color*=1.+sod*.45+grain*1.12+.085*(clumps-.5)+.43*(noise(blades)-.5)*close;
  if(id==39){
   // Keep the mower's direction just visible through the patches.
   color*=1.+.038*sin(tex.x*.22+.42*patina);
   color*=1.-.12*smoothstep(.82,1.,length(tex/vec2(215.,78.)));
   gain=1.;
  }
  color*=.78+.28*dusk;
  spec=.012;
 #endif
 }else if(id==40){
  int dye=int(gain+.5);
  color=dye==0?vec3(.71,.094,.088):dye==1?vec3(.067,.348,.215):dye==2?vec3(.122,.24,.55):
   dye==3?vec3(.976,.642,.148):dye==4?vec3(.923,.854,.688):dye==5?vec3(.083,.069,.069):vec3(.64,.694,.701);
  color*=.73+.075*patina+.041*cos((pos.x+pos.z)*4.)+.041*noise(warp*42.);
  gain=1.;spec=.038;
 }else if(id==41){
  vec3 reflection=reflect(-V,N);
  color=vec3(.924,.618,.134)*(.77+.23*patina);
  emission=(.34+.47*reflection.y+.66*pow(abs(reflection.y),6.))*color;
  spec=.936;gain=1.;
 }else if(id==43){
  float rind=noise(pos.xz*9.+pos.y*4.);
  color=vec3(.96,.245,.026)*(.75+.36*rind+.15*patina)*occ;
  spec=.124;
 }else if(id==42){
  color=vec3(.94,.896,.709)*(.85+.27*patina);gain=1.;
 }else if(id==37){
  color=vec3(.94,.53,.17)*(.64+.37*noise(pos.xz*19.)+.17*N.y);spec=.149;
 }else if(id==38){
  color=vec3(.68,.11,.046);spec=.29;
 }else if(id==22){
  color=mix(vec3(.347,.091,.073),vec3(.13,.27,.21),step(.52,gain));
  color*=.84+.2*noise((pos.xz+pos.y)*4.)+.14*patina;
  gain=1.;spec=.03;
 }else if(id==23){
  color=vec3(.758,.728,.629)*(.96+.079*patina);spec=.33;
  emission=vec3(.105,.115,.141)*pow(1.-sat(dot(V,N)),3.);
 }else if(id==24){
  vec3 rf=reflect(-V,N);
  float misted=noise(tex*vec2(2.54,.22)+vec2(13.,.71));
  color=vec3(.123,.264,.234)*(.44+.51*misted);
  emission=sky(rf)*vec3(.7,.854,.867)*(.36+.2*gain+.19*patina);
  spec=.76;
 }else if(id==25){
  color=mix(vec3(.089,.208,.08),vec3(.361,.51,.131),.44*patina+.36*gain);
  emission=color*.086;spec=.16;
 }else if(id==26){
  color=vec3(.578,.299,.168)*(.68+patina*.47);
 }else if(id==27){
  color=mix(vec3(.958,.294,.138),vec3(.69,.54,.783),step(.91,gain));spec=.15;
 #ifdef STAIRCASE
 }else if(id==35){
  vec3 leather=.2+.125*cos(vec3(.2,2.2,4.9)+gain*6.28);
  color=leather*(.75+.55*patina)*vec3(1.16,.85,.71);
  spec=.13;gain=1.;
 }else if(id==36){
  if(liveFire&&pos.x>626.&&pos.x<630.&&abs(pos.z-747.)<2.7&&pos.y<75.&&distance(cameraPosition,pos)<250.)discard;
  color=vec3(.8,.22,.033);emission=vec3(1.,.48,.084)*(.92+.17*sin(flicker*9.+pos.z*4.));
 }else if(id==28){
  vec3 paint=texture2D(galleryArt,tex).rgb;
  vec2 edges=.5-abs(fract(tex*6.)-.5);
  float rebate=.7+.3*smoothstep(.003,.049,min(edges.x,edges.y));
  float tooth=noise(tex*1873.);
  color=pow(paint,vec3(.858))*vec3(.946,.914,.773)*rebate*(1.133+.119*tooth);
  spec=.019+.021*tooth;
 }else if(id==29){
  // Veins cut across the treads in the same direction as the stringers.
  vec2 slab=pos.xz+vec2(.42,-.63)*pos.y;
  float thread=dot(slab,vec2(.106,.182))+.459*noise(slab*.304)+.057*noise(slab*1.74);
  float aa=min(.4,fwidth(thread));
  float vein=(1.-smoothstep(.001,.024+aa,abs(fract(thread)-.5)))*.021/(.021+aa);
  vec2 u=tex*.144;
  float crystals=lum(texture2D(rock,u).rgb);
  N=mapped(N,texture2D(rockN,u).rgb*2.-1.,u,.125);
  color=vec3(.814,.773,.705)*(.855+.265*crystals+.133*patina)-vein*vec3(.225,.218,.181);
  spec=.173+.064*crystals;
 }else if(id==30){
  vec2 lime=tex*.056;
  N=mapped(N,texture2D(stoneN,lime).rgb*2.-1.,lime,.138);
  color=vec3(.496,.371,.267)*(.461+.48*patina+.73*lum(texture2D(stone,lime).rgb));
 }else if(id==31){
  float leaf=noise(warp*3.68);
  float wear=smoothstep(.586,.813,.61*leaf+.39*patina);
  color=mix(vec3(.964,.671,.219),vec3(.393,.248,.086),wear)*(.681+.41*patina+.216*leaf);
  spec=.491-.31*wear;
  emission=vec3(.24,.176,.061)*smoothstep(.29,.72,reflect(-V,N).y)*(1.-wear);
 #endif
 }else if(id==14){
  color=mix(vec3(.123,.197,.169),vec3(.285,.324,.181),attrib.w)*(.75+patina*.5);spec=.012;
 }
 #endif
 color*=gain;
 float nDot=sat(dot(N,sun));
 float lit=(nDot>0.||id==3||id==6||id==7||id==10)?shadow(pos,baseN):0.;
 float shine=pow(sat(dot(normalize(sun+V),N)),id==10?73.:32.)*spec;
 vec3 direct=mix(vec3(1.06,1.,.852),vec3(1.32,.807,.403),dusk);
 direct=mix(direct,vec3(.219,.292,.426),night);
 vec3 ambient=mix(vec3(.428,.52,.655),vec3(.301,.36,.51),dusk);
 ambient=mix(ambient,vec3(.102,.173,.281),night);
 float hemi=.79+.32*N.y;
 float facing=pow(1.-sat(dot(V,N)),4.);
 vec3 shade=ambient*hemi*occ+direct*nDot*lit;
 // Skylight bounced from the pitch keeps grass and chalk legible under
 // the stands. Leave the night illumination to the field lamps.
 if(id==39||id==15||id==42)shade+=vec3(.172,.126,.043)*(1.-lit)*(1.-night);
 #ifdef WINDOW_FIELD
 // Diffuse skylight, independent of screen-space depth. Read into the air
 // on the outward side of the wall, fading to open sky at the grid edge.
 vec3 probe=(pos+baseN*7.4-probeOrigin)/probeSize;
 vec3 edge=abs(probe-.5);
 float confidence=1.-smoothstep(.44,.49,max(edge.x,max(edge.y,edge.z)));
 if(confidence>0.&&section.x<1.){
  vec2 blocked=texture(windowGrid,probe).ba*confidence;
  float skyLoss=sat(blocked.x*1.52-.16);
  float close=sat(blocked.y*1.86-.29);
  float access=1.105-.302*skyLoss-.142*close;
  vec3 earth=mix(vec3(.107,.099,.081),vec3(.101,.081,.064),dusk);
  vec3 bounce=earth*(.83-.54*baseN.y)*(1.-.85*night)*(.39+.67*skyLoss);
  shade=ambient*hemi*occ*access+bounce*(1.-.43*close)+direct*nDot*lit*(1.-.09*close);
 }
 #endif
 #ifdef WINDOW_FIELD
 if(dusk>.1&&id<=11&&id!=9){
  vec3 g=(pos-gridOrigin)/gridSize;
  if(all(lessThan(abs(g-.5),vec3(.494)))){
   vec2 reflected=texture(windowGrid,g).rg;
   shade+=vec3(1.,.516,.144)*mix(reflected.x,reflected.y,night)*(.353+.37*night);
  }
 }
 #endif
 float moonRim=pow(1.-sat(dot(baseN,V)),2.)*sat(dot(baseN,vec3(-.84,.39,-.47)));
 shade+=night*(vec3(.087,.104,.127)*hemi+vec3(.25,.362,.48)*moonRim);
 if(id!=13&&id!=14)lightFromLamps(pos,N,baseN,V,spec,id==7?64.:24.,shade,emission);
 // Warm pools below the suspended wall braziers and diffuse light from
 // the two banks of leaded windows. Use the nave's own axes for the falloff.
 if(pos.x>755.&&pos.x<920.&&pos.z>766.&&pos.z<895.){
  vec2 delta=pos.xz-vec2(831.,834.5);
  vec3 q=vec3(dot(delta,vec2(.809017,-.587785)),pos.y-3.454,dot(delta,vec2(.587785,.809017)));
  if(q.x>-66.19&&q.x<76.34&&abs(q.z)<17.32&&q.y>-.1&&q.y<102.5-abs(q.z)*2.74){
   float repeatX=mod(q.x+66.16+6.476,12.9525)-6.476;
   vec3 lampVec=vec3(-repeatX,9.2-q.y,sign(q.z)*13.78-q.z);
   mat2 naveToWorld=mat2(.809017,-.587785,.587785,.809017);
   lampVec.xz=naveToWorld*lampVec.xz;
   float fire=exp(-length(lampVec)*.145)*(.49+1.22*sat(dot(N,normalize(lampVec))));
   float ceiling=.41+.59*smoothstep(0.,32.,q.y);
   vec3 indirect=mix(vec3(.441,.487,.571),vec3(.244,.236,.237),dusk);
   float fromWindows=.33+.67*smoothstep(-.3,1.,abs(dot(N,vec3(.5878,0.,.809))));
   shade=indirect*(.66+.58*fromWindows)*ceiling+vec3(1.,.539,.239)*(.145+fire*.925+.105*patina);
   // The first of nine candlesticks is at -35.485 on each long table.
   float wickX=11.48*clamp(floor((q.x+41.225)/11.48),0.,8.)-35.485;
   float wickZ=(q.z<0.?-1.:1.)*(abs(q.z)<8.725?5.19:12.26);
   vec3 wick=vec3(wickX-q.x,4.26-q.y,wickZ-q.z);
   wick.xz=naveToWorld*wick.xz;
   float warm=exp(-.46*length(wick));
   shade+=vec3(1.,.63,.274)*warm*(.28+.61*sat(dot(N,normalize(wick))));
   if(id==7||id==23||id==4)emission+=vec3(1.,.76,.385)*pow(sat(dot(N,normalize(normalize(wick)+V))),31.)*spec*warm*1.7;
   if(id==7){shade+=vec3(.18,.19,.16)*(.8+N.y*.29);color*=.69+pow(1.-sat(dot(V,N)),3.);}
   if(attrib.w>.5&&id==7){
    // Reflect the rhythm of the two window banks in the curved metal.
    vec3 R=reflect(-V,N);
    R.xz=R.xz*naveToWorld;
    float travel=((R.z<0.?-16.66:16.66)-q.z)/max(.018,abs(R.z))*sign(R.z);
    vec2 hit=q.xy+R.xy*travel;
    float bay=abs(fract((hit.x+66.16)/12.9525)-.5);
    float pane=(1.-smoothstep(.153,.364,bay))*smoothstep(1.3,4.9,hit.y)*
     (1.-smoothstep(21.,39.,hit.y))*(1.-smoothstep(56.,72.,abs(hit.x)));
    float rim=smoothstep(.11,.24,R.y)*(1.-smoothstep(.38,.72,R.y));
    float band=pow(sat(dot(R,normalize(lampVec))),6.);
    vec3 reflected=vec3(1.,.748,.391)*(.047+.296*pane+.162*rim)+vec3(1.,.471,.112)*band*.47;
    color*=.615;
    emission=reflected*gain*(.89+.23*patina);
   }
   if(id==4&&attrib.w>.5&&q.y>2.24&&q.y<2.35){
    float dd=mod(q.x-9.,2.87)-1.435;
    float plate=length(vec2(dd,abs(wickZ-q.z)-.932));
    float nearCup=length(vec2(dd-.78*sign(q.z-wickZ),abs(wickZ-q.z)-.512));
    float under=min(smoothstep(.309,.602,plate),smoothstep(.097,.274,nearCup));
    under=min(under,smoothstep(.275,.529,length(wick.xz)));
    shade*=.493+.507*under;
   }
   float bounce=.055+.084*smoothstep(.11,.87,abs(dot(N,V)));
   if(id==4)shade+=vec3(1.,.64,.36)*bounce;
   if(id==4||id==0)shade+=vec3(.09,.105,.148)*smoothstep(20.,62.,q.y);
  }
 }
 #ifdef HALL_BAKED
 // Decode Cycles diffuse lighting in linear space. Retain moving candle
 // highlights, sky changes and specular reflections on top of the bake.
 if(lightUV.x>0.&&bakeMix>0.){
  vec3 data=texture2D(roomBake,lightUV).rgb;
  vec3 radiance=.8*data/max(vec3(.01),1.-data);
  vec3 fill=min(radiance,vec3(.5));
  float access=smoothstep(.009,.18,lum(fill));
  if(roomId>5.5){
   // The hut faces open sky. Keep sunlight and live fire over the indirect
   // pools from the hearth, copper lamps and leaded casements.
   vec3 bounce=1.-exp(-radiance*exposure);
   float flame=smoothstep(.022,.24,bounce.r-bounce.b);
   vec3 tint=mix(mix(vec3(.94,1.,1.16),vec3(.27,.34,.53),night),vec3(1.1,.98,.87),flame);
   shade=mix(shade,shade*(.36+.26*access)+bounce*tint*1.09,bakeMix);
  }else{
   shade=mix(shade,shade*(.48+.42*access)+fill*mix(vec3(.92,.8,.65),vec3(.45,.4,.35),night),bakeMix);
  }
 }
 #endif
 vec3 c=color*shade+lit*direct*shine+facing*spec*ambient*.87+emission;
 #ifdef STAIRCASE
 vec3 q=pos-vec3(838.,0.,733.);
 float z=mod(q.y+1.,8.635);
 float a=mod(q.x+18.,18.)-9.;
 float b=abs(q.z)-9.;
 float d=min(length(vec3(a,b,z-4.)),length(vec3(a,b,12.635-z)));
 float nearLight=exp(-d*.23);
 float rimLight=smoothstep(21.,31.,abs(q.x))*(1.-smoothstep(.03,10.,abs(q.z)));
 vec3 glow=vec3(1.,.542,.208)*nearLight*(.34+1.47*sat(dot(N,normalize(vec3(-a,4.-z,-sign(q.z)*b)))));
 vec3 skylight=mix(vec3(.77,.86,1.),vec3(.162,.25,.421),night)*(.16+.61*rimLight+.18*sat(N.y));
 skylight+=vec3(.975,.741,.48)*(.22+.14*sat(N.y)+.091*patina);
 float tint=1.-.29*smoothstep(68.,160.,length(cameraPosition-pos));
 c=color*(skylight+glow)*tint*occ+spec*(.12+facing*.28+rimLight*.29)+emission;
 vec3 fireVector=vec3(629.,71.35,747.)-pos;
 c+=color*vec3(1.,.41,.135)*(.16+sat(dot(normalize(fireVector),N)))*(.91+.09*sin(flicker*7.))*3.2*exp(-length(fireVector)*.133);
 if(id==21)c*=vec3(.88,1.,1.19);
 if(id==31||id==7)c+=vec3(.16,.094,.016)*(.6+N.y*.4);
 if(id==20)c=vec3(1.1,.814,.392);
 #ifdef ROOM_BAKED
 // Resolve soft visibility separately from the warm and cool components.
 // The original shading stays live while the map streams and on small props.
 if(bakeMix>0.){
  vec3 adjusted=c;
  if(lightUV.x>0.){
   // A diagnostic build keeps all live effects for an isolated A/B capture.
   #ifdef OMIT_ROOM_IRRADIANCE
    float open=1.;
   #else
   vec3 encoded=texture2D(roomBake,lightUV).rgb;
   vec3 irradiance=.8*encoded/max(vec3(.01),1.-encoded);
   vec3 bounce=1.-exp(-irradiance*exposure);
   float open=smoothstep(.002,.19,lum(bounce));
   float warm=smoothstep(.02,.24,bounce.r-bounce.b);
   vec3 window=mix(vec3(.86,.94,1.12),vec3(.32,.43,.7),night);
   vec3 fill=bounce*mix(window,vec3(1.18,.92,.77),warm);
   vec3 diffuse=color*(.10+.36*open)*skylight*tint*occ;
   diffuse+=color*fill*1.18+color*glow*.36;
   vec3 reflected=(.11+facing*.22)*spec*(.36+open)+emission;
   adjusted=mix(c,diffuse+reflected,id==28?.52:.81);
   #endif
   float paneLight=roomId>5.5?0.:lancet(pos,roomId,.0)*(1.-night)*open;
   vec3 daylight=mix(vec3(1.,.98,.89),vec3(1.,.706,.41),dusk);
   adjusted+=(color*1.15+spec*.24)*daylight*paneLight*(.29+.71*max(N.y,0.));
  }else if(id==21){
   adjusted*=vec3(1.24,1.18,1.12);
  }else if(id==7||id==31){
   vec3 R=reflect(-V,N);
   float gleam=pow(sat(dot(R,normalize(vec3(.16,.73,.52)))),12.);
   adjusted*=.84+.28*pow(1.-abs(dot(V,N)),2.);
   adjusted+=vec3(.48,.264,.054)*gleam;
  }else if(id==35){
   float rib=pow(.5+.5*cos((pos.x+pos.z)*32.),3.);
   float grain=noise(vec2((pos.x+pos.z)*113.,pos.y*95.));
   adjusted*=.54+.43*grain+.22*rib;
   adjusted+=vec3(.103,.053,.021)*rib*pow(1.-abs(dot(N,V)),1.7);
  }
  c=mix(c,adjusted,bakeMix);
 }
 #endif
 c=mix(c,vec3(.441,.325,.241)*mix(.94,.41,night),smoothstep(12.,166.,length(cameraPosition-pos))*.48);
 #endif
 if(id==13){
   c=mix(c,vec3(.327,.429,.508)*mix(1.,.38,night),.22);
   c=mix(c,vec3(.563,.668,.75)*mix(1.,.25,night),.19*(1.-smoothstep(-160.,195.,pos.y)));
  }
 if(section.x>1.5){
  c+=color*(.13+.06*N.y);
  float accent=1.-smoothstep(.03,.14+min(.49,fwidth(distanceToCut)),distanceToCut);
  c=mix(c,vec3(.983,.74,.372),accent*.9);
 }
 float alpha=id==24?clamp(.27+.45*facing+.14*patina+.57*(gain-.93),.23,.82):1.;
 // A gentle shoulder before storage preserves colour around bright lamps
 // and stops white clipping from erasing the grain of the sunlit stone.
 float peak=max(max(c.r,c.g),c.b);
 if(peak>.68&&id!=9&&id!=20&&id!=21&&id!=34){
  c*=(.68+.347*(1.-exp(-2.88*(peak-.68))))/peak;
 }
 gl_FragColor=vec4(mist(c,pos),alpha);
}
`
export async function lighting(scene,renderer){
 const loader=new T.TextureLoader()
 const uniforms={flicker:{value:0},liveFire:{value:false},motion:{value:0},under:{value:-9999},dusk:{value:.56},night:{value:0},sun:{value:new T.Vector3(.206,.426,1).normalize()}}
 uniforms.section={value:new T.Vector2()}
 uniforms.passage={value:new T.Vector3()}
 const maps={cloudy:'kloppenheim_03_puresky',evening:'belfast_sunset_puresky',stone:'medieval_wall_02',slate:'roof_slates_03',timber:'medieval_wood',floorTex:'slate_floor',rock:'rock_face_03',crag:'aerial_rocks_04',turf:'rocky_terrain_02',galleryArt:'portrait_gallery',lunar:'lroc_color_2k'}
 for(let key of ['stone','slate','rock','crag','timber','floorTex'])maps[key+'N']=maps[key]+'_n'
 await Promise.all(Object.entries(maps).map(async([key,name])=>{
  const v=await loader.loadAsync(globalThis.embeddedMedia?.[name+'.jpg']??(mapsPath+name+'.webp'))
  v.wrapS=v.wrapT=T.RepeatWrapping;v.anisotropy=4
  uniforms[key]={value:v}
 }))
 uniforms.galleryArt.value.anisotropy=6
 const terrain=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{WINDOW_FIELD:1,LAND:1},side:T.FrontSide})
 const travelling=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{WINDOW_FIELD:1,LAND:1,FLYING:1},side:T.FrontSide})
 const stairs=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{STAIRCASE:1},side:T.DoubleSide})
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{WINDOW_FIELD:1},side:T.DoubleSide})
 const bakedInterior=()=>new T.ShaderMaterial({vertexShader,fragmentShader,defines:{STAIRCASE:1,BAKED:1,ROOM_BAKED:1},side:T.DoubleSide})
 uniforms.beam={value:new T.Vector2()}
 const hall=useBake?new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{WINDOW_FIELD:1,HALL_BAKED:1,BAKED:1},side:T.DoubleSide}):null
 const glass=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.FrontSide,transparent:true,depthWrite:false})
 const sky=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
  uniforms,depthWrite:false,side:T.BackSide,defines:{LUNAR:1},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
  fragmentShader:shared+`varying vec3 dir;void main(){gl_FragColor=vec4(sky(normalize(dir)),1.);}`
 }))
 sky.frustumCulled=false;sky.renderOrder=50;scene.add(sky)
 const studio=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`varying vec2 v;void main(){
   float s=length((v-vec2(.5,.535))*vec2(.93,1.));
   vec3 c=mix(vec3(.171,.237,.282),vec3(.048,.079,.12),smoothstep(.01,.72,s));
   gl_FragColor=vec4(c,1.);
  }`
 }))
 studio.frustumCulled=false;studio.renderOrder=50;studio.layers.set(2);studio.layers.enable(3);scene.add(studio)
 const bake=shadowAtlas(scene,renderer,uniforms,glass)
 return {uniforms,material,hall,bakedInterior,glass,terrain,travelling,stairs,bake,sky}
}

export function lake(scene,renderer,lights,level){
 return createLake(scene,renderer,lights,level,shared)
}

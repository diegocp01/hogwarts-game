// Architectural infill. The lead came and hammered glass live in each
// aperture's own plane. Fit the footprint of the lattice to the pixel to
// avoid moiré across the banks of windows at the far end of the viaduct.
export const craftGLSL=/*glsl*/`
vec3 oldGlass(vec2 uv,vec3 N,vec3 V,float seed,out float glass,out float tone){
 vec2 u=uv*vec2(2.68,2.);
 vec2 diamond=vec2(u.x+u.y,u.x-u.y)+.5;
 vec2 aa=max(fwidth(diamond),vec2(.0001));
 vec2 edge=min(fract(diamond),1.-fract(diamond));
 vec2 band=clamp((edge-.034)/aa+.5,0.,1.);
 float detail=1.-smoothstep(.23,1.13,max(aa.x,aa.y));
 glass=mix(.875,band.x*band.y,detail);
 vec2 cell=floor(diamond)+seed;
 vec2 bend=vec2(hash(cell)-.5,hash(cell+15.431)-.5);
 tone=detail*bend.x;
 float ground=smoothstep(-.115,.12,reflect(-V,N).y);
 vec3 skew=vec3(bend.x,bend.y,.5*bend.x-.51*bend.y)*detail;
 vec3 reflection=reflect(-V,normalize(N+skew*.147));
 vec3 skyColor=sky(reflection);
 float hills=noise(reflection.xz*7.7+reflection.y)*.152;
 float above=smoothstep(hills-.08,hills+.11,reflection.y);
 float grazing=pow(1.-sat(dot(N,V)),3.);
 vec3 tint=mix(vec3(.65,.785,.863),vec3(.82,.951,1.),above);
 vec3 gleam=skyColor*tint*mix(.118,.39,above)*(.637+.9*grazing);
 gleam+=vec3(.112,.092,.056)*pow(sat(dot(reflection,sun)),46.)*(1.-night)*ground;
 return gleam*(.74+.48*bend.y*detail)*glass;
}
vec3 lampColour(float intensity){
 if(attrib.w>1.5){
  vec2 d=tex-.5;
  float oil=noise(tex*vec2(9.1,4.57)+pos.y*.13);
  float core=exp(-dot(d*vec2(1.39,3.32),d*vec2(1.39,3.32)));
  float soot=smoothstep(.68,.99,tex.y)*(.38+.385*oil);
  float rim=smoothstep(.003,.133,min(.5-abs(d.x),.5-abs(d.y)));
  vec3 light=mix(vec3(.986,.482,.129),vec3(1.258,.984,.598),core*.89+.16*oil);
  return light*intensity*(.51+.33*rim+.246*core)*(1.-soot)*(.91+.15*oil);
 }
 vec4 lamp=texture2D(torches,vec2((pos.x+32.)/1536.,(pos.z+48.)/3072.));
 float h=clamp(abs(lamp.y-pos.y),0.,.85);
 float oil=.87+.14*noise(tex*vec2(4.1,2.17))-.38*h*h;
 float halo=1.-smoothstep(.18,.79,h);
 vec3 c=mix(vec3(.935,.343,.079),vec3(1.19,.974,.592),oil*.66+.38*halo);
 return c*intensity*(.72+.28*oil);
}
`
export const metalSurfaces=/*glsl*/`
  bool gold=id==7;
  vec3 reflectV=reflect(-V,N);
  float coat=smoothstep(.17,.81,patina);
  vec2 scuff=tex*vec2(.578,.24);
  vec3 scratches=texture2D(stoneN,scuff).rgb*2.-1.;
  float stain=lum(texture2D(rock,tex*.61).rgb);
  N=mapped(N,scratches,scuff,gold?.19:.35);
  float scuffed=smoothstep(.39,.74,.44*stain+.37*coat+.31*abs(scratches.x));
  float gleam=smoothstep(-.14,.31,reflectV.y+.13*stain);
  float horizon=exp(-abs(reflectV.y-.135)*10.);
  vec3 skyMetal=mix(vec3(.48,.626,.79),vec3(1.,.716,.413),dusk);
  skyMetal=mix(skyMetal,vec3(.138,.193,.308),night);
  float rim=pow(1.-sat(dot(N,V)),2.);
  if(gold){
   color=mix(vec3(.698,.396,.131),vec3(.973,.777,.418),scuffed);
   color*=.81+.37*stain;
   spec=.52-.12*coat;
   emission=color*(.063+skyMetal*(.294*gleam+.31*horizon+.18*rim));
  }else{
   float rust=smoothstep(.49,.76,.53*coat+.66*stain);
   color=mix(vec3(.148,.144,.154),vec3(.302,.172,.099),rust);
   color*=.79+.32*scuffed;
   spec=.256-.119*rust;
   emission=skyMetal*(.048*gleam+.083*horizon+.042*rim)*(.61+.45*scuffed);
  }
`
export const panes=/*glsl*/`
  float glass,tone;
  vec3 reflected=oldGlass(tex,N,V,gain*21.84,glass,tone);
  float variation=noise(tex*vec2(.47,.14)+gain*157.);
  float waviness=noise(tex*vec2(1.91,.31)+gain*76.);
  color=mix(vec3(.079,.068,.046),vec3(.069,.094,.124),glass);
  color*=.8+.34*variation+.24*tone;
  spec=.082;
  float bright=smoothstep(.93-.38*dusk-.29*night,1.-.38*dusk-.29*night,gain);
  vec3 amber=mix(vec3(1.,.305,.086),vec3(1.,.771,.383),variation*.71+gain*.19+tone*.16);
  float intensity=(.39+.73*dusk+.39*night)*(.41+.53*variation+.38*waviness+tone*.18);
  emission=reflected*(1.-.54*bright)+amber*glass*bright*intensity;
  if(gain>1.08)emission=lampColour(.42+dusk*.97+night*.19);
  gain=1.;
`


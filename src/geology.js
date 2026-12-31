import {lakeLevel} from './survey.js'

// Weight three orthographic projections by the face orientation. The two
// channels of each normal map are slopes along that projection's own axes.
// Sum in the same frame as the sampler, then project onto the geometric plane.
export const geologyGLSL=/*glsl*/`
vec3 rockWeights(vec3 n){
 vec3 w=n*n;
 w*=w;
 return w/dot(w,vec3(1.));
}
vec3 rockMap(sampler2D img,vec3 p,vec3 w){
 if(motion>.5){
  float mip=max(0.,log2(max(.0001,length(fwidth(p))*960.)));
  return textureLod(img,p.zy,mip).rgb*w.x+textureLod(img,p.xz,mip).rgb*w.y+textureLod(img,p.xy,mip).rgb*w.z;
 }
 return texture2D(img,p.zy).rgb*w.x+
        texture2D(img,p.xz).rgb*w.y+
        texture2D(img,p.xy).rgb*w.z;
}
vec3 rockSlopes(sampler2D img,vec3 p,vec3 w){
 if(motion>.5){
  float mip=max(0.,log2(max(.0001,length(fwidth(p))*906.)));
  vec2 x=(textureLod(img,p.zy,mip).rg*2.-1.)*w.x;
  vec2 y=(textureLod(img,p.xz,mip).rg*2.-1.)*w.y;
  vec2 z=(textureLod(img,p.xy,mip).rg*2.-1.)*w.z;
  return vec3(y.x+z.x,x.y+z.y,x.x+y.y);
 }
 vec2 a=(texture2D(img,p.zy).xy*2.-1.)*w.x;
 vec2 b=(texture2D(img,p.xz).xy*2.-1.)*w.y;
 vec2 c=(texture2D(img,p.xy).xy*2.-1.)*w.z;
 return vec3(b.x+c.x,a.y+c.y,a.x+b.y);
}
// Dip the grain by just under 13 degrees along the long axis of the outcrops.
const mat3 bedding=mat3(.7936,.1811,.581,-.2226,.9749,0.,-.5665,-.1294,.8139);
`
export const geologySurfaces=/*glsl*/`
  vec3 w=rockWeights(N);
  if(id==13){
   // Broken turf above the tree line, blue schist and remnant snow in corries.
   vec3 fell=rockMap(crag,pos*.0029,w);
   float worn=smoothstep(.48,.96,N.y+(.45-patina)*.24);
   float shade=noise(pos.xz*.00119);
   vec3 stone=vec3(.208,.256,.292)*(.60+1.19*lum(fell));
   vec3 heath=mix(vec3(.172,.237,.265),vec3(.254,.314,.316),shade)*(.51+1.57*lum(fell));
   color=mix(stone,heath,worn);
   color*=.733+.48*shade;
   float snow=pos.y+patina*131.+fell.g*104.+N.y*62.;
   color=mix(color,vec3(.59,.657,.72),smoothstep(831.,968.,snow)*smoothstep(.47,.93,N.y));
   spec=.002;
  }else{
   vec3 p=bedding*pos;
   vec3 grain=rockWeights(bedding*N);
   vec3 detail=rockMap(rock,p/38.,grain);
   vec3 outcrop=rockMap(crag,pos/111.,w);
   vec3 slope=rockSlopes(rockN,p/38.,grain)*bedding;
   vec3 bed=rockSlopes(cragN,pos/111.,w);
   float grainL=lum(detail),massL=lum(outcrop);
   // Sub-centimetre mineral flecks resolve as the camera approaches.
   vec3 small=pos*.129;
   float lod=log2(max(.0001,length(fwidth(small))*690.));
   float close=1.-smoothstep(1.66,4.22,lod);
   if(motion<.5&&close>0.){
    float fine=lum(textureLod(rock,small.zy,lod).rgb*w.x+
                   textureLod(rock,small.xz,lod).rgb*w.y+
                   textureLod(rock,small.xy,lod).rgb*w.z);
    grainL+=close*.52*(fine-.459);
   }
   float weather=noise(warp*.0136);
   float growth=smoothstep(.067,.169,outcrop.g-outcrop.b);
   float waterline=pos.y+${(-lakeLevel).toFixed(4)}-3.*(patina-.5)-1.8*(massL-.34);
   float wet=1.-smoothstep(.7,4.3,waterline);
   float dry=smoothstep(1.,27.,waterline+6.*(weather-.5));

   // The same folded seams run across the bedrock and its detached blocks.
   // Dampen narrow fissures when a pixel covers a large area of the cliff.
   float bend=noise(p.xz*.019)*1.36;
   float layer=p.y*.098+bend+patina*.43+massL*.32;
   float joint=noise(vec2(layer,p.z*.023))+.32*noise(vec2(layer*2.1,p.x*.026));
   float px=fwidth(layer);
   float seam=1.-smoothstep(.013,.049+min(.12,px*.25),abs(joint-.65));
   seam*=(1.-smoothstep(.09,.38,px))*smoothstep(.075,.66,weather+grainL-.23);
   // A second, oblique fracture family cuts across the tilted beds.
   float fold=(p.x-.38*p.y)*.038+patina*.26+massL*.18;
   float split=noise(vec2(fold,(p.z+.29*p.y)*.027));
   float trace=abs(split-.51);
   float crack=(1.-smoothstep(.007,.023+min(.05,.22*fwidth(split)),trace))*
               smoothstep(.29,.82,joint)*(1.-smoothstep(.045,.18,px));
   seam=max(seam*.93,crack);
   float hue=smoothstep(.23,.82,weather+massL*.65-.21);
   vec3 mineral=mix(vec3(.691,.783,.905),vec3(.843,.827,.813),hue);
   float density=(grainL*.821+massL*.492-.149)*(.779+.33*patina+.107*joint);
   vec3 stone=mineral*density*(1.-.42*seam);
   stone*=mix(vec3(.73,.785,.796),vec3(1.),dry)*(1.-.36*wet);

   // Moss spills down wetter shelves and breaks up on exposed, steep stone.
   float ledge=N.y+min(.08,attrib.w)*.53+.48*(patina-.5)+.32*(growth-.5);
   float moss=smoothstep(.473,.886,ledge+bed.y*.36+slope.y*.354)*dry;
   vec3 field=rockMap(turf,pos/45.,w);
   vec3 heather=mix(vec3(.596,.852,.944),vec3(.992,.935,.792),smoothstep(.25,.79,weather+patina*.19-.11));
   vec3 grass=mix(outcrop*vec3(.773,.919,.81),field,.63)*heather;
   grass*=.633+.47*patina+.23*massL;
   float bloom=smoothstep(.64,.86,.47*weather+.37*patina+.31*growth-.12*grainL);
   grass=mix(grass,vec3(.382,.251,.286)*(.51+massL*1.16),bloom*.56);
   float lichen=smoothstep(.62,.91,patina*.50+growth*.47+slope.y*.36)*dry;
   stone=mix(stone,vec3(.344,.381,.231)*(.42+grainL*1.26),lichen*.46);
   color=mix(stone,grass,moss);
   float track=smoothstep(.83,1.87,-attrib.w+patina*.24);
   color=mix(color,vec3(.496,.418,.318)*(.36+grainL*.96+massL*.58),track);
   vec3 relief=slope*mix(.94,.40,moss)+bed*mix(.81,.48,moss);
   relief+=seam*.31*sign(joint-.65)*vec3(.181,.975,-.129);
   N=normalize(N+(relief-N*dot(N,relief))*(1.-.34*wet));
   spec=mix(.019,.006,moss)+wet*(.108+.121*massL);
  }
`

// At speed, sample the same bedding, turf and waterline with a wider
// footprint. The sub-centimetre chips and individual fractures resolve
// once the eye comes to rest.
export const movingRock=/*glsl*/`
 vec3 weights=rockWeights(N);
 if(id==13){
  float fell=lum(texture2D(crag,pos.xz*.0029).rgb);
  float shade=noise(pos.xz*.00119);
  vec3 heath=mix(vec3(.172,.237,.265),vec3(.254,.314,.316),shade);
  color=heath*(.51+1.57*fell)*(.733+.48*shade);
  float snow=pos.y+patina*131.+fell*104.+N.y*62.;
  color=mix(color,vec3(.59,.657,.72),smoothstep(831.,968.,snow)*smoothstep(.47,.93,N.y));
  spec=.002;
 }else{
  vec3 p=bedding*pos;
  vec3 axis=rockWeights(bedding*N);
  vec3 detail=rockMap(rock,p/38.,axis);
  vec3 outcrop=rockMap(crag,pos/111.,weights);
  vec3 slope=rockSlopes(rockN,p/38.,axis)*bedding;
  float grain=lum(detail),mass=lum(outcrop);
  float weather=noise(warp*.0136);
  float wetline=pos.y+${(-lakeLevel).toFixed(4)}-3.*(patina-.5)-1.8*(mass-.34);
  float wet=1.-smoothstep(.7,4.3,wetline);
  float dry=smoothstep(1.,27.,wetline+6.*(weather-.5));
  vec3 mineral=mix(vec3(.691,.783,.905),vec3(.843,.827,.813),smoothstep(.23,.82,weather+mass*.65-.21));
  vec3 stone=mineral*(grain*.821+mass*.492-.149)*(.836+.33*patina);
  stone*=mix(vec3(.73,.785,.796),vec3(1.),dry)*(1.-.36*wet);
  float growth=smoothstep(.067,.169,outcrop.g-outcrop.b);
  float ledge=N.y+min(.08,attrib.w)*.53+.48*(patina-.5)+.32*(growth-.5);
  float moss=smoothstep(.474,.895,ledge+slope.y*.354)*dry;
  vec3 field=texture2D(turf,pos.xz/45.).rgb;
  vec3 heather=mix(vec3(.596,.852,.944),vec3(.992,.935,.792),smoothstep(.25,.79,weather+patina*.19-.11));
  vec3 grass=mix(outcrop*vec3(.773,.919,.81),field,.63)*heather*(.633+.47*patina+.23*mass);
  color=mix(stone,grass,moss);
  color=mix(color,vec3(.496,.418,.318)*(.36+grain*.96+mass*.58),smoothstep(.83,1.87,-attrib.w+patina*.24));
  N=normalize(N+(slope-N*dot(N,slope))*mix(1.03,.43,moss));
  spec=mix(.019,.006,moss)+wet*.147;
 }
`

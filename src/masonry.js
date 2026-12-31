// The texture scans provide grain and surface normals. Lay the courses out
// separately, so a long wall doesn't repeat the same repairs every few metres.
export const masonryGLSL=/*glsl*/`
 // Jitter shared boundaries, not individual block sizes. Only the two edges
 // beside the sample need evaluating. Return their positions and the stone ID.
 vec3 stoneInterval(float p,float seed,float spread,float count){
  float a=floor(p+.5);
  float ja=count>0.?mod(a,count):a;
  float lo=a+spread*(hash(vec2(seed,ja))-.5);
  float b=a+(p<lo?-1.:1.);
  float jb=count>0.?mod(b,count):b;
  float hi=b+spread*(hash(vec2(seed,jb))-.5);
  return p<lo?vec3(hi,lo,jb):vec3(lo,hi,ja);
 }
 // Integrated joint width, including subpixel mortar at shallow angles.
 float mortarLine(float d,float halfWidth,float pixel){
  return sat((halfWidth-d)/pixel+.5)-sat((-halfWidth-d)/pixel+.5);
 }
 // Rain traces are continuous over corners, buttresses and round towers.
 float runoff(vec3 p){
  vec2 q=vec2(dot(p.xz,vec2(.51,.36)),p.y*.071);
  vec2 r=vec2(dot(p.xz,vec2(-.72,1.13)),p.y*.124);
  vec2 visibility=1.-smoothstep(vec2(.47),vec2(1.31),fwidth(vec2(q.x,r.x)));
  return .5+dot(vec2(.56,.44)*visibility,vec2(noise(q),noise(r))-.5);
 }
`
export const masonrySurfaces=/*glsl*/`
  bool wall=id==0, wedge=attrib.w<0.;
  float circumference=max(0.,attrib.w);
  vec2 uv=tex;
  if(abs(N.y)<.16){
   // A common bed height across separately modelled wings and buttresses.
   uv.y=pos.y;
   if(circumference==0.)uv.x=dot(pos.xz,vec2(N.z,-N.x)+N.xz*.43);
  }
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  vec2 footprint=max(vec2(.0001),abs(dx)+abs(dy));
  float detail=1.-smoothstep(.22,1.08,max(footprint.x,footprint.y));
  float rain=runoff(pos);
  vec2 rel,edge,key,jointUV=uv;
  if(wedge){
   float arc=-attrib.w;
   // One unit of arc from one radial joint to the next.
   rel=vec2(fract(arc)-.5,0.);
   edge=vec2(.5-abs(rel.x),1.);
   jointUV=vec2(arc,0.);
   footprint.x=max(.0001,fwidth(arc));
   key=vec2(floor(arc),12.58);
  }else{
   // About 31 cm per bed and 63 cm per stretcher. The deeper cut stones of
   // the mouldings are laid in larger courses with much tighter pointing.
   float pitch=wall?.881:1.49;
   float v=uv.y/pitch+.317;
   vec3 bed=stoneInterval(v,11.035,wall?.29:.12,0.);
   float run=wall?1.51+.53*hash(vec2(bed.z,41.)):2.86;
   float count=circumference>0.?max(1.,floor(circumference/run+.5)):0.;
   if(count>0.)run=circumference/count;
   float u=uv.x/run+hash(vec2(bed.z,8.7))*1.7;
   vec3 span=stoneInterval(u,bed.z+.27,wall?.56:.21,count);
   vec2 middle=vec2(span.x+span.y,bed.x+bed.y)*.5;
   vec2 size=vec2(run,pitch);
   rel=(vec2(u,v)-middle)*size;
   edge=.5*vec2(span.y-span.x,bed.y-bed.x)*size-abs(rel);
   key=vec2(span.z+count*.73,bed.z);
  }
  vec2 seed=vec2(hash(key+1.72),hash(key.yx+3.81));
  // Offset each face within the stone scans. Supply undisturbed derivatives
  // to keep the mip level stable even on the boundary between two blocks.
  vec2 blockPoint=wedge?uv:rel;
  vec2 flip=step(vec2(.5),fract(seed*4.83))*2.-1.;
  vec2 scale=flip*(.161+.105*seed.yx);
  vec2 chip=blockPoint*scale+seed;
  vec3 chipColor=textureGrad(rock,chip,dx*scale,dy*scale).rgb;
  vec3 chipNormal=textureGrad(rockN,chip,dx*scale,dy*scale).rgb*2.-1.;
  chipNormal.xy*=flip;
  vec2 grain=blockPoint*.037+seed.yx;
  vec3 fleck=textureGrad(stone,grain,dx*.037,dy*.037).rgb;
  vec3 grainNormal=textureGrad(stoneN,grain,dx*.037,dy*.037).rgb*2.-1.;
  float grit=lum(chipColor)-.426, stain=lum(fleck)-.342;
  float tool=wall?1.:id==1?.61:.46;
  float wear=tool*(.7+1.17*seed.y);
  vec2 d=edge+(.02*chipNormal.xy+.181*grit+.274*stain)*wear;
  float radius=.072*wear;
  vec2 corner=max(radius-d,0.);
  float dist=max(0.,max(radius,min(d.x,d.y))-length(corner));
  float across=step(d.x,d.y);
  float pixel=mix(footprint.y,footprint.x,across);
  float joint=mortarLine(dist,(wall?.021:.012)*(.76+.43*seed.x),pixel);
  float shoulder=mortarLine(dist,(wall?.054:.034)*(.75+.47*seed.y),pixel);
  vec2 outward=sign(rel)*(length(corner)>.001?corner/max(.001,length(corner)):vec2(across,1.-across));
  float bevel=(1.-smoothstep(.01,.139*tool,dist))*(1.-joint*.85)*(1.-smoothstep(.026,.162,pixel));
  vec3 surface=(chipNormal*.49+grainNormal*.61)*tool*detail;
  N=mapped(N,surface,uv,1.);
  N=mapped(N,vec3(outward*bevel,0.),jointUV,.48);
  // Buff sandstone, with cooler grey beds and more iron in occasional stones.
  vec3 stoneBase=wall?vec3(.567,.533,.465):id==1?vec3(.651,.604,.523):vec3(.681,.643,.567);
  vec3 mineral=(seed.y-.5)*vec3(.047,.012,-.031);
  color=stoneBase+mineral*detail*tool;
  color*=1.+tool*detail*(.73*grit+.98*stain+(seed.x-.5)*.172);
  color*=1.-(.145*joint+.084*shoulder)*detail*(wall||wedge?1.:.53);
  // Deposits and darker water courses are strongest on the retaining walls.
  float footing=1.-smoothstep(-23.,35.,pos.y);
  vec2 trace=vec2(dot(pos.xz,vec2(.046,-.021)),pos.y*.0065);
  float deposits=lum(texture2D(stone,trace).rgb)-.342;
  float seep=smoothstep(.448,.79,patina*.46+rain*.54+.061*shoulder*detail-.66*deposits);
  color*=.738+.49*patina+.089*rain+.79*deposits;
  color*=mix(vec3(1.),vec3(.51,.581,.524),seep*(.25+.61*footing));
  color*=mix(.79,1.,smoothstep(-113.,25.,pos.y));
  // Moss first takes hold in the shallow joints. The waterline darkens the
  // stone unevenly and a narrow band of mineral deposits dries above it.
  float waterHeight=pos.y+159.32+(rain-.5)*3.2+tool*detail*(grit+stain)*4.;
  float moss=smoothstep(.62,.88,.53*rain+.47*patina-deposits+detail*(.14*shoulder-.62*stain));
  color*=mix(vec3(1.),vec3(.447,.635,.426),moss*(.08+.74*footing));
  float wet=1.-smoothstep(.47,6.18,waterHeight);
  color+=vec3(.049,.044,.038)*(1.-smoothstep(.02,1.6,abs(waterHeight-4.17)));
  color*=mix(vec3(1.),vec3(.42,.521,.526),wet);
  spec=.026+.088*wet;
  if(attrib.w< -1000.){
   // Exposed coping stones take a coarser chisel finish than the tracery.
   // Lichen collects in pockets, leaving the worn crown lighter.
   float lichen=smoothstep(.42,.73,grit*.91+.64*stain+rain*.42+patina*.53);
   color*=mix(vec3(.92,.895,.879),vec3(.427,.488,.328),lichen*.82);
   color*=1.+detail*(1.24*stain+1.19*grit);
   N=mapped(N,chipNormal*.43+grainNormal*.53,uv,.68*detail);
   spec=.059-.037*lichen;
  }
 }else if(id==2){
  // Use the intact field of the slate scan, excluding its top lead flashing.
  // Three courses per strip, with cuts made along the photographed lap lines.
  const float gauge=.491;
  const float rowHeight=35.3/1024.;
  float row=tex.y/gauge;
  float strip=floor(row/3.);
  float within=row-3.*strip;
  vec2 offset=vec2(hash(vec2(17.9,strip)),hash(vec2(8.7,strip)));
  vec2 coord=vec2(tex.x/14.2,row*rowHeight);
  vec2 st=vec2(coord.x+offset.x,(within+1.+floor(offset.y*21.))*rowHeight+.001);
  vec2 dx=dFdx(coord),dy=dFdy(coord);
  bool cone=attrib.w>0.;
  vec3 tangent=normalize(vec3(N.z,0.,-N.x)+vec3(.0001,0.,0.));
  vec3 uphill=cross(N,tangent);
  if(cone){
   // Reduce the number of slates as the cone narrows. Use the circumference
   // halfway through this strip so the joints stay upright across the slope.
   float circuit=attrib.w+6.283185*norm.y*gauge*(within-1.5);
   float repeats=max(1.,floor(circuit/14.2+.5));
   st.x=(atan(norm.x,norm.z)*.15915494+.5)*repeats+offset.x;
   dx.x=dot(dFdx(pos),tangent)*repeats/max(.1,circuit);
   dy.x=dot(dFdy(pos),tangent)*repeats/max(.1,circuit);
  }
  vec3 tile=textureGrad(slate,st,dx,dy).rgb;
  vec2 dn=textureGrad(slateN,st,dx,dy).xy*2.-vec2(.875,.894);
  // Fine cleavage and mineral bloom on top of each photographed slate.
  vec2 flake=vec2(6.,4.5);
  vec3 fleck=textureGrad(rock,st*flake,dx*flake,dy*flake).rgb;
  dn+=.196*(textureGrad(rockN,st*flake,dx*flake,dy*flake).xy*2.-1.);
  float rain=runoff(pos);
  float detail=1.-smoothstep(.77,2.54,fwidth(row));
  tile=mix(vec3(.434,.426,.401),tile,detail);
  dn*=detail;
  float tone=lum(tile);
  float mineral=lum(fleck)-.426;
  float lichen=smoothstep(.544,.765,tone+.73*mineral+.07*(rain-.5));
  color=tile*vec3(.644,.796,.971);
  color=mix(color,vec3(.477,.503,.363),lichen*.48);
  float eave=1.-smoothstep(.19,2.31,abs(tex.y)+.42*rain);
  color*=.665+.394*patina+.218*rain+.671*mineral-.114*eave;
  N=cone?normalize(N+.88*(dn.x*tangent+dn.y*uphill)):mapped(N,vec3(dn,1.),coord,.88);
  spec=.102+.061*sat((tone-.35)*6.)-.105*lichen;
 }else if(id==3){
  float rain=runoff(pos);
  vec2 sheet=tex/vec2(1.91,3.65);
  if(attrib.w>0.)sheet.x=tex.x*max(1.,floor(attrib.w/1.91+.5))/attrib.w;
  vec2 dist=fract(sheet+.5)-.5;
  vec2 px=max(vec2(.0001),fwidth(sheet));
  float standing=mortarLine(abs(dist.x),.024,px.x);
  float lap=mortarLine(abs(dist.y),.008,px.y);
  float seam=max(standing,lap);
  // Flaked oxide on the sheltered faces. The raised folds wear back to a
  // warmer metal, with a rounded crest and a shadow on each side.
  vec2 uv=tex*vec2(.742,.228);
  if(attrib.w>0.)uv.x=tex.x*max(1.,floor(.742*attrib.w+.5))/attrib.w;
  vec3 alloy=texture2D(rock,uv).rgb;
  vec3 dent=texture2D(rockN,uv).rgb*2.-1.;
  float oxide=smoothstep(.27,.734,.38*patina+.48*rain+.31*(lum(alloy)-.28));
  color=mix(vec3(.113,.171,.168),vec3(.377,.561,.482),oxide);
  color=mix(color,vec3(.41,.263,.131),.32*seam);
  vec2 radius=abs(dist)/vec2(.024,.008);
  vec2 crest=smoothstep(vec2(0.),vec2(.48),radius)*(1.-smoothstep(vec2(.57),vec2(1.4),radius));
  vec2 lip=sign(dist)*vec2(standing,lap)*crest*(1.-smoothstep(vec2(.016,.005),vec2(.12,.05),px));
  float occl=max(mortarLine(abs(dist.x),.04,px.x),mortarLine(abs(dist.y),.018,px.y))-seam;
  color*=.8+.37*patina+.267*(lum(alloy)-.4)-.167*occl;
  N=mapped(N,dent*.173+vec3(lip*.67,0.),tex,1.);
  spec=.274-.174*oxide+.151*seam;
`


// Each student occupies one row of the joint atlas. Near and far clothing
// share the same skeleton, so hands stay on their targets through LOD changes.
import * as T from 'three'
import {shadowGLSL} from './shadows.js'

const V=(x,y,z)=>new T.Vector3(x,y,z),{cos,sin,exp,max,min,sqrt,abs,PI}=Math
const tau=PI*2,rows=68
const clamp=x=>max(0,min(1,x))
const skin=1,hair=2,house=3,gilt=4,iris=5,lip=6,eye=7,sole=8
const robe=0x283145,shadow=0x161d2c,lining=0x424658,shirt=0xeee3ca,gold=0xe3b671,leather=0x3b2521
const hairTints=[0x302021,0x613520,0xbd8347,0x291e1c,0x472a22,0x9c462a,0xe5b877,0x37241e]
const skinTints=[0xd99873,0xaf6040,0x81412f,0xf4c4a1,0xde986b,0x784130,0xe4b185,0xb9694e,0xf1bb9d]
const silk=[0xb62936,0x208063,0x2d6096,0xe1a238]
const eyes=[0x50351d,0x446873,0x2b201a,0x446348]
function material(atlas,lights){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{...lights,joints:{value:atlas},sun:lights.sun||{value:V(.3,.5,1).normalize()},night:lights.night||{value:0},dusk:lights.dusk||{value:.68}},
  vertexShader:`
   uniform highp sampler2D joints;
   attribute vec4 cut;
   attribute vec4 actor;
   attribute vec3 tone;
   varying vec3 pos,norm,colour;
   varying float kind;
   vec4 data(int i){return texelFetch(joints,ivec2(i,int(actor.x)),0);}
   void main(){
    int joint=int(cut.x)*4;
    int id=int(cut.y);
    float style=cut.z;
    if((style>.0&&style!=actor.y)||(joint==60&&actor.z!=-style)){
     gl_Position=vec4(2.,2.,2.,1.);return;
    }
    mat4 pose=mat4(data(joint),data(joint+1),data(joint+2),data(joint+3));
    vec3 p=position;
    if(id==7||id==5) p.y=.397+(p.y-.397)*(.05+.95*actor.w);
    if((joint==44||joint==56)&&actor.z>.5){
     float curl=smoothstep(.13,.28,-p.y);
     p.y+=curl*.074;p.z+=curl*.062;
    }
    if(id==6){
     p.y-=cut.w*data(64).w;
     p.y+=p.x*p.x*data(67).w*2.62;
    }
    if(joint==8){
     p.x*=data(65).w+(.49-data(67).w)*.2*(1.-smoothstep(.09,.38,p.y));
     p.y+=max(.36-p.y,0.)*(data(67).w-.54)*.12;
    }
    if(joint==0&&p.y<-.38){
     p.z+=(-p.y-.38)*data(66).w;
    }
    colour=tone;
    if(id==1||id==6)colour*=data(64).rgb;
    if(id==2)colour*=data(65).rgb;
    if(id==3)colour*=data(66).rgb;
    if(id==5)colour*=data(67).rgb;
    kind=cut.y;
    pos=(pose*vec4(p,1.)).xyz;
    norm=mat3(pose)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
  fragmentShader:(lights.depthSun?'uniform float motion;\n'+shadowGLSL:'float sunVisibility(vec3 p){return 1.;}')+`
   varying vec3 pos,norm,colour;
   varying float kind;
   uniform vec3 sun;
   uniform float dusk,night;
   float sat(float v){return clamp(v,0.,1.);}
   void main(){
    vec3 v=normalize(cameraPosition-pos),n=normalize(norm);
    if(dot(n,v)<0.)n=-n;
    int id=int(kind+.5);
    float lit=sunVisibility(pos);
    float wrap=id==1||id==6?.34:.1;
    float nl=sat((dot(n,sun)+wrap)/(1.+wrap));
    float rim=pow(1.-sat(dot(n,v)),3.);
    vec3 day=mix(vec3(1.02,1.,.93),vec3(1.23,.836,.497),dusk);
    day=mix(day,vec3(.297,.367,.54),night);
    vec3 sky=mix(vec3(.565,.67,.78),vec3(.412,.476,.57),dusk);
    sky=mix(sky,vec3(.29,.34,.437),night);
    vec3 lamp=vec3(.453,.278,.176)*(1.-lit)*(.98-.37*n.y);
    vec3 light=sky*(.93+.35*n.y)+lamp+day*(nl*lit)+vec3(.11,.073,.054)*(.81-.45*n.y);
    float spec=id==4?.73:(id==2||id==8?.158:.056);
    vec3 sparkle=pow(sat(dot(n,normalize(sun+v))),id==4?58.:27.)*day*spec*lit;
    vec3 c=colour*light+sparkle+rim*sky*.114;
    if(id==4)c+=vec3(.13,.086,.04);
    if(id==1)c+=vec3(.024,.012,.008)*sat(-n.y);
    if(id==7)c+=.067;
    float peak=max(c.r,max(c.g,c.b));
    if(peak>.72)c*=(1.-.28*exp(-3.57*(peak-.72)))/peak;
    gl_FragColor=vec4(c,1.);
   }`
 })
}

function uniform(fine,capacity){
 const g=new T.InstancedBufferGeometry(),verts=[],tone=[],cut=[],idx=[]
 let joint=0,style=0,drop=0
 const white=0xffffff
 function point(p,col,id,gain=1){
  verts.push(...p);cut.push(joint,id,style,drop)
  tone.push((col>>16)*gain/255,((col>>8)&255)*gain/255,(col&255)*gain/255)
 }
 function panel(points,col,id=0){
  const k=verts.length/3
  points.forEach(p=>point(p,col,id))
  idx.push(k,k+1,k+2)
  if(points.length===4)idx.push(k,k+2,k+3)
 }
 // Sections are [height, half-width, half-depth, dz, dx, occlusion].
 function loft(path,col,id=0,n=fine?14:7,fold=0){
  for(let i=0;i<path.length;i++){
   const [y,w,d,z=0,x=0,o=1]=path[i],start=verts.length/3
   for(let j=0;j<n;j++){
    const a=j*tau/n,b=fold*sin(7*a+i*.496)
    point([x+w*sin(a)*(1+b),y,z+d*cos(a)*(1+b)],col,id,o*(1+b*1.42))
    if(!i)continue
    const q=start+j,p=start+(j+1)%n
    idx.push(q-n,p-n,q,q,p-n,p)
   }
  }
 }
 function oval(x,y,z,w,h,d,col,id=0,n=fine?9:6,m=fine?6:4){
  const path=[]
  for(let i=0;i<=m;i++){
   const a=PI*(i/m-.5)
   path.push([y+h*sin(a),w*cos(a),d*cos(a),z,x])
  }
  loft(path,col,id,n)
 }
 function lock(path,col,id=hair,n=5){
  let previous
  const e=V(1,0,0),f=V(),t=V()
  for(let i=0;i<path.length;i++){
   const p=path[i],a=path[max(0,i-1)],b=path[min(path.length-1,i+1)]
   t.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
   if(abs(t.dot(e))>.98)e.set(0,1,0)
   f.crossVectors(t,e).normalize();e.crossVectors(f,t)
   const start=verts.length/3
   for(let j=0;j<n;j++){
    const u=cos(j*tau/n)*p[3],v=sin(j*tau/n)*p[3]
    point([p[0]+u*e.x+v*f.x,p[1]+u*e.y+v*f.y,p[2]+u*e.z+v*f.z],col,id,p[4]??1)
    if(previous===undefined)continue
    const k=start+j,l=start+(j+1)%n
    idx.push(k-n,l-n,k,k,l-n,l)
   }
   previous=start
  }
 }
 oval(0,.047,0,.418,.215,.304,shadow)
 // Stitched cloak panel, with a free hem that follows the stride.
 for(let j=0;j<16;j++){
  const x=j/8-1,X=(j+1)/8-1
  const hem=(x,t)=>[x*(.428+.208*t),.25-1.874*t,.273+.219*t-.187*x*x+.06*cos(PI*x*5)]
  panel([hem(x,0),hem(X,0),hem(X,1),hem(x,1)],(j&1)?0x202a40:robe)
 }
 joint=1
 loft([[.007,.453,.306],[.197,.456,.328],[.526,.362,.252],[.812,.39,.282],[1.149,.476,.296],[1.36,.544,.237],[1.473,.441,.193],[1.565,.207,.139]],robe,0,fine?24:9,.031)
 loft([[1.378,.153,.144],[1.737,.133,.133]],0xddcfbf,skin)
 panel([[-.218,1.487,-.199],[.218,1.487,-.199],[0,.893,-.316]],shirt)
 panel([[-.045,1.404,-.259],[.045,1.404,-.259],[.076,1.031,-.339],[0,.883,-.337]],white,house)
 panel([[-.045,1.404,-.259],[-.076,1.031,-.338],[0,.883,-.337]],white,house)
 oval(0,1.431,-.248,.079,.072,.083,0xece9df,house,7,4)
 for(const s of [-1,1]){
  panel([[s*.401,1.463,-.116],[s*.216,1.523,-.203],[0,.797,-.328],[s*.316,1.26,-.262]],shadow)
  panel([[s*.212,1.512,-.212],[s*.24,1.484,-.222],[0,.739,-.329],[0,.813,-.337]],white,house)
  if(fine){
   panel([[s*.184,1.526,-.153],[s*.045,1.463,-.261],[s*.12,1.327,-.281],[s*.23,1.459,-.215]],shirt)
   lock([[s*.353,1.454,-.169,.011],[s*.263,1.313,-.269,.01],[s*.024,.902,-.337,.007]],0x958474,0)
   lock([[s*.207,1.486,.125,.108],[s*.363,1.372,.196,.137],[s*.295,1.181,.261,.097],[0,.944,.364,.044]],lining,0,7)
  }
 }
 // Shield patch, woven edge and tie bars.
 panel([[.276,1.286,-.32],[.413,1.286,-.219],[.389,1.151,-.235],[.333,1.076,-.313]],white,house)
 if(fine){
  lock([[.276,1.29,-.326,.01],[.414,1.29,-.224,.01],[.391,1.151,-.238,.009],[.333,1.078,-.318,.009],[.276,1.29,-.326,.009]],gold,gilt)
  oval(.341,1.206,-.309,.026,.039,.028,gold,gilt,6,4)
  for(let i=0;i<4;i++){
   const y=1.318-i*.092,z=-.282-.019*i
   panel([[-.046,y,z],[.049,y-.04,z-.01],[.05,y-.056,z-.012],[-.046,y-.017,z-.002]],gold,gilt)
   oval(0,.672-i*.123,-.281,.019,.019,.012,gold,gilt,6,4)
  }
 }
 // The head has a distinct jaw and brow line, articulated eyes and lips.
 joint=2
 loft(fine?[
  [.086,.052,.065,-.128,0,.8],[.111,.113,.117,-.101],[.163,.166,.158,-.076],[.217,.191,.186,-.051],
  [.269,.211,.206,-.032],[.322,.234,.222,-.024],[.367,.241,.227,-.022],[.411,.236,.223,-.017],
  [.452,.244,.235,-.013],[.531,.251,.238,-.004],[.625,.233,.231,.005],[.724,.154,.161],[.762,.028,.036]
 ]:[[.093,.081,.083,-.112],[.193,.173,.18,-.051],[.353,.242,.246],[.53,.252,.246],[.697,.18,.175]],white,skin,fine?22:9)
 for(const s of [-1,1]){
  oval(.229*s,.329,.001,.055,.089,.052,0xffece3,skin)
  oval(.104*s,.397,-.217,.059,.028,.017,0xeee2d6,eye,fine?12:7,5)
  oval(.102*s,.397,-.233,.023,.024,.008,white,iris,fine?12:6,5)
  if(fine){
   oval(.102*s,.397,-.242,.013,.017,.003,0x161413,iris,8,5)
   oval(.102*s-.006,.406,-.246,.006,.006,.002,white,eye,6,4)
   lock([[s*.047,.402,-.239,.004],[s*.076,.42,-.24,.005],[s*.113,.424,-.235,.007],[s*.162,.404,-.215,.004]],0x807468,hair)
   oval(s*.261,.33,-.023,.02,.049,.023,0xc08075,skin,7,5)
  }
  lock([[s*.044,.461,-.251,.009],[s*.105,.475,-.229,.015],[s*.155,.472,-.201,.012],[s*.182,.455,-.177,.003]],0xbfac9e,hair)
 }
 loft([[.293,.036,.016,-.239],[.317,.041,.029,-.265],[.35,.026,.024,-.258],[.454,.015,.006,-.231]],0xfffff6,skin,fine?11:6)
 oval(0,.214,-.236,.075,.009,.014,0xa45d5d,lip,9,4)
 drop=1;oval(0,.203,-.234,.062,.011,.011,0xe39998,lip,9,4);drop=0
 if(fine){
  oval(0,.201,-.232,.046,.014,.007,0x572b24,lip,8,4)
  for(const s of [-1,1])oval(.029*s,.313,-.264,.019,.014,.017,0xe0b8ae,skin,7,4)
 }
 // Hair shares the cap and temple locks. The choice of outline is an
 // instance property, independent of facial proportions and hair colour.
 oval(0,.574,.043,.279,.244,.297,0xd1c6bb,hair,fine?17:9,fine?9:6)
 oval(0,.351,.146,.221,.211,.157,0xcebcaf,hair,fine?12:7,5)
 for(const s of [-1,1])lock([[s*.187,.671,-.116,.093],[s*.222,.549,-.115,.071],[s*.25,.373,-.047,.019]],0xdbcab9,hair,6)
 if(fine)for(let j=-9;j<=9;j++){
   const a=tau*j/19,c=cos(a),s=sin(a)
  lock([[s*.259,.509,-.261*c+.031,.018],[s*.27,.62,-.271*c+.032,.044],[s*.213,.718,-.19*c+.049,.049],[s*.096,.792,-.108*c+.071,.051],[0,.813,.046,.014]],j%2?white:0xe2d4ca,hair,5)
 }
 style=1
 for(let j=0;j<5;j++){
  const x=j*.066-.13
  lock([[x-.058,.672,-.131,.059],[x+.067,.63,-.192,.091],[x-.066,.525,-.231,.041],[x-.113,.488,-.206,.004]],0xf4eae2,hair)
 }
 style=2
 for(const s of [-1,1]){
  lock([[s*.118,.739,-.128,.091],[s*.242,.54,-.082,.096],[s*.243,.289,.026,.11],[s*.247,.097,.158,.104],[s*.244,-.119,.247,.033]],white,hair,8)
 }
 oval(0,.191,.234,.267,.416,.139,0xc3b8a8,hair)
 style=3
 for(let k=0;k<11;k++){
  const a=k*tau/11
  oval(sin(a)*.239,.638+.048*sin(3*a),cos(a)*.242,.09,.1,.092,k%2?white:0xe1d2c6,hair,8,6)
  if(fine)oval(sin(a+.22)*.159,.768+.024*sin(5*a),cos(a+.22)*.159,.124,.111,.107,k%2?0xe0d0c4:0xf4f1ea,hair,7,5)
 }
 oval(0,.781,.035,.251,.169,.249,0xe1dacf,hair,10,6)
 style=4
 oval(0,.702,.243,.187,.19,.222,white,hair)
 lock([[0,.669,.327,.104],[0,.508,.371,.154],[0,.196,.431,.131],[.082,-.133,.417,.049]],0xf0e5d2,hair,8)
 oval(0,.64,.328,.131,.062,.151,white,house)
 style=0
 for(let i=0;i<2;i++){
  joint=3+i*3
  loft([[.142,.135,.125],[.019,.231,.234],[-.399,.219,.206],[-.947,.163,.167],[-1.227,.143,.143],[-1.312,.087,.089]],shadow)
  joint++
  loft([[.107,.076,.096],[0,.148,.133],[-.269,.14,.138],[-.416,.152,.151],[-.876,.113,.117],[-1.236,.119,.109]],0x39343a)
  loft([[-.584,.157,.165],[-.673,.157,.16],[-.972,.122,.121],[-1.14,.144,.149]],leather,sole)
  joint++
  loft([[.116,.118,.129],[0,.148,.236,-.072],[-.066,.16,.319,-.166],[-.187,.16,.342,-.167],[-.224,.134,.292,-.18],[-.224,.01,.022,-.179]],leather,sole)
  joint=9+i*3
  loft([[.143,.045,.091],[.097,.149,.172],[-.038,.187,.209],[-.275,.177,.181],[-.544,.151,.148],[-.712,.157,.158],[-.813,.128,.131],[-.889,.061,.07]],robe,0,fine?15:7,.043)
  loft([[-.301,.187,.192],[-.389,.178,.181]],white,house)
  joint++
  loft([[.074,.09,.109],[-.011,.147,.15],[-.113,.168,.162],[-.343,.148,.146],[-.662,.122,.124]],robe,0,fine?13:7,.052)
  loft([[-.6,.138,.143],[-.662,.137,.145]],white,house)
  loft([[-.642,.105,.113],[-.721,.099,.108]],shirt)
  joint++
  oval(0,-.056,0,.094,.155,.069,white,skin)
  if(fine){
   for(let j=0;j<4;j++){
    const x=(j-1.5)*.047
    lock([[x,-.135,0,.026],[x,-.234,.018,.027],[x,-.286+.013*abs(j-1),.047,.019]],white,skin)
   }
   lock([[.057,-.071,.019,.036],[.118,-.126,.05,.032],[.096,-.178,.092,.024]],0xf5eee7,skin)
  }else oval(0,-.172,0,.092,.099,.055,white,skin)
 }
 joint=15;style=-1
 lock([[.207,0,-.058,.025],[-.224,0,.229,.018],[-.342,0,.313,.016]],gold,gilt)
 oval(-.343,.005,.307,.09,.029,.119,gold,gilt,8,5)
 style=-2
 lock([[-.12,-.197,-.291,.008],[0,0,0,.022],[.271,.719,.214,.014],[.391,1.021,.33,.004]],gold,gilt)
 for(const s of [-1,1]){
  for(let k=0;k<8;k++){
   const q=k/8
   const vane=(t,d)=>[.109+.282*t+s*.106*d,.294+.727*t-.037*s*d,.116+.214*t]
   panel([vane(q,0),vane(q+.123,0),vane(q+.149,sin(PI*(q+.125))),vane(q+.031,sin(PI*q))],s<0?0xc6ac84:shirt)
  }
 }
 for(const [name,size,data] of [['position',3,verts],['tone',3,tone],['cut',4,cut]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setIndex(idx);g.computeVertexNormals()
 const actor=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
 actor.setUsage(T.DynamicDrawUsage);g.setAttribute('actor',actor)
 g.instanceCount=0
 return g
}

export function scholars(scene,uniforms,people){
 const capacity=max(1,people.length),data=new Float32Array(rows*4*capacity)
 const atlas=new T.DataTexture(data,rows,capacity,T.RGBAFormat,T.FloatType)
 atlas.needsUpdate=true
 const shader=material(atlas,uniforms)
 const tiers=[true,false].map(fine=>{
  const geometry=uniform(fine,capacity)
  const mesh=new T.Mesh(geometry,shader)
  mesh.frustumCulled=false;mesh.name=fine?'Students · close':'Students · distance'
  scene.add(mesh)
  return geometry
 })
 const peopleState=people.map((p,i)=>{
  const offset=i*rows*4+256
  function tint(addr,c,v){
   data[addr]=(c>>16)/255;data[addr+1]=((c>>8)&255)/255;data[addr+2]=(c&255)/255;data[addr+3]=v
  }
  const hash=k=>Math.floor(1e6*abs(sin(i*1333.1+k*31.1)))
  const choice=(palette,k)=>palette[hash(k)%palette.length]
  tint(offset,choice(skinTints,5),0)
  tint(offset+4,choice(hairTints,2),.92+.16*(hash(1)%27)/27)
  tint(offset+8,silk[p.house??(i%4)],0)
  tint(offset+12,choice(eyes,4),(hash(9)%100)/100)
  return {height:.901+.138*(hash(4)%100)/100,width:.946+.109*(hash(3)%100)/100,
   bias:hash(6)*.001,style:1+hash(7)%4,walk:+(p.pose==='walk'),nod:0,yaw:0,speech:0,listen:0,task:1}
 })
 const world=new T.Matrix4(),bone=Array.from({length:16},()=>new T.Matrix4()),result=new T.Matrix4()
 const rq=new T.Quaternion(),euler=new T.Euler(),scale=V(),point=V(),a=V(),b=V(),axis=V(),side=V(),joint=V(),down=V(0,-1,0)
 const volume=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere(V(),3.18)
 function rotation(k,x,y,z,p){
  bone[k].makeRotationFromEuler(euler.set(x,y,z,'YXZ')).setPosition(p)
 }
 function segment(k,from,to){
  rq.setFromUnitVectors(down,point.subVectors(to,from).normalize())
  bone[k].makeRotationFromQuaternion(rq).setPosition(from)
 }
 function limb(k,l,m,x,y,z){
  axis.subVectors(b,a)
  const d=max(.12,min(axis.length(),l+m-.001))
  axis.normalize()
  side.set(x,y,z).addScaledVector(axis,-side.dot(axis)).normalize()
  const t=(l*l-m*m+d*d)/(2*d)
  joint.copy(a).addScaledVector(axis,t).addScaledVector(side,sqrt(max(0,l*l-t*t)))
  segment(k,a,joint);segment(k+1,joint,b)
 }
 return function update(t,dt,camera,quality){
  camera.updateMatrixWorld()
  volume.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const g of tiers)g.instanceCount=0
  const ease=1-exp(-dt*8)
  for(let i=0;i<people.length;i++){
   const p=people[i],state=peopleState[i],eating=p.pose==='eat',seat=p.seated
   state.walk+=ease*(+(p.pose==='walk')-state.walk)
   state.nod+=ease*((p.look||0)-state.nod)
   state.yaw+=ease*((p.turn||0)-state.yaw)
   state.speech+=ease*(+p.speaking-state.speech)
   state.listen+=ease*(+p.listening-state.listen)
   const busy=!p.speaking&&!p.listening&&(p.activity==='eat'||p.activity==='write')
   state.task+=ease*(+busy-state.task)
   bounds.center.set(p.x,p.y+2.392-seat*1.845,p.z)
   const dist=bounds.center.distanceToSquared(camera.position)
   if(dist>(245-quality*40)**2||!volume.intersectsSphere(bounds))continue
   const g=tiers[dist<(38-quality*8)**2?0:1],stamp=t+state.bias
   const blink=clamp((.998-cos(stamp*1.288))/.016)
   const lounge=p.room==='common'
   g.attributes.actor.setXYZW(g.instanceCount++,i,state.style,seat<.89||lounge?0:eating?1:2,blink)
   const sc=state.height,w=sc*state.width
   world.makeRotationY(p.yaw||0).scale(scale.set(w,sc,w)).setPosition(p.x,p.y,p.z)
   const phase=p.phase||0,swing=cos(phase)*state.walk,step=sin(phase)*state.walk
   const gesture=state.speech*clamp(.44+.66*sin(2.6*stamp)+.21*sin(8*stamp))
   const bite=clamp(1.37*cos(stamp*1.46)-.22)
   const eat=eating?state.task*bite*bite*(3-2*bite):0
   const breath=.022*sin(stamp*2.47)
   const hip=.174*seat+(2.632-.101*swing*swing)*(1-seat)
   const sway=.049*step+.021*sin(stamp*1.41)
   const lean=-.035-.078*state.walk-.046*gesture-seat*(.048+.133*state.task+.14*eat)-.88*seat*(1-seat)
   const attention=clamp(state.nod*3+abs(state.yaw)*.64)
   const nod=.097*state.listen*max(0,cos(stamp*3.38))+.057*state.speech*sin(stamp*4.33)
   const bend=state.nod-seat*(eating?.156:.41)*(1-attention)*state.task+nod+breath
   const offset=i*rows*4
   data[offset+259]=.027*state.speech*abs(sin(13.8*stamp)*cos(4.38*stamp))+.011*eat
   data[offset+267]=-.16*seat+.33*abs(step)+.237*state.walk
   point.set(sway,hip,0)
   rotation(0,0,-.056*swing,0,point)
   rotation(1,lean+breath,.126*swing+.077*sin(stamp*1.174)+state.yaw*.16,sway*.56,point)
   point.set(0,1.525,-.046).applyMatrix4(bone[1])
   rotation(2,bend,state.yaw+.109*sin(stamp*1.672),.038*cos(stamp*1.427),point)
   for(let j=0;j<2;j++){
    const s=j*2-1,k=3+j*3
    a.set(.216*s,0,0).applyMatrix4(bone[0])
    b.set(s*(.217+.084*seat),.223+max(0,-s*step)*.324-seat*(.009+1.424/sc),-s*swing*.693*(1-seat)-.848*seat)
    limb(k,1.213,1.212,s*.071,0,-1)
    rotation(k+2,-.316*max(0,-s*step),-s*.062,0,b)
    a.set(.484*s,1.353,0).applyMatrix4(bone[1])
    const lift=j?gesture:.46*gesture
    if(seat>0){
     if(lounge){
      const reach=p.activity==='chess'&&j?.44*clamp(2.1*cos(stamp*.66)-1.14):0
      b.set(.46*s,.54+.76*lift+.24*reach,-.8-.37*lift-reach)
     }else if(eating&&j===1){
      point.set(0,.209,-.328).applyMatrix4(bone[2])
      point.x+=.343;point.y+=.108;point.z-=.307
      b.set(.422,1.131/sc,-1.127/w).lerp(point,eat)
      b.y+=.092*sin(PI*eat)
      bone[15].makeRotationY(-1.159*(1-eat)).setPosition(b.x,b.y-.114,b.z)
     }else if(j===1){
      const stroke=(.193*sin(stamp*2.063)+.042*sin(stamp*12.771))*state.task
      const progress=(.102*cos(stamp*2.71)+.044*cos(stamp*15.441))*state.task
      const reading=p.y<45
      b.set(.201+stroke,(reading?1.38:1.13)/sc+.025*sin(stamp*9.076),-(reading?1.509:1.297)/w+progress)
      bone[15].makeRotationZ(.094*sin(stamp*5.231)).setPosition(b.x,b.y-.092,b.z)
     }else b.set(s*(.474+.032*sin(stamp*3)+.13*gesture),1.102/sc+.046*sin(stamp*3.4)+.53*gesture,-1.02+.086*sin(stamp*2.831))
    }
    const handX=.606*s,handY=hip-.163+.103*swing*swing+.88*lift,handZ=.51*s*swing-.139-.773*lift
    if(!seat)b.set(handX,handY,handZ)
    else if(seat<1)b.lerp(point.set(handX,handY,handZ),1-seat)
    limb(9+j*3,.791,.734,s*.64,-.864,.817)
    rotation(11+j*3,seat*.754+(1-seat)*(.126+1.464*lift),-s*(seat*.56+(1-seat)*(1.19-.906*lift)),s*lift*.583,b)
   }
   for(let j=0;j<(seat&&!lounge?16:15);j++)result.multiplyMatrices(world,bone[j]).toArray(data,offset+16*j)
  }
  let visible=0
  for(const g of tiers){
   if(g.instanceCount)g.attributes.actor.needsUpdate=true
   visible+=g.instanceCount
  }
  if(visible)atlas.needsUpdate=true
 }
}

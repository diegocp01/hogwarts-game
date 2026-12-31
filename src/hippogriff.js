// A dark bay with a raptor's forequarters. Its frame of reference is the
// saddle tree, with the breast towards -Z and the span across the X axis.
import * as T from 'three'
import {shadowGLSL} from './shadows.js'

const {sin,cos,PI,sqrt,max,min}=Math,tau=2*PI
const V=(...a)=>new T.Vector3(...a)
const mix=(a,b,t)=>a+(b-a)*t
const BAY=0,FEATHER=1,LEATHER=2,BRASS=3,HORN=4,MANE=5,EYE=6
const mahogany=0x7c3825,umber=0x48241e,dark=0x2f2328,sable=0x382826,brass=0xe8ad55
const cream=0xf1dfb6,buff=0xd7b37d,bronze=0xae6130,cocoa=0x683a25,hide=0x51291c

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
    varying vec3 P,N,C;
    varying vec2 st;
    varying float kind;
    void main(){
     vec3 p=position,n=normal;
     int part=int(surface.x);
     if(part==7){
      float s=sign(p.x);p.x=abs(p.x);n.x*=s;
      // The inner vanes clear the saddle and the rider's boots.
      float root=1.-smoothstep(1.,2.954,p.x);
      p.z-=root*(.64+.443*max(0.,p.z+1.2));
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
       p.x+=u*(.43*sin(time*3.23-p.z+2.*uv.x)+beat.w);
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
    varying vec3 P,N,C;
    varying float kind;
    varying vec2 st;
    float sat(float a){return clamp(a,0.,1.);}
    void main(){
     vec3 v=normalize(cameraPosition-P),n=normalize(N);
     if(dot(v,n)<0.)n=-n;
     float rim=pow(1.-sat(dot(n,v)),2.76);
     float gloss=24.,spec=.118,velvet=.108;
     vec3 c=C;
     int id=int(kind+.5);
     if(id==1){
      float x=abs(st.x),y=st.y;
      float vane=y-.217*x+.019*x*x*sin(13.*y);
      float bars=(.093*sin(vane*222.)+.046*sin(vane*511.))*(1.-smoothstep(.003,.019,fwidth(vane)));
      c*=.57+.53*smoothstep(.08,.79,y)+bars-.153*x*x;
      float midrib=1.-smoothstep(.018,.036+fwidth(x)*.79,x);
      c+=vec3(.204,.174,.128)*midrib*(1.-.7*y);
      c*=1.-.18*smoothstep(.944,.997,y);
      spec=.077;velvet=.171;
     }else if(id==3){
      gloss=61.;spec=.86;velvet=.34;
      c*=.66+.472*smoothstep(-.11,.24,reflect(-v,n).y);
     }else if(id==6){
      c+=.59*pow(sat(dot(n,normalize(v+vec3(.35,.54,0.)))),94.);
      gloss=106.;spec=.96;
     }else{
      float grain=st.x*829.+sin(st.y*16.+st.x*42.);
      c*=1.+(.035*sin(grain)+.023*sin(grain*2.32))*(1.-smoothstep(.33,3.,fwidth(grain)));
      if(id==4||id==2){spec=.256;gloss=44.;}
     }
     float lit=sunVisibility(P);
     vec3 direct=mix(vec3(1.08,1.,.891),vec3(1.29,.85,.536),dusk);
     vec3 sky=mix(vec3(.59,.68,.797),vec3(.468,.547,.713),dusk);
     direct=mix(direct,vec3(.288,.39,.59),night);
     sky=mix(sky,vec3(.278,.374,.517),night);
     vec3 hemi=sky*(.841+.353*n.y)+vec3(.14,.097,.063)*(.79-.54*n.y);
     vec3 glow=vec3(.282,.154,.119)*(1.-lit);
     float ndl=sat((dot(n,sun)+.148)/1.148);
     vec3 highlight=direct*pow(sat(dot(n,normalize(sun+v))),gloss)*spec*lit;
     c=c*(hemi+direct*lit*ndl+glow)+highlight+rim*velvet*(sky+direct*ndl*lit);
     float peak=max(c.r,max(c.g,c.b));
     if(peak>.69)c*=(1.-.31*exp(-3.22*(peak-.69)))/peak;
     gl_FragColor=vec4(c,1.);
    }`
 })
}

function creature(){
 let seed=31117,part=0
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296
 const pick=a=>a[Math.floor(rand()*a.length)]
 const verts=[],colour=[],uv=[],surface=[],idx=[]
 function point(p,col,id,u,v,tint=1){
  verts.push(p.x,p.y,p.z);surface.push(part,id);uv.push(u,v)
  colour.push((col>>16)*tint/255,((col>>8)&255)*tint/255,(col&255)*tint/255)
 }
 // Sections use [x,y,z,width,depth?,tint?]. Roll is transported along
 // the contour so an arched neck or a hooked claw has no polar seam.
 function sweep(path,col,id=BAY,n=12){
  const x=V(1,0,0),y=V(),axis=V(),pointOnRing=V()
  for(let i=0;i<path.length;i++){
   const p=path[i],a=path[max(0,i-1)],b=path[min(path.length-1,i+1)]
   axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
   if(Math.abs(axis.dot(x))>.994)x.set(0,0,1)
   y.crossVectors(axis,x).normalize();x.crossVectors(y,axis)
   const base=verts.length/3
   for(let j=0;j<n;j++){
    const u=tau*j/n
    pointOnRing.set(p[0],p[1],p[2]).addScaledVector(x,p[3]*cos(u)).addScaledVector(y,(p[4]??p[3])*sin(u))
    point(pointOnRing,col,id,j/n,i/(path.length-1),p[5]??1)
    if(!i)continue
    const k=base+j,l=base+(j+1)%n
    idx.push(k-n,l-n,k,k,l-n,l)
   }
  }
  const end=verts.length/3-n,start=end-(path.length-1)*n
  for(let j=1;j<n-1;j++)idx.push(start,start+j+1,start+j,end,end+j,end+j+1)
 }
 function oval(x,y,z,w,h,d,col,id,n=16,m=10){
  const a=[]
  for(let i=0;i<=m;i++){
   const p=3.14*(i/m-.5)
   a.push([x,y+sin(p)*h,z,w*cos(p),d*cos(p)])
  }
  sweep(a,col,id,n)
 }
 function plume(a,b,width,across,up,col,tip=col,curve=0,detail=5){
  const A=V(...a),B=V(...b),axis=V(...across).normalize(),lift=V(...up).normalize()
  const p=V(),side=rand()*.13-.065,tint=.897+rand()*.211
  for(let j=0;j<=detail;j++){
   const v=j/detail,full=sin(PI*Math.pow(v,1.34))
   const w=width*(.026+.974*sqrt(max(0,full)))
   for(let i=-2;i<=2;i++){
    const u=i*.5
    p.lerpVectors(A,B,v).addScaledVector(axis,w*(u+v*side))
    p.addScaledVector(lift,curve*v*v+.216*w*(1-u*u))
    const k=verts.length/3
    point(p,v>=.79?tip:col,FEATHER,u,v,tint)
    if(j&&i>-2)idx.push(k-6,k-5,k-1,k-1,k-5,k)
   }
  }
 }
 // Powerful barrel, croup, withers and a deep breast tapering to the neck.
 sweep([[0,-1.28,-2.4,.37,.43],[0,-1.252,-2.19,.78,.94],[0,-1.286,-1.766,1.073,1.305],
  [0,-1.298,-1.12,1.092,1.227],[0,-1.396,-.225,1.016,1.132],[0,-1.393,.394,.973,1.051],
  [0,-1.225,1.064,.966,1.049],[0,-1.208,1.592,1.117,1.167],[0,-1.26,2.124,1.039,1.091],[0,-1.237,2.531,.841,.886],
  [0,-1.274,2.684,.401,.514],[0,-1.264,2.714,.039,.064]],0x632718,BAY,28)
 sweep([[0,-1.7,-1.39,1.018],[0,-1.263,-1.841,1.16],[0,-.861,-2.21,.994],
  [0,-.416,-2.482,.824],[0,.018,-2.738,.647],[0,.406,-2.934,.528]],cocoa,BAY,22)
 for(let j=0;j<5;j++){
  const y=-1.03+j*.295,z=-2.029-j*.169,r=.889-.079*j
  for(let i=0;i<23;i++){
   const a=(i+.48*(j%2))*tau/23,s=sin(a),c=cos(a)
   const light=c<-.37
   plume([r*s,y-.461*r*c,z+.81*r*c],[(r+.31)*s,y-.996-.321*c,z+.657+(r+.216)*c],.239,
    [c,0,-s],[s,.15,c],pick(light?[cream,buff,0xd5a36e]:[cocoa,bronze,0x88492e]),light?buff:bronze,.076)
  }
 }
 // Cream hackles overlap towards the keel of the breast.
 for(let j=0;j<5;j++)for(let i=-6;i<=6;i++){
  const a=(i+.5*(j%2))*.176,s=sin(a),c=cos(a)
  const y=-.184*j,r=.707+.106*j,z=-2.824+.147*j
  plume([s*r,y,z-r*c],[(r+.148)*s,y-.594-.18*c,z+.244-(r+.168)*c],
   .16+.011*j,[c,0,s],[s,0,-c],pick([buff,cream,0xd2a875]),j===4?bronze:cream,.038)
 }
 // Stitched saddle blanket, seat, raised cantle and pectoral straps.
 sweep([[0,-.43,-1.144,.713,.193],[0,-.399,-.71,.918,.247],[0,-.431,.126,.971,.229],[0,-.378,.847,.892,.312],[0,-.314,1.211,.762,.214]],0x194858,LEATHER,18)
 sweep([[0,-.129,-.681,.454,.157],[0,-.163,-.29,.473,.183],[0,-.147,.251,.476,.151],[0,-.062,.668,.615,.189],[0,.057,.825,.498,.093]],hide,LEATHER,17)
 for(const s of [-1,1]){
  sweep([[.63*s,-.303,-1.055,.033],[.87*s,-.289,-.599,.054],[.926*s,-.271,.2,.053],[.818*s,-.239,.771,.057],[.617*s,-.207,1.192,.047]],brass,BRASS,7)
  sweep([[s*.37,-.109,-.537,.079],[s*.923,-.529,-.703,.106],[s*1.128,-1.251,-.671,.105],[s*.837,-2.01,-.664,.091],[0,-2.487,-.662,.071]],hide,LEATHER,8)
  sweep([[s*.42,-.322,-1.257,.088],[s*1.093,-.514,-1.936,.096],[s*1.081,-.922,-2.523,.099],[s*.621,-1.291,-2.891,.097],[0,-1.581,-3.032,.084]],hide,LEATHER,9)
  // The ends of the reins meet the grip of the seated rider.
  sweep([[s*.257,.335,-.965,.034],[s*.436,.068,-1.368,.034],[s*.71,.041,-1.94,.033],[s*.664,.267,-2.64,.043],[s*.539,.362,-3.289,.048]],hide,LEATHER,7)
  for(let j=0;j<4;j++)oval(s*(.237+.177*j),-1.447+j*.103,-3.057+j*.073,.061,.066,.055,brass,BRASS,7,5)
 }
 oval(0,-1.589,-3.09,.271,.356,.091,brass,BRASS)
 oval(0,-1.573,-3.157,.169,.222,.082,0x17acb3,EYE)
 // Articulated head. The hook and lower bill are separate sweeps.
 part=1
 oval(0,.423,-3.203,.614,.683,.776,0xb97041,BAY,22,16)
 for(let j=0;j<4;j++)for(let k=0;k<17;k++){
  const a=tau*(k+j*.5)/17,s=sin(a),c=cos(a),r=.314+j*.074
  const y=.444+r*c
  plume([r*s,y,-3.762+j*.203],[(r+.182)*s,y-.131+.123*c,-2.766+j*.283],.188,
   [c,-s,0],[s,c,0],pick(c>-.26?[buff,cream,0xd3a571]:[buff,cream]),c>0?bronze:cream,.033)
 }
 sweep([[0,.381,-3.612,.376,.273],[0,.361,-3.979,.341,.167],[0,.298,-4.36,.202,.087],[0,.231,-4.533,.032,.054]],0x9e6023,HORN,16)
 sweep([[0,.606,-3.629,.386,.231],[0,.584,-3.992,.348,.218],[0,.54,-4.304,.299,.166],
  [0,.44,-4.571,.213,.13],[0,.221,-4.714,.111,.113],[0,.006,-4.683,.013,.02]],0x392728,HORN,19)
 sweep([[0,.638,-3.635,.414,.241],[0,.622,-3.832,.389,.249],[0,.588,-4.003,.337,.233]],0xd29436,HORN,18)
 for(const s of [-1,1]){
  oval(.351*s,.703,-3.925,.036,.038,.11,0x231614,HORN,9)
  oval(.46*s,.591,-3.576,.171,.19,.222,dark,BAY)
  oval(.551*s,.584,-3.652,.103,.127,.121,0xf8a632,EYE)
  oval(.613*s,.584,-3.705,.056,.086,.078,0x100f14,EYE)
  oval(.631*s,.635,-3.757,.021,.023,.022,0xffffea,EYE,8,6)
  sweep([[s*.23,.654,-3.86,.051],[s*.491,.708,-3.712,.082],[s*.638,.773,-3.498,.091],[s*.676,.76,-3.097,.026]],cream,BAY,9)
  for(let j=0;j<8;j++){
   const y=.361+.057*j
   plume([s*.539,y,-3.594],[s*.639,y-.218,-2.888],.079,[0,1,0],[s,0,0],
    j>3?umber:buff,j>3?bronze:cream,.042)
  }
  for(let j=0;j<5;j++)plume([s*.46,.85-j*.124,-3.295],[s*(.589+j*.019),1.614-.241*j,-2.572+j*.113],.145,
   [0,.88,-.184],[s,.12,0],j<2?umber:bronze,buff,.091,7)
 }
 for(let i=0;i<2;i++){
  const s=2*i-1
  // Barrel to stifle, hock, fetlock and the flared wall of the hoof.
  part=2+i
  sweep([[s*.521,-.263,1.711,.28,.513],[s*.512,-.62,1.781,.552,.874],[s*.588,-.918,1.786,.599,.975],
   [s*.623,-1.271,1.717,.608,1.041],[s*.699,-1.934,1.469,.514,.738],
   [s*.669,-2.514,1.264,.339,.43],[s*.673,-2.724,1.432,.317,.386],[s*.67,-2.996,1.934,.252,.339],
   [s*.669,-3.228,2.731,.186,.223],[s*.682,-3.393,3.078,.189,.211]],0x672918,BAY,21)
  sweep([[s*.681,-3.237,2.91,.192],[s*.672,-3.402,3.134,.214],[s*.694,-3.585,3.263,.168],
   [s*.725,-3.946,3.513,.136],[s*.742,-4.063,3.586,.184],[s*.745,-4.242,3.633,.145]],umber,BAY,12)
  sweep([[s*.731,-3.959,3.54,.151],[s*.743,-4.082,3.593,.193],[s*.746,-4.221,3.611,.162]],buff,BAY)
  sweep([[s*.746,-4.153,3.63,.16,.179],[s*.746,-4.252,3.584,.234,.224],[s*.738,-4.459,3.474,.273,.301]],dark,HORN,13)
  // Feathered forelegs with scales and opposing hind toe.
  part=4+i
  sweep([[s*.791,-1.121,-1.823,.529],[s*.764,-1.808,-1.941,.528],[s*.682,-2.248,-1.803,.423],[s*.671,-2.606,-1.502,.314],
   [s*.61,-2.798,-1.353,.257]],bronze,BAY,14)
  for(let row=0;row<3;row++)for(let j=0;j<13;j++){
   const a=(j+.5*(row%2))*tau/13,c=cos(a),sn=sin(a)
   plume([s*.773+.491*sn,-1.882+row*.283,-1.944+.546*c],[s*.668+(.357+row*.104)*sn,-2.938+.107*sn+row*.392,-1.259-.414*row+.394*c],
    .165,[c,0,-sn],[sn,0,c],pick([buff,bronze,cocoa]),row===0?cream:buff,.092)
  }
  sweep([[s*.643,-2.535,-1.57,.18],[s*.607,-2.752,-1.378,.229],[s*.575,-3.094,-1.621,.158],
   [s*.551,-3.402,-1.927,.139],[s*.549,-3.609,-2.031,.193]],0xbc7933,HORN,12)
  for(let j=0;j<6;j++){
   const k=j/5
   sweep([[s*.597,-2.927-.499*k,-1.522-.429*k,.156],[s*.594,-2.963-.501*k,-1.562-.421*k,.174]],0x8e5426,HORN,9)
  }
  for(let j=-1;j<=2;j++){
   const back=j===2,d=back?-.693:1,t=back?0:j*.294
   const x=s*.549
   sweep([[x,-3.521,-1.981,.103],[x+t*.48,-3.688,-2-.213*d,.124],[x+t,-3.858,-2-.455*d,.088]],0xd58c3c,HORN,8)
   sweep([[x+t,-3.821,-2-.412*d,.11],[x+t*1.113,-3.94,-2-.53*d,.099],[x+t*1.115,-4.129,-2-.548*d,.064],
    [x+t,-4.278,-2-.444*d,.037],[x+t*.943,-4.312,-2-.31*d,.003]],0x27232a,HORN,8)
  }
 }
 part=0
 // A leather crupper follows the croup. Brass buckles pick out its curve
 // from the darker hair, even looking straight down the flight axis.
 for(const s of [-1,1]){
  sweep([[s*.688,-.201,.664,.089],[s*.954,-.386,.924,.097],[s*1.159,-.797,1.517,.102],
   [s*1.198,-1.044,2.039,.104],[s*.939,-1.208,2.58,.094],[s*.532,-1.185,2.829,.093],[0,-1.237,2.747,.079]],hide,LEATHER,9)
  for(let j=0;j<3;j++){
   oval(s*(.51+.191*j),-1.198,2.917-.127*j,.064,.068,.04,brass,BRASS,8,6)
  }
  sweep([[s*.496,.029,.766,.076],[s*.548,-.052,1.452,.087],[s*.499,-.136,2.103,.072],[s*.251,-.395,2.59,.057]],hide,LEATHER,8)
  oval(s*.412,-.181,2.327,.101,.076,.094,brass,BRASS,9)
 }
 part=6
 for(let j=0;j<73;j++){
  const a=j*2.39996,r=.25*sqrt(rand()),x=r*cos(a),y=r*sin(a),L=4.706+1.441*rand()
  const path=[]
  for(let i=0;i<=9;i++){
   const u=i/9
   path.push([x*(1+u)+u*.148*sin(8*u+a),-.396+y-2.51*u+.299*sin(6.03*u)+.218*sin(6.03*u+.86*a)*u,
    2.24+u*(L-2.24),.104*(1-u*.922)])
  }
  sweep(path,pick([umber,dark,sable,0x211e21,0x603523]),MANE,5)
 }
 part=7
 for(const s of [-1,1]){
  // An unbroken airfoil underneath the individual feathers. The wrist is
  // furthest forward and the longest primaries sweep back at the tips.
  const X=t=>s*(.758+7.714*t)
  const front=t=>-1.586-.631*t+.32*sin(t*tau)
  const back=t=>.539+1.536*t
  const Y=t=>-.661+.365*sin(PI*t)
  for(let j=0;j<=22;j++){
   const u=j/22
   for(let i=0;i<14;i++){
    const a=i*tau/14,t=(cos(a)+1)/2
    const q=verts.length/3
    const thickness=.136+.153*(1-u)
    point(V(X(u),Y(u)+thickness*sin(a),mix(front(u),back(u),t)),sable,BAY,u,t)
    if(j){
     const next=i===13?q-13:q+1
     idx.push(q-14,next-14,q,next-14,next,q)
    }
   }
  }
  for(const f of [-1,1]){
   const up=[0,f,0],dorsal=f===1
   // 17 primary remiges. Give the outer fingers individually tapered ends.
   for(let i=0;i<17;i++){
    const u=i/16
    const x=5.818+u*2.062
    const z=1.211-2.798*u
    const reach=6.535+5.669*sin(1.676*u)+.21*sin(24*u)-.728*u**9
    const trail=3.386-5.489*u*u+.131*sin(8.6*u)
    const span=reach-x,depth=trail-z
    plume([s*x,-.401+f*.086,z],[s*reach,-.507+f*.062,trail],.426+.082*sin(u*PI)-.139*u,
     [s*depth,0,-span],up,dorsal?pick([dark,sable,umber]):buff,u>.48?dark:cream,.076*f,10)
   }
   for(let i=0;i<22;i++){
    const u=i/21
    plume([X(u*.658),Y(u*.658)+f*.098,-.042],[s*(1.271+u*5.498),-.627+f*.088,2.237+u*1.123],.341,
     [s,0,-.174],up,dorsal?pick([bronze,cocoa,umber]):buff,cream,.04*f,7)
   }
   // Overlapping rows travel from the trailing edge towards the leading
   // edge. Soft fawn bars transition into the dark flight feathers.
   for(let j=0;j<4;j++)for(let i=0;i<27;i++){
    const t=(i+.41*(j%2))/26.5,z=front(t),v=back(t)
    const fy=Y(t)+f*(.16+.119*(1-t)+j*.028)
    const start=mix(z,v,.606-.187*j)
    const end=mix(z,v,1.443-.247*j)
    const col=dorsal?pick(j===0?[sable,cocoa]:j===1?[buff,cream]:[cocoa,bronze,mahogany]):pick([cream,buff])
    plume([X(t),fy,start],[X(t)+s*(.4+.826*t),fy-.097,end],.336-.046*t,[s,0,-.39],up,col,
     j===1?cream:j===0?buff:bronze,0,6)
   }
   for(let i=0;i<27;i++){
    const u=i/26
    plume([X(u),Y(u),front(u)-.054],[X(u)+s*.533,Y(u)+f*(.281+.118*(1-u)),front(u)+.898],
     .239,[s,0,-.32],up,dorsal?bronze:buff,dorsal?cocoa:cream,.04*f,5)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 for(const [name,array,n] of [['position',verts,3],['pigment',colour,3],['uv',uv,2],['surface',surface,2]]){
  geometry.setAttribute(name,new T.Float32BufferAttribute(array,n))
 }
 geometry.setIndex(idx);geometry.computeVertexNormals()
 geometry.boundingSphere=new T.Sphere(V(),15.8)
 return geometry
}

export function makeHippogriff(uniforms={}){
 const root=new T.Group(),frame=Array.from({length:7},()=>new T.Matrix4()),wing=Array.from({length:6},()=>new T.Matrix4())
 const mat=plumage(uniforms,frame,wing)
 mat.uniforms.fold={value:0}
 const body=new T.Mesh(creature(),mat)
 root.name='Kestrel · bay hippogriff';body.name='Kestrel · articulated flight plumage';root.add(body)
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
  pivot(frame[1],0,-.271,-2.654,-.27*pitch+.036*pulse+.013*sin(t*2.1),.164*bank+.026*sin(t*1.91),-.21*bank)
  for(let k=0;k<2;k++){
   const tuck=Math.min(1,Math.abs(speed)*.013),bounce=.031*sin(t*3.116+k*1.74)+.044*pulse
   pivot(frame[2+k],0,-1.51,1.64,-.088*tuck+bounce,0,-bank*.104)
   pivot(frame[4+k],0,-1.39,-1.854,-.19*tuck+bounce,0,-bank*.217)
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

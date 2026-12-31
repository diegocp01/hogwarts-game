import {site,hutTrail} from './hutSite.js'
import {
  tau,cos,sin,atan2,hypot,rnd,seed,clamp,mix,smooth,sub,unit,cross,vertex,quad,tri,finish,
  ROCK,HILL
} from './mesh.js'
import {lakeLevel as water,stairPath,quay,quayAngle,hallAxes} from './survey.js'
const {min,max,abs,sqrt,pow,floor,exp}=Math
function rand(x,z){
 let n=Math.imul(x,356837239)^Math.imul(z,97189381)
 n=Math.imul(n^n>>>16,0x7feb352d);n=Math.imul(n^n>>>15,0x846ca68b)
 return ((n^n>>>16)>>>0)/2147483648-1
}
export function noise(x,z){
 let i=floor(x),j=floor(z),a=x-i,b=z-j
 a=a*a*(3-2*a);b=b*b*(3-2*b)
 return mix(mix(rand(i,j),rand(i+1,j),a),mix(rand(i,j+1),rand(i+1,j+1),a),b)
}
function fb(x,z,n=5){
 let a=1,v=0
 for(let i=0;i<n;i++){
  v+=a*noise(x,z)
  ;[x,z]=[1.71*x+1.23*z+8.27,1.71*z-1.23*x-34.1]
  a*=.493
 }
 return v
}
function polygon(pts){
 const edges=pts.map(([x,z],i)=>{
  let [X,Z]=pts[(i+1)%pts.length],a=X-x,b=Z-z
  return {x,z,a,b,inv:1/(a*a+b*b)}
 })
 return (x,z)=>{
  let d=1e11,s=1
  for(let i=0;i<edges.length;i++){
   let e=edges[i],dx=x-e.x,dz=z-e.z,t=clamp((dx*e.a+dz*e.b)*e.inv)
   let ax=dx-t*e.a,az=dz-t*e.b
   d=min(d,ax*ax+az*az)
   if((dz>0)!==(dz>e.b)&&dx<e.a*dz/e.b)s=-s
  }
  return s*sqrt(d)
 }
}
const south=polygon([[440,641],[490,621],[544,627],[573,595],[607,624],[635,570],[720,564],[787,589],[822,580],[851,625],[847,692],[885,702],[977,641],[1065,749],[1018,809],[932,854],[896,842],[826,878],[780,903],[738,856],[746,807],[681,771],[644,771],[620,731],[583,710],[529,712],[463,700]])
const north=polygon([[621,209],[708,144],[823,161],[966,174],[1049,193],[1063,245],[1058,357],[1063,474],[1034,515],[1015,566],[946,578],[876,565],[858,508],[800,481],[766,501],[702,486],[636,475],[562,440],[594,365]])
const hill=polygon([[123,630],[206,620],[245,558],[369,503],[485,437],[548,385],[621,354],[677,293],[590,237],[435,130],[284,-190],[-450,-440],[-530,826],[-55,824],[88,731]])
const east=polygon([[1300,495],[1272,425],[1326,314],[1327,137],[1269,-26],[1326,-343],[1863,-442],[1925,141],[1718,384],[1558,432],[1462,493],[1341,473]])
const spine=polygon([[757,845],[884,765],[995,721],[1056,759],[1110,833],[1124,926],[1019,923],[956,895],[875,931],[774,961],[714,897]])
const bell=(x,z,cx,cz,rx,rz)=>exp(-((x-cx)**2/(rx*rx)+(z-cz)**2/(rz*rz)))
const escarpment=(d,s,f)=>smooth(-s*.27,s,d)*f+max(0,d-s*.65)*.64
function nearStair(x,z){
 let d=1e8,y
 for(let i=0;i<stairPath.length-1;i++){
  let [X,Z,Y]=stairPath[i],[u,v,w]=stairPath[i+1],dx=u-X,dz=v-Z
  let t=clamp(((x-X)*dx+(z-Z)*dz)/(dx*dx+dz*dz))
  let m=(x-X-t*dx)**2+(z-Z-t*dz)**2
  if(m<d){d=m;y=mix(Y,w,t)}
 }
 return [sqrt(d),y]
}
// Path centerlines carry the graded elevation at each bend.
const tracks=[
 [[94,662,0],[46,662,0],[8,646,4],[-10,594,12],[36,539,17],[132,480,19],[169,439,23],[212,407,41],[251,392,63],[268,353,86],[289,347,94]],
 [[1317,481,0],[1350,457,0],[1401,427,4],[1424,379,11],[1402,298,25],[1328,202,12],[1321,60,-8],[1264,-43,-21]],
 [[939,193,0],[938,151,-1],[923,126,-3],[774,126,-6],[716,147,-5],[711,330,-8],[682,419,-7],[684,467,-3]],
 [[684,467,-3],[616,446,-6],[561,408,-14],[478,396,-23],[389,378,12],[349,361,40],[311,361,80],[289,347,94]]
]
const sections=lines=>lines.flatMap(t=>t.slice(1).map(([X,Z,Y],i)=>{
 const [x,z,y]=t[i],a=X-x,b=Z-z
 return {x,z,y,a,b,c:Y-y,inv:1/(a*a+b*b),l:min(x,X)-45,r:max(x,X)+45,f:min(z,Z)-45,g:max(z,Z)+45}
}))
const mainPaths=sections(tracks),spur=sections([hutTrail])
export function path(x,z,segments=mainPaths){
 let dist=1e9,y=0
 for(let i=0;i<segments.length;i++){
  const s=segments[i]
  if(x<s.l||x>s.r||z<s.f||z>s.g)continue
  let u=x-s.x,v=z-s.z,t=clamp((u*s.a+v*s.b)*s.inv)
  let d=(u-s.a*t)**2+(v-s.b*t)**2
  if(d<dist){dist=d;y=s.y+t*s.c}
 }
 return [sqrt(dist),y]
}
// Normalized radius of the western stadium including the outboard pavilions.
// The seating and the playing surface use the same 120 degree axis.
export function pitchRadius(x,z){
 const X=x+25,Z=z-365
 if(abs(X)>334||abs(Z)>384)return 10
 return hypot((-.5*X+.866025403784*Z)/263,(-.866025403784*X-.5*Z)/125)
}
export function ground(x,z){
 const micro=fb(x/31,z/32,4),g=fb(x/100,z/112),r=noise(x/208,z/205)
 const d=south(x,z),a=north(x,z)
 const wiggle=micro*7+g*16
 let h=-197
 if(d<250){
  const rim=d+wiggle*smooth(-22,30,d)+7*noise(x/14,z/29)*smooth(-9,63,d)
  h=max(h,-8-escarpment(rim,127,183)+min(14,max(-19,micro*6+g*8)))
  if(x>607&&x<930&&z>555&&z<762)h=min(h,-5-42*smooth(0,17,min(x-607,930-x,z-555,762-z))+micro*2)
  if(x>714&&x<919&&z>746)h=min(h,-23+micro*2)
  if(x<680&&z<623)h-=smooth(622,554,z)*smooth(680,615,x)*26
  if(x>831&&x<880&&z<686)h-=smooth(831,858,x)*smooth(884,873,x)*23
  h=min(-1.33,h)
  if(z>611&&x>866)h=max(h,-7+.96*micro-1.37*max(0,d-4))
 }
 if(a<252){
  let nh=-6-escarpment(a+wiggle*smooth(-25,40,a),115,174)+micro*7+g*8
  nh=min(-.9,nh)
  if(x>694)nh=min(nh,-5+2*micro)
  if(z>467)nh-=smooth(467,540,z)*15
  h=max(h,nh)
 }
 if(x>610&&z>670){
  const s=spine(x,z)
  if(s<240){
   let shelf=-46-escarpment(s+wiggle,146,157)+micro*9+g*13
   h=max(h,min(-26,shelf))
  }
 }
 if(x>697&&x<974&&z>715){
  const [u,v]=hallAxes(x,z)
  // Keep the Great Hall terrace visible, with a rocky drop at the pepperpot.
  if(v>13&&u<106)h=min(h,-9+max(0,v-37)*.49+max(0,u-72)*.64)
  h=min(h,-12-31*bell(u,v,-21,56,38,22)+abs(v-48)*.11+max(0,u-70)*.63)
 }
 if(x>948&&z>674&&x<1440&&z<980){
  let [dist,y]=nearStair(x,z)
  let support=water-32
  for(let [a,b,t] of stairPath){
   support=max(support,t-9-hypot(x-a,z-b)*1.28)
  }
  h=max(h,support+micro*5+g*2)
  if(dist<38)h=min(h,y-4.5+max(0,dist-7)*1.38)
  let dx=x-quay[0],dz=z-quay[1]
  let u=cos(quayAngle)*dx+sin(quayAngle)*dz,v=-sin(quayAngle)*dx+cos(quayAngle)*dz
  let apron=hypot(max(0,abs(v)-23),max(0,abs(u-5)-37))
  h=max(h,water-17+13*bell(u,v,-30,0,25,22),water-8-.65*apron)
  h=min(h,water-4+apron*.72)
 }
 const hd=hill(x,z),ed=east(x,z)
 if(hd<400){
  let mound=93*bell(x,z,288,335,128,138)+38*bell(x,z,253,327,248,123)
  const ridge=mound+28*g+6*micro+25*r+max(0,156-x)*.29
  let ground=ridge-escarpment(hd+wiggle,268,174)
  ground=max(ground,95-1.1*hypot(x-289,z-335)+micro*4)
  ground=min(ground,95+max(0,hypot(x-289,z-335)-19)*.53)
  if(z>438&&x>18)ground=mix(ground,min(ground,-1.38+max(0,abs(z-662)-8)*.39-max(0,x-109)*.94+min(2.77,micro*4)),smooth(438,596,z)*smooth(18,101,x))
  if(x<243&&abs(z-662)<140)ground=max(ground,-1.4-.75*max(0,hypot(x-92,z-662)-17)-max(0,x-123)*.55)
  h=max(h,ground)
 }
 if(ed<360){
  let apron=6+g*13+micro*5+r*23+max(0,x-1430)*.12
  let ground=apron-escarpment(ed+wiggle,128,185)
  let u=hypot(x-1317,z-481)
  ground=min(ground,-.48+max(0,u-12)*.39)
  ground=max(ground,-1.15-max(0,u-14)*1.32)
  h=max(h,ground)
 }
 if(z<264)h=max(h,-25-185*smooth(8,307,z+wiggle)+g*27+18*r+micro*5)
 // Gullies cut between the islands; profile of the ravine below the Stone Bridge.
 const gully=bell(x,z,822,535,181,33)
 if(gully>.13)h-=gully*57
 let [road,grade]=path(x,z)
 if(road<45)h=mix(grade-.79+micro*.23,h,smooth(5,45,road))
 if(x<173&&z>562)h=mix(-.45+micro*.42,h,smooth(29,72,hypot(x-76,z-662)))
 if(x<10||x>1590||z<15){
  // Break up the distant waterline where the surveyed landscape ends.
  const cut=fb(x/185,z/169,4)*126+g*46+micro*13
  const westCut=smooth(5,-550,x+cut),eastCut=smooth(1580,2075,x-cut)
  const northCut=smooth(8,-452,z+cut+64*sin(x*.009))
  const bound=max(smooth(-450,-588,x),smooth(1960,2090,x),smooth(-395,-515,z))
  h=mix(h,water-29,max(bound,westCut,eastCut,northCut))
 }
 const pitch=pitchRadius(x,z)
 if(pitch<1.42)h=mix(44,h,smooth(1,1.42,pitch))
 return max(h,water-36)
}
function mountains(x,z){
 const dx=x-763,dz=z-558,d=hypot(dx,dz)
 const coast=2080+fb(x/1227,z/1411,4)*383+sin(atan2(dz,dx)*5)*241+fb(x/466,z/409,3)*98
 // A warped ridge field leaves spurs between the gullies. Fold the high
 // frequencies into the spurs so that valley floors stay comparatively soft.
 const u=x+119*fb(x/510,z/444,3),v=z+112*fb(z/475,x/503,3)
 const ridge=1-clamp(abs(fb(u/850,v/890,5)))
 const spurs=1-clamp(abs(fb((u-.38*v)/291,(v+.38*u)/537,4)))
 let height=41+fb(x/1915,z/1650,6)*215+ridge*(77+ridge*48)+fb(u/474,v/576,5)*56
 height+=(spurs*spurs-.32)*(30+26*ridge)*smooth(7670,3150,d)
 height+=(d-2800)*.105+smooth(3500,6300,d)*(145+220*noise(x/1132,z/1295))
 return mix(water-108,height,smooth(coast-345,coast+1050,d))
}
// Keep the original terrain as the seed for scattered rocks and woodland.
// Shaping the clearing must not relocate scenery elsewhere on the lake.
export function clearing(x,z){
 if(x>90||x< -115||z<635||z>863)return
 const distance=hypot(x-site.x,z-site.z),[road,grade]=path(x,z,spur)
 if(distance>94&&road>23)return
 const edge=smooth(47,94,distance)
 return {road,distance,blend:1-edge*smooth(6,23,road),
  height:mix(site.y,grade,edge)+fb(x/31,z/32,4)*.098}
}
function gradePoint(a,x,z){
 const g=clearing(x,z)
 if(!g)return a
 const t=g.blend
 return [mix(a[0],x,t),mix(a[1],g.height,t),mix(a[2],z,t),a[3],a[4],
  min(a[5],-2.4*smooth(12,3,g.road))]
}
function surface(cols,rows,make,m,name,sites,grade){
 const p=[],arr=[],bed=water-19
 // One ghost sample on each side gives neighbouring patches identical normals
 // and worn edge shading even when a ridge runs directly along a tile boundary.
 for(let i=0;i<=rows+2;i++){
  p[i]=[]
  for(let j=0;j<=cols+2;j++)p[i][j]=make((j-1)/cols,(i-1)/rows,j-1,i-1)
 }
 const shaped=grade?p.map((row,i)=>row.map((a,j)=>grade(a,j-1,i-1))):p
 for(let i=1;i<=rows+1;i++){
  arr[i]=[]
  for(let j=1;j<=cols+1;j++){
   const a=shaped[i][j],west=shaped[i][j-1],east=shaped[i][j+1],north=shaped[i-1][j],south=shaped[i+1][j]
   let [,y,,tint,co,mo]=a
   // No adjacent quad reaches the visible lake bed. Keep the samples for
   // derivatives but omit this unused vertex from the GPU buffers.
   if(y<=bed&&max(west[1],east[1],north[1],south[1],p[i-1][j-1][1],
      p[i-1][j+1][1],p[i+1][j-1][1],p[i+1][j+1][1])<=bed)continue
   const dx=sub(east,west),dz=sub(south,north),n=unit(cross(dz,dx))
   if(sites){
    // Project the mean of the neighbours onto the normal to find pockets
    // shadowed from the sky, independent of the overall angle of the hill.
    const offset=k=>west[k]+east[k]+south[k]+north[k]-4*a[k]
    const bowl=smooth(.1,9.,offset(0)*n[0]+offset(1)*n[1]+offset(2)*n[2])
    co*=1.-.31*bowl
    tint*=1.-.106*bowl
    if(i>1&&j>1){
     const normal=grade?unit(cross(sub(p[i+1][j],p[i-1][j]),sub(p[i][j+1],p[i][j-1]))):n
     sampleSites(sites,p[i][j],p[i][j-1],p[i-1][j],p[i-1][j-1],normal,(i+j)%2)
    }
   }
   arr[i][j]=vertex(a,n,a[0],a[2],m,tint,co,mo)
   if(i>1&&j>1&&max(y,p[i-1][j-1][1],north[1],west[1])>bed){
    const A=arr[i-1][j-1],B=arr[i][j-1],C=arr[i][j],D=arr[i-1][j]
    if((i+j)%2)quad(A,B,C,D);else quad(B,C,D,A)
   }
  }
 }
 finish(name,'land')
}
// Place blocks at points on actual triangle edges, including the sheared
// escarpment. Every shoreline sample lies exactly at the lake plane.
function sampleSites({shore,faces},a,west,north,corner,n,odd){
 const [x,y,z]=a
 if(x< -189||x>1722||z<42||z>1148)return
 for(const b of [west,north]){
  if((y<water)===(b[1]<water))continue
  const t=(water-y)/(b[1]-y)
  shore.push([mix(x,b[0],t),mix(z,b[2],t),atan2(n[2],n[0])])
 }
 if(y>0||y<water-9||n[1]>.972)return
 const central=x>290&&x<1480&&z>181
 if(rnd()>(central?.10:.024))return
 const u=odd?a:west,v=odd?corner:north,t=rnd(.15,.85)
 faces.push([mix(u[0],v[0],t),mix(u[1],v[1],t),mix(u[2],v[2],t),n])
}
function massifs(sites){
 surface(426,426,(u,v)=>{
  const a=(u-.5)*2,b=(v-.5)*2
  const x=762+8400*a*(.36+.64*a*a),z=550+8400*b*(.36+.64*b*b)
  let h=mountains(x,z)
  return [x,h,z,.67+noise(x/405,z/451)*.12,1,-.16]
 },HILL,'Highlands')
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
  const xx=-600+675*i,zz=-518+570*j
  surface(135,114,(u,v,k,l)=>{
   let x=xx+k*5,z=zz+l*5
   let h=ground(x,z),d=fb(x/27,z/31,3)
   // Fracture along the grain of the rock on exposed escarpments.
   const rough=smooth(-3,-56,h)*smooth(-198,-149,h)
   const shear=rough*fb(x/21+h*.023,z/53-h*.017,3)
   let y=h+shear*4.4
   if(x>964&&z>699&&x<1281&&z<898){
    const [m,t]=nearStair(x,z)
    if(m<11)y=min(y,t-2)
   }
   const road=path(x,z)[0]
   return [x+shear*2.82,y,z+shear*3.71,.85+d*.095,.85+clamp(d,-.86,.8)*.16,
     road<13? -2.4*smooth(13,3,road):-.05+noise(x/86,z/75)*.19-(rough*.24)]
  },ROCK,'Crags '+(1+i*3+j),sites,i<2&&j===2?
    (a,k,l)=>gradePoint(a,xx+k*5,zz+l*5):null)
 }
}
export function land(){
 const sites={shore:[],faces:[]}
 seed(989)
 massifs(sites)
 crags(sites)
 // Keep the standing stone circle independent of rock and shoreline density.
 seed(2379062379)
 standingStones()
}
function standingStones(){
 for(let j=1;j<13;j++){
  const a=tau*j/13
  let x=74+cos(a)*26,z=662+sin(a)*24,r=rnd(2.76,4.78),h=rnd(7,16)
  if(x<63&&abs(z-662)<9)continue
  outcrop(x,-1,z,r,h,a)
  for(let k=0;k<6;k++)outcrop(x+rnd(-6,6),-.7,z+rnd(-5,5),rnd(.72,2.8),rnd(.43,1.62),rnd(0,6),true)
 }
 finish('Standing stones','land')
}

// Each ring is cut across the same inclined bedding plane. Retain the larger
// fracture faces, softening the edges with normals shared along each strip.
function outcrop(x,y,z,r,h,angle,loose=false,n=null){
 const count=loose?6:8,c=cos(angle),s=sin(angle)
 const gain=rnd(.79,1.11),lean=rnd(-.3,.19),scale=rnd(.356,.738),dip=rnd(.18,.36)
 const shape=Array.from({length:count},(_,i)=>{
  const t=tau*i/count+rnd(-.219,.219),d=rnd(.743,1.206)
  return [cos(t)*d,sin(t)*d*scale,rnd(-.11,.11)]
 })
 const ledge=rnd(.03,.38)
 const profile=loose?[[-.69,.58],[.035,1],[.62,.69]]:
   [[-1.16,.86],[-.53,.97],[ledge,.995],[.674,.972],[.878,rnd(.54,.83)]]
 // A block rooted in the face recedes into the escarpment at its crown.
 const rake=n?min(r*.37,h*.486):0
 const dx=c*r*lean-(n?n[0]*rake:0),dz=s*r*lean-(n?n[2]*rake:0)
 const rise=h-r*lean*dip
 const rings=profile.map(([level,width])=>shape.map(([a,b,tilt])=>{
  const d=width*r*rnd(.842,1.124)
  const u=a*d,v=b*d
  return [x+c*u-s*v+dx*level,y+rise*level+h*(tilt+rnd(-.047,.047))-u*dip+v*.09,z+s*u+c*v+dz*level]
 }))
 // Finish consuming this block's random offsets before clearing the trail.
 if(z>630&&x<90&&(hypot(x-site.x,z-site.z)<58+r||path(x,z,spur)[0]<9+r))return
 const top=[x+dx,y+rise,z+dz],bottom=[x-dx,y-rise*1.27,z-dz]
 const cap=vertex(top,[0,1,0],x,z,ROCK,gain,1,-.16)
 const root=vertex(bottom,[0,-1,0],x,z,ROCK,gain,.54,-.4)
 const soft=loose?.69:.42
 // On small chips, collapse the submerged lower bevel to the foot. Neither
 // the waterline nor the normal of any exposed face changes.
 const start=loose&&y<water&&r<4&&rings[1].every(p=>p[1]<water)?1:0
 let prev=[]
 for(let j=start;j<rings.length;j++){
  const ring=rings[j],ids=[]
  const side=ring.map((p,i)=>{
   const vertical=sub(rings[j+1]?.[i]||top,rings[j-1]?.[i]||bottom)
   return unit(cross(vertical,sub(ring[(i+1)%count],p)))
  })
  const level=profile[j][0],ao=.62+.35*smooth(-.4,.75,level)
  function corner(v,i,k){
   const a=side[i],b=side[k],p=ring[v]
   const n=unit([mix(a[0],b[0],soft*.5),mix(a[1],b[1],soft*.5),mix(a[2],b[2],soft*.5)])
   return vertex(p,n,p[0],p[2],ROCK,gain,ao,-.40+.076*level)
  }
  for(let i=0;i<count;i++){
   const k=(i+1)%count
   const a=corner(i,i,(i+count-1)%count)
   const b=corner(k,i,k)
   ids.push([a,b])
   if(j>start)quad(prev[i][1],prev[i][0],a,b)
   else tri(a,b,root)
   if(j===rings.length-1)tri(b,a,cap)
  }
  prev=ids
 }
}

function clearSite(x,z,r){
 if(x>1192-r&&x<1321+r&&z>766-r&&z<867+r)return false
 if(x>952-r&&z>690-r&&x<1342+r&&z<947+r&&nearStair(x,z)[0]<r+9)return false
 return path(x,z)[0]>r+9
}
function crags({faces,shore}){
 for(const [x,y,z,n] of faces){
  if(y<water+1||y>-10||x<715&&z<600&&y>-57)continue
  // Persistent bedding outcrops along folded spurs. Leave the weathered
  // gullies between them clear so the underlying parent rock is exposed.
  const band=noise((x-z)*.014,(y+.19*x-.13*z)*.026)
  const worn=smooth(-.55,.61,band+.52*noise(x*.019,z*.021))
  if(rnd()>.22+.79*worn)continue
  const eroded=smooth(.2,.92,n[1])
  const r=min((8+24*worn)*rnd(.49,1.26)*(1-.22*eroded),-y*.879)
  if(!clearSite(x,z,r*1.18))continue
  const h=min(r*rnd(.33,.894),-y-3.)
  const a=-.62+.243*noise(x*.014,z*.017)+rnd(-.13,.13)
  const root=r*rnd(.156,.36)
  const X=x-n[0]*root,Z=z-n[2]*root
  outcrop(X,y-.26*h,Z,r,h,a,r<9,n)
  if(r>12&&rnd()<.78){
   const d=r*rnd(.23,.78)*(rnd()<.5?-1:1)
   const s=r*rnd(.52,.876)
   const Y=y-.968*h-d*.22
   outcrop(X+cos(a)*d,Y,Z+sin(a)*d,s,h*rnd(.26,.66),a+.074,s<10,n)
   if(rnd()<.71){
    const R=s*rnd(.334,.698)
    outcrop(x+cos(a)*d,Y-h*.51,z+sin(a)*d,R,R*.61,a-.226,true,n)
   }
  }
 }
 // Fallen blocks and chips accumulate in irregular fans below the crags.
 // Keep deep-water gaps, the boat landing and the last flight of steps clear.
 for(const [x,z,normal] of shore){
  const bank=smooth(-.56,.67,noise(x/68,z/72)+.3*noise(x/17,z/17))
  if(rnd()>.098+.401*bank)continue
  const r=rnd(1.9,8.9)*(.83+.69*bank)
  if(!clearSite(x,z,r*1.9))continue
  const h=r*rnd(.4,1.09)
  outcrop(x,water-h*.135,z,r,h,-.64+rnd(-.51,.47),r<7)
  const chips=floor(rnd(1.14,5.67))
  for(let j=0;j<chips;j++){
   const a=normal+rnd(-1.47,1.47),d=r*rnd(.71,1.75)
   const size=r*rnd(.148,.564)
   outcrop(x+cos(a)*d,water-size*.3,z+sin(a)*d,size,size*rnd(.48,1.11),a,true)
  }
 }
 finish('Slate outcrops & scree','land')
}

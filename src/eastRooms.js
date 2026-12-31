// East teaching rooms. Local +Z points to the doorway in both studies.
import {
 PI,tau,half,sin,cos,seed,rnd,place,radial,face,plane,block,beam,turn,disk,profile,finish,
 WALL,TRIM,WOOD,PAVING,IRON,BRASS,BLACK,CARVE,DIAL,VITRAIL,FABRIC,PORCELAIN,
 PORTRAIT,MARBLE,PLASTER,GILT
} from './mesh.js'
import {arch,opening,windowAt} from './detail.js'
import {ratios} from './portraits.js'

const BOOK=35,LIGHT=36,sides=[-1,1]

function ring(x,y,z,r,w,m,n=64,g=1){
 const p=(j,r)=>[x+r*cos(j*tau/n),y,z+r*sin(j*tau/n)]
 for(let i=0;i<n;i++)face(p(i,r),p(i+1,r),p(i+1,r-w),p(i,r-w),m,g)
}

function painting(x,y,z,w,h,id){
 const ratio=ratios[id],height=Math.min(h,w*ratio),width=height/ratio
 y+=(h-height)*.5
 const l=x-width/2,r=x+width/2,u=(id%6)/6+.001,v=1-(1+Math.floor(id/6))/6+.001,d=.1646
 face([l,y,z],[r,y,z],[r,y+height,z],[l,y+height,z],PORTRAIT,1.23,[u,v,u+d,v,u+d,v+d,u,v+d])
 for(const [b,t,m,g] of [[.107,.206,WOOD,.95],[.03,.059,GILT,1.24],[.157,.074,GILT,.88]]){
  for(const s of sides){
   block(x+s*(width/2+b),y-.193,z+t*.23,t,height+.386,t,m,g)
   block(x,y+height/2+s*(height/2+b)-t*.5,z+t*.23,width+.368,t,t,m,g)
  }
 }
 for(const a of [l-.141,r+.141])for(const b of [y-.141,y+height+.141])disk(a,b,z+.17,.129,.052,GILT,9)
 block(x,y-.205,z+.18,.494,.138,.057,BRASS)
}

function taper(x,y,z,h=.72){
 profile(x,y,z,[[0,.217],[.056,.24],[.15,.062],[.436,.041],[.506,.16],[.573,.18],[.59,.113]],BRASS,10)
 turn(x,y+.58,z,.084,.08,h,PORCELAIN,8)
 // The second UV coordinate is wind response. Keep it pinned at the wick.
 const wick=(i,r,b)=>[x+sin(i*tau/7)*r,y+.578+h+b,z+cos(i*tau/7)*r]
 for(let i=0;i<7;i++){
  face(wick(i,.024,0),wick(i+1,.024,0),wick(i+1,.071,.119),wick(i,.071,.119),LIGHT,1,[0,0,0,0,0,.1,0,.1])
  face(wick(i,.071,.119),wick(i+1,.071,.119),wick(i,0,.377),null,LIGHT,1,[0,.1,0,.1,0,.373])
 }
}

function document(x,y,z,angle,size=1){
 place(x,y,z,angle,()=>{
  const w=.43*size,h=.335*size
  face([-w,.049,h],[w,.016,h],[w,.009,-h],[-w,.009,-h],PORCELAIN,.998)
  for(let j=-2;j<=2;j++){
   const b=h*j*.278
   face([-w*.8,.061,b],[w*.62,.033,b],[w*.62,.033,b+.013],[-w*.8,.061,b+.013],WOOD,.73)
  }
 })
}

function book(x,y,z,w,ink){
 block(x,y,z,w,.177,w*.697,PORCELAIN,.78)
 for(const b of [-.018,.173])block(x,y+b,z,w+.042,.044,w*.733,BOOK,ink)
 block(x,y,z+w*.35,w,.191,.049,BOOK,ink)
 for(const s of sides)block(x+s*w*.361,y-.011,z+w*.35+.023,.044,.211,.02,GILT)
}

function shelves(w,h,count,y0=0){
 const dy=h/count
 block(0,y0,0,w,h,.23,WOOD,.598)
 for(const s of sides){
  block(s*w*.476,y0,.418,.139,h,.789,WOOD,1.136)
  block(s*w*.476,y0,.841,.063,h,.097,GILT,.645)
 }
 for(let row=0;row<count;row++){
  const y=y0+row*dy
  block(0,y,.464,w,.132,.912,WOOD,1.217)
  block(0,y+.048,.923,w,.047,.04,GILT,.67)
  let left=-w*.443
  while(left<w*.443-.106){
   const width=rnd(.107,.253),x=left+width*.5,d=rnd(.543,.652),h=dy*rnd(.61,.854)
   block(x,y+.132,.192+d*.5,width-.01,h,d,BOOK,rnd(.01,.989))
   for(const f of [.215,.8])plane(x,y+.13+h*f,.2+d,width-.022,.024,GILT,.816)
   if(rnd()<.35)plane(x,y+.092+.56*h,.207+d,width*.74,.114,PORCELAIN,.757)
   left+=width
  }
 }
 block(0,y0+h,.45,w+.21,.226,1.059,WOOD,1.251)
}

function globe(x,y,z,r){
 profile(x,y,z,[[0,.756],[.112,.74],[.245,.412],[.326,.257],[.545,.115],[1.35,.085],[1.38,.274]],BRASS,16)
 const cy=y+1.378+r
 for(let i=0;i<13;i++){
  const a=-half+.006+i*(PI-.012)/13,b=a+(PI-.012)/13
  turn(x,cy+r*sin(a),z,r*cos(a),r*cos(b),r*(sin(b)-sin(a)),BOOK,24,.533+.012*sin(a*9),false)
 }
 for(let k=-3;k<=3;k++)ring(x,cy+r*sin(k*.363),z,.011+r*cos(k*.363),.033,GILT,28,.88)
 for(let j=0;j<8;j++)place(x,cy,z,j*PI/8,()=>disk(0,0,0,r+.009,r-.024,BRASS,34))
 place(x,cy,z,.413,()=>disk(0,0,0,r+.135,r+.065,BRASS,44))
 ring(x,cy,z,r+.211,.208,GILT,32)
 turn(x,cy+r,z,.082,.037,.296,GILT,10)
}

function clockwork(x,y,z,r,finish){
 place(x,y,z,0,()=>{
  profile(0,0,0,[[0,r*.654],[.131,r*.698],[.193,r*.29],[.421,.063],[.512,.162],[.601,.084]],finish,12)
  const cy=.646+r
  for(let i=0;i<4;i++)place(0,cy,0,i*PI/4+.183,()=>{
   disk(0,0,0,r-i*.056,r-i*.056-.041,i%2?finish:GILT,32)
  })
  ring(0,cy,0,r+.059,.129,GILT,28)
  turn(0,.482,0,.021,.021,r*2+.359,finish,8)
  turn(0,cy-.144,0,.056,.145,.144,GILT,10)
  turn(0,cy,0,.145,.018,.167,GILT,10)
  radial(4,r,k=>{
   const h=cy+.23*sin(k*2)
   beam([0,cy,-r],[0,h,0],.031,.036,finish)
   turn(0,h-.087,0,.104,.059,.193,k%2?PORCELAIN:DIAL,8)
  })
 })
}

function lectern(){
 block(0,0,0,6.021,.201,2.476,WOOD,1.13)
 for(const x of [-2.24,2.24]){
  block(x,.199,0,1.115,1.778,2.017,WOOD)
  for(const s of sides){
   const a=x+s*.537
   profile(a,.2,1.001,[[0,.184],[.139,.164],[.214,.101],[1.512,.103],[1.621,.179],[1.773,.165]],GILT,9)
  }
  for(let k=0;k<3;k++){
   const y=.342+k*.526
   block(x,y,1.034,.849,.45,.093,WOOD,1.41)
   disk(x,y+.214,1.086,.112,.052,GILT,14)
  }
 }
 block(0,.421,.881,3.559,1.585,.129,WOOD,.96)
 for(let j=-2;j<=2;j++){
  arch(j*.618,.514,.987,.469,1.238,.069,GILT,1.084,true,10,.036)
  disk(j*.618,1.11,1.012,.155,.111,GILT,12)
 }
 for(const [y,h,w,d,m] of [[1.86,.137,5.619,2.257,WOOD],[1.99,.055,5.846,2.32,GILT],[2.045,.179,6.117,2.511,WOOD]]){
  block(0,y,0,w,h,d,m,1.222)
 }
 const top=2.224
 for(let k=0;k<3;k++)document(-.268+k*.386,top+.039*k,.091,.153*k-.24,1.267)
 for(let k=0;k<3;k++)place(-1.785,top+.22*k,-.55,k*.093,()=>book(0,0,0,1.122,.137+k*.293))
 clockwork(2.156,top,-.206,.596,PORCELAIN)
 for(const a of [-2.568,-2.143,2.609])taper(a,top,.691,rnd(.68,1.421))
 turn(1.175,top,.246,.187,.148,.217,IRON,8)
 beam([1.175,top+.15,.246],[1.49,top+1.17,.365],.025,.022,GILT)
 for(const s of sides){
  face([1.307,top+.643,.302],[1.451+s*.111,top+1.038,.338],[1.487,top+1.387,.391],null,PORCELAIN)
 }
 // High velvet chair, back crest and hand-turned posts.
 block(0,1.192,-2.114,1.972,.342,1.523,FABRIC,.987)
 block(0,1.392,-2.943,2.035,3.278,.272,WOOD)
 block(0,1.393,-2.77,1.824,3.133,.175,FABRIC,.922)
 arch(0,1.581,-2.664,1.653,2.809,.083,GILT,1.049,true,16)
 for(const s of sides){
  for(const a of [-2.951,-1.394])profile(s*.999,0,a,[[0,.146],[.213,.093],[1.981,.078],[2.12,.138]],WOOD,9)
  block(s*.97,2.106,-2.109,.268,.213,1.767,WOOD)
  turn(s,1.48,-2.87,.087,.092,3.436,GILT,8)
  turn(s,4.9,-2.87,.167,.007,.463,GILT,8)
  beam([s,4.58,-2.918],[0,5.099,-2.918],.186,.137,GILT)
 }
}

// The study is set in a circular turret. The eastern opening is a chord
// exactly seven units wide, with its lintel ten units above the floor.
function study(){
 const r=8.95,gap=Math.asin(3.5/r),door=r*cos(gap)
 const n=13,span=(tau-2*gap)/n,width=2*r*sin(span*.5),wall=r*cos(span*.5)
 turn(0,-.502,0,r+.042,r+.042,.502,PAVING,64,1.193)
 turn(0,20.832,0,r+.06,r+.06,.16,WOOD,64,1.18)
 place(0,0,door+.218,PI,()=>{
  block(0,10,0,7.009,10.869,.448,PLASTER)
  arch(0,0,.26,7,13.5,.365,CARVE,1.084,false,22,.146)
  for(const s of sides)block(1.716*s,10.32,.275,3.024,2.686,.133,WOOD)
  painting(0,13.71,.346,3.001,4.091,34)
 })
 for(let j=0;j<n;j++){
  const a=gap+span*(j+.5)
  place(-sin(a)*wall,0,cos(a)*wall,a+PI,()=>{
   block(0,0,-.182,width+.071,20.886,.373,PLASTER,.892)
   for(const y of [0,7.59,13.083,18.571]){
    block(0,y,.09,width+.096,.315,.352,WOOD,1.251)
    block(0,y+.304,.151,width+.139,.061,.435,GILT,.933)
   }
   for(const side of sides){
    const x=side*(width/2-.052)
    block(x,0,.157,.115,18.696,.298,WOOD)
    block(x,0,.34,.044,18.716,.061,GILT,.898)
   }
   if(j===6||j===2||j===10){
    windowAt(0,1.115,.013,2.864,11.365,2,true,2.27,true)
    for(const s of sides)for(let i=0;i<12;i++){
     const drape=(k,t)=>[s*(1.19+.298*t+k*.041),1.371+t*11.442,.509+.063*cos(k*2.1+t)]
     for(let h=0;h<9;h++)face(drape(i,h/9),drape(i+1,h/9),drape(i+1,(h+1)/9),drape(i,(h+1)/9),FABRIC,.838+.147*cos(i*2.1))
    }
   }else{
    if([1,4,5,7,8,11].includes(j))shelves(width-.413,7.168,7,.337)
    else{
     for(let m=-1;m<=1;m++){
      block(m*1.018,.295,.181,.99,2.78,.213,WOOD,.856)
      arch(m*1.018,.439,.299,.815,2.433,.074,WOOD,1.667)
     }
     painting(0,3.537,.128,2.64,3.709,23+[0,3,9,12].indexOf(j))
    }
    painting(0,8.197,.121,2.961,4.349,[12,7,0,1,30,6,0,35,2,19,0,9,15][j])
   }
   painting(0,13.781,.117,2.926,4.365,[16,14,17,13,20,18,11,10,33,29,22,8,0][j])
   arch(0,13.442,.291,width-.362,5.19,.124,WOOD,1.643,true,18)
   if(j%3===0){
    block(0,5.114,.74,.177,.147,1.317,BRASS)
    taper(0,5.231,1.217,1.274)
   }
   // Domed timber ribs with a central gilt boss.
   for(let k=0;k<7;k++){
    const p=t=>[0,18.073+2.517*sin(t*half),wall*(1-cos(t*half))]
    beam(p(k/7),p((k+1)/7),.192,.267,WOOD,1.441)
   }
  })
 }
 // Circular carpet with a woven wind rose and two rows of edging.
 turn(0,.013,.516,6.657,6.657,.018,FABRIC,64,.823)
 for(const [r,w] of [[6.556,.09],[6.313,.033],[5.726,.085],[5.579,.035],[3.8,.034],[2.17,.087],[1.98,.053]])ring(0,.049,.516,r,w,GILT,72,.873)
 place(0,0,.516,0,()=>{
  radial(48,6.024,()=>face([0,.058,.177],[.23,.058,0],[0,.058,-.178],[-.23,.058,0],GILT,.759))
  radial(16,0,j=>{
   for(const s of sides)face([0,.071,.328],[s*.264,.071,1.38],[0,.071,j%2?3.27:5.06],null,s<0?BRASS:GILT,.867)
   if(j%2){
    ring(0,.069,4.684,.531,.037,GILT,24)
    place(0,0,4.684,0,()=>radial(8,0,()=>face([0,.07,.433],[.094,.07,.088],[-.094,.07,.088],null,GILT)))
   }
  })
 })
 place(0,.031,-2.557,0,lectern)
 // Instruments set into the side bays, outside the door's sightline.
 for(const s of sides)place(s*6.324,0,.669,s*half,()=>{
  turn(0,0,0,.831,.782,.236,WOOD,20)
  profile(0,.199,0,[[0,.62],[.237,.411],[.464,.184],[1.287,.162],[1.581,.591],[1.678,.818]],WOOD,14,1.352)
  turn(0,1.871,0,1.25,1.25,.177,WOOD,28)
  ring(0,2.065,0,1.188,.049,GILT)
  if(s===1)clockwork(0,2.046,0,.921,BRASS)
  else {
   profile(0,2.042,0,[[0,.535],[.125,.527],[.419,.223],[.598,.436],[.834,1.096],[1.014,1.123],[1.072,1.058]],MARBLE,32)
   turn(0,3.038,0,1.014,1.014,.026,DIAL,36)
   ring(0,3.129,0,1.084,.11,GILT,36)
   for(let i=0;i<4;i++)ring(.035*cos(i),3.068+i*.007,.163*sin(i),.78-i*.13,.019,PORCELAIN,36)
  }
 })
 globe(-5.194,0,-3.907,1.049)
 clockwork(5.558,.011,-3.61,1.178,PORCELAIN)
 // Candle wheel on three stays.
 turn(0,17.865,0,.071,.081,2.932,BRASS,9)
 for(const y of [14.384,14.616])ring(0,y,0,3.864,.271,GILT,40)
 radial(16,3.728,j=>{
  beam([0,14.366,0],[0,14.626,0],.148,.163,BRASS)
  if(j%4===0)beam([0,14.463,0],[0,17.979,-3.728],.043,.043,BRASS)
  taper(0,14.622,0,rnd(.426,1.031))
 })
}

export function eastRooms(){
 seed(122605)
 place(813.3,239,724.83,-half,study)
 finish('Headmaster’s Office · instruments and gallery','chamber')
 seed(120507)
 place(812,51.81,595,0,classroom)
 finish('Defence classroom · vaulted laboratory','chamber')
}

// The skeleton is carried on thin rods, clear of the centre aisle. A parallel
// frame transports each elliptical section along the arched spine and ribs.
function specimen(){
 const unit=v=>{
  const r=Math.hypot(...v)||1
  return v.map(a=>a/r)
 }
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 function bone(path,gain=1,n=7,mat=PORCELAIN){
  let axis=[1,0,0],last
  for(let i=0;i<path.length;i++){
   const [x,y,z,r,d=r]=path[i]
   const p=path[Math.max(0,i-1)],q=path[Math.min(i+1,path.length-1)]
   const tangent=unit([q[0]-p[0],q[1]-p[1],q[2]-p[2]])
   if(Math.abs(axis[0]*tangent[0]+axis[1]*tangent[1]+axis[2]*tangent[2])>.97)axis=[0,1,0]
   const normal=unit(cross(axis,tangent)),loop=[]
   axis=cross(tangent,normal)
   for(let j=0;j<n;j++){
    const s=sin(j*tau/n)*r,t=cos(j*tau/n)*d
    loop.push([x+axis[0]*s+normal[0]*t,y+axis[1]*s+normal[1]*t,z+axis[2]*s+normal[2]*t])
   }
   if(last)for(let j=0;j<n;j++){
    const k=(j+1)%n
    face(last[j],last[k],loop[k],loop[j],mat,gain)
   }
   last=loop
  }
 }
 function joint(a,b,r,g=1){
  const path=[[0,.53],[.052,1.24],[.187,.72],[.68,.673],[.927,1.22],[1,.457]].map(([t,k])=>
   [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2]),k*r])
  bone(path,g)
 }
 const centre=t=>[
  1.57*sin(t*5.1-.7)+Math.max(0,.23-t)**2*144,
  16.68+1.34*sin(PI*(t-.17))-Math.max(0,t-.69)**2*31.8,
  -12.03+19.12*t+Math.max(0,.23-t)**2*97
 ]
 for(let i=0;i<40;i++){
  const t=i/40,u=t+.025
  const a=centre(t),b=centre(u),p=centre(t+.011)
  const r=.074+.308*sin(t*2.22)
  bone([[...a,r*.73],[...p,r*1.14],[...b,r*.812]],.99,8)
  const [x,y,z]=p
  bone([[x,y,z,r*.56],[x,y+r*1.365,z-.089,r*.44],[x,y+2.732*r,z-.436,.018]],1.137,5)
  for(const s of sides)bone([[x,y,z,r*.49],[x+1.38*r*s,y+.29*r,z-.143,.029]],.897,5)
 }
 // Ribs taper to the keeled sternum.
 for(let i=0;i<13;i++){
  const t=.43+i*.026,[x,y,z]=centre(t),w=1.17+1.203*sin(i*PI/12)
  for(const s of sides){
   const path=[]
   for(let k=0;k<10;k++){
    const a=k*.293
    path.push([x+s*w*(.1+sin(a)),y-1.89*(1-cos(a)),z-.58*sin(a)+k*.029,.157-k*.011])
   }
   bone(path,.918+.041*(i%3),6)
  }
 }
 const keel=[]
 for(let i=0;i<12;i++){
  const [x,y,z]=centre(.447+i*.026)
  keel.push([x,y-3.47,z,.634+.497*sin(PI*i/11),.234])
 }
 bone(keel,.847,9)
 for(const s of sides){
  // Scapula, humerus, paired bones of the forearm and the long fingers.
  const shoulder=[s*1.31+.06,16.789,1.125],elbow=[s*5.272,18.026,-.123],carpus=[s*8.369,20.18,4.711]
  joint(shoulder,elbow,.454,1.07)
  for(const k of sides)joint(elbow,[carpus[0]+k*.322,carpus[1],carpus[2]-.137*k],.232)
  bone([[...carpus,.277],[s*8.794,20.913,5.539,.187],[s*8.538,21.412,6.092,.008]])
  for(let j=0;j<5;j++){
   const k=j/4
   const a=[s*(12.21-4.71*k),19.171-1.421*k,5.811-8.191*k]
   const b=[s*(13.925-7.83*k),16.59-2.52*k,6.469-12.741*k]
   const c=[s*(14.649-9.963*k),14.71-2.397*k,6.903-16.04*k]
   joint(carpus,a,.232-.022*k);joint(a,b,.129)
   bone([[...b,.137],[...c,.014]])
  }
  // Rear legs and hooked talons.
  const hip=[s*1.081+1.312,15.82,-3.28],knee=[s*3.167+.87,13.418,-1.065],heel=[s*3.512+.42,12.629,-4.121]
  joint(hip,knee,.412);joint(knee,heel,.252)
  joint([knee[0]+.293*s,knee[1],knee[2]],heel,.132)
  for(let j=-1;j<=1;j++){
   const x=heel[0]+j*.39
   joint(heel,[x,11.805,-3.284],.148)
   bone([[x,11.805,-3.284,.129],[x+j*.24,11.5,-2.721,.089],[x+j*.33,11.347,-2.351,.012]])
  }
  // Pelvic and shoulder girdles.
  joint([1.363,17.821,-3.136],hip,.449,.892)
  joint([.278,17.74,1.124],shoulder,.414,.892)
  // Two pairs of much shorter grasping limbs.
  const claw=[s*2.994,12.638,4.272]
  joint(shoulder,[s*3.836,14.444,1.129],.301)
  joint([s*3.836,14.444,1.129],claw,.19)
  for(let j=-1;j<=1;j++){
   const X=claw[0]+j*.419
   joint(claw,[X,12.103,4.903],.099)
   bone([[X,12.103,4.903,.11],[X,11.75,5.21,.075],[X-s*.19,11.673,5.21,.013]])
  }
  for(const a of [carpus,elbow,hip])beam(a,[a[0],24.92,a[2]],.026,.026,IRON)
 }
 // Openwork skull, cheek arches, two horns and individually set teeth.
 const [hx,hy,hz]=centre(1)
 place(hx,hy,hz,.398,()=>{
  bone([[0,.142,-.45,.332],[0,.222,.123,1.009,.654],[0,.101,.795,.748,.515],[0,-.298,1.35,.532,.342],[0,-.473,2.211,.583,.265],[0,-.526,2.338,.027,.202]],1.058,13)
  for(const s of sides){
   const arch=[]
   for(let j=0;j<=16;j++){
    const a=j*PI/8
    arch.push([s*(.767+.225*cos(a)),.137+.531*cos(a),.606+.655*sin(a),.168])
   }
   bone(arch,1.22,7)
   bone([[s*.846,.49,-.019,.278],[s*1.069,.998,-.6,.212],[s*1.317,1.21,-1.378,.154],[s*1.273,1.709,-2.116,.013]],1.167)
   bone([[s*.971,.02,-.013,.158],[s*1.644,.249,-1.04,.012]])
   bone([[s*.913,-.258,.036,.263],[s*.724,-.489,.617,.178],[s*.51,-1.359,1.979,.129],[s*.164,-1.578,2.184,.108],[0,-1.613,2.198,.084]],1.102)
   bone([[s*.927,-.111,.282,.253],[s*.736,-.311,1.011,.179],[s*.476,-.649,2.289,.094]],1.053)
   for(let j=0;j<9;j++){
    const t=j/8
    bone([[s*(.736-.26*t),-.29-.351*t,1.011+1.267*t,.082],[s*(.698-.295*t),-.528-.342*t-(j%3?0:.19),.979+1.216*t,.003]],1.192,5)
    bone([[s*(.572-.139*t),-1.039-.383*t,1.49+.542*t,.053],[s*(.563-.149*t),-.894-.316*t,1.431+.551*t,.003]],1.115,5)
   }
  }
 })
}

function studentDesk(){
 for(const x of [-3.716,3.716]){
  block(x,0,0,.452,.213,1.9,WOOD)
  for(const s of sides){
   const a=s*.561
   profile(x,.215,a,[[0,.194],[.16,.222],[.246,.127],[1.12,.106],[1.43,.188],[1.615,.127],[1.804,.159]],WOOD,8,1.192)
   beam([x,.802,a],[x*.653,1.857,a],.146,.173,WOOD)
  }
  block(x,0,1.668,.325,1.248,.725,WOOD)
  beam([x,.228,.753],[x,.228,1.712],.173,.162,WOOD)
 }
 block(0,1.512,-.639,8.373,.52,.182,WOOD)
 block(0,1.996,0,8.661,.211,1.771,WOOD,1.174)
 block(0,2.216,-.821,8.724,.131,.148,WOOD,1.283)
 block(0,1.206,1.656,8.168,.164,.884,WOOD,1.265)
 block(0,.393,-.61,7.361,.203,.162,WOOD)
 for(let i=-5;i<=5;i++){
  arch(.731*i,1.514,-.749,.614,.419,.068,WOOD,1.49,false,9)
  disk(.731*i,1.755,-.776,.074,.03,GILT,8)
 }
 for(const s of sides){
  document(2.051*s,2.218,.071,rnd(-.22,.22),1.428)
  if(rnd()>.35)book(3.569*s,2.231,-.178,.986,rnd())
  const a=1.251*s
  turn(a,2.22,-.394,.156,.123,.237,IRON,8)
  turn(a,2.45,-.394,.088,.093,.071,BRASS,8)
  if(rnd()>.26){
   beam([a,2.511,-.394],[a+.491,3.416,-.512],.021,.026,WOOD)
   face([a+.16,2.866,-.418],[a+.47,3.302,-.492],[a+.497,3.502,-.504],[a+.246,3.198,-.447],PORCELAIN)
  }
 }
}

function blackboard(){
 block(0,0,0,13.692,5.445,.219,BLACK)
 for(const s of sides){
  block(s*6.926,-.19,.01,.233,5.836,.367,WOOD,1.414)
  block(0,s>0?5.41:-.218,.093,14.242,.235,.457,WOOD,1.414)
 }
 block(0,-.097,.301,13.621,.105,.583,WOOD)
 for(let i=0;i<7;i++)block(rnd(-6,6),.026,.44,rnd(.075,.19),.033,.042,PORCELAIN)
 // Chalk diagram of a ward, with incidence lines and secondary orbits.
 const chalk=(x,y,X,Y,d=.024)=>beam([x,y,.126],[X,Y,.126],d,d,PORCELAIN,1.183)
 for(const r of [2.368,2.236,1.167,.851])disk(-2.747,2.717,.128,r,r-.03,PORCELAIN,72,1.21)
 for(let j=0;j<7;j++){
  const a=tau*j/7+half,b=a+tau*3/7
  const px=t=>-2.747+cos(t)*2.236,py=t=>2.717+sin(t)*2.236
  chalk(px(a),py(a),px(b),py(b))
  disk(px(a),py(a),.141,.112,.066,PORCELAIN,13)
 }
 for(let i=0;i<5;i++){
  const a=rnd(-.11,.11),y=.936+i*.866
  for(let j=0;j<6;j++){
   const x=1.056+j*.79
   chalk(x,y-.161,x+.291,y+.328)
   chalk(x+.29,y+.319,x+.457,y-.178)
   if(rnd()>.315)chalk(x-.073,y+.144,x+.5,y+.11)
   if(rnd()>.428)chalk(x-.103,y-.208,x+.516,y-.232+a)
   if(rnd()>.371)disk(x+.11,y+.126,.128,.249,.214,PORCELAIN,14)
  }
 }
}

function classroom(){
 block(0,-.451,0,34.233,.451,32.013,PAVING,1.074)
 block(0,24.666,0,34,.498,32,WOOD,.979)
 block(0,0,-16.203,34.104,25.093,.439,WALL)
 for(const s of sides){
  block(10.765*s,0,16.236,12.53,25.078,.518,WALL)
  block(3.478*s,.003,3.02,.204,.011,25.79,MARBLE,.988)
  block(3.217*s,.003,3.02,.051,.013,25.79,GILT)
  place(10.745*s,0,15.882,PI,()=>{
   shelves(8.277,7.017,7)
   painting(0,8.054,.231,5.61,6.796,s===1?22:11)
  })
  place(17.209*s,0,0,s*half,()=>{
   block(0,0,0,32.165,25.084,.433,WALL)
   for(const y of [.014,3.68,15.937,20.663]){
    block(0,y,.363,32.091,.241,.457,CARVE,.991)
    block(0,y+.212,.384,32.091,.064,.577,TRIM,1.146)
   }
   for(let i=0;i<4;i++){
    const x=-12+i*8
    windowAt(x,4.42,.242,4.766,11.039,2,true,2.217,true,.16)
    for(const k of sides){
     block(x+k*2.584,0,.519,.266,4.181,.553,WOOD)
     block(x+k*1.233,.228,.239,2.361,3.249,.32,WOOD,.892)
     arch(x+k*1.233,.497,.426,1.856,2.679,.158,WOOD,1.267,true,10,.07)
    }
    block(x,3.585,.446,6.174,.233,.819,WOOD,1.094)
   }
   for(let i=-2;i<=2;i++){
    const x=i*7.94
    block(x,0,.604,.89,16.721,.931,TRIM)
    profile(x,0,1.083,[[0,.661],[.628,.661],[.853,.463],[1.081,.433],[14.665,.433],[14.976,.481],[15.106,.771],[15.644,.841]],CARVE,12)
    if(Math.abs(i)<2){
     beam([x,6.821,.916],[x,7.556,2.198],.124,.113,BRASS)
     turn(x,7.342,2.124,.461,.714,.318,BRASS,8)
     for(let j=-1;j<=1;j++)taper(x+j*.369,7.637,2.124,j===0?1.386:.827)
    }
   }
  })
 }
 // Lower jambs are kept clear for the full height of the gallery.
 block(0,11.019,16.159,9.149,14.111,.37,WALL)
 place(0,0,15.705,PI,()=>{
  arch(0,0,.141,9,15.435,.692,CARVE,1.169,false,26,.343)
  arch(0,0,.164,10.479,16.131,.163,GILT,1.017,false,26,.282)
  disk(0,19.865,.204,2.853,.014,VITRAIL,36,2.04)
  disk(0,19.865,.226,2.96,2.714,TRIM,36)
  for(let k=0;k<12;k++){
   const a=k*tau/12
   disk(1.756*cos(a),19.865+1.756*sin(a),.26,.546,.408,CARVE,14)
  }
 })
 // A shallow three-step dais, with a slate and an astronomical tracery wheel.
 for(let j=0;j<3;j++){
  const d=7.56-j*.749
  block(0,j*.268,-15.934+d*.5,31.368,.268,d,MARBLE,.91)
  block(0,j*.268+.168,-15.935+d,31.381,.106,.138,TRIM,1.266)
 }
 place(0,4.823,-15.58,0,blackboard)
 for(const s of sides){
  // windowAt's hood returns to its local z=0 wall plane.
  place(s*11.337,5.154,-15.879,0,()=>windowAt(0,0,.025,5.412,12.537,2,true,2.722,true,.411))
  for(let j=0;j<3;j++)taper(s*(9.799+j*1.487),4.848,-15.343,.894)
  block(11.311*s,2.843,-15.519,5.666,1.749,.992,WOOD)
  block(11.311*s,4.591,-15.464,5.987,.271,1.302,WOOD)
  for(const x of [8.939,13.781])block(x*s,.805,-15.474,.314,2.099,.612,WOOD)
 }
 disk(0,15.757,-15.882,4.546,0,VITRAIL,64,2.094)
 for(const r of [4.806,4.37,3.317,1.382])disk(0,15.757,-15.792,r,r-.144,TRIM,56)
 for(let j=0;j<16;j++){
  const a=j*tau/16
  disk(2.341*cos(a),15.757+2.341*sin(a),-15.727,.458,.364,CARVE,16)
  beam([0,15.757,-15.663],[4.289*cos(a+PI/16),15.757+4.289*sin(a+PI/16),-15.663],.106,.123,TRIM)
 }
 disk(0,15.757,-15.528,.827,.235,GILT,24)
 place(0,.821,-11.634,0,lectern)
 globe(-7.714,.812,-11.748,1.552)
 place(7.177,.826,-12.014,-.478,()=>{
  block(0,0,0,2.795,1.84,1.551,WOOD)
  block(0,1.839,0,3.087,.182,1.81,WOOD)
  clockwork(0,2.02,0,.845,PORCELAIN)
 })
 for(let j=0;j<4;j++)for(const s of sides)place(8.5*s,0,-2.911+j*4.6,0,studentDesk)
 // Hammerbeam roof with pendant corbels. The restraint chains land on the
 // longitudinal purlins above the displayed specimen.
 for(let i=-2;i<=2;i++){
  const z=7.674*i
  arch(0,15.441,z,31.22,8.819,.643,WOOD,1.324,false,24,.33)
  arch(0,15.441,z-.28,31.22,8.819,.643,WOOD,1.324,false,24,-.33)
  for(const s of sides){
   block(13.325*s,15.334,z,5.748,.765,.899,WOOD,1.221)
   beam([15.835*s,12.931,z],[11.092*s,15.595,z],.441,.485,WOOD)
   beam([15.837*s,16.162,z],[4.035*s,24.453,z],.592,.413,WOOD,1.389)
   block(10.923*s,14.694,z,.586,8.913,.589,WOOD,1.271)
   turn(10.923*s,13.793,z,.056,.51,.906,WOOD,9)
   for(let k=0;k<5;k++){
    const x=11.723+k*.826
    block(s*x,16.06,z,.19,7.307-k*.899,.24,WOOD)
   }
  }
 }
 for(let j=-8;j<=8;j++)block(j*1.992,24.171,0,.369,.626,32.018,WOOD,1.168)
 specimen()
}

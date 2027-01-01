// Heads in the same skinned batch as the robes. Facial contours are in
// the head joint's frame, so the eyes and hair turn with the neck.
const {sin,cos,PI,exp,abs,max,min}=Math
// Catmull-Rom interpolation through a profile or a lock of hair.
function smooth(points,steps){
 const path=[]
 for(let i=0;i<points.length-1;i++){
  const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(i+2,points.length-1)]
  for(let j=0;j<steps;j++){
   const t=j/steps
   path.push(b.map((v,k)=>v+.5*t*(c[k]-a[k]+t*(2*a[k]-5*v+4*c[k]-d[k]+t*(3*(v-c[k])+d[k]-a[k])))))
  }
 }
 return path.concat([points.at(-1)])
}
export function teamFace({tube,oval,point,quad,count},h,skin,hair,id){
 const detail=id===3||id===12,part=id%2?1:-1
 const tilt=.008*sin(id*5),jaw=.07*cos(id*17),bridge=1+.13*sin(id*8)
 const eyeSpace=.136+.005*sin(id*6.5),mouth=.107+.009*sin(id*13)
 const tint=(c,r,g,b)=>Math.round((c>>16)*r)*65536+Math.round(((c>>8)&255)*g)*256+Math.round((c&255)*b)
 const shadow=tint(skin,.58,.4,.44),dark=tint(hair,.35,.29,.32)
 // A single continuous skull including the chin, nose and cheekbones.
 // Raise the sides and back of the mandible towards the ear. A varying
 // horizontal cross-section alone creates a hard line across the jaw.
 const sections=smooth([
  [-.378,.004,-1.126,-1.12],[-.373,.075,-1.19,-1.025],
  [-.354,.16,-1.221,-.89],[-.316,.207,-1.229,-.774],
  [-.273,.234,-1.232,-.694],[-.222,.258,-1.234,-.632],
  [-.17,.285,-1.237,-.589],[-.127,.303,-1.237,-.56],
  [-.083,.315,-1.236,-.541],[-.031,.32,-1.221,-.531],
  [.011,.319,-1.216,-.53],[.066,.318,-1.241,-.535],
  [.131,.321,-1.25,-.539],[.202,.312,-1.232,-.555],
  [.271,.29,-1.203,-.579],[.359,.249,-1.126,-.632],
  [.421,.154,-1.055,-.719],[.46,.004,-.899,-.891]
 ],detail?4:2)
 const start=count(),cols=detail?124:64
 for(let i=0;i<sections.length;i++)for(let j=0;j<cols;j++){
  const [v,w,front,back]=sections[i],a=2*PI*j/cols,f=cos(a)
  const x=w*sin(a)*(1+jaw*max(0,-v*2))
  let z=front+(back-front)*.5*(1-f),color=skin,light=.873
  const y=v+max(0,-v-.083)**2*.48*max(0,z+1.16)*3
  if(f>0){
   const fade=min(1,f*2.4),g=(cx,cy,sx,sy)=>fade*exp(-(((abs(x)-cx)/sx)**2+((y-cy)/sy)**2))
   const socket=g(eyeSpace,.002,.108,.056),ridge=g(.147,.061,.112,.037),cheek=g(.16,-.082,.118,.082)
   const nose=g(0,-.106,.046,.036)*.062+g(0,-.041,.044,.115)*.065
    +g(.052,-.129,.03,.025)*.052+g(0,-.146,.024,.022)*.03
   z+=.008*socket-.036*cheek-.023*ridge-bridge*nose-.024*g(.094,-.213,.098,.082)
   z-=.039*g(.183,-.003,.09,.076)+.012*g(0,-.218,.101,.042)
   z+=.005*g(.098,-.168,.045,.049)+.006*g(0,-.18,.014,.03)
   z-=.007*g(.021,-.182,.012,.032)+.009*g(.084,-.304,.087,.057)
   light+=.064*cheek-.295*socket-.09*ridge-.21*g(0,-.16,.086,.019)-.28*g(.15,.224,.21,.071)
   light-=.49*g(.041,-.145,.027,.009)+.147*g(.134,-.037,.087,.02)+.18*g(.098,-.217,.038,.032)
   light-=.139*g(.046,-.25,.084,.014)+.21*g(.247,.137,.075,.132)
   light-=.21*g(.23,-.317,.177,.081)+.114*g(.261,-.127,.089,.078)
   const flush=.16*cheek+.103*g(.036,-.11,.067,.047)+.062*socket
   color=tint(skin,1-.1*flush,1-flush,1-.63*flush)
  }
  point(x,h+y,z,color,13,j/cols,(y+.4)/.89,light)
  if(i){
   const k=start+i*cols,l=(j+1)%cols
   quad(k+j-cols,k+j,k+l-cols,k+l)
  }
 }
 for(const s of [-1,1]){
  const line=(path,col,n=7,kind=3)=>tube(smooth(path,detail?4:2).map(([x,y,z,r])=>[s*x,h+y,z,r]),col,kind,n)
  const nostril=-1.236-.063*bridge
  line([[.022,-.149,nostril,.002],[.035,-.145,nostril-.003,.006],[.05,-.143,nostril+.006,.004],[.059,-.146,nostril+.018,.001]],shadow)
  // Helix, recessed concha, tragus and the two limbs of the antihelix.
  oval(.314*s,h-.054,-.884,.039,.091,.061,tint(skin,.81,.64,.66),3,12,9)
  oval(.349*s,h-.051,-.889,.006,.059,.041,shadow,3,10,6)
  line([[.336,-.12,-.903,.012],[.358,-.088,-.858,.011],[.366,-.019,-.835,.012],[.356,.026,-.872,.013],[.347,.003,-.922,.011],[.345,-.044,-.914,.005]],tint(skin,.96,.86,.84))
  line([[.348,-.098,-.896,.005],[.358,-.054,-.868,.009],[.357,-.016,-.88,.007],[.354,-.005,-.891,.002]],tint(skin,.92,.79,.76))
  oval(.353*s,h-.071,-.916,.01,.019,.014,skin,3,7,5)
  const upper=[],lower=[],fold=[],crease=[],start=count(),cols=detail?26:12
  for(let j=0;j<=cols;j++){
   const t=j/cols,f=sin(PI*t),x=eyeSpace+.128*(t-.5)
   const y=.013*(t-.72)+tilt*.2,z=-1.229+.036*t*t-.019*f
   const high=y+.027*f*(1.19-.41*t),low=y-.017*f
   for(let k=0;k<=5;k++){
    const v=k/5,ey=low+(high-low)*v
    point(s*x,h+ey,z-.007*f*sin(PI*v),skin,8,(x-eyeSpace)*s*.83,(ey-tilt*.2)*.81)
    if(j&&k){const i=start+6*j+k;quad(i-7,i-6,i-1,i)}
   }
   upper.push([s*x,h+high,z-.002,.002+.0036*f])
   lower.push([s*x,h+low-.003,z+.003,.002+.004*f])
   fold.push([s*x,h+high+.01*f,z+.004,.003+.009*f])
   crease.push([s*x,h+high+.019*f,z+.004,.001+.002*f])
  }
  tube(upper,dark,4,6)
  tube(lower,tint(skin,.78,.58,.59),3,6)
  tube(fold,tint(skin,.87,.7,.68),3,7)
  tube(crease,shadow,3,5)
  // Overlapping tapered hairs keep the brows full at grazing angles.
  for(let i=0;i<(detail?9:3);i++){
   const rise=.008*sin(i*7.2),r=detail?.005:.008
   line([[.057,.05+rise,-1.25,.001],[.093,.061+rise,-1.251,r],[.146,.071+tilt+rise,-1.237,r],[.19,.072+tilt+rise,-1.207,r*.78],[.237,.051+rise,-1.154,.001]],tint(hair,.57+.18*cos(i),.48,.44),5,4)
  }
 }
 // Continuous vermilion surfaces. Blend the upper lip's cupid's bow
 // into the philtrum and taper the lip seam at the mouth corners.
 const lips=count(),segments=detail?42:18
 const lip=tint(skin,.80,.54,.6),lowerLip=tint(skin,.88,.66,.7)
 for(let i=0;i<=segments;i++){
  const t=i/segments*2-1,a=abs(t),x=t*mouth,b=1-t*t
  const y=h-.222+(.008+.004*cos(id*3))*t*t+.004*t*sin(id*3)-.0015*cos(t*8)
  const z=-1.271+.036*t*t
  const bow=.016+.007*exp(-(((a-.29)*6)**2))
  const rows=[[bow,.019,skin],[bow*.56,.001,lip],[.002,-.001,lip],[0,-.001,0x421d20],[-.004,-.001,shadow],[-.012,-.001,lowerLip],[-.021,.004,lowerLip],[-.026,.023,skin]]
  for(let j=0;j<rows.length;j++){
   const [dy,dz,c]=rows[j]
   point(x,y+dy*b,z+dz*b,c,3,i/segments,j/7)
   if(i&&j){const u=lips+8*i+j;quad(u-9,u-8,u-1,u)}
  }
 }
 // Wind-swept crown. Each strip starts at its own hairline and travels
 // back over the skull. Taper the ends and bias the part to one side.
 const rows=detail?14:10,n=detail?72:44,cap=count()
 const swept=id%4===0,short=id%4===1,volume=short?.025:.055+.018*cos(id*3)
 function curl(a,t,outer){
  const f=cos(a),temple=exp(-(((abs(a)-1.18)*8)**2))
  const start=.199*f+.018+.014*sin(7*a+id)-.117*temple-.023*exp(-(((a-.46*part)*4)**2))
  const angle=Math.asin((start-.064)/.429)*(1-t)+t*PI*.5
  const r=cos(angle)*(1+.026*sin(11*a+id+2*t)*sin(PI*t)+outer)
  return [.359*r*sin(a)+part*.023*t,h+.064+(.418+volume)*sin(angle)+outer*.23,-.89-.421*r*f+.025*t]
 }
 for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
  const a=2*PI*(i/n-.5),t=j/rows
  point(...curl(a,t,0),hair,4,i/n,t,.56+.164*sin(i*17))
  if(j){
   const k=cap+j*n,l=(i+1)%n
   quad(k+i-n,k+i,k+l-n,k+l)
  }
 }
 const locks=id===3?196:detail?96:59
 for(let j=0;j<locks;j++){
  const a=2*PI*(j/locks-.5+.006*sin(j*81)),path=[]
  const flow=part*(swept?.07:.71+.22*cos(j))+.23*sin(a*3),tips=.5+.5*cos(j*11+id)
  const bright=.86+.32*cos(j*12.3)
  for(let k=0;k<=8;k++){
   const t=k/8,b=sin(t*PI),r=.0005+(.006+.017*tips)*b
   const p=curl(a+flow*t+.026*sin(8*t+j),t,.011+(.047+volume+.044*sin(j*5))*b)
   p[1]-=(.016+(short?.025:.062)*tips)*max(0,1-4*t)
   if(k===0){p[2]-=.009*sin(j*19);p[0]+=.017*part}
   path.push([...p,r*(detail?.585:1),r*.48,bright*(.86+.15*b)])
  }
  tube(detail?smooth(path,2):path,hair,4,detail?5:4)
 }
 // Swept hair is pulled right back off the brow. Other cuts have
 // a tapered fringe, with varying lengths across the part.
 const fringe=id===3?71:detail?29:16
 for(let j=0;j<fringe;j++){
  const x=j/(fringe-1)-.5,d=sin(8*j),bright=.94+.32*sin(j*3)
  const top=.415+volume-.243*x*x+.024*d,front=-1.285+.318*x*x+.015*sin(33*j)
  const length=swept?.05:short?.097:.15+.04*sin(3*x+id)
  const path=[[part*(.42*x-.097),h+.347,front+.19,.009],
        [part*(.49*x-.065),h+top,front+.106,.042],
        [part*(.51*x+.005),h+.361+.041*d,front+.022,.035],
        [part*(.49*x+.061),h+.321-.5*length+.036*d,front-.013,.023],
        [part*(.411*x+.128),h+.311-length+.051*d,front+.046*x,.0007]]
  for(const p of path){
   p[3]*=detail?.36:.555
   p[4]=p[3]*.53
   p[5]=bright
  }
  tube(smooth(path,detail?4:2),hair,4,5)
 }
 if(swept&&id!==12){
  const tail=smooth([[0,h+.2,-.644,.129],[0,h+.243,-.48,.076],[0,h+.235,-.27,.102],[.07,h+.17,.36,.067],[.124,h+.03,.58,.001]],3)
  tube(tail,hair,4,12,.08)
  tube([[0,h+.241,-.495,.086],[0,h+.242,-.468,.085]],0x3f2720,2,12)
  for(let i=0;i<13;i++){
   tube(tail.map(([x,y,z,r],j)=>{
    const a=i*2.4+j*.18,f=j/12
    return [x+(r+.042*f)*cos(a),y+(r+.019*f)*sin(a),z+.149*f*f*cos(i),.011*(1-f)+.0006,.005,.95+.287*sin(i)]
   }),hair,4,4)
  }
 }
}

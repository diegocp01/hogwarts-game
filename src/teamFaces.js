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
 const thick=1+.045*cos(id*17),tilt=.012*sin(id*5),part=id%2?1:-1
 const tint=(c,r,g,b)=>Math.round((c>>16)*r)*65536+Math.round(((c>>8)&255)*g)*256+Math.round((c&255)*b)
 const shadow=tint(skin,.67,.52,.56),lip=tint(skin,.76,.57,.65),dark=tint(hair,.51,.39,.44)
 // Vary jaw width, brow, cheekbones and eye depth. Integrate the bridge
 // into the face to keep a continuous silhouette in a profile pass.
 const detail=id===3
 const sections=smooth([
  [-.391,.032,-1.159,-1.048],[-.379,.102,-1.204,-.921],[-.345,.145,-1.23,-.828],
  [-.302,.187,-1.225,-.746],[-.27,.211,-1.226,-.687],[-.234,.248,-1.241,-.65],
  [-.19,.268,-1.245,-.617],[-.151,.282,-1.241,-.594],[-.129,.29,-1.236,-.586],
  [-.095,.306,-1.232,-.566],[-.061,.315,-1.228,-.549],[-.024,.319,-1.223,-.535],
  [.015,.317,-1.221,-.531],[.051,.318,-1.242,-.528],[.084,.32,-1.254,-.533],
  [.134,.323,-1.252,-.541],[.197,.318,-1.238,-.56],[.275,.296,-1.203,-.579],
  [.359,.249,-1.126,-.632],[.421,.154,-1.055,-.719],[.46,.004,-.899,-.891]
 ],detail?4:2)
 const start=count(),cols=detail?144:64
 for(let i=0;i<sections.length;i++)for(let j=0;j<cols;j++){
  const [y,w,front,back]=sections[i],a=2*PI*j/cols
  const x=w*sin(a)*(1+(thick-1)*max(0,-y*2)),f=cos(a)
  let z=front+(back-front)*.5*(1-f),color=skin,light=.904
  if(f>0){
   const g=(cx,cy,sx,sy)=>exp(-(((abs(x)-cx)/sx)**2+((y-cy)/sy)**2))
   const socket=g(.135,.002,.096,.048),ridge=g(.147,.059,.116,.041),cheek=g(.16,-.092,.102,.063)
   const nose=g(0,-.109,.049,.049)*.075+g(0,-.027,.041,.104)*.062
    +g(.052,-.13,.03,.024)*.047+g(0,-.147,.023,.022)*.023
   z+=.004*socket-.036*cheek-.018*ridge-nose-.021*g(.09,-.22,.094,.061)
   z-=.034*g(.177,-.003,.089,.075)+.011*g(0,-.218,.105,.03)
   z+=.009*g(.097,-.168,.033,.047)
   light+=.055*cheek-.34*socket-.09*ridge-.18*g(0,-.165,.085,.023)-.22*g(.15,.224,.21,.071)
   light-=.24*g(.039,-.149,.027,.009)+.124*g(.134,-.037,.087,.02)+.21*g(.092,-.217,.038,.032)
   light-=.135*g(.06,-.253,.084,.014)+.19*g(.252,.137,.075,.132)
   const flush=.13*cheek+.094*g(.036,-.11,.067,.047)+.053*socket
   color=tint(skin,1-.1*flush,1-flush,1-.63*flush)
  }
  point(x,h+y,z,color,13,j/cols,(y+.4)/.89,light)
  if(i){
   const k=start+i*cols,l=(j+1)%cols
   quad(k+j-cols,k+j,k+l-cols,k+l)
  }
 }
 for(const s of [-1,1]){
  const line=(path,col,n=8,kind=3)=>tube(smooth(path,detail?4:2).map(([x,y,z,r])=>[s*x,h+y,z,r]),col,kind,n)
  oval(.04*s,h-.146,-1.285,.014,.004,.008,0x53261e,3,9,5)
  oval(.316*s,h-.056,-.872,.046,.093,.063,tint(skin,.87,.75,.76),3,16,12)
  oval(.352*s,h-.052,-.885,.012,.061,.041,shadow,3)
  line([[.349,-.105,-.883,.006],[.36,-.063,-.906,.011],[.359,-.014,-.883,.008],[.344,-.039,-.85,.004]],skin)
  // Continuous almond patch. The existing iris shader uses eye-local
  // coordinates, so the highlights stay under the upper lid.
  const upper=[],lower=[],fold=[],start=count(),cols=detail?26:12
  for(let j=0;j<=cols;j++){
   const t=j/cols,f=sin(PI*t),x=.068+.136*t
   const y=.009*(t-.68)+tilt*.19,z=-1.231+.041*t*t-.017*f
   const high=y+.024*f,low=y-.018*f
   for(let k=0;k<=5;k++){
    const v=k/5,ey=low+(high-low)*v
    point(s*x,h+ey,z-.006*f*sin(PI*v),skin,8,(x-.133)*s*.8,ey*.8)
    if(j&&k){const i=start+6*j+k;quad(i-7,i-6,i-1,i)}
   }
   upper.push([s*x,h+high,z-.002,.003+.0038*f])
   lower.push([s*x,h+low,z+.003,.004+.004*f])
   fold.push([s*x,h+high+.013*f,z+.002,.003+.011*f])
  }
  tube(upper,dark,4,6)
  tube(lower,tint(skin,.76,.59,.59),3,6)
  tube(fold,tint(skin,.69,.56,.58),3,8)
  line([[.052,.049,-1.251,.005],[.086,.055,-1.254,.013],[.141,.069+tilt,-1.24,.011],[.19,.073+tilt,-1.215,.009],[.241,.049,-1.139,.001]],tint(hair,.82,.68,.66),8,4)
  line([[-.004,-.215,-1.26,.01],[.036,-.212,-1.263,.012],[.079,-.214,-1.243,.009],[.108,-.209,-1.215,.003]],lip)
  line([[-.004,-.236,-1.253,.012],[.044,-.232,-1.254,.015],[.1,-.216,-1.226,.006]],tint(skin,.85,.71,.72))
  line([[-.004,-.224,-1.27,.004],[.044,-.222,-1.268,.005],[.081,-.219,-1.248,.005],[.108,-.212,-1.218,.002]],0x492123)
 }
 // Wind-swept crown. Each strip starts at its own hairline and travels
 // back over the skull. Taper the ends and bias the part to one side.
 const rows=13,n=64
 const curl=(a,t,outer)=>{
  const f=cos(a),start=.27*f-.006+.024*sin(7*a+id)-.057*exp(-(((a-.46*part)*4)**2))
  const angle=Math.asin((start-.069)/.431)*(1-t)+t*1.57
  const r=cos(angle)*(1+.046*sin(11*a+id+2*t)*sin(PI*t)+outer)
  return [.35*r*sin(a)+part*.052*t,h+.069+.431*sin(angle)+outer*.25,-.886-.395*r*f+.062*t]
 }
 const cap=count()
 for(let j=0;j<=rows;j++)for(let i=0;i<n;i++){
  const a=2*PI*(i/n-.5),t=j/rows
  point(...curl(a,t,0),hair,4,i/n,t,.7+.12*sin(i*17))
  if(j){
   const k=cap+j*n,l=(i+1)%n
   quad(k+i-n,k+i,k+l-n,k+l)
  }
 }
 const locks=detail?235:62
 for(let j=0;j<locks;j++){
  const a=2*PI*(j/locks-.5+.006*sin(j*81)),path=[]
  for(let k=0;k<=8;k++){
   const t=k/8,r=.0005+(.008+.015*(.5+.5*sin(11*j)))*sin(t*PI)
   const p=curl(a+part*(.93*t-.23+.13*cos(j))+.22*sin(a*3)*t,t,.018+(.079+.077*cos(a)+.066*sin(j*5))*sin(t*PI))
   p[0]+=part*(.052+.019*sin(8*j))*cos(t*PI)+.024*sin(t*6+j)
   p[2]-=.052*max(0,cos(a))*(1-t)
   p[1]-=(.008+.058*(.5+.5*cos(j*11+id)))*max(0,1-4*t)
   if(k===0){p[2]-=.026*sin(j*19);p[0]+=.034*part}
   path.push([...p,r*(detail?.53:1),r*.38,.64+.39*(.5+.5*sin(j*12.3))])
  }
  tube(detail?smooth(path,2):path,hair,4,5)
 }
 // Small groups of longer locks lift off the temple and sweep into the part.
 for(let j=0;j<(detail?88:19);j++){
  const x=j/(detail?87:18)-.5,d=sin(8*j),bright=.75+.26*sin(j*3)
  const top=.453-.272*x*x+.026*d,front=-1.273+.31*x*x+.017*sin(33*j)
  const path=[[part*(.42*x-.097),h+.347,front+.19,.009],
        [part*(.49*x-.065),h+top,front+.102,.042,.033,bright],
        [part*(.51*x+.005),h+.356+.044*d,front+.004,.035,.021,bright],
        [part*(.49*x+.061),h+.242+.045*d,front-.016,.023,.012,bright],
        [part*(.411*x+.14),h+.168+.074*d,front+.039*x,.0008]]
  for(const p of path){
   p[3]*=detail?.324:.71
   p[4]=p[3]*.53
   p[5]=bright
  }
  tube(smooth(path,detail?5:2),hair,4,5)
 }
 if(id%4===0)tube([[0,h+.2,-.63,.138],[0,h+.23,-.29,.12],[.07,h+.17,.36,.067],[.124,h+.03,.58,.018]],hair,4,12,.08)
}

// The grip and the open glove share topology. In the glove's own frame X
// runs across the knuckles, +Y faces the palm and the fingertips point -Z.
// A closed fist wraps around local X. Both brooms use the same grip gauge.
const {sin,cos,PI,sqrt,max}=Math
const hide=15,leather=0x342a28
export const gripRadius=.072
export const heelX=.105,heelY=-.039,heelZ=.193
const palmZ=-.128,palmY=large=>large?.13:.072
export {palmY,palmZ}

// A single tapered shell from inside the sleeve to the base of the four
// fingers. Each station gives the centre, half-width and half-thickness.
function palm({tube},grip,side,large){
 // A broad Quaffle rests in the hollow of the palm. On the Snitch,
 // the wrist stays neutral right through the metacarpals.
 const profile=grip?[
  [-.012,.277,.092,.092],[-.024,.228,.099,.096],[heelY,heelZ,.104,.091],
  [-.061,.159,.117,.084],[-.079,.135,.136,.068],[-.103,.099,.145,.063],
  [-.115,.081,.154,.060],[-.119,.044,.151,.054],[-.117,.018,.137,.04],[-.108,.004,.095,.024]
 ]:large?[
  [.0,.094,.092,.087],[.005,.045,.098,.089],[.011,0,.104,.089],
  [.021,-.041,.116,.087],[.041,-.082,.134,.079],[.058,-.107,.144,.071],
  [.058,palmZ,.151,.072],[.058,-.174,.15,.064],[.054,-.21,.14,.052],[.056,-.235,.115,.029]
 ]:[
  [0,.094,.092,.087],[0,.045,.098,.089],[0,0,.104,.086],
  [0,-.041,.116,.078],[0,-.082,.134,.073],[0,-.107,.144,.071],
  [0,palmZ,.151,.072],[0,-.174,.15,.064],[-.004,-.21,.14,.052],[-.002,-.235,.115,.029]
 ]
 // With the shaft running forward the wrist comes in diagonally
 // from behind the knuckles, leaving the thumb under the palm.
 const shift=[.162,.13,heelX,.08,.059,.038,.025,.011,.004,0]
 const path=profile.map(([y,z,w,h],i)=>[grip?side*shift[i]:0,y,z,w,h])
 tube(path,leather,hide,24)
 // Piped cuff. The back of the hand has three low stitched darts.
 const [a,b]=path.slice(1)
 const band=(t,r)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,r,r-.009]
 tube([band(-.32,.101),band(-.23,.111),band(.48,.114),band(.54,.103)],0x292122,hide,24)
 tube([band(.23,.114),band(.32,.115)],0x715237,hide,24)
 for(const side of [-1,0,1]){
  const seam=[]
  for(let j=2;j<=7;j++){
   const [x,y,z,w,h]=path[j],dy=path[j+1][1]-path[j-1][1],dz=path[j+1][2]-path[j-1][2]
   const lateral=side*(.31+.03*j),r=(h*sqrt(1-lateral*lateral)+.0006)/Math.hypot(dy,dz)
   seam.push([x+w*lateral,y+dz*r,z-dy*r,j===2||j===7?.001:.0036])
  }
  tube(seam,0x5a4537,hide,6)
 }
}

// Small changes in section at the two flexion creases distinguish the
// phalanges. Keep ring counts identical when opening and curling the hand.
const sections=[
 [0,.75],[.09,.98],[.18,1.08],[.25,1.01],[.34,.97],
 [.39,.92],[.43,1.025],[.48,1.045],[.56,.956],[.65,.917],
 [.69,.86],[.74,.955],[.79,.926],[.88,.89],[.935,.83],[.97,.65],[.993,.37],[1,.1]
]
function gripPoint(j,t,w,release){
 const r=gripRadius
 if(j===4){
  // Oppose the index and middle finger across the underside of the wood.
  // The thumb base begins in the heel, behind the index knuckle.
  const a=-1.31-(1.92-1.84*release)*t,rr=r+w+.0008+.002*(1-t)**4+release*t*.091
  return [.094+(.21*release-.07)*t+.01*sin(PI*t),-rr*cos(a),-rr*sin(a)]
 }
 const x=(1.5-j)*.071
 const a=-.55+(.55+[2.49,2.58,2.47,2.15][j]-release*1.48)*t
 const rr=r+w+.0013+.014*(1-t)**6+release*t*.168
 return [x*(.93+.07*t)-.007*t,-rr*cos(a),-rr*sin(a)]
}
function ballPoint(j,t,w,r,curl,large){
 const thumb=j===4
 const length=[.246,.269,.247,.206,.215][j]
 // The thumb braces the wrist side of the Snitch, across the equator
 // from the four fingers. The larger Quaffle needs a much wider span.
 const off=thumb?(large?.071-.091*t:.081+.016*t):(1.5-j)*(.069+(.032-.025*curl)*t)
 const span=sqrt((r+w+(large?(thumb?.004:.002):.001))**2-off*off)
 const a=thumb?.56+t*(large?.57:1.80):.45+t*(large?length*2.27:[1.24,1.22,1.20,1.18][j])
 // Leave the leather tangent to the shell past the last crease, rather
 // than curling the last bone back into the ball. Keep the pads in contact.
 const tip=large||thumb?0:[.024,.029,.029,.028][j]*(max(0,t-.65)/.35)**2
 const start=thumb?.104:.077
 const extension=start+length*t
 const under=-.038+.041*t*t
 const f=extension+(span*sin(a)+tip-extension)*curl
 const h=under+(r-span*cos(a)-under)*curl-(thumb&&large?.044*curl*(1-curl):0)
 const root=max(0,1-t/.27)**2
 const y=palmY(large)+h-(h+.077)*root
 return thumb?[f+(.081-f)*root,y,palmZ+off]:[off,y,palmZ-(f+(.052-f)*root)]
}

export function sculpt(parts,r,curl,grip,side=1,release=0){
 palm(parts,grip,side,r>.3)
 for(let j=0;j<5;j++){
  const finger=[]
  for(const [t,scale] of sections){
   const radius=[.036,.037,.035,.0315,.047][j]+(grip&&j===4?.039*(1-t)**2:0)
   const w=radius*scale
   // Keep the centreline smooth where the leather rolls over the tip.
   const pad=radius*max(scale,.88)
   const [x,y,z]=grip?gripPoint(j,t,pad,release):ballPoint(j,t,pad,r,curl,r>.3)
   const shade=t===.39||t===.69?.69:t>.95?.91:1
   finger.push([side*x,y,z,w,w,shade])
  }
  parts.tube(finger,[0x382e2d,0x372c29,0x362c2b,0x332a28,0x392d2a][j],hide,12)
 }
}

// One straight leather sleeve, with a shallow winding scored into the
// surface. Its outside radius is also the inner radius of the fist.
export function wrapGrip(parts,line,start,end,rings,steps){
 const {point,quad,count}=parts
 const base=count(),slope=line(1,0)[1]-line(0,0)[1],scale=1/Math.hypot(1,slope)
 for(let i=0;i<=steps;i++){
  const u=i/steps,[,y,z]=line(start+(end-start)*u,0)
  for(let j=0;j<=rings;j++){
   const a=2*PI*j/rings
   point(gripRadius*sin(a),y+gripRadius*cos(a)*scale,z-gripRadius*cos(a)*scale*slope,0x45332e,14,j/rings,u)
   if(i&&j){
    const k=base+(i-1)*(rings+1)+j
    quad(k,k-1,k+rings+1,k+rings)
   }
  }
 }
}

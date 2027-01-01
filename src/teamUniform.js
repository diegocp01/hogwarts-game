// The squad and the player's kit share cloth, leather, gauntlet and hand
// patterns. Build directly in each squad joint's bind frame so all thirteen
// riders still fit in the same draw, including the articulated gloves.
import {kit,bracer} from './quidditchKit.js'
import {gloveSurface,supportGlove,quaffleRadius,snitchRadius} from './ballContact.js'
import {sculpt,wrapGrip,heelX,heelY,heelZ} from './gloves.js'
import {shaft,saddle,lower,upper} from './broom.js'
import {pleating} from './loft.js'

const {sin,cos,PI,sqrt}=Math
const cloth=0,gilt=1,skin=3,ash=5,cape=12,hide=16
const green={robe:0x184739,red:0x265747,wine:0x0c3029,trim:0xb4c5ba}
const woods=[0x724422,0x632f1b,0x86451c,0x995228,0x442012,0xb07736,0x4e2c1b]

function racingBroom(parts){
 const {tube,oval}=parts
 const line=(z,r)=>[0,shaft(z),z,r]
 tube(Array.from({length:27},(_,j)=>line(-3.31+j*.174,.063+.006*cos(j*.37))),0x895836,ash,14)
 wrapGrip(parts,line,-2.04,-.918,16,12)
 for(const z of [-3.284,-3.135,-2.084,-.948,.71]){
  tube([line(z,.071),line(z+.01,.089),line(z+.051,.09),line(z+.065,.071)],kit.brass,gilt,14)
 }
 oval(0,shaft(-3.31),-3.31,.083,.084,.112,kit.brass,gilt,12,6)
 saddle(tube,oval)
 tube([[.72,.07],[.95,.145],[1.29,.173],[1.7,.213],[2.24,.261],[2.69,.214],[3.17,.02]].map(([z,r])=>line(z,r)),0x653416,ash,18,.047)
 // Spread the outer twigs along a spiral. Stagger the tips and sweep
 // the bundle in slightly at the trailing end of the brush.
 for(let j=0;j<38;j++){
  const a=2.39996*j,r=sqrt(.29+.71*j/38),length=3.67-.45*r*r+.132*sin(3*a)
  const twig=[]
  for(let k=0;k<=5;k++){
   const t=k/5,z=.88+(length-.88)*t,d=r*(.115+.263*sin(2.19*t)+.036*t-.191*t**4)
   const b=a+t*.49+.14*sin(k*.83+a)
   twig.push([cos(b)*d,shaft(z)+sin(b)*d*.88,z,.042*(1-.93*t*t)])
  }
  tube(twig,woods[j%woods.length],ash,4)
 }
 for(const [z,r,w] of [[.86,.144,.056],[1.01,.192,.144],[1.25,.241,.036],[1.42,.281,.139],[1.64,.312,.027]]){
  tube([line(z,r*.87),line(z+.012,r),line(z+w,r*1.03),line(z+w+.012,r*.87)],kit.brass,gilt,16,0,true)
 }
}

function leg({tube,oval},s){
 const x=.55*s
 tube([[s*.301,.075,.019,.202],[s*.398,-.222,-.203,.225],[s*.432,-.32,-.28,.209],[s*.453,-.369,-.329,.22],[s*.504,-.604,-.51,.198],[x,-.849,-.635,.174],[x,-.924,-.68,.117]],kit.trousers,cloth,16,.041)
 tube([[x,-.857,-.673,.15],[x,-.976,-.482,.173],[x,-1.057,-.335,.166],[x,-1.104,-.21,.178],[x,-1.194,-.024,.16],[x,-1.257,.139,.134],[x,-1.303,.267,.124],[x,-1.317,.311,.133],[x,-1.345,.38,.12]],kit.hide,hide,16,.018)
 // The leather knee shell wraps the front of the bent knee.
 tube([[x,-.728,-.748,.086,.061],[x,-.804,-.786,.158,.089],[x,-.915,-.76,.189,.116],[x,-1.008,-.671,.148,.091],[x,-1.053,-.598,.079,.062]],0x302421,hide,16)
 for(const [y,z,r] of [[-.951,-.527,.189],[-1.006,-.407,.183],[-1.298,.241,.144]]){
  tube([[x,y,z,r],[x,y-.024,z+.054,r-.002]],0x241c1b,hide,14)
  oval(x+s*r,y-.012,z+.026,.012,.038,.046,kit.brass,gilt,8,4)
 }
 // Heel, instep and layered sole. The bar runs under the arch at z=.164.
 for(const sole of [0,1]){
  const y=sole?-1.475:-1.381
  tube([[x,y,.506,.083,sole?.024:.085],[x,y,.444,.129,sole?.039:.118],[x,y,.313,.144,sole?.039:.132],[x,y,.162,.146,sole?.031:.107],[x,y-.016,-.041,.159,sole?.029:.099],[x,y-.021,-.157,.125,sole?.026:.073],[x,y-.024,-.207,.056,sole?.017:.034]],sole?0x211b1e:0x302524,hide,14)
 }
}

// Cut the tunic upright, then lean it forward to place its shoulder seam
// on the same joint centres as the pitching and banking rig.
function tunic({tube},colors,face){
 const {robe,red,wine,trim}=colors
 const stitch=(path,dye,n=12,pleat=0,id=cloth)=>{
  tube(path.map(([x,y,z,...rest])=>[x,y*cos(.5)+z*sin(.5),z*cos(.5)-y*sin(.5),...rest]),dye,id,n,pleat)
 }
 stitch([[0,.035,0,.516,.346],[0,.27,0,.486,.358],[0,.4,0,.417,.32],[0,.51,0,.41,.32],[0,.555,0,.458,.338],[0,.63,0,.458,.335],[0,.8,0,.457,.302],[0,1.12,0,.506,.314],[0,1.29,0,.552,.291],[0,1.421,0,.58,.248],[0,1.502,0,.483,.213],[0,1.574,0,.246,.171]],robe,28,.045)
 stitch([[0,.397,0,.44,.351],[0,.486,0,.432,.35]],kit.hide,22,0,hide)
 stitch([[0,.438,-.349,.08,.019],[0,.451,-.353,.083,.018],[0,.473,-.349,.078,.017]],kit.brass,10,0,gilt)
 stitch([[0,1.22,-.192,.041,.16],[0,1.462,-.183,.207,.152],[0,1.548,-.14,.206,.119]],wine,16)
 for(const s of [-1,1]){
  const edge=[[0,1.154,-.334,.018],[s*.083,1.244,-.328,.029],[s*.217,1.412,-.261,.049],[s*.288,1.512,-.134,.062],[s*.34,1.531,.05,.04]]
  stitch(edge,trim,8)
  stitch(edge.map(([x,y,z,r])=>[x+s*.053,y-.026,z+.01,r*.69]),red,7)
 }
 for(let j=0;j<3;j++){
  const r=.244-.013*j
  stitch([[0,1.475+j*.042,0,r,.23],[0,1.515+j*.042,0,r+.007,.228]],j===1?trim:wine,18,.019)
 }
 tube([[0,1.285,-.725,.162,.16,.71],[0,1.434,-.787,.149,.15,.82],[0,1.572,-.847,.156,.154,.84],[0,1.684,-.872,.162,.16,.93]],face,skin,20)
 // Lay the embroidered shield along the curve of the ribcage so
 // the inner edge stays above the folds even at a steep viewing angle.
 const shield=(x,y,r)=>{
  const u=x-.271,v=y-1.07
  return [x,y,-.273+.31*u+2*u*u-(.028+u)*v+.358*v*v,r]
 }
 const edge=[[-.09,.099],[-.045,.106],[0,.113],[.045,.106],[.09,.099],[.088,-.021],[.066,-.065],[0,-.112],[-.066,-.065],[-.088,-.021],[-.09,.099]]
 stitch(edge.map(([x,y])=>shield(.271+x,1.07+y,.011)),trim,7)
 stitch([[.248,1.013,.008],[.271,1.065,.018],[.242,1.104,.02],[.226,1.097,.006]].map(v=>shield(...v)),trim,7)
 stitch([[.271,1.062,.01],[.31,1.082,.009],[.306,1.125,.006]].map(v=>shield(...v)),trim,6)
 // Folded hood with a rolled lip above the cape yoke.
 stitch([[0,1.066,.39,.065,.048],[0,1.095,.382,.206,.092],[0,1.216,.361,.351,.137],[0,1.375,.351,.399,.149],[0,1.478,.291,.385,.172],[0,1.519,.248,.346,.162]],wine,24,.063)
 for(let j=0;j<3;j++){
  const rim=[]
  for(let i=0;i<=16;i++){
   const t=i/16*PI,a=sin(t)
   rim.push([.345*cos(t)*(1+.16*a),1.515-.202*a*a-.072*j*a+.024*sin(t*6)*a,.02+(.533-.033*j)*a,.021+.029*a])
  }
  stitch(rim,j===0?red:robe,8,.058)
  if(!j)stitch(rim.map(([x,y,z])=>[x,y+.036,z+.023,.009]),trim,6)
 }
}

function mantle({point,quad,count},{robe,trim}){
 // Extra rows along the turned edges keep the braid narrow without
 // disturbing the shirt UVs, which also drive the squad's wind shader.
 const base=count(),rows=24,cols=30
 for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
  const u=x===0?0:x===cols?1:.019+.962*(x-1)/(cols-2)
  const t=y===rows?1:.984*y/(rows-1),f=2*u-1
  const a=f*(.56+.349*t),fold=17*f+3*t
  const b=1.347-.91*t-.16*f*f+.063*sin(fold)+.021*sin(2*fold+1.7*t)
  const z=-.483+2.889*t
  const dye=x===1||x===cols-1||y===rows-1?trim:robe
  point(a,b,z,dye,cape,u,t,.946+.085*cos(fold))
  if(x&&y){const k=base+x+y*(cols+1);quad(k-cols-2,k-cols-1,k-1,k)}
 }
}

function sleeve({tube},s,{robe,wine,trim}){
 const profile=[[.169,.054],[.145,.126],[.068,.191],[-.064,.224],[-.182,.21],[-.262,.198],[-.378,.203],[-.494,.222],[-.536,.205],[-.622,.232],[-.686,.237],[-.709,.236],[-.726,.219]]
 tube(profile.map(([y,r])=>[0,y,0,r]),robe,cloth,22,.044)
 for(const side of [-1,1]){
  tube(profile.slice(1,-1).map(([y,r],j)=>{
   const z=side*.026+.014*sin(j*.6),angle=Math.atan2(z,s*r)
   const radius=r*(1+.044*pleating(angle,(j+1)/12))
   return [s*(sqrt(radius*radius-z*z)+.001),y,z,.011]
  }),trim,cloth,6)
 }
 for(const [y,r,w,c,t] of [[-.669,.241,.017,trim,9.7],[-.7,.241,.015,trim,10.6],[-.716,.234,.012,wine,11.4]]){
  tube([[0,y,0,r,r,1,t/12],[0,y-w,0,r-.001,r-.001,1,(t+.4)/12]],c,cloth,22,.044,true)
 }
 tube([[0,-.539,0,.173],[0,-.74,0,.161],[0,-upper,0,.158],[0,-upper-.07,0,.115]],wine,cloth,16,.041)
}

function forearm({tube,oval},s,{wine}){
 tube([[0,.111,0,.085],[0,.045,0,.159],[0,-.063,0,.166],[0,-.167,0,.16],[0,-.348,0,.142],[0,-.613,0,.106],[0,-.749,0,.101]],wine,cloth,16,.044)
 // Grade the player's .816-long vambrace to the squad's longer forearm.
 // Keep both straps and buckles, lower only the circumferential resolution.
 const scale=lower/.816
 bracer({
  tube(path,color,id,n,pleat){
   tube(path.map(([x,y,z,r])=>[x,y*scale,z,r]),color,id,Math.min(n,14),pleat)
  },
  oval(x,y,z,w,h,d,col,id){oval(x,y*scale,z,w,h*scale,d,col,id,6,4)}
 },s)
}

// Rotate the same closed glove onto the bat, attaching its heel to the
// wrist and carrying the centre of the leather wrap with the knuckles.
function bat(parts){
 const {tube}=parts
 const c=cos(.4),s=sin(.4)
 const grip=(x,y,z,r,...rest)=>[s*(z-heelZ)+c*(y-heelY),c*(z-heelZ)-s*(y-heelY),x-heelX,r,...rest]
 sculpt({tube:(path,...args)=>tube(path.map(p=>grip(...p)),...args)},quaffleRadius,0,true)
 const line=(z,r)=>grip(z,0,0,r)
 const [dx]=line(0,0)
 wrapGrip({...parts,point:(x,y,z,...a)=>parts.point(x+dx,y,z,...a)},line,-.21,.221,14,9)
 tube([line(.266,.088),line(.231,.095),line(.211,.065),line(-.211,.062),line(-.36,.067),line(-.988,.147),line(-1.216,.152),line(-1.29,.129)],0x764632,ash,14)
 for(const z of [-1.185,-1.119])tube([line(z,.156),line(z+.021,.155)],kit.brass,gilt,14)
}

export function teamUniform(parts,i,face){
 const {bone,tube,oval}=parts,colors=i>=6?green:kit
 bone(i)
 racingBroom(parts)
 oval(0,.104,0,.432,.264,.33,kit.trousers,cloth,16,8)
 tube([[0,.059,.012,.44,.312],[0,.112,.007,.47,.329],[0,.194,-.025,.456,.321],[0,.255,-.086,.43,.305],[0,.317,-.135,.406,.284]],colors.robe,cloth,20,.027)
 for(const s of [-1,1])leg(parts,s)
 bone(i+16)
 tunic(parts,colors,face)
 mantle(parts,colors)
 for(const s of [-1,1]){
  const arm=s<0?2:5
  bone(i+16*arm)
  sleeve(parts,s,colors)
  bone(i+16*(arm+1))
  forearm(parts,s,colors)
  bone(i+16*(arm+2))
  if(s<0)supportGlove(parts)
  else if(i%6>=4)bat(parts)
  else return gloveSurface(parts,i===12?snitchRadius:quaffleRadius)
 }
}

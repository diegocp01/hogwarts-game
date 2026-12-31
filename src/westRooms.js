// The two rooms on the west walk. All dimensions are in the V1 survey grid.
// A shelf, volume, desk and chair are solid independent details in the same
// batched geometry as the walls. +Z is the front of a local piece of joinery.
import {
 PI,tau,half,cos,sin,rnd,seed,place,radial,face,plane,block,beam,disk,
 vertex,quad,turn,profile,finish,WALL,TRIM,CARVE,WOOD,CLAY,BLACK,IRON,BRASS,PAVING,
 GILT,FABRIC,FLAME,PORTRAIT,PORCELAIN,PLASTER
} from './mesh.js'
import {arch,opening,windowAt,bezel,gate} from './detail.js'
import {ratios} from './portraits.js'

const LEATHER=35, FIRE=36, both=[-1,1]

function portrait(x,y,z,w,h,id){
 const rw=Math.min(w,h/ratios[id]),rh=rw*ratios[id],t=Math.min(.29,rw*.083)
 const a=x-rw/2,b=x+rw/2,c=y-rh/2,d=y+rh/2
 const u=id%6/6,v=1-(1+Math.floor(id/6))/6,s=1/6-.0016,q=.0016
 block(x,c-t,z,rw+t*2,rh+t*2,.12,WOOD,.81)
 face([a,c,z+.066],[b,c,z+.066],[b,d,z+.066],[a,d,z+.066],PORTRAIT,1,
  [u+q,v+q,u+s,v+q,u+s,v+s,u+q,v+s])
 for(const k of both){
  for(const [off,dep,width,m] of [[.56,.112,1,GILT],[.3,.157,.26,BRASS],[1.03,.182,.28,GILT]]){
   block(x+k*(rw*.5+t*off),c-t,z+dep,t*width,rh+2*t,.102,m)
   block(x,y+k*(rh*.5+t*off)-t*width/2,z+dep,rw+2.1*t,t*width,.103,m)
  }
  for(const j of both)disk(x+k*(rw+t)*.5,y+j*(rh+t)*.5,z+.25,t*.69,0,GILT,8)
 }
 block(x,c-t*.93,z+.18,rw*.27,.12,.14,BRASS)
}

function eastDoor(w,h){
 opening(0,0,0,8,13.85,.49,w,h,PLASTER,1,false,0,16)
 for(const [u,t,m,d] of [[0,.34,WOOD,.24],[.34,.09,GILT,.34],[.43,.27,CARVE,.33]]){
  arch(0,0,d,8+u*2,13.85+u,t,m,1,false,16,.15)
 }
 for(const k of both){
  turn(k*4.56,0,.31,.25,.25,9.85,WOOD,8)
  for(const y of [.2,.44,9.53])turn(k*4.56,y,.31,.29,.32,.22,BRASS,8)
 }
}

function taper(x,y,z,h,r=.105){
 turn(x,y,z,r,r*.91,h,PORCELAIN,7)
 turn(x,y+h,z,.018,.015,.11,BLACK,5)
 profile(x,y+h+.038,z,[[0,.014],[.156,r*.75],[.255,r*.61],[.465,.003]],FLAME,7)
}
function chandelier(x,y,z,r,height,n){
 place(x,y,z,0,()=>{
  turn(0,.29,0,.046,.046,height-.29,IRON,7)
  profile(0,-.84,0,[[0,.03],[.34,.24],[.73,.12],[.87,.31],[1.06,.33],[1.47,.09],[2,.06]],BRASS,10)
  profile(0,0,0,[[0,r-.09],[.08,r+.06],[.29,r+.06,IRON],[.36,r-.03],[.28,r-.15],[0,r-.09]],BRASS,32)
  radial(n,r,(_,a)=>{
   const arm=Math.round(a*n/tau)
   if(arm%3===0){
    beam([0,.15,0],[0,.12,-r],.096,.118,IRON)
    beam([0,.26,0],[0,height*.74,-r],.05,.05,BRASS)
   }
   profile(0,.27,0,[[0,.081],[.17,.2],[.244,.22],[.273,.09]],BRASS,8)
   taper(0,.54,0,rnd(.58,1.09))
   disk(0,.19,.063,.086,0,GILT,8)
  })
 })
}

// A short gothic leaf and a second, offset relief. Reused on ceiling shields,
// the edge of the round carpet and on the smaller shields on the cased stacks.
function lily(x,y,z,w,mat=GILT){
 const p=(a,b)=>[x+a*w,y+b*w,z]
 for(const s of both){
  face(p(0,-.425),p(.088*s,.24),p(0,.5),null,mat)
  face(p(.022*s,-.1),p(.158*s,.15),p(.37*s,.08),p(.169*s,.032),mat)
  face(p(.061*s,-.133),p(.275*s,-.233),p(.134*s,-.27),null,mat)
 }
 plane(x,y-w*.162,z+.004,w*.39,w*.062,mat)
}
function seal(x,y,z,w){
 const p=(a,b)=>[x+a*w,y+b*w,z]
 face(p(-.5,.55),p(.5,.55),p(.42,-.21),p(-.42,-.21),GILT)
 face(p(-.42,-.21),p(.42,-.21),p(0,-.55),null,GILT)
 for(const s of both){
  face([x,y+.48*w,z+.017],[x+s*.423*w,y+.48*w,z+.017],[x+s*.363*w,y-.18*w,z+.017],[x,y-.46*w,z+.017],FABRIC,+!!(s>0))
 }
 lily(x,y+.07*w,z+.03,w*.85)
}

// The spines have a projecting shoulder. They are open on the invisible back,
// and the two fine foil bands share the flat portion of the leather surface.
function books(width,rows,step,base,z){
 const l=-width/2,r=width*.5
 block(0,base-.14,z-.61,width,rows*step+.23,.12,BLACK,.66)
 for(let j=0;j<=rows;j++){
  const y=base+j*step
  block(0,y-.145,z-.193,width,.14,.92,WOOD,1.18)
  if(j===rows)break
  let u=l+.048
  while(u+.16<r){
   const v=Math.min(r-.02,u+rnd(.173,.39))
   const h=(step-.182)*rnd(.65,.994),a=z+rnd(-.11,.075)
   const tone=rnd(),m=(v-u)*.126,off=Math.max(0,Math.min(r-.035-v,rnd(-.28,.113)))
   const left=u+m,right=v-m
   const p=(x,b,d=0)=>[x+off*b,y+b*h,a+d]
   face(p(left,0),p(right,0),p(right,1),p(left,1),LEATHER,tone,null,[.61,.61,1,1])
   face(p(left,0),p(u,0,-.089),p(u,1,-.089),p(left,1),LEATHER,tone,null,.74)
   face(p(right,0),p(v,0,-.089),p(v,1,-.089),p(right,1),LEATHER,tone,null,.7)
   face(p(left,1),p(right,1),p(right,1,-.48),p(left,1,-.48),PORCELAIN,.66)
   const mtl=rnd()>.36?BRASS:WOOD
   for(const level of [.15,.795]){
    face(p(left,level,.01),p(right,level,.01),p(right,level+.033,.01),p(left,level+.033,.01),mtl,.86)
   }
   if(rnd()>.74)face(p(left+.02,.56,.01),p(right-.02,.56,.01),p(right-.02,.686,.01),p(left+.02,.686,.01),PORCELAIN,.78)
   u=v+off+.019
  }
 }
}
function bookcase(w,rows,step=1.25){
 const top=rows*step+.71
 books(w-.59,rows,step,.59,.74)
 for(const s of both){
  const x=(w-.29)*s*.5
  block(x,0,.49,.29,top,1.04,WOOD)
  block(x,.31,1.02,.128,top-.33,.126,WOOD,1.39)
  for(const h of [.51,top-.38])block(x,h,.98,.39,.139,.36,BRASS)
 }
 block(0,0,.44,w,.5,1.21,WOOD,.8)
 block(0,top-.09,.54,w+.2,.25,1.31,WOOD)
 block(0,top+.16,.54,w+.39,.119,1.48,WOOD,1.24)
 block(0,top+.112,1.185,w+.26,.058,.078,GILT)
}
function folio(x,y,z,a){
 place(x,y,z,a,()=>{
  block(0,0,0,1.93,.083,1.26,LEATHER,.16)
  for(const s of both){
   block(.472*s,.076,0,.89,.119,1.19,PORCELAIN,.88)
   const pt=(u,v,dy=0)=>[s*u,.206+.068*sin(3.99*u)+dy,v]
   for(let k=0;k<6;k++)face(pt(k*.15,-.592),pt(k*.15,.592),pt((k+1)*.15,.592),pt((k+1)*.15,-.592),PORCELAIN,.98)
   for(let k=0;k<10;k++){
    let d=-.41+k*.085
    const end=rnd(.61,.77)
    for(let p=.114;p<end;p+=.12){
     const q=Math.min(end,p+.116)
     face(pt(p,d,.012),pt(p,d+.02,.012),pt(q,d+.02,.012),pt(q,d,.012),k===0?FABRIC:BLACK,.2)
    }
   }
  }
  block(0,.217,.43,.063,.009,.784,FABRIC,.15)
 })
}
function volumes(x,y,z,n){
 for(let j=0;j<n;j++)place(x,y+j*.227,z,rnd(-.34,.39),()=>{
  const m=rnd()
  block(0,.018,0,1.11,.18,.85,PORCELAIN,.79)
  for(const h of [0,.182])block(0,h,0,1.17,.045,.92,LEATHER,m)
  block(0,.025,.428,1.17,.17,.059,LEATHER,m)
 })
}
function quill(x,y,z){
 profile(x,y,z,[[0,.145],[.04,.171],[.213,.17],[.273,.103],[.307,.108,BRASS],[.316,.049]],IRON,8)
 beam([x,y+.25,z],[x+.52,y+1.48,z-.13],.018,.019,PORCELAIN)
 const p=(t,w)=>[x+t*.52+w,y+.25+t*1.23-w*.41,z-.13*t]
 for(const s of both)for(let i=0;i<6;i++){
  let t=i*.115+.28
  face(p(t,0),p(t+.115,0),p(t+.146,.144*s*sin(PI*(i+1)/6)),p(t+.05,.144*s*sin(PI*i/6)),PORCELAIN,1)
 }
}
function writingDesk(){
 for(const s of both){
  block(2.28*s,0,0,.39,.24,2.28,WOOD)
  block(2.28*s,.15,0,.27,1.93,1.51,WOOD)
  for(const k of both)beam([2.28*s,1.35,.41*k],[2.28*s,2.01,1.12*k],.2,.21,WOOD)
 }
 block(0,.44,0,4.55,.29,.21,WOOD,.78)
 block(0,1.94,0,5.4,.31,2.3,WOOD)
 block(0,2.15,0,5.68,.139,2.51,WOOD,1.36)
 folio(-.44,2.29,-.05,rnd(-.15,.15))
 volumes(1.63,2.29,-.48,2)
 quill(-1.64,2.29,-.56)
 profile(-2.14,2.29,.26,[[0,.32],[.09,.31],[.18,.136],[.67,.099],[.8,.23],[.862,.26],[.91,.102]],BRASS,8)
 taper(-2.14,3.2,.26,.89)
 // A low bench gets tucked in below each carrel.
 block(0,1.19,-1.94,3.8,.224,1.05,WOOD)
 for(const x of [-1.5,1.5])block(x,0,-1.94,.29,1.19,.92,WOOD)
}

function coffer(x,z,w,d){
 block(x,19.68,z,w,.18,d,WOOD,.68)
 for(const k of both){
  block(x+w*.459*k,19.57,z,.1,.11,d*.931,GILT)
  block(x,19.57,z+d*.456*k,w*.925,.11,.1,GILT)
 }
 // Painted ceiling panels face down. The heraldic field is divided diagonally.
 const p=(u,v,h=19.547)=>[x+u*w,h,z+v*d]
 for(const k of both){
  face(p(0,.34*k),p(.34*k,0),p(0,-.34*k),null,FABRIC,k<0?.3:.9)
  face(p(0,.34*k),p(.34*k,0),p(.371*k,0),p(0,.371*k),GILT)
  face(p(0,-.34*k),p(.34*k,0),p(.371*k,0),p(0,-.371*k),GILT)
 }
 for(let j=0;j<8;j++){
  const a=j*tau/8,b=a+tau/16
  const pt=(t,r)=>p(sin(t)*r,cos(t)*r,19.528)
  face(pt(a,.244),pt(b,.103),p(0,0,19.528),pt(a-tau/16,.103),GILT)
 }
}
function library(){
 // Seven pairs of deep oak bays. At alternating desks there are leaded
 // windows with high sills. Narrow galleries run above the desks.
 block(0,-.2,0,101,.2,24,PAVING)
 block(0,19.95,0,101,.48,24,WOOD)
 for(const s of both)place(0,0,-11.92*s,s>0?0:PI,()=>{
  block(0,0,0,101,20.36,.22,PLASTER)
  for(let j=-3;j<=3;j++)place(j*13,0,.13,0,()=>{
   if(j%2===0){
    windowAt(0,2.71,.15,5.12,7.54,2,true,2.21,true)
    place(0,0,4.43,0,writingDesk)
   }else{
    place(0,0,2.76,0,()=>bookcase(11.68,7))
    for(const x of [-5.91,5.91])block(x,0,1.37,.33,9.81,2.81,WOOD)
   }
   // A shallow upper tier can be read through the gallery balusters.
   for(const k of both){
    place(4.16*k,11.16,.08,0,()=>bookcase(3.86,5,1.182))
   }
   windowAt(0,11.75,.143,2.79,6.83,1,true,2.26,true)
   for(let l=0;l<13;l++){
    const u=l-6
    profile(u,11.15,5.98,[[0,.098],[.74,.067],[1.06,.162],[1.54,.083],[2.32,.091]],WOOD,5)
   }
   arch(0,0,5.75,11.53,11.04,.42,WOOD,1.32,false,16,.16)
   arch(0,0,5.91,11.64,11.11,.088,GILT,1,false,16,.125)
  })
  for(let i=-4;i<=3;i++)place((i+.5)*13,0,5.81,0,()=>{
   block(0,0,-2.66,1.04,10.72,5.97,WOOD,.77)
   block(0,0,.12,1.34,19.66,.69,WOOD)
   for(const x of [-.42,.42])turn(x,.61,.49,.144,.144,9.38,WOOD,8,1.43)
   for(const [y,w,h,m] of [[0,1.72,.53,WOOD],[.52,1.5,.19,BRASS],[9.42,1.55,.16,BRASS],[9.63,1.72,.49,WOOD],[10.01,2.07,.21,WOOD],[11.13,1.72,.27,WOOD],[13.38,1.49,.25,BRASS],[17.83,1.76,.62,WOOD]]){
    block(0,y,.21,w,h,1.08,m)
   }
   seal(0,7.15,.59,.97)
   profile(0,4.93,.92,[[0,.046],[.326,.19],[.44,.43],[.62,.41],[.69,.13]],BRASS,8)
   beam([0,5.09,.33],[0,5.32,.91],.152,.13,IRON)
   for(const j of [-1,0,1])taper(j*.232,5.51,.95,j?.94:1.37,.086)
   beam([0,15.19,.14],[0,18.94,3.98],.59,.61,WOOD)
   beam([0,15.57,.52],[0,18.92,3.92],.65,.113,GILT)
  })
  block(0,10.44,3.04,100.9,.67,6.08,WOOD)
  for(const y of [10.39,11.07,13.4]){
   block(0,y,6,101,.24,.43,WOOD,1.41)
   block(0,y+.136,6.22,101,.061,.04,GILT)
  }
  for(const x of [-48.18,48.18]){
   place(x,0,1,0,()=>bookcase(3.55,7))
   portrait(x,15,.085,3.46,5.1,x*s<0?1:14)
  }
 })
 for(let i=0;i<8;i++){
  const x=(i-3.5)*13
  block(x,18.86,0,.62,1.12,24,WOOD)
  block(x,18.81,0,.12,.12,23.98,GILT)
 }
 for(let j=-1;j<=1;j++)block(0,19.13,j*6,101,.92,.41,WOOD)
 for(let i=0;i<14;i++)for(let j=0;j<4;j++)coffer((i-6.5)*6.5,(j-1.5)*6,6.33,5.78)
 for(const x of [-26,0,26])chandelier(x,14.32,0,2.22,5.39,9)
 place(50.36,0,0,half,()=>{
  eastDoor(24,20.37)
  for(const k of both)portrait(7.65*k,5.85,.28,4.32,6.61,k<0?5:19)
  seal(0,17.77,.349,2.76)
 })
 place(-50.36,0,0,-half,()=>{
  block(0,0,0,24,20.35,.24,PLASTER)
  windowAt(0,3.71,.17,9.26,14.4,3,true,2.44,true,.193)
  for(const k of both){
   place(8.127*k,0,.21,0,()=>bookcase(4.58,7))
   portrait(k*8.14,14.85,.19,4.12,5.88,k<0?17:12)
  }
  // Terminal lectern with a turned base and its chained folio.
  block(0,0,2.96,4.47,.29,2.32,WOOD)
  for(const k of both)turn(k*1.62,.24,2.96,.41,.272,2.51,WOOD,8)
  block(0,2.67,2.96,4.62,.34,2.51,WOOD,1.23)
  folio(0,3.01,3.13,0)
  for(const k of both)taper(k*1.67,3.01,2.66,1.13)
  for(let i=0;i<23;i++)disk(.57+i*.053,3.1-.0132*i,4.23,.053,.028,BRASS,6)
 })
 // Runner, with narrow woven hems and interleaved gold lozenges.
 block(0,.008,0,100.85,.022,7.5,FABRIC,.81)
 for(const k of both){
  for(const t of [3.59,2.97])block(0,.031,k*t,100.8,.009,.078,GILT,.55)
  for(let j=-28;j<=28;j++){
   let x=j*1.74,z=k*3.285
   face([x-.808,.035,z],[x,.035,z+.22],[x+.808,.035,z],[x,.035,z-.22],BRASS)
  }
 }
 finish('Library · heraldic ceiling, chained folios and upper galleries','chamber')
}


// Upholstery is lofted through rounded cross sections. The back leans away
// from the seat, the two wings roll forward, and the arms have piped welts.
function cushion(x,y,z,w,h,d,r,lean=0,m=FABRIC,g=.21){
 let prev=[]
 for(const [f,scale,light] of [[0,.72,.56],[.081,.94,.78],[.22,.994,.97],[.63,1,1],[.84,.941,.98],[.953,.78,1],[1,.02,.99]]){
  const ring=[]
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const a=half*(i+j/3),u=cos(a),v=sin(a),c=cos(half*(i+.5))>0?1:-1,s=sin(half*(i+.5))>0?1:-1
   const X=x+scale*((w/2-r)*c+r*u),Z=z+scale*((d/2-r)*s+r*v)+lean*f
   const slope=f<.22?-.62:f>.953?1:f>.63?.53:0
   ring.push(vertex([X,y+h*f,Z],[u,slope,v],X,Z,m,g,light))
  }
  if(prev.length)for(let j=0;j<ring.length;j++){
   const k=(j+1)%ring.length
   quad(prev[j],ring[j],ring[k],prev[k])
  }
  prev=ring
 }
}
function settee(count=1){
 const w=2.95*count+.92,zBack=-1.146
 for(const s of both)for(const k of both){
  profile(s*(w/2-.4),0,k*1.34,[[0,.13],[.11,.18],[.31,.11],[.41,.19],[.62,.187]],WOOD,7)
 }
 block(0,.43,0,w-.31,.48,3.24,WOOD,.72)
 block(0,.724,0,w-.21,.27,3.4,FABRIC,.22)
 for(let i=0;i<count;i++){
  const x=(i-(count-1)*.5)*2.92
  cushion(x,.86,.33,2.98,.799,2.88,.41,-.064)
  cushion(x,.78,zBack,3.11,count>1?2.88:3.65,1.16,.49,-.67)
  for(let j=-1;j<=1;j++)for(let k=0;k<2;k++)disk(x+j*.778,2.21+k*.81,zBack+.285-k*.184,.067,0,BRASS,7)
 }
 for(const s of both){
  const x=s*(w/2-.243)
  cushion(x,.54,.19,.86,1.89,3.15,.38,-.067)
  cushion(x,1.42,-.94,.85,count>1?1.98:2.71,1.67,.34,-.55)
  // Rolled end, with the spiral welt on its exposed face.
  for(let i=0;i<18;i++){
   const a=tau*i/18,b=tau*(i+1)/18
   const p=(t,z)=>[x+.454*cos(t),2.24+.41*sin(t),z]
   face(p(a,-.99),p(a,1.62),p(b,1.62),p(b,-.99),FABRIC,.21,null,.88)
  }
  disk(x,2.24,1.625,.43,0,FABRIC,20,.24)
  bezel(x,2.24,1.625,[[.43,0],[.39,.063],[.351,.031]],BRASS,18)
  for(let j=0;j<6;j++)disk(x,.79+j*.173,1.67,.037,0,BRASS,6)
  if(count>1)place(x-s*.914,1.53,.139,-s*.28,()=>cushion(0,0,0,1.22,1.41,.769,.302,-.334,LEATHER,s>0?.513:.91))
 }
}
function blaze(x,y,z,r,h){
 const drift=rnd(-.53,.48),phase=rnd(0,tau)
 let prev=[]
 for(const [t,size] of [[0,.59],[.21,1],[.47,.62],[.72,.37],[.89,.138],[1,.015]]){
  const ring=[]
  for(let i=0;i<7;i++){
   const a=tau*i/7+t
   let u=x+r*size*cos(a)+drift*t+.179*sin(phase+9*t)
   let v=z+r*size*sin(a)+t*.16*cos(phase-7*t)
   ring.push(vertex([u,y+h*t,v],[cos(a),.18,sin(a)],i/7,t,FIRE,.74+.25*sin(phase)))
  }
  if(prev.length)for(let i=0;i<7;i++)quad(prev[i],ring[i],ring[(i+1)%7],prev[(i+1)%7])
  prev=ring
 }
}
function hearth(){
 block(0,0,.131,8.61,18.6,.28,WALL,.68)
 block(0,.02,1.66,9.06,.34,3.4,TRIM)
 block(0,.33,1.39,8.57,.24,2.79,CARVE)
 block(0,.5,.348,6.77,5.68,.12,BLACK)
 for(let i=0;i<11;i++)for(let j=0;j<7;j++){
  block((j-3+i%2*.5)*.947,.58+i*.41,.435,.912,.386,.124,CLAY,rnd(.15,.43))
 }
 opening(0,.531,1.42,6.18,5.9,1.95,8.79,6.59,TRIM,.9,false,.23,18)
 for(const s of both){
  const x=s*3.83
  turn(x,.43,2.34,.33,.33,3.9,CARVE,10)
  for(const h of [.48,.99,3.44,3.79])turn(x,h,2.34,.481,.434,.31,TRIM,10)
  arch(x,4.69,2.411,.91,1.639,.117,CARVE,1,true,12,.139)
  lily(x,5.47,2.49,.72,BRASS)
 }
 for(const [y,w,d,h,m] of [[6.83,9.3,2.69,.36,CARVE],[7.19,9.74,2.87,.34,TRIM],[7.53,9.53,2.79,.19,CARVE]]){
  block(0,y,d/2,w,h,d,m)
 }
 // Sloped chimney breast and the large painting over the mantel.
 face([-4.18,7.71,1.57],[4.18,7.71,1.57],[3.36,17.42,1.11],[-3.36,17.42,1.11],WALL,.83)
 for(const s of both)face([4.18*s,7.71,1.57],[3.36*s,17.42,1.11],[3.36*s,17.42,.14],[4.18*s,7.71,.14],TRIM)
 portrait(0,12.174,1.615,4.96,6.42,13)
 for(const k of both){
  for(let j=0;j<3;j++){
   const x=k*(2.78+j*.471)
   profile(x,7.72,2.19,[[0,.21],[.11,.25],[.23,.131],[.58,.092],[.76,.223],[.81,.116]],BRASS,8)
   taper(x,8.53,2.19,rnd(.569,1.31))
  }
  const a=2.526*k
  turn(a,.53,2.49,.154,.122,1.98,IRON,8)
  profile(a,2.267,2.49,[[0,.27],[.09,.259],[.19,.12],[.297,.27],[.48,.138],[.605,.03]],BRASS,9)
 }
 for(let j=0;j<8;j++)beam([-2.23,rnd(.693,1.37),rnd(.88,2.36)],[2.25,rnd(.71,1.24),rnd(.96,2.27)],.44,.45,WOOD,.38)
 for(let j=0;j<40;j++){
  let x=rnd(-2.38,2.38)
  blaze(x,rnd(.73,1.25),rnd(1.12,2.41),rnd(.144,.487),rnd(.766,3.67)*(1-Math.abs(x)*.175))
 }
 for(let j=0;j<19;j++){
  const x=rnd(-2.16,2.16)
  const r=rnd(.129,.332)
  profile(x,.99,rnd(2.03,2.37),[[0,.082],[.31,r],[.59,.7*r],[rnd(.798,1.42),.009]],FLAME,6)
 }
 for(let j=0;j<25;j++)turn(rnd(-2.35,2.35),rnd(1.66,4.82),rnd(1.54,2.29),.037,.018,.106,FLAME,4)
 for(let j=0;j<3;j++)block(0,.65+j*.316,2.49,5.16,.119,.132,IRON)
 for(let j=-6;j<=6;j++)block(j*.377,.57,2.46,.073,.936,.14,IRON)
}

// A shallow lap blanket folded over one arm, with fringe following the fall.
function throwRug(){
 const at=(u,t,h=0)=>{
  const a=t*1.71
  return [u+.038*sin(a*4.8+u),2.676-2.11*(1-cos(a))+.06*cos(u*8.1)*sin(a)+h,1.09+1.06*sin(a)+.043*cos(u*14.7)]
 }
 for(let i=0;i<22;i++){
  const u=-.6+i*.054,v=u+.054
  for(let j=0;j<19;j++){
   const t=j/19,b=(j+1)/19
   const gilt=j===2||j===15||j===17||i===1||i===20
   face(at(u,t),at(v,t),at(v,b),at(u,b),gilt?BRASS:LEATHER,gilt?.82:.741)
  }
  const p=at(u,1)
  beam(p,[p[0]+.025,p[1]-.24,p[2]-.05],.027,.024,PORCELAIN,.69)
 }
}
function carpet(){
 const y=.069
 turn(0,.015,0,8.51,8.51,.049,FABRIC,72,.18)
 const p=(a,r,h=y)=>[sin(a)*r,h,cos(a)*r]
 for(let j=0;j<96;j++){
  const a=tau*j/96,b=tau*(j+1)/96
  for(const [r,w,m] of [[8.49,.117,BRASS],[8.31,.106,GILT],[8.17,.943,LEATHER],[7.186,.156,GILT],[6.94,.049,BRASS],[4.96,.139,BRASS],[4.68,.117,GILT],[3.47,.114,GILT]]){
   face(p(a,r),p(b,r),p(b,r-w),p(a,r-w),m,m===LEATHER?.371:.86)
  }
  face(p(a,8.55),p(b,8.55),p(b-.017,8.784),p(a+.006,8.784),PORCELAIN,.64)
 }
 for(let j=0;j<48;j++){
  const t=tau/48,a=j*t
  for(const [r,m] of [[7.7,GILT],[4.06,BRASS]]){
   const h=y+.007
   face(p(a,r+.399,h),p(a+.454*t,r,h),p(a,r-.395,h),p(a-.454*t,r,h),m)
  }
  if(j%2===0){
   face(p(a,5.17),p(a+.64*t,5.82),p(a,6.76),p(a-.64*t,5.82),LEATHER,.978)
   face(p(a,5.64,y+.009),p(a+.3*t,5.81,y+.009),p(a,6.21,y+.009),p(a-.3*t,5.81,y+.009),GILT)
  }
 }
 for(let j=0;j<16;j++){
  const a=tau*j/16,b=a+tau/32,c=a+tau/16
  face([0,y,0],p(a,1.82),p(b,3.15),p(c,1.82),j%2?BRASS:LEATHER,j%2?.81:.746)
 }
}
function spiral(){
 const n=18,arc=1.6/n,r=9.43
 const at=(a,d,y)=>[d*sin(a),y,-d*cos(a)]
 for(let j=0;j<n;j++){
  const a=-.86+j*arc,b=a+arc,y=(j+1)*.526
  const p=(r,t)=>at(t,r,y)
  face(p(r,a),p(13.63,a),p(13.63,b),p(r,b),WOOD,1.21)
  face(p(r,a),p(13.63,a),at(a,13.63,y-.54),at(a,r,y-.54),WOOD,.85)
  face(p(r,a),p(r,b),at(b,r,y-1.07),at(a,r,y-1.62),WOOD)
  face(at(a,r,y-1.64),at(b,r,y-1.11),at(b,13.63,y-1.11),at(a,13.63,y-1.64),WOOD,.779)
  beam(p(r,a),p(13.5,a),.111,.067,BRASS)
  const [x,,z]=at(a,r+.21,y)
  profile(x,y,z,[[0,.184],[.26,.18],[.34,.094],[1.1,.159],[1.87,.075],[2.392,.113]],WOOD,7)
  beam(at(a,r+.21,y+2.39),at(b,r+.21,y+2.935),.266,.3,WOOD)
  beam(at(a,r+.21,y+2.57),at(b,r+.21,y+3.115),.141,.065,GILT)
 }
 // The final flight sits on a bracketed landing outside the dormitory door.
 const y=n*.526
 for(let j=0;j<6;j++){
  const a=.74+j*.077,b=a+.077
  const p=(t,r)=>at(t,r,y)
  face(p(a,r),p(a,13.97),p(b,13.97),p(b,r),WOOD,1.1)
  face(p(a,r),p(b,r),at(b,r,y-.58),at(a,r,y-.58),WOOD)
  face(at(a,r,y-.58),at(a,13.97,y-.58),at(b,13.97,y-.58),at(b,r,y-.58),WOOD,.78)
  beam(p(a,r+.21),at(a,r+.21,y+2.91),.164,.17,WOOD)
  beam(at(a,r+.21,y+2.91),at(b,r+.21,y+2.91),.28,.321,WOOD)
  if(j%3===0)beam(at(a,9.61,y-.54),at(a,13.56,5.739),.29,.29,WOOD)
 }
 const end=1.202
 face(at(end,r,y),at(end,13.95,y),at(end,13.95,y-.58),at(end,r,y-.58),WOOD)
 beam(at(end,r+.21,y+2.91),at(end,13.6,y+2.91),.25,.25,WOOD)
 for(const d of [9.64,10.65,11.67,12.7])beam(at(end,d,y),at(end,d,y+2.91),.17,.17,WOOD)
}
function chess(){
 turn(0,.04,0,.46,.29,1.52,WOOD,12)
 for(const k of both)for(const s of both)beam([.19*s,.76,.19*k],[s,.102,k],.21,.19,WOOD)
 turn(0,1.42,0,1.85,1.91,.23,WOOD,28)
 turn(0,1.651,0,1.92,1.92,.061,BRASS,28)
 turn(0,1.712,0,1.92,1.93,.112,WOOD,28)
 block(0,1.825,0,2.49,.104,2.49,WOOD)
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)block((i-3.5)*.289,1.93,(j-3.5)*.289,.29,.019,.29,(i+j)%2?PORCELAIN:BLACK)
 for(const k of both)for(const [i,j,h] of [[-3,3,.42],[0,3,.57],[1,3,.51],[2,1,.326],[-1,0,.326],[3,2,.28],[-2,1,.32],[0,-1,.279]]){
  profile((i-.5)*k*.29,1.949,(j+.5)*k*.29,[[0,.119],[h*.22,.09],[h*.61,.05],[h*.68,.105],[h*.78,.072],[h*.85,.083],[h,.012]],k===1?PORCELAIN:IRON,7)
 }
}

function commonRoom(){
 const count=10,angle=tau/count,apothem=13.59,w=2*apothem*Math.tan(angle/2)
 turn(0,-.27,0,14.37,14.37,.27,WOOD,40)
 turn(0,18.23,0,14.41,14.41,.37,WOOD,40,.75)
 for(let i=0;i<count;i++){
  const a=i*angle-half
  place(sin(a)*apothem,0,-cos(a)*apothem,a,()=>{
   if(i===5){
    eastDoor(w+.06,18.62)
    seal(0,16.76,.273,1.32)
   }else{
    block(0,0,-.13,w+.12,18.51,.29,PLASTER)
    if(i===0)hearth()
    else{
     block(0,.06,.16,w,3.01,.31,WOOD,.8)
     for(let j=-3;j<=3;j++)block(j*1.162,.07,.33,.19,2.92,.133,WOOD,1.36)
     for(let y of [.17,2.94,16.51])block(0,y,.213,w,.197,.47,WOOD,1.31)
     if(i===2||i===8||i===6){
      windowAt(0,i===2?6.32:3.79,.091,4.48,i===2?8.99:11.71,2,true,2.27,true)
     }else if(i===4){
      gate(0,9.47,.092,3.85,6.22,1)
     }else if(i===3){
      portrait(0,12.12,.196,4.92,6.12,19)
     }else{
      // Dense scarlet wall hangings, scattered with tiny woven gold lilies.
      plane(0,3.13,.158,w-.11,13.19,FABRIC,.31)
      for(let j=-3;j<=3;j++)for(let k=0;k<10;k++)lily(j*1.074+(k%2?.212:0),3.71+1.29*k,.189,.316,BRASS)
      for(let s of both)for(let x of [3.66,3.86])plane(x*s,3.17,.214,.067,13.12,BRASS)
      if(i===7){
       place(0,0,.29,0,()=>bookcase(6.04,5))
       portrait(0,11.95,.29,5.12,6.44,15)
      }else{
       portrait(0,10.62,.31,4.349,5.43,i===1?8:16)
       for(let k of both){
        portrait(k*2.149,5.497,.298,2.354,2.721,i===1?21+k:31+k)
        portrait(k*2.195,14.745,.331,1.26,1.713,i===1?2+k:34+k)
       }
      }
     }
    }
   }
   const edge=w*.498
   block(edge,0,.15,.39,18.58,.47,WOOD)
   for(let h of [.38,3.16,16.39])block(edge,h,.17,.468,.18,.62,BRASS)
   block(0,16.77,.166,w+.18,.49,.58,WOOD)
   block(0,17.27,.24,w+.24,.084,.672,GILT)
   beam([0,14.73,.11],[0,17.568,4.23],.41,.43,WOOD)
   beam([0,17.7,.09],[0,17.7,apothem],.47,.53,WOOD)
   beam([0,17.4,.34],[0,17.4,apothem],.097,.097,GILT)
  })
 }
 spiral()
 carpet()
 place(-4.76,.09,7.266,PI+.078,()=>{
  settee(2)
  place(3.064,0,-.031,0,throwRug)
 })
 place(-3.62,.09,-5.59,.337,()=>settee())
 place(2.44,.078,5.29,2.33,()=>settee())
 place(3.49,.07,-6.11,.986,()=>settee())
 place(-1.68,.05,3.03,.23,chess)
 place(7.68,0,7.48,2.17,writingDesk)
 place(-7.72,.092,-5.24,.34,()=>{
  turn(0,0,0,.466,.31,1.337,WOOD,10)
  turn(0,1.235,0,1.07,1.14,.18,WOOD,18)
  volumes(0,1.421,0,4)
 })
 for(let j=0;j<3;j++)volumes(6.15+j*1.49,j?.012:.064,-4.76-rnd(.1,.621),j+1)
 chandelier(0,13.076,0,3.51,4.64,15)
 finish('Gryffindor common room · hearth, curled stair and chess table','chamber')
}

export function westRooms(){
 seed(70072)
 place(731.5,34.54,730,0,library)
 seed(17049)
 place(640,69.08,747,0,commonRoom)
}

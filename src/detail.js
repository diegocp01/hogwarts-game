import {lightFromPane} from './lanterns.js'
import {
  PI,tau,half,sin,cos,rnd,place,radial,face,plane,block,beam,turn,profile,ridge,spire,disk,
  WALL,TRIM,SLATE,COPPER,WOOD,IRON,BRASS,BLACK,PANE,CARVE,VITRAIL
} from './mesh.js'

// Two-centre pointed arches, or semi-circular Norman ones.
function archPoints(w,h,rise,n,gothic){
 const p=[[-w/2,0]],b=h-rise
 const alpha=gothic?PI/3:half,cc=cos(alpha)
 for(let i=0;i<=n;i++){
  let t=alpha*Math.min(i,n-i)*2/n
  p.push([(i<n/2?-1:1)*.5*w*(cos(t)-cc)/(1-cc),b+rise*sin(t)/sin(alpha)])
 }
 p.push([w/2,0])
 return p
}
function band(x,y,z,inner,outer,m,g,depth=0,vary=false){
 const p=(a,i,d)=>[x+a[i][0],y+a[i][1],z+d]
 for(let i=1;i<outer.length;i++){
  const a=p(inner,i-1,0),b=p(inner,i,0)
  // One wedge per curved segment. A negative arc coordinate distinguishes
  // the radiating joints of the voussoirs from the horizontal jamb courses.
  const wedge=(m===TRIM||m===CARVE)&&i>1&&i<outer.length-1?[-i, -i-1, -i-1, -i]:0
  face(a,b,p(outer,i,depth),p(outer,i-1,depth),m,vary?g*rnd(.88,1.08):g,null,1,wedge)
 }
}
export function arch(x,y,z,w,h,t,m=TRIM,g=1,gothic=true,n=10,depth=0){
 const rise=Math.min(h*.9,w*(gothic?.84:.5))
 band(x,y,z,archPoints(w,h,rise,n,gothic),archPoints(w+2*t,h+t,rise+t,n,gothic),m,g,depth)
}
export function opening(x,y,z,w,h,d,span,top,m=WALL,g=1,gothic=true,trim=.9,n=16){
 const rise=Math.min(h*.94,w*(gothic?.84:.5))
 const a=archPoints(w,h,rise,n,gothic)
 const at=(i,s)=>[x+a[i][0],y+a[i][1],z+s*d/2]
 for(let i=1;i<a.length;i++){
  face(at(i-1,-1),at(i-1,1),at(i,1),at(i,-1),m,g*.72)
  if(i>1&&i<a.length-1)for(const s of [-1,1]){
   let l=at(i-1,s),r=at(i,s)
   face(l,r,[r[0],y+top,r[2]],[l[0],y+top,l[2]],m,g)
  }
 }
 const margin=(span-w)/2
 if(margin>0)for(const s of [-1,1])block(x+s*(w+margin)/2,y,z,margin,top,d,m,g)
 if(trim>0)for(const s of [-1,1]){
  band(x,y,z+s*(d/2+.055),a,archPoints(w+2*trim,h+trim,rise+trim,n,gothic),TRIM,.95,s*.24,true)
 }
}
export function windowAt(x,y,z,w,h,bars=0,gothic=true,light=-1,ornate=false,hood=0){
 const n=hood||w>9?16:w>4?10:6,t=Math.min(w*.14,1.1),rise=Math.min(h*.8,w*(gothic?.82:.49))
 let inner=archPoints(w,h,rise,n,gothic), outer=archPoints(w+t*2,h+t,rise+t,n,gothic)
 const mat=light===-2?BLACK:light>=2?VITRAIL:PANE,seed=light<0?rnd():light
 if(mat===PANE)lightFromPane(x,y,z,w,h,seed)
 const p=i=>[inner[i][0]+x,inner[i][1]+y,z+.042]
 const j=n+2
 for(let i=0;i<=n/2;i++)face(p(i),p(j-i),p(j-i-1),i===n/2?null:p(i+1),mat,seed)
 band(x,y,z+.04,inner,outer,TRIM,.68,t*.72)
 if(w>3.3){
  const rim=archPoints(w+t*2.8,h+t*1.5,rise+t*1.5,n,gothic)
  band(x,y,z+.04+t*.72,outer,rim,CARVE,1.06,-t*.71)
  if(hood){
   // The hood mould returns onto the wall. All rings share a spring line
   // and matching vertices, so the bevel never cuts across the inner frame.
   const course=r=>archPoints(w+t*2.8+2*r,h+t*1.5+r,rise+t*1.5+r,n,gothic)
   const lip=course(hood*.62),seat=course(hood)
   band(x,y,z+.04+t*.01,rim,lip,TRIM,.96,.28)
   band(x,y,z+.32+t*.01,lip,seat,CARVE,.94,-z-.33-t*.01)
  }
  block(x,y-t*.72,z+t*.55,w+t*3.4,t*.79,t*1.65,TRIM)
 }else plane(x,y-t*.75,z+.1,w+t*2,t*.8,TRIM,1.24)
 if(bars>0){
  const pitch=w/(bars+1),b=h-rise,tt=Math.min(.58,pitch*.115)
  for(let i=1;i<=bars;i++){
   let pos=x-w*.5+pitch*i
   if(ornate||w>8)block(pos,y,z+t*.24,tt,b+(hood?.05*tt:.2),t*.53,CARVE,.96)
   else plane(pos,y,z+.085,tt,b,CARVE)
  }
  if(hood){
   // Spring the small lancets from the mullions. A second arch rises
   // from their outer crowns, carrying one quatrefoil or a group of three.
   const clear=pitch-tt,point=.84*clear,spring=y+b,depth=z+t*.43
   const lancet=archPoints(clear,point,point,10,true).slice(1,-1)
   const edge=archPoints(pitch,point+tt*.5,point+tt*.5,10,true).slice(1,-1)
   for(let i=0;i<=bars;i++)band(x-w/2+pitch*(i+.5),spring-.02,depth,lancet,edge,CARVE,1,.048)
   const start=point-tt*.16
   arch(x,spring+start,depth+.03,pitch*bars-tt,rise*.88-start,tt*.79,CARVE,1,true,16,.062)
   const base=spring+point+tt*.09
   function rose(cx,cy,r){
    bezel(cx,cy,depth,[[r,-.04],[.946*r,.029],[.807*r,.05],[.74*r,-.041]],CARVE,24)
    // Radial outline of four intersecting circles. Sampling the cusp
    // exactly makes each of the four leaves meet the next in one piece.
    const foil=radius=>Array.from({length:41},(_,i)=>{
     const u=cos(i*tau/40),v=sin(i*tau/40)
     const proj=.372*Math.max(Math.abs(u),Math.abs(v))
     const d=r*(proj+Math.sqrt(radius*radius-.372*.372+proj*proj))
     return [u*d,v*d]
    })
    band(cx,cy,depth-.024,foil(.27),foil(.419),CARVE,.98,.046)
   }
   if(bars===2)rose(x,base+.18*w,.18*w)
   else{
    const r=.126*w,R=.163*w
    for(const side of [-1,1])rose(x+pitch*side,base+r,r)
    rose(x,base+r+Math.sqrt((R+r-tt*.16)**2-pitch**2),R)
   }
  }else if(ornate||w>=3.5){
   for(let i=0;i<=bars;i++)arch(x-w/2+pitch*(i+.5),y+b-.75*pitch,z+.16,pitch-tt,1.19*pitch,tt*.79,CARVE,1,true,6,.04)
   const count=bars>2?2:1
   for(let i=0;i<count;i++){
    let r=Math.min(rise*.21,w/(count*5.4)),cx=x+(i-(count-1)*.5)*r*2.24,cy=y+h-rise*(count===1?.48:.53)
    disk(cx,cy,z+.18,r,r*.79,CARVE,12)
    if(ornate)for(let k=0;k<4;k++)disk(cx+cos(k*half)*r*.435,cy+sin(k*half)*r*.435,z+.19,r*.356,r*.248,TRIM,8)
   }
   if(bars>=2)arch(x,y+b-w*.2,z+.19,w*.55,rise*.94,tt,CARVE,1,true,10)
  }
  for(let yy=5.5;yy<b;yy+=5.5)plane(x,y+yy,z+.12,w,yy%11===0?tt*.91:.12,yy%11===0?TRIM:IRON)
 }
}
export function slit(x,y,z,w=1.5,h=4,lit=-1){
 const t=Math.min(.36,w*.21)
 plane(x,y-.12,z+.018,w+t*1.8,h+t*1.8,TRIM,.67)
 const tone=lit<0?rnd():lit
 plane(x,y,z+.047,w,h,PANE,tone)
 lightFromPane(x,y,z,w,h,tone)
 if(w>=1.7&&h>=3.4){
  for(let s of [-1,1]){
   const a=x+w*.5*s,b=x+(w*.5+t*.91)*s
   face([a,y,z+.054],[b,y-.18,z+.25],[b,y+h+.16,z+.25],[a,y+h,z+.054],TRIM,.68)
  }
  block(x,y+h,z+.13,w+t*2.21,t*.81,.51,TRIM,1.08)
  block(x,y-t*.75,z+.14,w+t*2.4,t*.76,.71,CARVE)
 }else{
  plane(x,y+h,z+.08,w+t*2.4,t*.91,CARVE,1.13)
  plane(x,y-t*.72,z+.14,w+t*2.4,t*.77,CARVE,1.06)
 }
 if(w>=1.7)plane(x,y,z+.09,.145,h,TRIM)
}
export function gate(x,y,z,w,h,layers=3,round=false){
 const t=Math.min(w*.075,1.4),grand=w>=9
 const rise=Math.min(h*.8,w*(round?.49:.82)),b=h-rise
 windowAt(x,y,z,w,h,0,!round,-2)
 for(let i=0;i<layers;i++){
  const a=(i+.7)*t
  arch(x,y,z+.15+i*.27,w+a*2,h+a,t*.71,CARVE,i%2?.73:1.11,!round,16,.15)
  for(let k of [-1,1]){
   const u=x+k*(w/2+a+t*.38),v=z+i*.24+.16
   turn(u,y,v,t*.42,t*.42,b,TRIM,8)
   if(!grand)continue
   for(const [offset,H,r,R] of [[0,.62,.78,.78],[.62,.24,.78,.54],[.87,.09,.55,.55],[b-1,.28,.43,.68],[b-.72,.24,.69,.62],[b-.48,.41,.74,.74]]){
    turn(u,y+offset,v,t*r,t*R,H,CARVE,8,.95,false)
   }
  }
  if(grand){
   const height=Math.min((h+a)*.9,(w+a*2)*(round?.5:.84))
   const inner=archPoints(w+a*2,h+a,height,24,!round)
   const outer=archPoints(w+a*2+t*1.42,h+a+t*.71,height+t*.71,24,!round)
   const at=(p,d)=>[x+p[0],y+p[1],z+.15+i*.27+d]
   for(let j=2;j<26;j++){
    if(i%2===0)beam(at(inner[j-1],.026),at(inner[j],.026),.17,.18,TRIM)
    if(j%2===1)face(at(inner[j-1],.011),at(inner[j],.011),at(outer[j],.16),at(outer[j-1],.16),CARVE,i%2?.85:1.02)
   }
  }
 }
 // Saw each board to the intrados. The vertical seams and meeting stiles
 // continue up to the ridge on the pointed doors and around the arched ones.
 const crown=u=>{
  const c=Math.min(1,Math.abs(u)*2/w),q=round?c:.5+.5*c
  return y+b+rise*Math.sqrt(1-q*q)/(round?1:Math.sqrt(.75))
 }
 const d=w/12
 for(let i=-6;i<6;i++){
  const a=i*d+d*.012,e=a+d*.976,tone=rnd(.61,.82)
  const plank=(l,r,v,g)=>face([x+l,y,z+v],[x+r,y,z+v],[x+r,crown(r),z+v],[x+l,crown(l),z+v],WOOD,g)
  plank(a,e,.07,tone)
  if(grand){
   plank(a+.044,e-.044,.089,tone*1.04)
   const r=x+a+.057
   beam([r,y,z+.088],[r,crown(a+.057),z+.088],.056,.06,WOOD,tone*1.22)
  }
 }
 const s=Math.min(1,w/13)
 for(let k of [-1,1]){
  const X=x+k*.069*w,Y=y+Math.min(3.87,b*.48)
  for(let j of [.13,.53,.93]){
   const y0=y+b*j
   block(x+k*w*.295,y0-s*.19,z+.16,w*.39,.38*s,.128,IRON)
   if(!grand)continue
   turn(x+k*w*.468,y0-.54,z+.256,.18,.18,1.08,IRON,10)
   for(let l=0;l<5;l++)disk(x+k*w*(.142+l*.071),y0,z+.236,.074,0,BRASS,8,.74)
   for(let sign of [-1,1]){
    const uv=(u,v)=>[x+k*w*u,y0+s*v*sign,z+.21]
    let last=uv(.397,0)
    for(const [u,v] of [[.329,.27],[.288,.72],[.262,1.03],[.227,1.14],[.197,.99],[.194,.75],[.213,.64]]){
     const p=uv(u,v)
     beam(last,p,.13,.128,IRON,1.13);last=p
    }
    disk(...last,.139,0,IRON,9)
    face(uv(.155,0),uv(.106,.391),uv(.055,0),null,IRON)
   }
  }
  if(grand){
   block(x+k*.136,y,z+.15,.192,h-.42,.14,WOOD,.64)
   arch(x,y,z+.17,w-.52,h-.3,.26,WOOD,.91,!round,24,.07)
   for(let i=0;i<3;i++){
    const a=h*(.63+i*.119),span=Math.max(0,1.85*(1-a/h))
    block(x+k*w*span*.31,y+a,z+.135,w*span*.52,.21,.086,WOOD,1.27)
   }
   disk(X,Y+.42,z+.176,.369,0,IRON,8)
   disk(X,Y+.42,z+.19,.273,.126,BRASS,12,.8)
   block(X,Y+.26,z+.288,.186,.326,.31,BRASS)
   bezel(X,Y,z+.401,[[.49,-.066],[.51,0],[.457,.08],[.36,.078],[.312,0],[.359,-.07],[.49,-.066]],BRASS,22)
  }else disk(X,Y,z+.239,w*.034,w*.021,BRASS,12)
 }
}
export function finial(x,y,z,h=7,r=.51,m=COPPER){
 const n=h>=12?10:6
 turn(x,y,z,1.46*r,r,h*.34,m,n)
 turn(x,y+h*.34,z,r*1.55,r*.21,h*.6,m,n)
 turn(x,y+h*.92,z,r*.55,0,h*.08,m,n)
 if(h>7){
  for(const [f,a] of [[.2,2.12],[.44,1.48],[.7,1.05]]){
   turn(x,y+f*h,z,r*a*.64,r*a,r*.94,m,n);turn(x,y+f*h+r*.94,z,r*a,r*a*.48,r*.87,m,n)
  }
 }
}
export function pinnacle(x,y,z,h=12,w=2,m=TRIM){
 block(x,y,z,w,h*.37,w,m)
 block(x,y+h*.31,z,w*1.34,h*.05,w*1.34,CARVE)
 spire(x,y+h*.37,z,w*1.27,w*1.27,h*.53,m)
 turn(x,y+h*.9,z,w*.19,0,h*.13,m,5)
}
export function buttress(x,y,z,w,d,h,stages=3,pin=0){
 const rise=h/stages
 for(let i=0;i<stages;i++){
  const span=d*(1-i*.18),width=w*(1-i*.08),yy=y+rise*i
  block(x,yy,z+span*.5,width,rise,span,WALL,.99)
  block(x,yy+rise-.85,z+span*.5,width+.62,.85,span+.8,CARVE)
  for(let k of [-1,1]){
   const a=x+k*width*.5
   face([a,yy+rise,z+span],[a,yy+rise+1.35,z],[a,yy+rise,z],null,TRIM)
  }
  face([x-width*.5,yy+rise,z+span],[x+width*.5,yy+rise,z+span],[x+width*.5,yy+rise+1.35,z],[x-width*.5,yy+rise+1.35,z],TRIM)
 }
 if(pin)pinnacle(x,y+h+.1,z+d*.25,pin,w*.71)
}
export function battlement(w,z,y,n=Math.round(w/5),d=1.8,h=2.3){
 block(0,y,z,w,1.92,d,TRIM)
 block(0,y+1.78,z,w,.34,d+.37,CARVE)
 for(let i=0;i<n;i++){
  let x=w*((i+.5)/n-.5),s=w*.57/n
  block(x,y+2,z,s,h,d,TRIM);block(x,y+h+1.93,z,s+.34,.37,d+.35,CARVE)
 }
}
export function dormer(x,y,z,w=3.6,h=6,d=5){
 block(x,y,z-d/2,w,h*.56,d,TRIM)
 place(x,y+h*.55,z-d/2,half,()=>ridge(0,0,0,d+.25,w+.65,h*.45))
 // The gable plane and stone hood over each roof light.
 face([x-w/2,y+h*.55,z+.14],[x+w/2,y+h*.55,z+.14],[x,y+h,z+.14],null,TRIM)
 slit(x,y+.24,z+.12,w*.49,h*.53)
 for(let i of [-1,1])beam([x+i*w*.56,y+h*.54,z+.22],[x,y+h*1.03,z+.22],.38,.41,CARVE)
}
export function chimney(x,y,z,h=14,w=3){
 block(x,y,z,w,h,w,WALL,.86)
 block(x,y+h-1.8,z,w+1.2,.76,w+1.2,TRIM)
 block(x,y+h-.52,z,w+.48,.67,w+.48,CARVE)
 block(x,y+h,z,w*.73,.66,w*.73,BLACK)
}
export function ring(x,y,z,r,h=1,n=32,m=TRIM,g=1){
 turn(x,y,z,r,r,h,m,n,g)
}
export function corbels(x,y,z,r,h,gap=3,n=0,hollow=false){
 n=n||Math.ceil(tau*r/gap)
 place(x,y,z,0,()=>{
  turn(0,0,0,r,r+.63*h,h,WALL,n,.52,!hollow)
  radial(n,r,()=>{
   let w=r*tau/n*.54
   block(0,h*.55,h*.34,w,h*.52,h*.75,TRIM)
   face([-w/2,0,.13],[w/2,0,.13],[w/2,h*.62,h*.72],[-w/2,h*.62,h*.72],TRIM)
  })
  turn(0,h,0,r+h*.78,r+h*.78,.72,TRIM,n,1,!hollow)
 })
}
export function turret(x,y,z,r,body,roof,options={}){
 const {levels=2,flared=true,n=r>11?40:r>5?24:14,top=0,base=true,windowCount=Math.max(3,Math.round(r*.86)),tip=r*.89,lip=.86}=options
 place(x,y,z,0,()=>{
  let t=body-top,extension=flared?r*.127:0,R=r+extension
  turn(0,0,0,r,r,t,WALL,n)
  if(base)profile(0,0,0,[[0,r*1.15],[body*.2,r*1.08],[body*.2+1.4,r]],TRIM,n)
  let band=flared?r*.18:1.2
  if(flared)corbels(0,t-band,0,r,band,Math.min(2.7,r*.43))
  if(top){
   turn(0,t,0,R,R,top,WALL,n)
   radial(Math.max(4,Math.round(R*.85)),R-.014,()=>slit(0,t+top*.25,.03,Math.min(1.55,r*.23),top*.41))
  }
  for(let row=0;row<levels;row++){
   let yy=(row+.62)*t/(levels+.34)
   radial(windowCount,r,()=>slit(0,yy,0,Math.min(2,r*.32),Math.min(4.8,r*.78,t/(levels+1)*.53)))
  }
  ring(0,body-.78,0,R+lip*.67,.82,n)
  if(roof){
   turn(0,body,0,R+lip,.14,roof,SLATE,n)
   finial(0,body+roof-.1,0,tip,Math.max(.19,r*.061))
  }
 })
}
export function roundWindows(r,y,n,w,h,bars=0,gothic=false,offset=0){
 radial(n,r,()=>windowAt(0,y,0,w,h,bars,gothic),offset)
}
export function facades(w,d,fn){
 for(let i=0;i<4;i++){
  let l=i%2?d:w,b=(i%2?w:d)/2
  place(-sin(i*half)*b,0,cos(i*half)*b,i*half,()=>fn(l,i))
 }
}
export function rows(width,height,nx,ny,base=3,ww=4,hh=8,bars=1,got=true){
 let pitch=width/nx
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  let xx=(i-(nx-1)/2)*pitch,yy=base+j*height/ny
  windowAt(xx,yy,0,ww,hh,bars,got)
 }
}
export function cloister(length,y,z,n,h=13,d=6,roof=true){
 const p=length/n
 for(let i=0;i<n;i++){
  let x=(i+.5)*p-length*.5
  opening(x,y,z,p*.79,h-1.6,d,p,h,TRIM,.95,true,.58,10)
  if(i>0){
   for(let s of [-1,1]){
    let u=x-p*.5
    block(u,y,z+s*d*.5,1.68,h-2.3,1.18,TRIM)
    block(u,y+.1,z+s*d*.5,2.16,1.27,1.54,CARVE)
    block(u,y+h-2.6,z+s*d*.5,1.85,.84,1.4,CARVE)
    if(i%2===1)pinnacle(u,y+h,z+s*d*.5,6.2,1.25)
   }
  }
 }
 block(0,y+h,z,length,.85,d+.8,CARVE)
 if(roof)ridge(0,y+h+.84,z,length+.1,d+.63,d*.45)
}

// Turn a cross section around the normal to a wall. Used for the glazed
// astronomical clock, pendulum and the recessed opening above the observatory.
export function bezel(x,y,z,points,m=TRIM,segments=56){
 const at=(a,[r,d])=>[x+r*cos(a),y+r*sin(a),z+d]
 for(let i=0;i<segments;i++){
  const a=tau*i/segments,b=tau*(i+1)/segments
  for(let k=1;k<points.length;k++){
   const p=points[k-1],q=points[k]
   face(at(a,p),at(b,p),at(b,q),at(a,q),q[2]??m,q[3]??1)
  }
 }
}

import {pool,embers} from './lanterns.js'
import {PI,half,sin,cos,place,segment,block,face,beam,turn,profile,finish,WALL,TRIM,CARVE,PAVING,IRON,BRASS} from './mesh.js'
import {arch,opening} from './detail.js'
import {baseX,baseZ,bearing,foot} from './survey.js'

export function flambeau(x,y,z,h=4.2,r=1.1){
 place(x,y,z,0,()=>{
  profile(0,0,0,[[0,r*.82],[.095,r*.82],[.145,r*.758],[.24,r*.736],[.287,r*.68,BRASS,.77],
   [.346,r*.613],[.39,r*.527],[.53,r*.513],[.62,r*.442],[.674,r*.452,BRASS],[.76,r*.328],
   [.799,r*.29],[h-.94,r*.221],[h-.879,r*.297,BRASS,.67],[h-.79,r*.248],
   [h-.72,r*.248],[h-.56,r*.38],[h-.47,r*.395],[h-.411,r*.38,BRASS],[h-.38,r*.28],
   [h-.28,r*.31],[h-.16,r*.687],[h,r*.934],[h+.069,r],[h+.117,r*1.032,BRASS,.71],
   [h+.19,r],[h+.228,r*1.046],[h+.283,r*1.043,BRASS,.76],[h+.29,r*.851]],IRON,16)
  embers(0,h+.244,0,r)
  for(let i=0;i<12;i++){
   const a=i*PI/6,u=sin(a)*r,v=cos(a)*r
   beam([.33*u,h-.284,.33*v],[.689*u,h-.181,.689*v],.072,.074,BRASS,.71)
   beam([.689*u,h-.181,.689*v],[.95*u,h+.008,.95*v],.072,.074,BRASS,.71)
   beam([.284*u,.794,.284*v],[.211*u,h-.926,.211*v],.048,.049,IRON,1.71)
   turn(.612*u,.309,.612*v,.065,.033,.085,BRASS,6,.88)
   if(i%2)continue
   beam([.939*u,h+.039,.939*v],[u,h+.54,v],.077,.077,IRON)
   profile(u,h+.494,v,[[0,.049],[.047,.088],[.104,.054,IRON],[.16,.096],[.32,.004]],BRASS,6,.78)
  }
  pool(0,h+.71,0,1.43)
 })
}
// Each parapet stone has a shallow drip, a battered shoulder and a bevel.
// Set the dimensions per piece so the joints survive a grazing view.
function coping(x,y,z,w,h,d,key){
 const age=sin(key*15.74),r=.061+age*.014
 const tone=.982+.056*sin(key*33.189),stone=-1000.5-Math.abs(key)
 function ring(height,t){
  const l=w*.5-t,b=d*.5-t
  return [[x-l,y+height,z-b],[x-l,y+height,z+b],[x+l,y+height,z+b],[x+l,y+height,z-b]]
 }
 let row=ring(0,.055)
 for(let [H,k,g] of [[.067,.012,.7],[.096,.026,.79],[.12,0,.94],[h-r,.006,1],[h,r,1.034]]){
  const next=ring(H,k)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   face(row[i],row[j],next[j],next[i],TRIM,g*tone,null,1,stone)
  }
  row=next
 }
 face(...row,TRIM,tone,null,1,stone)
}
// The curved returns of the masonry at the two landings flare out to the road.
function landing(x,direction,outer){
 const outerR=outer?13.52:9.67,inner=8.16
 place(x,0,0,direction===1?0:PI,()=>{
  block(10,-38,0,20,38,16.55)
  block(9.9,-.46,0,20,.49,16.77,PAVING)
  for(let s of [-1,1]){
   const pos=(a,y)=>[outerR*(1-cos(a)),y,s*(inner+outerR*(1-sin(a)))]
   for(let j=0;j<15;j++){
    const a=j*half/15,b=(j+1)*half/15
    let p=pos(a,0),q=pos(b,0)
    face(p,q,[q[0],0,0],[p[0],0,0],PAVING)
    // Keep the stone beds continuous through the quarter turn.
    const u=outerR*a,v=outerR*b
    face(pos(a,-38),pos(b,-38),q,p,WALL,1,[u,-38,v,-38,v,0,u,0],1,2*PI*outerR)
    beam(p,q,1.21,.65,TRIM)
    beam(pos(a,1.52),pos(b,1.52),1.07,2.91,TRIM)
    beam(pos(a,3.01),pos(b,3.01),1.259,.412,TRIM,.68)
    segment(p[0],p[2],q[0],q[2],l=>coping(0,2.79,0,l-.014,.5,1.44,271+j))
    if(j%3===0)beam(pos(a,.12),pos(a,3.18),1.14,1.24,TRIM)
   }
  }
 })
}
// F01035A, levels A–C. Two rows of arcades, twenty large openings and
// forty-two small ones, over battered piers that widen toward the water.
export function longBridge(){
 place(baseX,0,baseZ,bearing,()=>{
  const pitch=17.5*foot,d=16.62,mid=427.5,x0=mid-10*pitch,last=mid+10*pitch
  const top0=x0-pitch*.5,top1=last+pitch*.5
  for(let j=0;j<=20;j++){
   const x=x0+j*pitch
   const w=pitch*.341,crest=-18.12
   for(let side of [-1,1]){
    face([x-3.29,-184,side*9.5],[x+3.29,-184,side*9.5],[x+w/2,crest,side*d/2],[x-w/2,crest,side*d/2],WALL)
    face([x+3.29*side,-184,-9.5],[x+3.29*side,-184,9.5],[x+w/2*side,crest,d/2],[x+w/2*side,crest,-d/2],WALL,.86)
   }
   block(x,crest-.78,0,w+.82,.91,d+.69,TRIM)
   block(x,crest-.16,0,w+1.07,.35,d+.92,CARVE)
   if(j===20)break
   const X=x+pitch*.5
   opening(X,crest,0,pitch-w,5.06,d,pitch,8.68,WALL,.94,false,.73,16)
   for(let s of [-1,1])arch(X,crest,s*(d*.5+.21),pitch-w+1.7,5.93,.57,TRIM,1.06,false,16,s*.17)
  }
  for(let j=0;j<42;j++){
   let x=top0+(j+.5)*pitch*.5
   opening(x,-9.5,0,4.96,8.12,d,pitch*.5,9.12,WALL,.98,false,.57,12)
   for(let k of [-1,1]){
    let z=k*d/2
    block(x-pitch*.25,-4.4,z,3.12,.44,.74,TRIM)
    block(x,-9.57,z,pitch*.5,.51,.76,CARVE)
   }
  }
  for(let x of [top0,last]){
   block(x+pitch*.25,-25.77,0,pitch*.5,16.31,d)
   for(let k of [-1,1])beam([x,-33,k*7.9],[x+pitch*.5,-20,k*7.9],.78,.94,TRIM)
  }
  block(mid,-.98,0,347,1,d+.12,PAVING)
  // Dressed margins and two narrow drainage channels along the camber.
  for(let k of [-1,1]){
   block(mid,.021,k*6.34,318,.038,.76,TRIM,.81)
   block(mid,.022,k*5.92,318,.021,.118,IRON,.76)
   for(let j=-20;j<=20;j++){
    const x=mid+j*pitch*.5
    block(x,.06,k*6.34,.056,.011,.775,IRON,1.15)
    if(j%5===0){
     block(x,.06,k*6.34,1.87,.035,.693,IRON)
     for(let i=-3;i<=3;i++)block(x+i*.231,.094,k*6.34,.12,.029,.653,IRON,1.91)
    }
   }
  }
  for(let sign of [-1,1])place(mid,0,sign*8,sign>0?0:PI,()=>{
   block(0,-1.32,0,320,.47,1.78,CARVE)
   block(0,-9.98,.14,302.6,.57,1.45,CARVE)
   block(0,0,0,319,.49,1.45,TRIM)
   block(0,2.78,0,319,.554,1.348,TRIM,.784)
   let left=-159.5
   for(let j=0;j<106;j++){
    const right=j===105?159.5:(j+1-53)*319/106+.255*sin(4.31*j)
    coping((left+right)*.5,2.78,0,right-left-.023,.61+.011*cos(j*4.71),1.46+.026*sin(j*8.43),j+1)
    left=right
   }
   block(0,2.57,0,319,.24,1.08,TRIM)
   const n=196,period=21*pitch/n
   for(let j=0;j<n;j++){
    let x=(j+.5-n/2)*period
    opening(x,.47,0,period*.689,1.92,.79,period,2.22,TRIM,1,true,.09,6)
   }
   for(const station of [-10.49,-9,-7,-5,-3,-1,1,3,5,7,9,10.49]){
    let x=station*pitch
    block(x,-10,.12,2.24,13.39,1.62,WALL)
    for(let y of [-9.6,-1.16])block(x,y,.12,2.82,.62,2.13,CARVE)
    coping(x,2.968,.12,2.82,.622,2.13,Math.round(512+station*5))
    flambeau(x,3.56,.07,3.69,.89)
   }
  })
  landing(254,1,false);landing(601,-1,true)
 })
 finish('Viaduct · twenty spans & paired arcades')
}

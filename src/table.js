import {
  PI,tau,sin,cos,rnd,seed,place,point,vertex,quad,face,block,beam,turn,profile,finish,TRIM,WOOD,IRON,BRASS,FLAME,
  FABRIC,PORCELAIN
} from './mesh.js'
import {finial} from './detail.js'
import {pool,embers} from './lanterns.js'

export const flames=[]
function candle(x,y,z,h=.94,r=.078){
 turn(x,y,z,r,r*.936,h,PORCELAIN,14,.98)
 const top=y+h
 flames.push(point([x,top+.19,z]))
 // A wax lip, three small runs, a charred wick, then a leaning flame.
 turn(x,top-.047,z,r*.974,r*1.03,.054,PORCELAIN,14,1.054)
 for(let j=0;j<3;j++){
  const angle=x*.76+j*2.4+z*.49
  const u=x+r*cos(angle)*.961,v=z+r*sin(angle)*.961
  const len=r*(1.77+.97*sin(angle*3.17))
  turn(u,top-len,v,r*.113,r*.206,len,PORCELAIN,5,1.08)
 }
 turn(x,top,z,r*.114,r*.092,.098,IRON,5)
 let prev=[]
 for(let [t,size] of [[0,.11],[.19,.66],[.38,.75],[.62,.49],[.83,.185],[1,.017]]){
  const ring=[],lean=.048*t*t*sin(x*5.13+z*.76+3*t)
  for(let i=0;i<7;i++){
   const a=tau*i/7
   ring.push(vertex([x+lean+r*size*cos(a),top+.036+t*.403,z+r*size*sin(a)+.038*t*t],[cos(a),.33,sin(a)],t,size,FLAME,1,1,1))
  }
  if(prev.length)for(let i=0;i<7;i++)quad(prev[i],ring[i],ring[(i+1)%7],prev[(i+1)%7])
  prev=ring
 }
}
// A single swept profile follows the outside and returns down the inside.
// Shared vertices preserve continuous reflections around the rim and stem.
function lathe(x,y,z,shape,n,m=BRASS){
 let prev=[]
 for(let j=0;j<shape.length;j++){
  const [h,r,tint=1]=shape[j],ring=[]
  const [a,b]=shape[Math.max(0,j-1)],[c,d]=shape[Math.min(j+1,shape.length-1)]
  const length=Math.hypot(c-a,b-d),ny=(b-d)/length,k=(c-a)/length
  for(let i=0;i<=n;i++){
   const angle=tau*i/n,u=sin(angle),v=cos(angle)
   ring.push(vertex([x+r*u,y+h,z+r*v],[u*k,ny,v*k],angle*.32,h,m,tint,1,1))
   if(i&&j)quad(prev[i-1],prev[i],ring[i],ring[i-1])
  }
  prev=ring
 }
}
function goblet(x,y,z){
 lathe(x,y,z,[[0,.125],[.016,.128],[.044,.066],[.066,.031],[.195,.022],[.216,.044],[.24,.031],
  [.265,.036],[.294,.096],[.332,.138],[.429,.152],[.518,.153],[.538,.165],[.549,.154],
  [.541,.142,.84],[.345,.123,.58],[.314,.075,.49],[.31,0,.41]],18)
}
function stick(x){
 lathe(x,2.31,0,[[0,.34],[.041,.36],[.074,.346],[.081,.284],[.152,.183],[.172,.115],
  [.213,.107],[.272,.164],[.33,.119],[.405,.088],[.483,.142],[.543,.288],[.57,.302],
  [.596,.287],[.562,.169],[.58,.143],[.712,.153],[.752,.185],[.772,.158],[.759,.109]],26)
}
function service(x,y,z){
 lathe(x,y,z,[[0,.265],[.02,.338],[.066,.425],[.073,.463],[.088,.456],[.086,.392],
  [.051,.332],[.031,.288],[.031,0]],22,PORCELAIN)
 lathe(x,y,z,[[.086,.45],[.09,.439],[.089,.427]],22)
 // Raised pie crusts, gilded brown rolls, berries and peas on the china.
 const n=Math.abs(Math.floor(x*31+z*37))
 if(n%4!==0){
  lathe(x-.063,y,z,[[.032,.176],[.063,.229],[.182,.204],[.203,.223],[.242,.17],[.263,0]],9,37)
  for(let k=0;k<5;k++){
   const a=x+.219+.063*sin(k*4),b=z+.133*cos(k*2.2)
   turn(a,y+.051,b,.082,.071,.092,k%3===0?38:25,6)
  }
 }else{
  lathe(x,y,z,[[.041,.281],[.078,.251],[.093,0]],14,38)
 }
 const s=z>=0?1:-1
 for(let sign of [-1,1]){
  const a=x+.585*s*sign
  block(a,y,z+.149*s,.047,.03,.412,BRASS)
  block(a,y+.003,z+.32*s,.065,.031,.084,BRASS,.88)
  if(sign===1){
   block(a,y+.006,z-.095*s,.096,.022,.106,BRASS)
   for(let i=-1;i<=1;i++)block(a+.039*i,y+.01,z-.229*s,.018,.014,.205,BRASS)
  }else block(a+.026*s,y+.006,z-.19*s,.083,.019,.36,BRASS)
 }
}
// Plane the eating surface from clear strips between the iron nails in the
// timber scan. Stagger the end grain and ease the two long edges.
function board(z,y,width,length,id){
 const r=width/2,t=.016,a=z-r,b=z+r
 block(0,y-.216,z,length,.197,width,WOOD,.982)
 const count=12
 let start=-length/2
 for(let j=0;j<count;j++){
  const q=id*73.21+j*7.8,end=j===count-1?length/2:-length/2+(j+1+.26*sin(q))*length/count
  const a0=(.099+.2*((j*3+id)%5))*(9.37),half=.371
  const u=a0-half,v=a0+half,p=(j+id)%2?.314:.609
  const A=11.6*p,B=11.6*(p+(p<.5?.129:.201))
  const l=start+.006,h=end-.006,gain=1.09+.09*cos(q*11.)
  const strip=(d,e,H,K,uv,g)=>face([l,H,d],[l,K,e],[h,K,e],[h,H,d],WOOD,g,uv,1,1)
  strip(a+t,b-t,y,y,[u,A,v,A,v,B,u,B],gain)
  strip(a,a+t,y-.019,y,[u-.017,A,u,A,u,B,u-.017,B],gain*.87)
  strip(b-t,b,y,y-.019,[v,A,v+.017,A,v+.017,B,v,B],gain*.87)
  start=end
 }
}
function longTable(z){
 place(9,0,z,0,()=>{
  const n=36,d=2.87,w=n*d
  const id=10+Math.round(z*.57)
  for(let k=-2;k<=2;k++)board(k*.62,2.31,.61,w,id+k)
  block(0,1.82,0,w,.34,2.73,WOOD,.88)
  for(let j=-6;j<=6;j++){
   let x=j*8.48
   block(x,.0,0,.54,.27,2.87,WOOD,.89)
   block(x,.27,0,.46,1.63,1.11,WOOD)
   for(let s of [-1,1]){
    beam([x,.35,0],[x,1.84,1.21*s],.35,.32,WOOD)
    block(x,0,2.25*s,.42,1.36,.71,WOOD)
   }
  }
  for(let s of [-1,1])board(2.23*s,1.45,.98,w,id+s*2)
  for(let j=0;j<n;j++){
   let x=(j+.5-n/2)*d
   for(let side of [-1,1]){
    service(x,2.308,.932*side)
    goblet(x+.78*side,2.31,.512*side)
   }
   if(j%4===2){
    stick(x)
    candle(x,3.05,0,rnd(.73,1.46),.114)
   }
  }
 })
}
function highTable(){
 for(let i=0;i<4;i++)block(-58-i*.42,.37*i,0,16.71-i*.84,.386,33.67-i*.66,TRIM)
 block(-55.13,3.71,0,3.61,.27,28.28,WOOD)
 block(-54.53,1.49,0,.51,2.26,27.93,WOOD)
 for(let k=-5;k<=5;k++){
  place(-59,1.48,k*2.69,0,()=>{
   const h=k===0?7.23:4.87
   block(0,1.36,0,2.07,.34,2.21,WOOD)
   block(-1,1.33,0,.28,h-1.58,2.15,WOOD)
   block(-.786,1.79,0,.24,h-2.56,1.72,FABRIC,.02)
   for(let i of [-1,1]){
    block(-1,0,i,.28,h,.28,WOOD)
    block(.91,0,i,.26,2.33,.26,WOOD)
    block(.01,2.32,i,2.21,.22,.32,WOOD)
    finial(-1,h,i,1.31,.104,BRASS)
    beam([-1,h-.28,i],[-1,h+.61,0],.22,.29,WOOD)
   }
   service(3.72,2.51,0)
   goblet(4.4,2.51,.71)
   if(k%2===0)candle(4.59,2.51,-.86,1.17)
   block(4.79,.1,0,.18,2,1.88,FABRIC,.05)
  })
 }
 // Cast brass lectern, with a fan of chased metal feathers at each side.
 place(-48.79,0,0,0,()=>{
  profile(0,0,0,[[0,1.08],[.24,.89],[.43,.49],[2.64,.21],[2.92,.58],[3.65,.4]],BRASS,12)
  block(0,3.73,0,1.49,.16,3.33,WOOD)
  for(let k of [-1,1])for(let j=0;j<12;j++){
   const z=1.4+.15*j
   beam([.28,2.57-.025*j,.35*k],[.05,2.63+j*.162,z*k],.09,.148,BRASS)
  }
 })
}
function litRoom(){
 seed(703)
 for(let i=0;i<156;i++){
  const x=rnd(-52,63),z=rnd(-14.3,14.3),y=rnd(14.5,39.5)
  candle(x,y,Math.abs(z)<2.8?z+Math.sign(z)*3:z,rnd(.88,1.81),rnd(.085,.13))
 }
 for(let s of [-1,1])for(let j=0;j<10;j++){
  const x=-66.16+(j+1)*12.9525
  place(x,0,16.66*s,s>0?PI:0,()=>{
   beam([0,8.78,0],[0,11.46,2.39],.4,.59,IRON)
   block(0,11.15,1.63,.43,.47,3.02,IRON)
   for(let d of [-1,1])for(let k=0;k<5;k++){
    let u=d*(1.62+k*.43)
    beam([0,11.16,1.75],[u,11.63+k*.47,1.37],.3,.29,BRASS)
    beam([u,11.63+k*.47,1.37],[u*.92,10+k*.62,1.45],.26,.21,BRASS)
   }
   for(let k=0;k<6;k++)beam([1.26*cos(k*tau/6),8.38,2.86+sin(k*tau/6)*1.26],[0,11.6,2.86],.046,.052,IRON)
   profile(0,7.67,2.86,[[0,.21],[.54,1.17],[.71,1.37],[.92,1.33]],BRASS,14)
   embers(0,8.55,2.86,1.18)
   pool(0,9.04,2.97,.78)
  })
 }
}
export function banquet(){
 flames.length=0
 for(let z of [-12.26,-5.19,5.19,12.26])longTable(z)
 highTable()
 litRoom()
 finish('Great Hall · tables, benches, lectern & candlelight','interior')
}

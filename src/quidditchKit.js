// Gold appliqué from the back of the supplied Quidditch uniform.
// Draw the letterforms once, in cloth coordinates, so the stitching and
// shadows move with the same vertices as the fabric throughout the flight.
import * as T from '../vendor/three.module.js'

let mark,weave

// The wool and the satin trim share one repeatable swatch. Filtering the
// yarns before sampling keeps them attached to the cloth as it recedes.
export function twill(){
 if(weave)return weave
 const size=256,data=new Uint8Array(size*size*2)
 let seed=1793
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296-.5)
 const yarn=Array.from({length:64},rand)
 for(let y=0,i=0;y<size;y++){
  for(let x=0;x<size;x++){
   const a=x>>2,b=y>>2,over=((a+b)&3)<2
   const thread=over?x:y,along=over?y:x
   const crown=Math.sin(((thread&3)+.5)*Math.PI/4)
   const twist=Math.cos((along+.5)*Math.PI/8+thread*Math.PI*.5)
   const nap=.41*(crown-.65)+.12*twist+.31*rand()+.16*yarn[over?a:b]
   data[i++]=Math.round(128+235*nap)
   data[i++]=Math.round(128+72*Math.sin(y*Math.PI*.5)+66*rand())
  }
 }
 weave=new T.DataTexture(data,size,size,T.RGFormat)
 weave.wrapS=weave.wrapT=T.RepeatWrapping
 weave.generateMipmaps=true
 weave.minFilter=T.LinearMipmapLinearFilter
 weave.magFilter=T.LinearFilter
 weave.anisotropy=4
 weave.needsUpdate=true
 return weave
}

// One sheet of arched names and numbers for the thirteen other players.
// The shader samples this in the cape's UVs, so the marks follow its folds.
export function teamMarks(names){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const g=sheet.getContext('2d')
 g.fillStyle='white'
 g.textAlign='center'
 for(const [i,name] of names.entries()){
  g.save()
  g.translate((i%4)*256+128,Math.floor(i/4)*256)
  g.font='bold 32px Georgia, serif'
  for(const [j,c] of [...name.toUpperCase()].entries()){
   const angle=(j-(name.length-1)*.5)*.172
   g.save()
   g.translate(197*Math.sin(angle),37+197*(1-Math.cos(angle)))
   g.rotate(angle)
   g.fillText(c,0,0)
   g.restore()
  }
  g.save()
  g.scale(.74,1)
  g.font='bold 164px Georgia, serif'
  g.fillText(String(i===12?7:i%6+1),0,181)
  g.restore()
  g.beginPath()
  for(let j=0;j<10;j++){
   const a=j*Math.PI/5,r=j%2?9:22
   g.lineTo(r*Math.sin(a),218-r*Math.cos(a))
  }
  g.fill()
  g.restore()
 }
 const map=new T.CanvasTexture(sheet)
 map.flipY=false
 map.anisotropy=8
 return map
}

export function shirtMark(){
 if(mark)return mark
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=1024
 const g=canvas.getContext('2d')
 g.fillStyle='white'
 const letters={
  P:'M-38 50V-50H3Q40 -50 40 -17Q40 16 4 16H-12V50ZM-12 -29V-4H2Q15 -4 15 -17Q15 -29 2 -29Z',
  O:'M0 -52C-30 -52 -42 -32 -42 0S-30 52 0 52S42 32 42 0S30 -52 0 -52ZM0 -30C13 -30 16 -17 16 0S13 30 0 30S-16 17 -16 0S-13 -30 0 -30Z',
  T:'M-40 -50H40V-27H13V50H-13V-27H-40Z',
  E:'M-33 -50H34V-29H-8V-12H28V9H-8V29H35V50H-33Z',
  R:'M-39 50V-50H0Q36 -50 36 -19Q36 3 19 10L43 50H13L-6 15H-14V50ZM-14 -29V-5H-1Q11 -5 11 -18Q11 -29 -1 -29Z'
 }
 for(const [i,ch] of [...'POTTER'].entries()){
  const angle=(i-2.5)*.167
  g.save()
  g.translate(384+588*Math.sin(angle),110+615*(1-Math.cos(angle)))
  g.rotate(angle)
  g.scale(1.01,1.17)
  g.fill(new Path2D(letters[ch]),'evenodd')
  g.restore()
 }
 // Broad leading serif and a tapered diagonal, then the single gold star.
 g.fill(new Path2D('M266 250H505V340L365 731H304L402 348H330L321 385H266Z'))
 g.beginPath()
 for(let j=0;j<10;j++){
  const a=j*Math.PI/5,r=j%2?44:108
  g.lineTo(384+Math.sin(a)*r*.87,883-Math.cos(a)*r)
 }
 g.closePath();g.fill()
 const map=new T.CanvasTexture(canvas)
 map.flipY=false
 map.anisotropy=8
 mark=map
 return mark
}

// A tiled hide swatch. Broad changes in dye, pores and worn speckles
// occupy separate channels so each can respond differently to grazing light.
let hide
export function grainMap(){
 if(hide)return hide
 const n=256,data=new Uint8Array(n*n*4),noise=new Float32Array(n*n)
 let seed=629
 for(let i=0;i<noise.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  noise[i]=seed/4294967296
 }
 const at=(x,y)=>noise[(x&255)+n*(y&255)]
 function sample(x,y,s){
  const a=Math.floor(x/s),b=Math.floor(y/s),u=x/s-a,v=y/s-b
  return (at(a*s,b*s)*(1-u)+at((a+1)*s,b*s)*u)*(1-v)
    +(at(a*s,(b+1)*s)*(1-u)+at((a+1)*s,(b+1)*s)*u)*v
 }
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++){
  const nap=at(x,y),dye=.43*sample(x,y,16)+.36*sample(x,y,8)+.21*sample(x,y,4)
  data[i++]=255*dye
  data[i++]=255*(.59*nap+.41*sample(x,y,2))
  data[i++]=255*Math.max(0,Math.min(1,(nap+.59*dye-1.11)*3.5))
  data[i++]=255
 }
 hide=new T.DataTexture(data,n,n)
 hide.wrapS=hide.wrapT=T.RepeatWrapping
 hide.generateMipmaps=true
 hide.minFilter=T.LinearMipmapLinearFilter
 hide.magFilter=T.LinearFilter
 hide.anisotropy=4
 hide.needsUpdate=true
 return hide
}

export const kit={robe:0x572623,red:0x672e2b,wine:0x411c1d,trim:0xad8049,brass:0xb49361,hide:0x322726,trousers:0x32292b}

// A creased wrist, a tapered vambrace with a turned edge and a strapped
// brass buckle. Use the same pattern on the world and first-person arms.
export function bracer({tube,oval},side,first=false){
 const row=(t,r)=>first?[0,0,t,r]:[0,-.816*(1-t),0,r]
 const leather=16
 const end=first?.57:.9
 const width=t=>.109+t*(first?.102:.089)
 const strip=(a,b,r,col,id=leather)=>{
  tube([row(a,width(a)+r-.004),row(a+.004,width(a)+r),row(b-.004,width(b)+r),row(b,width(b)+r-.004)],col,id,28)
 }
 tube([[0,.087],[.036,.113],[.064,.118],[.075,.106],[.093,.109],[.12,.121],[.135,.113],[.15,.124],[end-.019,width(end)],[end+.05,width(end)-.013]].map(([t,r])=>row(t,r)),kit.hide,leather,32,.012)
 const edge=0x72533f
 strip(.147,end,.009,0x3b2f2b)
 for(const u of [.15,end-.024]){
  strip(u,u+.021,.015,0x49362d)
  strip(u+.01,u+.016,.016,edge)
 }
 for(const u of (first?[.29]:[.28,.673])){
  const r=width(u)+.031
  strip(u-.038,u+.038,.024,0x271d1b)
  for(const d of [-.033,.027])strip(u+d,u+d+.006,.025,edge)
  const anchor=(a,t,w)=>{
   const [x,y,z]=row(t,0),h=Math.sin(a)*r
   return [x+side*Math.cos(a)*r,first?y+h:y,first?z:z+h,w]
  }
  // Rounded belt keeper and tongue on the outside of the arm.
  const a=first?1.94:.76
  tube([[-.23,-.043],[.23,-.043],[.27,-.034],[.27,.034],[.23,.043],[-.23,.043],[-.27,.034],[-.27,-.034],[-.23,-.043]].map(([q,t])=>anchor(a+q,u+t,.008)),0x9f8154,1,9)
  tube([anchor(a-.28,u,.005),anchor(a+.084,u,.005)],0x997148,1,7)
  for(const d of [.51,.76]){
   const [x,y,z]=anchor(a+d,u,0)
   oval(x,y,z,.007,.007,.007,0x271b18,leather,8,5)
  }
 }
}

// Gold appliqué from the back of the supplied Quidditch uniform.
// Draw the letterforms once, in cloth coordinates, so the stitching and
// shadows move with the same vertices as the fabric throughout the flight.
import * as T from 'three'

export function shirtMark(){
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
 return map
}

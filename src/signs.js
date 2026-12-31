// Gilded direction boards. The lettering shares one texture and one draw.
import * as T from 'three'
import {locate,bearing} from './survey.js'
export function boards(scene){
 const paper=document.createElement('canvas'),ctx=paper.getContext('2d')
 paper.width=1024;paper.height=1024
 const pos=[],uv=[],idx=[]
 function sign(row,name,x,y,z,angle,width){
  ctx.save()
  ctx.translate(0,row*128)
  const gradient=ctx.createLinearGradient(0,0,0,128)
  gradient.addColorStop(0,'#553d29');gradient.addColorStop(.18,'#312122');gradient.addColorStop(.83,'#191613');gradient.addColorStop(1,'#55352a')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,128)
  ctx.lineWidth=3;ctx.strokeStyle='#d6b979';ctx.strokeRect(5,5,1014,118)
  ctx.lineWidth=1;ctx.strokeRect(11,11,1002,106)
  ctx.fillStyle='#fce3ac';ctx.font='600 64px Cinzel, Georgia';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(name,512,68,848)
  for(const u of [51,973]){
   ctx.beginPath();ctx.moveTo(u,36);ctx.lineTo(u+14,64);ctx.lineTo(u,92);ctx.lineTo(u-14,64);ctx.closePath();ctx.fill()
  }
  ctx.restore()
  const j=pos.length/3
  for(let [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const a=width*(u-.5)
   pos.push(x+Math.cos(angle)*a,y+(v-.5)*width/8,z+Math.sin(angle)*a)
   uv.push(u,1-(row+1-v)/8)
  }
  idx.push(j,j+1,j+2,j,j+2,j+3)
 }
 const hall=locate(69.85,-15.76)
 sign(0,'GRAND STAIRCASE',hall[0],18.98,hall[1],bearing,11.1)
 sign(1,'LIBRARY',808.18,52.52,733,-Math.PI/2,10.4)
 sign(2,'GRYFFINDOR',808.18,86.97,733,-Math.PI/2,11.3)
 sign(3,'DEFENCE CLASS',838,66.68,721.18,0,10.6)
 sign(4,'HEADMASTER',831.5,252.33,733,-Math.PI/2,11.44)
 sign(5,'GREAT HALL',853,18.93,745,Math.PI,9.11)
 const board=new T.CanvasTexture(paper);board.anisotropy=4
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 mesh.setIndex(idx)
 const panel=new T.Mesh(mesh,new T.MeshBasicMaterial({map:board}))
 scene.add(panel)
 return panel
}

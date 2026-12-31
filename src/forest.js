import * as T from 'three'
import {seed,rnd,tau,cos,sin,smooth} from './mesh.js'
import {noise,ground,path,pitchRadius,clearing} from './land.js'
import {pineMaterial} from './light.js'
// Four needle sprays. The rachis and secondary forks share a branch axis,
// leaving gaps between the tufts even when seen in front of a bright sky.
function foliage(){
 const c=document.createElement('canvas');c.width=c.height=1024
 const ctx=c.getContext('2d')
 ctx.lineCap='round'
 function line(x,y,X,Y,width,grey){
  grey=~~grey
  ctx.strokeStyle='rgb('+grey+','+grey+','+grey+')'
  ctx.lineWidth=width
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
 }
 for(let type=0;type<4;type++){
  ctx.save();ctx.translate((type%2)*512,(1-(type>>1))*512)
  ctx.beginPath();ctx.rect(5,5,502,502);ctx.clip()
  const arc=rnd(-32,32),length=rnd(448,475)
  const spine=u=>[256+arc*sin(u*2.7),498-u*length]
  for(let i=0;i<18;i++)line(...spine(i/18),...spine((i+1)/18),8-i*.34,87+i*3)
  const count=13+type
  for(let i=0;i<count;i++){
   for(const side of [-1,1]){
    let t=(i+rnd(-.46,.38))/count
    const [x,y]=spine(t)
    let width=(1-Math.max(0,t))**.86*rnd(125,224)
    const rise=width*rnd(.2,.73)+rnd(13,32),kink=rnd(-19,22)
    let v=rnd(.75,1.09)
    const twig=q=>[x+side*q*width,y-q*rise+sin(q*3.1)*kink]
    for(let j=0;j<6;j++)line(...twig(j/6),...twig((j+1)/6),5-j*.55,114*v)
    let forks=Math.floor(width/9.9)
    for(let k=0;k<forks;k++){
     const u=k/forks,[a,b]=twig(u)
     const cx=side*rnd(14,38),cy=rnd(13,42)*(k%2?1:-1)-rise*.093
     const g=v*(141+56*u)*rnd(.74,1.09)
     line(a,b,a+cx,b+cy,3.1,g)
     for(let j=0;j<12;j++){
      const f=j/12,q=a+cx*f,r=b+cy*f
      const l=rnd(6.4,16.5),angle=(j%2?-.87:.89)+rnd(-.48,.43)+Math.atan2(cy,cx)
      line(q,r,q+l*cos(angle),r+l*sin(angle),rnd(1.3,3.85),g*rnd(.69,1.28))
     }
    }
   }
  }
  ctx.restore()
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=2
 return tex
}
function specimen(index){
 let p=[],t=[],s=[],normal=[],idx=[]
 const v=(x,y,z,u,b,nx,ny,nz,g,f)=>{
  p.push(x,y,z);t.push(u,b);s.push(14,g,1,f);normal.push(nx,ny,nz)
 }
 const N=6
 for(let i=0;i<=N;i++){
  let a=tau*i/N,r=cos(a),q=sin(a)
  v(.019*r,-.25,.019*q,-1,0,r,0,q,.48,.2)
  v(.003*r,.936,.003*q,-1,0,r,0,q,.75,.12)
  if(i)idx.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)
 }
 const count=55+index*3
 for(let j=0;j<count;j++){
  let h=j/count,base=.095+index*.032,yy=base+(1-base)*h
  let a=2.399*j+rnd(-.23,.23),r=cos(a),q=sin(a)
  let l=rnd(.142,.247)*Math.pow(1-h,.66),w=l*rnd(.36,.597)+.008
  let g=rnd(.79,.98)+h*.14,gm=rnd(.04,.64)
  let slope=rnd(-.49,.013)+h*.78
  const spray=~~rnd(0,4),roll=rnd(-.71,.71),drape=rnd(.51,1.13)
  const k=p.length/3
  // A folded, drooping fan has a raised centre vein. The two sets of
  // needles remain visible when a visitor is level with the branch.
  for(let b of [0,1])for(let off of [-1,0,1]){
   let dist=b?1.19:-.049
   let x=r*dist*l-q*w*off,z=q*dist*l+r*w*off
   let y=yy+l*slope*dist+w*off*roll-w*drape*Math.abs(off)+b*.046
   v(x,y,z,((off+1)*.5+spray%2)*.5,(b+(spray>>1))*.5,.81*r-.49*q*off,.59,.81*q+.49*r*off,g*(b?1.04:.62),gm)
  }
  idx.push(k,k+1,k+3,k+3,k+1,k+4,k+1,k+2,k+4,k+4,k+2,k+5)
 }
 const geo=new T.BufferGeometry()
 for(let [name,arr,size] of [['position',p,3],['normal',normal,3],['uv',t,2],['surface',s,4]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 geo.setIndex(idx)
 return geo
}
// Keep the same trunks and branch positions in motion. Flatten the fold
// of distant sprays where it covers substantially less than one pixel.
function distant(fine){
 const g=new T.BufferGeometry()
 for(const [name,attrib] of Object.entries(fine.attributes))g.setAttribute(name,attrib)
 const i=Array.from(fine.index.array.subarray(0,36))
 for(let k=14,j=0;k<fine.attributes.position.count;k+=6,j++){
  if(j%4===2)continue
  i.push(k,k+2,k+3,k+3,k+2,k+5)
 }
 g.setIndex(i)
 return g
}
export function woods(scene,light){
 seed(37)
 const material=pineMaterial(light,foliage())
 const geo=Array.from({length:4},(_,i)=>specimen(i))
 const far=geo.map(distant),tiles=[]
 // Keep the layout seed separate from procedural needle and branch detail.
 seed(3803935377)
 let groups=new Map(),dummy=new T.Object3D()
 for(let i=0;i<21000;i++){
  let x=rnd(-384,1770),z=rnd(-330,951)
  if(x>435&&x<1090&&z>144&&z<795)continue
  if(x>540&&x<1301&&z>519)continue
  if(x>262&&x<307&&z>299&&z<365)continue
  if(x<178&&Math.abs(z-662)<47)continue
  if(x>100&&x<466&&Math.abs(z-662)<23)continue
  if(x>1294&&Math.abs(z-(489-(x-1314)*.66))<24)continue
  const band=noise(x*.008,z*.0115)+noise(x*.024,z*.024)*.456
  const sparse=x>1098||z>275&&x>154
  if(band<rnd(-.94,.19)+(sparse?.45:0))continue
  if(path(x,z)[0]<14)continue
  let y=ground(x,z)
  if(y<-102||y>128)continue
  const slope=Math.abs(ground(x+4,z)-y)+Math.abs(ground(x,z+4)-y)
  if(slope>9.36)continue
  const type=~~rnd(0,4),key=[Math.floor(x/581),Math.floor(z/568),type].join(':')
  let h=rnd(13,46)*(.89+.22*band)*smooth(-184,-82,y)*(sparse?.8:1)
  if(pitchRadius(x,z)<1.084)continue
  if(x>964&&z>373)h*=.75
  if(!groups.has(key))groups.set(key,{type,items:[]})
  groups.get(key).items.push([x,y,z,h])
 }
 let total=0
 for(const {items,type} of groups.values()){
  let mesh=new T.InstancedMesh(geo[type],material,items.length)
  mesh.name='Scots pines';mesh.userData.forest=true;mesh.renderOrder=1
  let count=0
  items.forEach(([x,y,z,h])=>{
   const w=h*rnd(.77,1.22)
   dummy.rotation.set(rnd(-.076,.076),rnd(0,tau),rnd(-.073,.073))
   const color=new T.Color(rnd(-.27,.37),rnd(.86,1.41),0)
   const yard=clearing(x,z)
   if(yard){
    if(yard.distance<46||yard.road<22)return
    y+=yard.blend*(yard.height-y)
   }
   dummy.position.set(x,y-2.2,z)
   dummy.scale.set(w,h,w);dummy.updateMatrix()
   mesh.setMatrixAt(count,dummy.matrix)
   mesh.setColorAt(count++,color)
  })
  mesh.count=count
  total+=count
  mesh.computeBoundingSphere()
  tiles.push({mesh,type})
  scene.add(mesh)
 }
 function detail(camera,moving){
  for(const {mesh,type} of tiles){
   const b=mesh.boundingSphere
   mesh.geometry=moving&&b.center.distanceTo(camera.position)>b.radius+136?far[type]:geo[type]
  }
 }
 return {total,detail}
}

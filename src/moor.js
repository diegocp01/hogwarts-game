import * as T from 'three'
import {noise,pitchRadius} from './land.js'
import {lakeLevel} from './survey.js'
import {shared} from './light.js'

// Sawgrass, low gorse, bell heather and juniper. Draw individual tapered
// leaves and branching stems into a cutout atlas once. Each clump uses
// several inclined fans growing away from a common root in world space.
function atlas(rand){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const c=canvas.getContext('2d')
 c.lineCap='round'
 function color(cols,k=1){
  return 'rgb('+cols.map(x=>Math.round(x*k)).join(',')+')'
 }
 for(let kind=0;kind<4;kind++){
  c.save()
  c.translate(512*(kind%2),512*(1-(kind>>1)))
  c.beginPath();c.rect(6,6,500,501);c.clip()
  const leafy=kind>0
  for(let i=0;i<(leafy?54:172);i++){
   let x=256+rand(-139,139),a=(x-256)/139,y=500-rand(0,25)
   let h=(1-a*a*.46)*rand(142,456),lean=rand(-68,68)+a*75
   let hue=rand(.73,1.21),w=rand(2,8)
   if(!leafy){
    let dry=rand(0,1)>.71
    let blade=c.createLinearGradient(x,y,x+lean,y-h)
    blade.addColorStop(0,color([47,49,19],hue))
    blade.addColorStop(.64,color(dry?[132,106,59]:[101,106,45],hue))
    blade.addColorStop(1,color(dry?[201,176,117]:[162,160,91],hue))
    c.fillStyle=blade
    let bend=rand(-38,38)
    c.beginPath();c.moveTo(x-w,y)
    c.quadraticCurveTo(x+bend-w,y-h*.72,x+lean,y-h)
    c.quadraticCurveTo(x+bend+w,y-h*.72,x+w,y)
    c.fill()
    if(dry&&rand(0,1)>.36){
     c.strokeStyle=color([191,158,94],hue);c.lineWidth=3.8
     c.beginPath();c.moveTo(x+lean,y-h);c.lineTo(x+lean*1.08,y-h-19);c.stroke()
    }
    continue
   }
   let bend=rand(-16,16)
   const pt=t=>[x+lean*t*t+bend*Math.sin(4*t),y-h*t]
   c.strokeStyle=color([84,70,39],hue);c.lineWidth=w*.81
   c.beginPath();c.moveTo(x,y)
   for(let j=1;j<=8;j++)c.lineTo(...pt(j/8))
   c.stroke()
   const leaf=[[93,109,43],[98,89,52],[72,83,48]][kind-1]
   for(let s=0;s<8;s++){
    let t=.12+s*.1,side=s%2?1:-1,[u,v]=pt(t)
    let reach=side*rand(19,60)*(1.-.39*t),rise=rand(25,65)
    for(let j=0;j<11;j++){
     const f=j/11,px=u+reach*f,py=v-rise*f
     const inset=Math.max(.5,.49+.38*t+.37*f)
     c.strokeStyle=color(leaf,hue*inset*rand(.79,1.22))
     c.lineWidth=rand(2,6)
     c.beginPath();c.moveTo(px,py)
     c.lineTo(px+reach*.13+(j%2?8:-8),py-rand(7,18));c.stroke()
     if(t>.43&&f>.61&&kind<3&&rand(0,1)>(kind===1?.82:.42)){
      c.fillStyle=color(kind===1?[201,146,49]:[169,92,136],rand(.69,1.26)*hue)
      c.beginPath();c.ellipse(px,py-5,rand(2,4.4),rand(3,7),.23*side,0,Math.PI*2);c.fill()
     }
    }
   }
  }
  c.restore()
 }
 const map=new T.CanvasTexture(canvas);map.anisotropy=2
 return map
}

function clump(){
 const pos=[],uv=[],norm=[],indices=[]
 for(let i=0;i<6;i++){
  const theta=i*2.4,u=Math.sin(theta),v=Math.cos(theta)
  const h=.71+.26*Math.sin(i*1.36)**2,bend=i<4?.604:.26
  let start=pos.length/3
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   const w=(a-.5)*(b?1.41:.8),d=(b?bend:.126)
   pos.push(u*w+v*d,b?h:-.19,v*w-u*d)
   norm.push(v*.62,.785,-u*.62)
   uv.push(a,b)
  }
  indices.push(start,start+1,start+2,start,start+2,start+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 return g
}

function heathMaterial(lights,atlas){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{...lights.uniforms,stems:{value:atlas}},
  vertexShader:/*glsl*/`
   varying vec2 u,shade;
   varying vec3 pos,norm;
   void main(){
    pos=(instanceMatrix*vec4(position,1.)).xyz;
    norm=normalize(mat3(instanceMatrix)*normal);
    u=.5*(uv+vec2(mod(instanceColor.b,2.),floor(instanceColor.b*.5)));
    shade=vec2(instanceColor.r,uv.y);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }
  `,
  fragmentShader:shared+/*glsl*/`
   uniform sampler2D stems;
   varying vec2 u,shade;
   varying vec3 pos,norm;
   void main(){
    vec4 leaf=texture2D(stems,u);
    if(leaf.a<.265||pos.y<under)discard;
    vec3 N=normalize(norm);
    float light=sunVisibility(pos+vec3(0.,.19,0.));
    float wrap=.45+.55*sat(dot(N,sun));
    vec3 day=mix(vec3(1.01,.95,.836),vec3(1.181,.781,.426),dusk);
    vec3 skyLight=mix(vec3(.47,.54,.628),vec3(.339,.386,.486),dusk);
    vec3 illum=mix(skyLight+day*light*wrap,vec3(.135,.189,.306)+vec3(.122,.171,.251)*light*wrap,night);
    vec3 tint=leaf.rgb*(.38+.632*shade.y)*shade.x;
    gl_FragColor=vec4(mist(tint*illum,pos),1.);
   }
  `
 })
}

export function heath(scene,lights,parts,roofs){
 let seed=28811
 const rand=(a,b)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const material=heathMaterial(lights,atlas(rand)),geometry=clump()
 const groups=new Map(),dummy=new T.Object3D()
 let count=0
 // Sample the real triangles. The tessellated shore is laterally sheared,
 // so the analytical height field alone would leave floating plants.
 for(const {name,category,buffer:b,index} of parts){
  if(category!=='land'||name==='Highlands'||name==='Standing stones')continue
  const scree=!name.startsWith('Crags')
  for(let j=0;j<index.length;j+=3){
   const a=index[j]*12,d=index[j+1]*12,e=index[j+2]*12
   if(b[a+1]<=lakeLevel+1||b[a+4]<.52||b[a+11]<-.58)continue
   if(scree&&rand(0,1)<.91)continue
   const x0=b[a],z0=b[a+2]
   if(x0<12||x0>1590||z0<61||z0>1110)continue
   const angle=b[a+4]+b[d+4]+b[e+4]
   if(angle<1.53)continue
   const chance=noise(.027*x0,.027*z0)+.51*noise(.081*x0,.081*z0)+.36*(angle/3)
   const exposed=x0>650&&z0>668||x0>1039&&z0>280
   if(chance<rand(-.11,1.52)+(exposed?0:.39))continue
   const cluster=(exposed?1:0)+1+Math.floor(rand(0,2.87))
   const patch=noise(x0*.014,z0*.014+4)
   const species=patch>.53?2:patch>.19?1:patch<-.39?3:0
   for(let k=0;k<cluster;k++){
    let u=rand(0,1),v=rand(0,1)
    if(u+v>1){u=1-u;v=1-v}
    const w=1-u-v
    const x=w*x0+u*b[d]+v*b[e],z=w*z0+u*b[d+2]+v*b[e+2],y=w*b[a+1]+u*b[d+1]+v*b[e+1]
    if(y<=lakeLevel+.48||roofs.height(x,z)>y+12||roofs.occupied(x,z)||pitchRadius(x,z)<1)continue
    if(x>505&&x<1090&&z>191&&z<875&&y>-.8)continue
    const kind=rand(0,1)<.77?species:0
    const h=rand(.42,1.54)*[1.06,1.98,1.61,2.15][kind]*(scree?.77:1)
    const key=Math.floor(x/394)+Math.floor(z/367)*10
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push([x,y,z,h,kind])
    count++
   }
  }
 }
 for(const sites of groups.values()){
  const mesh=new T.InstancedMesh(geometry,material,sites.length)
  mesh.name='Heath and grasses';mesh.renderOrder=1
  sites.forEach(([x,y,z,h,kind],i)=>{
   const width=h*rand(.83,1.73)
   dummy.position.set(x,y-.086,z)
   dummy.rotation.set(rand(-.09,.09),rand(0,6.2832),rand(-.12,.12))
   dummy.scale.set(width,h,width);dummy.updateMatrix()
   mesh.setMatrixAt(i,dummy.matrix)
   mesh.setColorAt(i,new T.Color(rand(.8,1.27),0,kind))
  })
  scene.add(mesh)
 }
 return count
}


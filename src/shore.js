import * as T from 'three'
import {quay} from './survey.js'

// Bake the actual waterline once. A height field alone misses vertical piers,
// overhanging rocks, skiff hulls and the two sloping stone slips. Red stores
// distance to the nearest intersecting edge, green the depth of the bed.
function shoreline(cx,cz,width,size,radius){
 const x0=cx-width*.5,z0=cz-width*.5,scale=size/width
 const pixels=new Uint8Array(size*size*2).fill(255)
 const r=radius*scale,r2=r*r
 function segment(u,v,x,z){
  const left=Math.max(0,Math.ceil(Math.min(u,x)-r)),right=Math.min(size-1,Math.max(u,x)+r)
  const top=Math.max(0,Math.ceil(Math.min(v,z)-r)),bottom=Math.min(size-1,Math.max(v,z)+r)
  const dx=x-u,dz=z-v,inverse=1/Math.max(dx*dx+dz*dz,1e-10)
  for(let j=top;j<=bottom;j++){
   for(let i=left;i<=right;i++){
    const t=Math.max(0,Math.min(1,((i-u)*dx+(j-v)*dz)*inverse))
    const a=i-u-dx*t,b=j-v-dz*t,d2=a*a+b*b
    if(d2<r2){
     const p=2*(i+j*size)
     pixels[p]=Math.min(pixels[p],Math.sqrt(d2)*(255/r)+.5)
    }
   }
  }
 }
 function crossing(x,y,z,u,h,v,a,b,c){
  const t=y/(y-h),s=y/(y-b)
  segment(x+(u-x)*t,z+(v-z)*t,x+(a-x)*s,z+(c-z)*s)
 }
 function triangle(x,y,z,u,h,v,a,b,c){
  x=(x-x0)*scale-.5;u=(u-x0)*scale-.5;a=(a-x0)*scale-.5
  z=(z-z0)*scale-.5;v=(v-z0)*scale-.5;c=(c-z0)*scale-.5
  const left=Math.min(x,u,a),right=Math.max(x,u,a),top=Math.min(z,v,c),bottom=Math.max(z,v,c)
  if(right<-r||left>=size+r||bottom<-r||top>=size+r)return
  // Interpolate the two waterline crossings from the isolated vertex.
  if((y>=0)!==(h>=0)&&(y>=0)!==(b>=0))crossing(x,y,z,u,h,v,a,b,c)
  else if((h>=0)!==(y>=0)&&(h>=0)!==(b>=0))crossing(u,h,v,x,y,z,a,b,c)
  else if((b>=0)!==(y>=0)&&(b>=0)!==(h>=0))crossing(a,b,c,x,y,z,u,h,v)
  const det=(u-x)*(c-z)-(a-x)*(v-z)
  if(Math.abs(det)<1e-7)return
  const l=Math.max(0,Math.ceil(left)),t=Math.max(0,Math.ceil(top))
  const endX=Math.min(size-1,right),endZ=Math.min(size-1,bottom)
  for(let j=t;j<=endZ;j++){
   for(let i=l;i<=endX;i++){
    const f=((i-x)*(c-z)-(j-z)*(a-x))/det
    const g=((j-z)*(u-x)-(i-x)*(v-z))/det
    if(f<0||g<0||f+g>1)continue
    const depth=-(y+f*(h-y)+g*(b-y))
    if(depth>=0){
     const p=2*(i+j*size)+1
     pixels[p]=Math.min(pixels[p],depth*(255/20)+.5)
    }
   }
  }
 }
 const texture=new T.DataTexture(pixels,size,size,T.RGFormat)
 texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return {triangle,texture,transform:new T.Vector4(x0,z0,1/width,radius)}
}

export function bakeShore(scene,level){
 // Concentrate precision around the boathouse, down to 8 cm per texel.
 const coast=shoreline(760,540,2560,2048,24),slip=shoreline(...quay,120,512,6)
 for(const obj of scene.children){
  const geometry=obj.geometry,position=geometry?.attributes.position
  if(!obj.userData.category||!position?.isInterleavedBufferAttribute||!geometry.index)continue
  const bounds=geometry.boundingSphere
  if(bounds&&bounds.center.y-bounds.radius>level)continue
  const data=position.data.array,index=geometry.index.array,stride=position.data.stride
  for(let i=0;i<index.length;i+=3){
   const a=index[i]*stride,b=index[i+1]*stride,c=index[i+2]*stride
   const y=data[a+1]-level,h=data[b+1]-level,k=data[c+1]-level
   if(Math.min(y,h,k)>0||Math.max(y,h,k)<-20)continue
   coast.triangle(data[a],y,data[a+2],data[b],h,data[b+2],data[c],k,data[c+2])
   slip.triangle(data[a],y,data[a+2],data[b],h,data[b+2],data[c],k,data[c+2])
  }
 }
 return {coast:{value:coast.texture},coastMap:{value:coast.transform},
         slip:{value:slip.texture},slipMap:{value:slip.transform}}
}

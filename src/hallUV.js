// The Great Hall lightmap has separate charts for the flagstones, four
// inner wall faces and each of the four sets of tables and benches. Texel
// coordinates use the glTF top-left convention. Match planes, not vertex
// numbers, so door clipping and new detail cannot move an island.
import {bearing,baseX,baseZ,galleryFloor} from './survey.js'
const co=Math.cos(bearing),si=Math.sin(bearing),near=(a,b)=>Math.abs(a-b)<.001
export const hallResolution=2048
export function hallUV(b){
 const map=new Float32Array(b.length/6)
 for(let i=0;i<b.length;i+=12){
  const id=b[i+8]
  if(id!==0&&id!==4&&id!==5)continue
  const dx=b[i]-baseX,dz=b[i+2]-baseZ
  const x=co*dx+si*dz,z=co*dz-si*dx,y=b[i+1]-galleryFloor
  const nx=co*b[i+3]+si*b[i+5],nz=co*b[i+5]-si*b[i+3]
  let u,v
  if(id===5&&near(y,.15)&&b[i+4]>.9999){
   u=24+(x+66.16)*14;v=291+13*z
  }else if(id===0&&near(Math.abs(z),17.27)&&nz*z< -17.26){
   u=24+(x+66.16)*9.8;v=(z>0?1090:1610)-9*y
  }else if(id===0&&((near(x,-66.09)&&nx>.9999)||(near(x,76.2475)&&nx<-.9999))){
   u=1732+11*z;v=(x<0?1090:1610)-9*y
  }else if(id===4&&b[i+11]===1&&b[i+4]>.9999&&(near(y,2.31)||near(y,1.45))){
   const row=z< -8.7?0:z<0?1:z<8.7?2:3
   u=32+(x+42.66)*19;v=1678+98*row+(z-[-12.26,-5.19,5.19,12.26][row])*14
  }else continue
  map[i/6]=u/hallResolution
  map[i/6+1]=v/hallResolution
 }
 return map
}
